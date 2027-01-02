"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useWebSocketClient } from "@/lib/ws/connection";
import type { ResourceSessionRow, TaskManagerTab } from "@/lib/types/session-resources";

/** Tracks browser visibility so Task Manager cancels recovery while hidden. */
export function useDocumentVisible() {
  const [visible, setVisible] = useState(() =>
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  );
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return visible;
}

function taskDetailSessionIds(
  sessions: ResourceSessionRow[],
  expandedSessionId: string | null,
  query: string,
) {
  if (query.trim().length > 0) return new Set(sessions.map((row) => row.session_id));
  return new Set(expandedSessionId ? [expandedSessionId] : []);
}

type TabLeaseOptions = {
  selectedSessionId: string | null;
  expandedSessionId: string | null;
  query: string;
};

function useTabLeases(
  client: ReturnType<typeof useWebSocketClient>,
  active: boolean,
  tab: TaskManagerTab,
  sessions: ResourceSessionRow[],
  options: TabLeaseOptions,
) {
  const { selectedSessionId, expandedSessionId, query } = options;
  useEffect(() => {
    if (!client || !active || sessions.length === 0) return;
    const releases: Array<() => void> = [];
    if (tab === "tasks") {
      const detailIds = taskDetailSessionIds(sessions, expandedSessionId, query);
      for (const row of sessions) {
        const detail = detailIds.has(row.session_id);
        releases.push(
          client.resources.acquire({
            sessionId: row.session_id,
            ...(detail ? { detail: true } : {}),
            active: true,
          }),
        );
      }
    } else if (selectedSessionId) {
      releases.push(
        client.resources.acquire({
          sessionId: selectedSessionId,
          detail: tab === "processes",
          active: true,
        }),
      );
    }
    return () => releases.forEach((release) => release());
  }, [client, active, tab, sessions, selectedSessionId, expandedSessionId, query]);
}

