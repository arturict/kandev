"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useAppStoreApi } from "@/components/state-provider";
import { freshnessMs } from "@/lib/session-resource-activity";
import type { ResourceSessionRow, SessionResourceEntry } from "@/lib/types/session-resources";

const REFRESH_INTERVAL_MS = 2_000;

function matchesCurrentSession(
  session: ResourceSessionRow | undefined,
  sessionId: string,
  entry: SessionResourceEntry,
  live: SessionResourceEntry | undefined,
  now: number,
) {
  if (!session || !entry.frame.available || !live?.frame.available) return false;
  const frame = entry.frame;
  const currentFrame = live.frame;
  return (
    frame.session_id === sessionId &&
    currentFrame.session_id === sessionId &&
    frame.execution_id === currentFrame.execution_id &&
    (!session.execution_id || session.execution_id === currentFrame.execution_id) &&
    (!frame.task_id || frame.task_id === session.task_id) &&
    (!currentFrame.task_id || currentFrame.task_id === session.task_id) &&
    now < live.receivedAt + freshnessMs(currentFrame)
  );
}

function currentUnavailableFrame(
  session: ResourceSessionRow | undefined,
  sessionId: string,
  live: SessionResourceEntry,
) {
  if (
    !session ||
    live.frame.available ||
    live.frame.session_id !== sessionId ||
    (live.frame.task_id && live.frame.task_id !== session.task_id) ||
    (session.execution_id && session.execution_id !== live.frame.execution_id)
  )
    return undefined;
  const frame = live.frame;
  if (
    frame.cpu_capacity_cores === undefined &&
    frame.memory_limit_bytes === undefined &&
    Object.keys(frame.totals).length === 0 &&
    Object.keys(frame.workload).length === 0 &&
    frame.processes === undefined
  )
    return live;
  return {
    ...live,
    frame: {
      ...frame,
      cpu_capacity_cores: undefined,
      memory_limit_bytes: undefined,
      totals: {},
      workload: {},
      processes: undefined,
    },
  };
}

function replaceFrame(
  snapshot: Record<string, SessionResourceEntry>,
  current: Record<string, SessionResourceEntry>,
  sessionId: string,
  entry: SessionResourceEntry,
) {
  const next = current === snapshot ? { ...snapshot } : current;
  next[sessionId] = entry;
  return next;
}

function removeFrame(
  snapshot: Record<string, SessionResourceEntry>,
  current: Record<string, SessionResourceEntry>,
  sessionId: string,
) {
  const next = current === snapshot ? { ...snapshot } : current;
  delete next[sessionId];
  return next;
}

type FrameSelectionContext = {
  snapshot: Record<string, SessionResourceEntry>;
  sessionsById: Map<string, ResourceSessionRow>;
  now: number;
};

function updateSnapshotEntry(
  context: FrameSelectionContext,
  current: Record<string, SessionResourceEntry>,
  sessionId: string,
  entry: SessionResourceEntry,
  live: SessionResourceEntry | undefined,
) {
  const { snapshot, now } = context;
  const session = context.sessionsById.get(sessionId);
  const unavailable = live && currentUnavailableFrame(session, sessionId, live);
  if (unavailable) {
    if (entry === unavailable) return current;
    return replaceFrame(snapshot, current, sessionId, unavailable);
  }
  if (!matchesCurrentSession(session, sessionId, entry, live, now))
    return removeFrame(snapshot, current, sessionId);
  if (entry.frame.processes?.length && !live?.frame.processes?.length)
    return replaceFrame(snapshot, current, sessionId, {
      ...entry,
      frame: { ...entry.frame, processes: undefined },
    });
  return current;
}

function addUnavailableFrame(
  context: FrameSelectionContext,
  current: Record<string, SessionResourceEntry>,
  sessionId: string,
  live: SessionResourceEntry,
) {
  const { snapshot } = context;
  const session = context.sessionsById.get(sessionId);
  const unavailable = currentUnavailableFrame(session, sessionId, live);
  if (!unavailable || current[sessionId]) return current;
  return replaceFrame(snapshot, current, sessionId, unavailable);
}

function addCurrentFrame(
  context: FrameSelectionContext,
  current: Record<string, SessionResourceEntry>,
  sessionId: string,
  live: SessionResourceEntry,
) {
  if (
    current[sessionId] ||
    !matchesCurrentSession(context.sessionsById.get(sessionId), sessionId, live, live, context.now)
  )
    return current;
  return replaceFrame(context.snapshot, current, sessionId, live);
}