async function loadAllSessionPages(
  client: NonNullable<ReturnType<typeof useWebSocketClient>>,
  current: () => boolean,
): Promise<ResourceSessionRow[] | null> {
  const rows: ResourceSessionRow[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;
  for (;;) {
    const page = await client.listResourceSessions(cursor);
    if (!current()) return null;
    rows.push(...(page?.sessions ?? []));
    const next = page?.next_cursor;
    if (!next || seenCursors.has(next)) return rows;
    seenCursors.add(next);
    cursor = next;
  }
}

type ExecutionMismatch = {
  sessionId: string;
  rowExecutionId: string;
  frameExecutionId: string;
  receivedAt: number;
};

type FetchPageOptions = { recovery?: boolean; background?: boolean };

function mismatchKey(mismatch: ExecutionMismatch) {
  return JSON.stringify([mismatch.sessionId, mismatch.rowExecutionId, mismatch.frameExecutionId]);
}

function pruneResolvedMismatches(
  rows: ResourceSessionRow[],
  mismatches: Map<string, ExecutionMismatch>,
) {
  for (const [key, mismatch] of mismatches) {
    const row = rows.find((candidate) => candidate.session_id === mismatch.sessionId);
    if (!row || row.execution_id !== mismatch.rowExecutionId) mismatches.delete(key);
  }
}

type CurrentRef<T> = { current: T };

function useExecutionMismatchQueue(
  activeRef: CurrentRef<boolean>,
  sessionsRef: CurrentRef<ResourceSessionRow[]>,
  pageRequestRef: CurrentRef<number | null>,
  fetchPageRef: CurrentRef<(options?: FetchPageOptions) => void>,
) {
  const seenRef = useRef(new Map<string, ExecutionMismatch>());
  const pendingRef = useRef(new Map<string, ExecutionMismatch>());
  const drain = useCallback(() => {
    if (!activeRef.current || pageRequestRef.current !== null) return;
    let shouldRefresh = false;
    for (const [key, mismatch] of pendingRef.current) {
      pendingRef.current.delete(key);
      if (
        sessionsRef.current.some(
          (row) =>
            row.session_id === mismatch.sessionId && row.execution_id === mismatch.rowExecutionId,
        )
      )
        shouldRefresh = true;
    }
    if (shouldRefresh) fetchPageRef.current({ background: true });
  }, [activeRef, fetchPageRef, pageRequestRef, sessionsRef]);
  const refresh = useCallback(
    (sessionId: string, rowExecutionId: string, frameExecutionId: string, receivedAt: number) => {
      if (!activeRef.current || rowExecutionId === frameExecutionId) return;
      const currentRow = sessionsRef.current.find((row) => row.session_id === sessionId);
      if (!currentRow || currentRow.execution_id !== rowExecutionId) return;
      const mismatch = { sessionId, rowExecutionId, frameExecutionId, receivedAt };
      const key = mismatchKey(mismatch);
      const previous = seenRef.current.get(key);
      if (previous && previous.receivedAt >= receivedAt) return;
      seenRef.current.set(key, mismatch);
      pendingRef.current.set(key, mismatch);
      drain();
    },
    [activeRef, drain, sessionsRef],
  );
  return { seenRef, pendingRef, drain, refresh };
}

type ResourcePageFetcherOptions = {
  client: ReturnType<typeof useWebSocketClient>;
  activeRef: CurrentRef<boolean>;
  requestRef: CurrentRef<number>;
  recoveryUsed: CurrentRef<boolean>;
  sessionsRef: CurrentRef<ResourceSessionRow[]>;
  pageRequestRef: CurrentRef<number | null>;
  selectedRef: CurrentRef<string | null>;
  invalidRef: CurrentRef<() => void>;
  setSessions: (sessions: ResourceSessionRow[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: boolean) => void;
};

function useResourcePageFetcher(options: ResourcePageFetcherOptions) {
  const {
    client,
    activeRef,
    requestRef,
    recoveryUsed,
    sessionsRef,
    pageRequestRef,
    selectedRef,
    invalidRef,
    setSessions,
    setLoading,
    setError,
  } = options;
  const fetchPageRef = useRef<(options?: FetchPageOptions) => void>(() => {});
  const mismatchQueue = useExecutionMismatchQueue(
    activeRef,
    sessionsRef,
    pageRequestRef,
    fetchPageRef,
  );
  const fetchPage = useCallback(
    (fetchOptions: FetchPageOptions = {}) => {
      if (!client || !activeRef.current) return;
      const { recovery = false, background = false } = fetchOptions;
      const requestId = ++requestRef.current;
      pageRequestRef.current = requestId;
      if (!background && !recovery) {
        recoveryUsed.current = false;
        setError(false);
      }
      if (!background) setLoading(true);
      const current = () => requestId === requestRef.current && activeRef.current;
      void loadAllSessionPages(client, current)
        .then((rows) => {
          if (!rows) return;
          sessionsRef.current = rows;
          setSessions(rows);
          pruneResolvedMismatches(rows, mismatchQueue.seenRef.current);
          pruneResolvedMismatches(rows, mismatchQueue.pendingRef.current);
          if (!background) {
            setLoading(false);
            setError(false);
          }
          if (selectedRef.current && !rows.some((row) => row.session_id === selectedRef.current)) {
            invalidRef.current();
          }
        })
        .catch(() => {
          if (!current() || background) return;
          sessionsRef.current = [];
          setSessions([]);
          setLoading(false);
          setError(true);
        })
        .finally(() => {
          if (pageRequestRef.current !== requestId) return;
          pageRequestRef.current = null;
          if (current()) mismatchQueue.drain();
        });
    },
    [
      activeRef,
      client,
      invalidRef,
      mismatchQueue.drain,
      mismatchQueue.pendingRef,
      mismatchQueue.seenRef,
      pageRequestRef,
      recoveryUsed,
      requestRef,
      selectedRef,
      sessionsRef,
      setError,
      setLoading,
      setSessions,
    ],
  );
  fetchPageRef.current = fetchPage;
  return { fetchPage, mismatchQueue };
}

type ResourceDemandRejectionOptions = {
  client: ReturnType<typeof useWebSocketClient>;
  activeRef: CurrentRef<boolean>;
  requestRef: CurrentRef<number>;
  recoveryUsed: CurrentRef<boolean>;
  pageRequestRef: CurrentRef<number | null>;
  sessionsRef: CurrentRef<ResourceSessionRow[]>;
  pendingMismatchesRef: CurrentRef<Map<string, ExecutionMismatch>>;
  selectedRef: CurrentRef<string | null>;
  invalidRef: CurrentRef<() => void>;
  setSessions: (sessions: ResourceSessionRow[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: boolean) => void;
  fetchPage: (options?: FetchPageOptions) => void;
};

function useResourceDemandRejection(options: ResourceDemandRejectionOptions) {
  const {
    client,
    activeRef,
    requestRef,
    recoveryUsed,
    pageRequestRef,
    sessionsRef,
    pendingMismatchesRef,
    selectedRef,
    invalidRef,
    setSessions,
    setLoading,
    setError,
    fetchPage,
  } = options;
  useEffect(() => {
    if (!client?.onResourceDemandRejected) return;
    return client.onResourceDemandRejected(() => {
      if (!activeRef.current) return;
      requestRef.current += 1;
      pageRequestRef.current = null;
      if (recoveryUsed.current) {
        sessionsRef.current = [];
        pendingMismatchesRef.current.clear();
        setSessions([]);
        setLoading(false);
        setError(true);
        return;
      }
      recoveryUsed.current = true;
      sessionsRef.current = [];
      setSessions([]);
      if (selectedRef.current) invalidRef.current();
      fetchPage({ recovery: true });
    });
  }, [
    activeRef,
    client,
    fetchPage,
    invalidRef,
    pageRequestRef,
    pendingMismatchesRef,
    recoveryUsed,
    requestRef,
    selectedRef,
    setError,
    setLoading,
    setSessions,
    sessionsRef,
  ]);
}

type ActiveResourcePageOptions = {
  active: boolean;
  tab: TaskManagerTab;
  fetchPage: (options?: FetchPageOptions) => void;
  requestRef: CurrentRef<number>;
  pageRequestRef: CurrentRef<number | null>;
  sessionsRef: CurrentRef<ResourceSessionRow[]>;
  seenMismatchesRef: CurrentRef<Map<string, ExecutionMismatch>>;
  pendingMismatchesRef: CurrentRef<Map<string, ExecutionMismatch>>;
  setSessions: (sessions: ResourceSessionRow[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: boolean) => void;
};

function useActiveResourcePage(options: ActiveResourcePageOptions) {
  const {
    active,
    tab,
    fetchPage,
    requestRef,
    pageRequestRef,
    sessionsRef,
    seenMismatchesRef,
    pendingMismatchesRef,
    setSessions,
    setLoading,
    setError,
  } = options;
  useEffect(() => {
    if (!active) {
      requestRef.current += 1;
      pageRequestRef.current = null;
      sessionsRef.current = [];
      seenMismatchesRef.current.clear();
      pendingMismatchesRef.current.clear();
      setSessions([]);
      setLoading(false);
      setError(false);
      return;
    }
    fetchPage();
    return () => {
      requestRef.current += 1;
    };
  }, [
    active,
    fetchPage,
    pageRequestRef,
    pendingMismatchesRef,
    requestRef,
    seenMismatchesRef,
    setError,
    setLoading,
    setSessions,
    sessionsRef,
    tab,
  ]);
}

/**
 * Loads the authorized running-session page for the open manager tab, acquires
 * the tab's sampling leases and recovers once from an access denial.
 */
export function useResourceDemand({
  open,
  visible,
  tab,
  selectedSessionId,
  expandedSessionId = null,
  query = "",
  onSelectionInvalid,
}: {
  open: boolean;
  visible: boolean;
  tab: TaskManagerTab;
  selectedSessionId: string | null;
  expandedSessionId?: string | null;
  query?: string;
  onSelectionInvalid: () => void;
}) {
  const client = useWebSocketClient();
  const [sessions, setSessions] = useState<ResourceSessionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestRef = useRef(0);
  const recoveryUsed = useRef(false);
  const sessionsRef = useRef(sessions);
  const pageRequestRef = useRef<number | null>(null);
  const active = open && visible;
  const activeRef = useRef(active);
  activeRef.current = active;
  sessionsRef.current = sessions;
  const selectedRef = useRef(selectedSessionId);
  selectedRef.current = selectedSessionId;
  const invalidRef = useRef(onSelectionInvalid);
  invalidRef.current = onSelectionInvalid;
  const { fetchPage, mismatchQueue } = useResourcePageFetcher({
    client,
    activeRef,
    requestRef,
    recoveryUsed,
    sessionsRef,
    pageRequestRef,
    selectedRef,
    invalidRef,
    setSessions,
    setLoading,
    setError,
  });

  useActiveResourcePage({
    active,
    tab,
    fetchPage,
    requestRef,
    pageRequestRef,
    sessionsRef,
    seenMismatchesRef: mismatchQueue.seenRef,
    pendingMismatchesRef: mismatchQueue.pendingRef,
    setSessions,
    setLoading,
    setError,
  });

  useResourceDemandRejection({
    client,
    activeRef,
    requestRef,
    recoveryUsed,
    pageRequestRef,
    sessionsRef,
    pendingMismatchesRef: mismatchQueue.pendingRef,
    selectedRef,
    invalidRef,
    setSessions,
    setLoading,
    setError,
    fetchPage,
  });

  useTabLeases(client, active, tab, sessions, { selectedSessionId, expandedSessionId, query });

  const retry = useCallback(() => fetchPage(), [fetchPage]);
  return { sessions, loading, error, retry, refreshForExecutionMismatch: mismatchQueue.refresh };
}