function currentFrames(
  snapshot: Record<string, SessionResourceEntry>,
  liveFrames: Record<string, SessionResourceEntry>,
  sessions: ResourceSessionRow[],
  now: number,
) {
  const sessionsById = new Map(sessions.map((row) => [row.session_id, row]));
  const context = { snapshot, sessionsById, now };
  let current = snapshot;
  for (const [sessionId, entry] of Object.entries(snapshot)) {
    current = updateSnapshotEntry(context, current, sessionId, entry, liveFrames[sessionId]);
  }
  for (const [sessionId, live] of Object.entries(liveFrames))
    current = live.frame.available
      ? addCurrentFrame(context, current, sessionId, live)
      : addUnavailableFrame(context, current, sessionId, live);
  return current;
}

function nextFreshnessDeadline(
  sessions: ResourceSessionRow[],
  liveFrames: Record<string, SessionResourceEntry>,
  now: number,
) {
  return sessions.reduce((nearest, row) => {
    const entry = liveFrames[row.session_id];
    if (!entry?.frame.available) return nearest;
    const deadline = entry.receivedAt + freshnessMs(entry.frame);
    return deadline > now ? Math.min(nearest, deadline) : nearest;
  }, Number.POSITIVE_INFINITY);
}

type ExecutionMismatchHandler = (
  sessionId: string,
  rowExecutionId: string,
  frameExecutionId: string,
  receivedAt: number,
) => void;

function reportExecutionMismatches(
  sessions: ResourceSessionRow[],
  liveFrames: Record<string, SessionResourceEntry>,
  now: number,
  onExecutionMismatch: ExecutionMismatchHandler,
) {
  for (const session of sessions) {
    const live = liveFrames[session.session_id];
    const frame = live?.frame;
    if (
      !session.execution_id ||
      !frame?.available ||
      !frame.execution_id ||
      frame.execution_id === session.execution_id ||
      frame.session_id !== session.session_id ||
      (frame.task_id && frame.task_id !== session.task_id) ||
      now >= live.receivedAt + freshnessMs(frame)
    )
      continue;
    onExecutionMismatch(
      session.session_id,
      session.execution_id,
      frame.execution_id,
      live.receivedAt,
    );
  }
}

export function useTaskManagerFrames(
  open: boolean,
  visible: boolean,
  sessions: ResourceSessionRow[],
  onExecutionMismatch: ExecutionMismatchHandler,
) {
  const store = useAppStoreApi();
  const [snapshot, setSnapshot] = useState<Record<string, SessionResourceEntry>>({});
  const sessionsRef = useRef(sessions);
  const mismatchHandlerRef = useRef(onExecutionMismatch);
  const updateRef = useRef<(refresh: boolean) => void>(() => {});
  sessionsRef.current = sessions;
  mismatchHandlerRef.current = onExecutionMismatch;

  useLayoutEffect(() => {
    if (!open || !visible) {
      setSnapshot({});
      updateRef.current = () => {};
      return;
    }
    let expiry: number | undefined;
    function update(refresh: boolean) {
      const live = store.getState().system.resources;
      const now = Date.now();
      const currentSessions = sessionsRef.current;
      reportExecutionMismatches(currentSessions, live, now, mismatchHandlerRef.current);
      // Reconcile the snapshot against the authorized row and live frame on every update.
      setSnapshot((previous) =>
        currentFrames(refresh ? live : previous, live, currentSessions, now),
      );
      window.clearTimeout(expiry);
      const deadline = nextFreshnessDeadline(currentSessions, live, now);
      if (Number.isFinite(deadline))
        expiry = window.setTimeout(() => update(false), deadline - now);
    }
    updateRef.current = update;
    const unsubscribe = store.subscribe((state, previous) => {
      if (state.system.resources !== previous.system.resources) update(false);
    });
    update(true);
    const interval = window.setInterval(() => update(true), REFRESH_INTERVAL_MS);
    return () => {
      unsubscribe();
      window.clearTimeout(expiry);
      window.clearInterval(interval);
      if (updateRef.current === update) updateRef.current = () => {};
    };
  }, [open, visible, store]);

  useLayoutEffect(() => {
    if (open && visible) updateRef.current(false);
  }, [open, sessions, store, visible]);

  return snapshot;
}
