/* eslint-disable max-lines, max-lines-per-function -- Task Manager behavior matrix shares one dialog fixture. */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useLayoutEffect, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StateProvider, useAppStoreApi } from "@/components/state-provider";
import { defaultSystemState } from "@/lib/state/slices/system/system-slice";
import { useDockviewStore } from "@/lib/state/dockview-store";
import type { AppState } from "@/lib/state/store";
import type {
  SessionResourceEntry,
  SessionResourceProcess,
  ResourceSessionRow,
  TaskManagerTab,
} from "@/lib/types/session-resources";
import type { WorkloadRunObservation } from "@/lib/types/background-work";
import { TaskManagerDialog } from "./task-manager";
import { machineTotals, orderProcessTree, resolveOutputWorkload } from "./task-manager-model";

const mockClient = vi.hoisted(() => {
  const resourceDemandRejectedListeners = new Set<() => void>();
  return {
    listResourceSessions: vi.fn(),
    resources: { acquire: vi.fn(() => () => {}) },
    resourceDemandRejectedListeners,
    onResourceDemandRejected: vi.fn<(listener: () => void) => () => void>((listener) => {
      resourceDemandRejectedListeners.add(listener);
      return () => resourceDemandRejectedListeners.delete(listener);
    }),
    subscribeSystemMetrics: vi.fn(() => () => {}),
    setSystemMetricsActive: vi.fn(),
  };
});
const routerPush = vi.hoisted(() => vi.fn());
const responsive = vi.hoisted(() => ({ isMobile: false }));

vi.mock("@/hooks/use-responsive-breakpoint", () => ({
  useResponsiveBreakpoint: () => ({
    isMobile: responsive.isMobile,
    isFinePointer: !responsive.isMobile,
  }),
}));
vi.mock("@/lib/ws/connection", () => ({
  useWebSocketClient: () => mockClient,
}));
vi.mock("@/hooks/use-system-metrics-subscription", () => ({
  useSystemMetricsSubscription: vi.fn(),
}));
vi.mock("@/lib/routing/client-router", () => ({
  useRouter: () => ({ push: routerPush }),
}));

const COMMAND = "go test ./...";
const SESSION_FOOTER = "task-manager-session-footer";
const SEARCH_BUTTON = "task-manager-search-button";
const DETAIL_S1 = "task-manager-detail-s1";
const STORE_CAPTURE_ERROR = "Task Manager store was not captured";
const STORAGE = "Storage tests";
const RUN_SUITE = "Run suite";
const CHOOSE_SESSION_LABEL = "Choose a session";
const SEARCH_SESSIONS = "Search sessions";
const PICKER_CONTENT = "task-manager-session-picker-content";
const SEARCH_INPUT = "task-manager-search";
const PROCESS_7 = "task-manager-process-7";
const ROW_S1 = "task-manager-row-s1";
const ROW_S2 = "task-manager-row-s2";
const CPU_S1 = "task-manager-cpu-s1";
const CPU_S2 = "task-manager-cpu-s2";

const ROWS: ResourceSessionRow[] = [
  {
    session_id: "s1",
    task_id: "t1",
    task_title: STORAGE,
    session_name: "Build",
    executor_label: "SSH build",
    executor_type: "ssh",
    execution_id: "exec-1",
  },
  {
    session_id: "s2",
    task_id: "t2",
    task_title: RUN_SUITE,
    session_name: "Local",
    executor_label: "Local",
    executor_type: "local",
    execution_id: "exec-2",
  },
];

function frameEntry(cpu: number, withProcesses = true): SessionResourceEntry {
  return {
    receivedAt: Date.now(),
    frame: {
      generation: 1,
      session_id: "s1",
      execution_id: "exec-1",
      observed_at: "2026-12-30T12:00:00Z",
      interval_seconds: 5,
      available: true,
      cpu_capacity_cores: 4,
      memory_limit_bytes: 8 * 1024 ** 3,
      totals: {
        cpu_cores: cpu,
        memory_bytes: 1000,
        read_bytes_per_second: 0,
        write_bytes_per_second: 0,
      },
      workload: { cpu_cores: cpu, memory_bytes: 1000 },
      processes: withProcesses
        ? [
            {
              pid: 7,
              parent_pid: 1,
              birth: "1",
              name: "go",
              command: COMMAND,
              age_seconds: 42,
              cpu_cores: cpu,
              memory_bytes: 512,
              work_id: "w1",
            },
          ]
        : undefined,
    },
  };
}

function frameForExecution(
  executionId: string,
  cpu: number,
  processName: string,
): SessionResourceEntry {
  const entry = frameEntry(cpu);
  return {
    ...entry,
    frame: {
      ...entry.frame,
      execution_id: executionId,
      processes: entry.frame.processes?.map((process) => ({
        ...process,
        name: processName,
        command: processName,
      })),
    },
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function updateFrameCpu(entry: SessionResourceEntry, cpu: number): SessionResourceEntry {
  return {
    ...entry,
    receivedAt: Date.now(),
    frame: { ...entry.frame, totals: { ...entry.frame.totals, cpu_cores: cpu } },
  };
}

function setResourceFrames(
  store: ReturnType<typeof useAppStoreApi>,
  updates: Record<string, SessionResourceEntry>,
) {
  store.setState((state) => ({
    system: { ...state.system, resources: { ...state.system.resources, ...updates } },
  }));
}

function workload(overrides: Partial<WorkloadRunObservation> = {}): WorkloadRunObservation {
  return {
    session_id: "s1",
    work_id: "w1",
    kind: "shell",
    title: "go test",
    command: COMMAND,
    state: "running",
    capabilities: {
      discovery: "snapshot",
      output: "stream",
      transcript: false,
      parentage: false,
      reasoning_summary: false,
      attributable_usage: false,
    },
    revision: 1,
    ...overrides,
  };
}

function makeInitialState(frames?: Record<string, SessionResourceEntry>, collectExecution = true) {
  const secondFrame = frameEntry(0, false);
  return {
    system: {
      ...defaultSystemState.system,
      metrics: {
        timestamp: new Date().toISOString(),
        interval_seconds: 5,
        collect_execution: collectExecution,
        sources: [],
      },
      resources: frames ?? {
        s1: frameEntry(1.5),
        s2: {
          ...secondFrame,
          frame: { ...secondFrame.frame, session_id: "s2", execution_id: "exec-2" },
        },
      },
    },
  } satisfies Partial<AppState>;
}

function frameEntryWithProcesses(processes: SessionResourceProcess[]): SessionResourceEntry {
  const entry = frameEntry(1.5);
  entry.frame.processes = processes;
  return entry;
}

function SeedWorkloads({ workloads }: { workloads: WorkloadRunObservation[] }) {
  const store = useAppStoreApi();
  useLayoutEffect(() => {
    store.setState((state) => ({
      backgroundWork: {
        ...state.backgroundWork,
        workloadsBySessionId: { s1: workloads },
      },
    }));
  }, [store, workloads]);
  return null;
}

function CaptureStore({
  onStore,
}: {
  onStore?: (store: ReturnType<typeof useAppStoreApi>) => void;
}) {
  onStore?.(useAppStoreApi());
  return null;
}

function Harness({
  initialTab = "tasks",
  initialSession = null,
  open = true,
  onClose = vi.fn(),
  onStore,
  workloads,
  frames,
  collectExecution = true,
}: {
  initialTab?: TaskManagerTab;
  initialSession?: string | null;
  open?: boolean;
  onClose?: () => void;
  onStore?: (store: ReturnType<typeof useAppStoreApi>) => void;
  workloads?: WorkloadRunObservation[];
  frames?: Record<string, SessionResourceEntry>;
  collectExecution?: boolean;
}) {
  const [tab, setTab] = useState<TaskManagerTab>(initialTab);
  const [session, setSession] = useState<string | null>(initialSession);
  return (
    <StateProvider initialState={makeInitialState(frames, collectExecution)}>
      <CaptureStore onStore={onStore} />
      <SeedWorkloads workloads={workloads ?? [workload()]} />
      <TaskManagerDialog
        open={open}
        tab={tab}
        sessionId={session}
        onTabChange={setTab}
        onSessionChange={setSession}
        onClose={onClose}
      />
    </StateProvider>
  );
}

beforeEach(() => {
  mockClient.listResourceSessions.mockReset();
  mockClient.resources.acquire.mockClear();
  mockClient.onResourceDemandRejected.mockClear();
  mockClient.resourceDemandRejectedListeners.clear();
  routerPush.mockClear();
  responsive.isMobile = false;
  useDockviewStore.setState({
    addBackgroundWorkPanel: vi.fn(),
  } as never);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  mockClient.resourceDemandRejectedListeners.clear();
});

// @covers AC-PLATFORM-RESOURCES-004.2, AC-PLATFORM-RESOURCES-004.3
describe("TaskManagerDialog", () => {
  it("lists accessible sessions, searches behind the search button and toggles idle rows", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(<Harness />);

    expect(await screen.findByText(STORAGE)).toBeTruthy();
    expect(screen.queryByText(RUN_SUITE)).toBeNull();
    expect(screen.getByText("SSH build")).toBeTruthy();
    expect(screen.getByTestId(CPU_S1).textContent).toBe("1.5 cores");
    expect(screen.getByRole("columnheader", { name: /Task/ })).toBeTruthy();
    expect(screen.getByTestId("task-manager-idle-summary").textContent).toContain("1 idle task");
    expect(screen.queryByTestId(SEARCH_INPUT)).toBeNull();
    const hideIdle = screen.getByRole("switch", { name: "Hide idle" });
    expect(hideIdle.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(screen.getByTestId(SEARCH_BUTTON));
    fireEvent.change(screen.getByTestId(SEARCH_INPUT), { target: { value: "SSH" } });
    expect(screen.getByText(STORAGE)).toBeTruthy();
    expect(screen.queryByText(RUN_SUITE)).toBeNull();

    fireEvent.change(screen.getByTestId(SEARCH_INPUT), { target: { value: "" } });
    fireEvent.click(hideIdle);
    expect(hideIdle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText(RUN_SUITE)).toBeTruthy();
    fireEvent.click(hideIdle);
    expect(screen.queryByText(RUN_SUITE)).toBeNull();
    await waitFor(() => expect(mockClient.resources.acquire).toHaveBeenCalled());
  });

  it("expands a session row and opens the selected task", async () => {
    const onClose = vi.fn();
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(<Harness onClose={onClose} />);
    await screen.findByText(STORAGE);

    fireEvent.click(screen.getByRole("button", { name: /Storage tests/ }));
    expect(screen.getByTestId(DETAIL_S1)).toBeTruthy();
    await waitFor(() =>
      expect(mockClient.resources.acquire).toHaveBeenCalledWith({
        sessionId: "s1",
        detail: true,
        active: true,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Open task" }));
    expect(routerPush).toHaveBeenCalledWith("/t/t1?sessionId=s1");
    expect(onClose).toHaveBeenCalled();
  });

  it("lists capped process detail in an expanded row", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    const processes: SessionResourceProcess[] = Array.from({ length: 6 }, (_, index) => ({
      pid: 10 + index,
      parent_pid: 1,
      birth: String(index),
      name: `proc-${index}`,
      command: `proc-${index} --run`,
      overhead: index === 0,
      cpu_cores: 1 - index / 10,
      memory_bytes: (index + 1) * 1024 ** 2,
      read_bytes_per_second: 1024 ** 2,
      write_bytes_per_second: 512 * 1024,
    }));
    render(<Harness frames={{ s1: frameEntryWithProcesses(processes) }} />);
    await screen.findByText(STORAGE);
    fireEvent.click(screen.getByRole("button", { name: /Storage tests/ }));
    const detail = screen.getByTestId(DETAIL_S1);
    expect(within(detail).getByText("proc-0")).toBeTruthy();
    expect(within(detail).getByText("agent")).toBeTruthy();
    expect(within(detail).getByText("proc-0 --run")).toBeTruthy();
    expect(within(detail).getByText("10")).toBeTruthy();
    expect(within(detail).getByText("+1 more")).toBeTruthy();
    expect(within(detail).getByRole("button", { name: "Processes" })).toBeTruthy();
    expect(within(detail).getByRole("button", { name: "Open task" })).toBeTruthy();
  });

  it("clears and collapses search on Escape or empty blur without closing the dialog", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(<Harness />);
    await screen.findByText(STORAGE);
    fireEvent.click(screen.getByTestId(SEARCH_BUTTON));
    const input = screen.getByTestId(SEARCH_INPUT);
    fireEvent.change(input, { target: { value: "go" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByTestId(SEARCH_INPUT)).toBeNull();
    expect(screen.getByTestId("task-manager-dialog")).toBeTruthy();

    fireEvent.click(screen.getByTestId(SEARCH_BUTTON));
    fireEvent.blur(screen.getByTestId(SEARCH_INPUT));
    expect(screen.queryByTestId(SEARCH_INPUT)).toBeNull();
    expect(screen.getByTestId("task-manager-dialog")).toBeTruthy();
  });

  it("shows machine footer totals and default CPU descending sort", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(<Harness />);
    await screen.findByText(STORAGE);
    expect(screen.getByRole("columnheader", { name: /CPU/ }).getAttribute("aria-sort")).toBe(
      "descending",
    );
    const footer = screen.getByTestId("task-manager-machine-footer");
    expect(screen.queryByTestId(SESSION_FOOTER)).toBeNull();
    expect(footer.textContent).toContain("Host:");
    expect(footer.textContent).toContain("SSH build:");
    const totals = machineTotals(ROWS, makeInitialState().system.resources);
    expect(totals.map((group) => group.key)).toEqual(["remote:SSH build", "host"]);
    expect(totals.find((group) => group.key === "host")?.cpuTotal).toBe(4);
  });

  // @covers AC-PLATFORM-RESOURCES-001.7
  it("publishes staggered readings together on a fixed two-second interval", async () => {
    vi.useFakeTimers();
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    const initialFrames = makeInitialState().system.resources;
    const secondFrame = updateFrameCpu(initialFrames.s2, 0.5);
    initialFrames.s2 = {
      ...secondFrame,
      frame: { ...secondFrame.frame, session_id: "s2", execution_id: "exec-2" },
    };
    let store: ReturnType<typeof useAppStoreApi> | null = null;
    const captureStore = (value: ReturnType<typeof useAppStoreApi>) => {
      store = value;
    };
    render(<Harness frames={initialFrames} onStore={captureStore} />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const getStore = () => {
      if (!store) throw new Error(STORE_CAPTURE_ERROR);
      return store;
    };
    const orderedRows = () =>
      screen.getAllByTestId(/task-manager-row-/).map((row) => row.getAttribute("data-testid"));
    expect(orderedRows()).toEqual([ROW_S1, ROW_S2]);
    expect(screen.getByTestId(CPU_S1).textContent).toBe("1.5 cores");
    expect(screen.getByTestId(CPU_S2).textContent).toBe("0.5 cores");

    act(() => vi.advanceTimersByTime(500));
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), { s1: updateFrameCpu(current.s1, 0.25) });
    });
    expect(screen.getByTestId(CPU_S1).textContent).toBe("1.5 cores");

    act(() => vi.advanceTimersByTime(1_000));
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), { s2: updateFrameCpu(current.s2, 2.5) });
    });
    act(() => vi.advanceTimersByTime(499));
    expect(orderedRows()).toEqual([ROW_S1, ROW_S2]);
    expect(screen.getByTestId(CPU_S1).textContent).toBe("1.5 cores");
    expect(screen.getByTestId(CPU_S2).textContent).toBe("0.5 cores");

    act(() => vi.advanceTimersByTime(1));
    expect(orderedRows()).toEqual([ROW_S2, ROW_S1]);
    expect(screen.getByTestId(CPU_S1).textContent).toBe("0.25 cores");
    expect(screen.getByTestId(CPU_S2).textContent).toBe("2.5 cores");
    expect(screen.getByTestId("task-manager-machine-footer").textContent).toContain(
      "2.5 of 4 cores",
    );

    act(() => vi.advanceTimersByTime(500));
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), { s1: updateFrameCpu(current.s1, 3.25) });
    });
    act(() => vi.advanceTimersByTime(1_000));
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), { s2: updateFrameCpu(current.s2, 0.75) });
    });
    act(() => vi.advanceTimersByTime(499));
    expect(orderedRows()).toEqual([ROW_S2, ROW_S1]);
    expect(screen.getByTestId(CPU_S1).textContent).toBe("0.25 cores");
    expect(screen.getByTestId(CPU_S2).textContent).toBe("2.5 cores");

    act(() => vi.advanceTimersByTime(1));
    expect(orderedRows()).toEqual([ROW_S1, ROW_S2]);
    expect(screen.getByTestId(CPU_S1).textContent).toBe("3.25 cores");
    expect(screen.getByTestId(CPU_S2).textContent).toBe("0.75 cores");
  });

  // @covers AC-PLATFORM-RESOURCES-001.7
  it("keeps the fixed batch boundary through an unchanged background page refresh", async () => {
    vi.useFakeTimers();
    mockClient.listResourceSessions
      .mockResolvedValueOnce({ sessions: ROWS })
      .mockResolvedValueOnce({ sessions: ROWS });
    const initialFrames = makeInitialState().system.resources;
    let store: ReturnType<typeof useAppStoreApi> | null = null;
    render(
      <Harness
        frames={initialFrames}
        onStore={(value) => {
          store = value;
        }}
      />,
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    const getStore = () => {
      if (!store) throw new Error(STORE_CAPTURE_ERROR);
      return store;
    };

    act(() => vi.advanceTimersByTime(500));
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), { s1: updateFrameCpu(current.s1, 0.25) });
      setResourceFrames(getStore(), {
        s2: {
          ...current.s2,
          frame: { ...current.s2.frame, execution_id: "exec-B" },
        },
      });
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId(CPU_S1).textContent).toBe("1.5 cores");
    act(() => vi.advanceTimersByTime(1_499));
    expect(screen.getByTestId(CPU_S1).textContent).toBe("1.5 cores");
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId(CPU_S1).textContent).toBe("0.25 cores");
  });

  // @covers AC-PLATFORM-RESOURCES-001.2, AC-PLATFORM-RESOURCES-001.7
  it("sanitizes withdrawn process details on initial load and search", async () => {
    vi.useFakeTimers();
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    const initialFrames = makeInitialState().system.resources;
    const initiallyUnavailable = frameForExecution("exec-1", 1, "initial-withdrawn-command");
    initiallyUnavailable.frame.available = false;
    initiallyUnavailable.frame.reason = "unavailable";
    initialFrames.s1 = initiallyUnavailable;
    render(<Harness frames={initialFrames} />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole("switch", { name: "Hide idle" }));
    fireEvent.click(screen.getByTestId(SEARCH_BUTTON));
    fireEvent.change(screen.getByTestId(SEARCH_INPUT), {
      target: { value: "initial-withdrawn-command" },
    });
    expect(screen.queryByTestId(ROW_S1)).toBeNull();
    fireEvent.change(screen.getByTestId(SEARCH_INPUT), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /Storage tests/ }));
    expect(screen.getByTestId(DETAIL_S1).textContent).not.toContain("initial-withdrawn-command");
  });

  // @covers AC-PLATFORM-RESOURCES-001.2, AC-PLATFORM-RESOURCES-001.7
  it("keeps withdrawn process details cleared through a full refresh", async () => {
    vi.useFakeTimers();
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    const initialFrames = makeInitialState().system.resources;
    let store: ReturnType<typeof useAppStoreApi> | null = null;
    render(
      <Harness
        frames={initialFrames}
        onStore={(value) => {
          store = value;
        }}
      />,
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    const getStore = () => {
      if (!store) throw new Error(STORE_CAPTURE_ERROR);
      return store;
    };

    fireEvent.click(screen.getByRole("button", { name: /Storage tests/ }));
    expect(screen.getByTestId(DETAIL_S1).textContent).toContain(COMMAND);
    act(() => {
      const withdrawn = frameForExecution("exec-1", 1, "withdrawn-command");
      withdrawn.frame.available = false;
      withdrawn.frame.reason = "unavailable";
      setResourceFrames(getStore(), { s1: withdrawn });
    });
    expect(screen.getByTestId(DETAIL_S1).textContent).not.toContain("withdrawn-command");
    act(() => vi.advanceTimersByTime(2_000));
    expect(screen.getByTestId(DETAIL_S1).textContent).not.toContain("withdrawn-command");
  });

  // @covers AC-PLATFORM-RESOURCES-001.2, AC-PLATFORM-RESOURCES-001.7
  it("clears invalid selections immediately and resumes with fresh readings", async () => {
    vi.useFakeTimers();
    const setIntervalSpy = vi.spyOn(window, "setInterval");
    const clearIntervalSpy = vi.spyOn(window, "clearInterval");
    let accessibleSessions = ROWS;
    mockClient.listResourceSessions.mockImplementation(async () => ({
      sessions: accessibleSessions,
    }));
    const initialFrames = makeInitialState().system.resources;
    const secondFrame = updateFrameCpu(initialFrames.s2, 0.5);
    initialFrames.s2 = {
      ...secondFrame,
      frame: { ...secondFrame.frame, session_id: "s2", execution_id: "exec-2" },
    };
    let store: ReturnType<typeof useAppStoreApi> | null = null;
    const captureStore = (value: ReturnType<typeof useAppStoreApi>) => {
      store = value;
    };
    const { rerender } = render(
      <Harness
        initialTab="processes"
        initialSession="s1"
        frames={initialFrames}
        onStore={captureStore}
      />,
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByTestId(PROCESS_7)).toBeTruthy();

    const getStore = () => {
      if (!store) throw new Error(STORE_CAPTURE_ERROR);
      return store;
    };
    act(() => setResourceFrames(getStore(), { s1: frameEntry(1, false) }));
    expect(screen.queryByTestId(PROCESS_7)).toBeNull();
    act(() => setResourceFrames(getStore(), { s1: frameEntry(2) }));
    expect(screen.queryByTestId(PROCESS_7)).toBeNull();
    act(() => vi.advanceTimersByTime(2_000));
    expect(screen.getByTestId(PROCESS_7)).toBeTruthy();

    act(() => vi.advanceTimersByTime(500));
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), {
        s1: {
          ...current.s1,
          frame: { ...current.s1.frame, execution_id: "replacement-execution" },
        },
      });
    });
    expect(screen.queryByTestId(PROCESS_7)).toBeNull();
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), {
        s1: {
          ...current.s1,
          frame: {
            ...current.s1.frame,
            execution_id: "exec-1",
            available: false,
            reason: "unavailable",
          },
        },
      });
    });
    expect(screen.getByText("Resources unavailable")).toBeTruthy();
    expect(screen.getByTestId(SESSION_FOOTER).textContent).not.toContain("4 cores");
    act(() => vi.advanceTimersByTime(2_000));
    expect(screen.getByText("Resources unavailable")).toBeTruthy();

    accessibleSessions = [ROWS[1]];
    act(() => {
      for (const listener of mockClient.resourceDemandRejectedListeners) listener();
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByTestId(PROCESS_7)).toBeNull();

    fireEvent.click(screen.getByTestId("task-manager-tab-tasks"));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByTestId(ROW_S2)).toBeTruthy();
    const activeInterval = setIntervalSpy.mock.results.at(-1)?.value;
    expect(activeInterval).toBeDefined();

    let visibility: DocumentVisibilityState = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
    visibility = "hidden";
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(clearIntervalSpy).toHaveBeenCalledWith(activeInterval);
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), { s2: updateFrameCpu(current.s2, 1.5) });
      vi.advanceTimersByTime(2_500);
    });

    visibility = "visible";
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByTestId(CPU_S2).textContent).toBe("1.5 cores");

    const visibleInterval = setIntervalSpy.mock.results.at(-1)?.value;
    expect(visibleInterval).toBeDefined();
    rerender(<Harness open={false} onStore={captureStore} />);
    expect(clearIntervalSpy).toHaveBeenCalledWith(visibleInterval);
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), { s2: updateFrameCpu(current.s2, 2.25) });
      vi.advanceTimersByTime(2_500);
    });
    act(() => {
      const current = getStore().getState().system.resources;
      setResourceFrames(getStore(), { s2: updateFrameCpu(current.s2, 2.25) });
    });
    rerender(<Harness open onStore={captureStore} />);
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByTestId(CPU_S2).textContent).toBe("2.25 cores");
    act(() => vi.advanceTimersByTime(11_999));
    expect(screen.getByTestId(CPU_S2).textContent).toBe("2.25 cores");
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId(CPU_S2).textContent).toBe("-");
  });

  // @covers AC-PLATFORM-RESOURCES-001.2, AC-PLATFORM-RESOURCES-001.7
  it("refreshes the authorized page after execution changes without switching tabs", async () => {
    vi.useFakeTimers();
    const firstMismatch = deferred<{ sessions: ResourceSessionRow[] }>();
    const coalescedMismatch = deferred<{ sessions: ResourceSessionRow[] }>();
    const replacementRow = { ...ROWS[0], execution_id: "exec-3" };
    const staleRow = { ...ROWS[0], task_title: "Stale response" };
    mockClient.listResourceSessions
      .mockResolvedValueOnce({ sessions: [ROWS[0]] })
      .mockImplementationOnce(() => firstMismatch.promise)
      .mockResolvedValueOnce({ sessions: [ROWS[0]] })
      .mockImplementationOnce(() => coalescedMismatch.promise)
      .mockResolvedValueOnce({ sessions: [replacementRow] })
      .mockResolvedValueOnce({ sessions: [replacementRow] });
    let store: ReturnType<typeof useAppStoreApi> | null = null;
    render(
      <Harness
        initialTab="processes"
        initialSession="s1"
        onStore={(value) => {
          store = value;
        }}
      />,
    );
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByTestId(PROCESS_7)).toBeTruthy();

    const getStore = () => {
      if (!store) throw new Error(STORE_CAPTURE_ERROR);
      return store;
    };
    act(() => setResourceFrames(getStore(), { s1: frameForExecution("exec-3", 2, "go-B1") }));
    expect(screen.queryByTestId(PROCESS_7)).toBeNull();
    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(2);

    act(() => vi.advanceTimersByTime(1));
    act(() => setResourceFrames(getStore(), { s1: frameForExecution("exec-3", 2.25, "go-B2") }));
    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(2);

    act(() => {
      for (const listener of mockClient.resourceDemandRejectedListeners) listener();
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(4);
    firstMismatch.resolve({ sessions: [staleRow] });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText(STORAGE)).toBeTruthy();
    expect(screen.queryByText("Stale response")).toBeNull();

    coalescedMismatch.resolve({ sessions: [ROWS[0]] });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(4);

    act(() => vi.advanceTimersByTime(1));
    act(() => setResourceFrames(getStore(), { s1: frameForExecution("exec-3", 2.5, "go-B") }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(5);
    expect(screen.getByTestId("task-manager-process-command-7").textContent).toContain("go-B");
    expect(screen.getByTestId(SESSION_FOOTER).textContent).toContain("2.5");
    expect(screen.getByTestId("task-manager-tab-processes").getAttribute("aria-selected")).toBe(
      "true",
    );

    act(() => vi.advanceTimersByTime(1));
    act(() => {
      setResourceFrames(getStore(), { s1: frameForExecution("exec-1", 1, "go-A-stale") });
    });
    expect(screen.queryByTestId(PROCESS_7)).toBeNull();
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(6);
    expect(screen.queryByText("go-A-stale")).toBeNull();
    act(() => vi.advanceTimersByTime(2_000));
    expect(screen.queryByText("go-A-stale")).toBeNull();

    act(() => {
      for (const listener of mockClient.resourceDemandRejectedListeners) listener();
    });
    expect(screen.getByText("Could not refresh tasks")).toBeTruthy();
    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(6);
  });

  it("follows the selected session in Processes and only opens a current unique output", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    const onClose = vi.fn();
    const panelSpy = vi.fn();
    useDockviewStore.setState({ addBackgroundWorkPanel: panelSpy } as never);
    render(<Harness initialTab="processes" initialSession="s1" onClose={onClose} />);

    const command = await screen.findByTestId("task-manager-process-command-7");
    expect(command.getAttribute("title")).toBe(COMMAND);
    expect(screen.getByTestId(PROCESS_7)).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Output" })).toBeTruthy();
    await waitFor(() =>
      expect(mockClient.resources.acquire).toHaveBeenCalledWith({
        sessionId: "s1",
        detail: true,
        active: true,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Open output" }));
    expect(panelSpy).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: "s1", workId: "w1", inCenter: true }),
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("preselects the first session when Processes opens without a selection", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(<Harness initialTab="processes" initialSession={null} />);
    expect(await screen.findByTestId(PROCESS_7)).toBeTruthy();
    await waitFor(() =>
      expect(mockClient.resources.acquire).toHaveBeenCalledWith({
        sessionId: "s1",
        detail: true,
        active: true,
      }),
    );
  });

  it("shows stacked CPU, RAM and Disk cards with limits, gridlines and axis labels", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    const frames = makeInitialState().system.resources;
    frames.s1.frame.totals = {
      cpu_cores: 3.29,
      memory_bytes: 4.3 * 1024 ** 3,
      read_bytes_per_second: 2.4 * 1024 ** 2,
      write_bytes_per_second: 18 * 1024 ** 2,
    };
    frames.s1.frame.cpu_capacity_cores = 8;
    frames.s1.frame.memory_limit_bytes = 16 * 1024 ** 3;
    render(<Harness initialTab="performance" initialSession="s1" frames={frames} />);
    const panel = await screen.findByTestId("task-manager-performance");
    expect(within(panel).queryByText(STORAGE)).toBeNull();
    expect(within(panel).queryByText(/exec-1/)).toBeNull();
    const cpu = within(panel).getByTestId("task-manager-trend-cpu");
    expect(within(cpu).getByText("3.29")).toBeTruthy();
    expect(within(cpu).getByText("of 8 cores")).toBeTruthy();
    expect(within(cpu).getByText("5 min ago")).toBeTruthy();
    expect(within(cpu).getByText("now")).toBeTruthy();
    expect(cpu.querySelectorAll("svg line").length).toBeGreaterThanOrEqual(4);
    const ram = within(panel).getByTestId("task-manager-trend-ram");
    expect(within(ram).getByText("4.3 GB")).toBeTruthy();
    expect(within(ram).getByText("of 16 GB")).toBeTruthy();
    const disk = within(panel).getByTestId("task-manager-trend-disk");
    expect(within(disk).getByText(/18\.0 MB\/s/)).toBeTruthy();
    expect(within(disk).getByText(/Write/)).toBeTruthy();
    expect(within(disk).getByText(/2\.4 MB\/s/)).toBeTruthy();
    expect(within(disk).getByText(/Read/)).toBeTruthy();
    expect(within(panel).queryByText(/^Read:/)).toBeNull();

    const oneMin = screen.getByRole("button", { name: "1 min" });
    expect(oneMin.closest('[data-testid="task-manager-toolbar"]')).toBeTruthy();
    fireEvent.click(oneMin);
    expect(oneMin.getAttribute("aria-pressed")).toBe("true");
    expect(within(cpu).getByText("1 min ago")).toBeTruthy();

    const footer = screen.getByTestId(SESSION_FOOTER);
    expect(footer.textContent).toContain("3.29 of 8 cores");
    expect(footer.textContent).toContain("4.3 GB of 16 GB");
  });

  it("keeps unknown limits out of Performance cards and picker metadata", async () => {
    mockClient.listResourceSessions.mockResolvedValue({
      sessions: [{ session_id: "s3", task_id: "t3", task_title: "Unknown executor" }],
    });
    const entry = frameEntry(1);
    entry.frame.session_id = "s3";
    entry.frame.cpu_capacity_cores = null;
    entry.frame.memory_limit_bytes = null;
    render(<Harness initialTab="performance" initialSession="s3" frames={{ s3: entry }} />);
    const panel = await screen.findByTestId("task-manager-performance");
    expect(within(panel).queryByText("Unknown executor")).toBeNull();
    expect(within(panel).getByText("1 cores")).toBeTruthy();
    expect(within(panel).queryByText(/of /)).toBeNull();
    const trigger = screen.getByRole("combobox", { name: CHOOSE_SESSION_LABEL });
    expect(trigger.textContent).toContain("Unknown executor");
    expect(trigger.textContent).not.toContain("-");
  });

  it("keeps the remote collection notice and waiting state in Performance", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(
      <Harness initialTab="performance" initialSession="s1" frames={{}} collectExecution={false} />,
    );
    const panel = await screen.findByTestId("task-manager-performance");
    expect(within(panel).getByText(/Machine collection is off/)).toBeTruthy();
    expect(within(panel).getByText("Waiting for samples")).toBeTruthy();
  });

  it("searches and selects sessions from the toolbar picker without closing the dialog on Escape", async () => {
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    const frames = makeInitialState().system.resources;
    frames.s1.frame.totals = {
      ...frames.s1.frame.totals,
      cpu_cores: 1.5,
      memory_bytes: 4 * 1024 ** 3,
    };
    frames.s2.frame.totals = {
      ...frames.s2.frame.totals,
      cpu_cores: 0.5,
      memory_bytes: 2 * 1024 ** 3,
    };
    render(<Harness initialTab="processes" initialSession="s1" frames={frames} />);
    await screen.findByTestId(PROCESS_7);
    const trigger = screen.getByRole("combobox", { name: CHOOSE_SESSION_LABEL });
    expect(trigger.closest('[data-testid="task-manager-toolbar"]')).toBeTruthy();
    expect(trigger.textContent).toContain(STORAGE);
    expect(trigger.textContent).toContain("SSH build · Build");
    fireEvent.click(trigger);
    const content = await screen.findByTestId(PICKER_CONTENT);
    expect(within(content).getByPlaceholderText(SEARCH_SESSIONS)).toBeTruthy();
    expect(within(content).getAllByRole("option")).toHaveLength(2);
    expect(within(content).getByText("1.5 cores")).toBeTruthy();
    expect(within(content).getByText("4.0 GB")).toBeTruthy();
    expect(within(content).getByText("0.5 cores")).toBeTruthy();
    expect(within(content).getByText("2.0 GB")).toBeTruthy();
    expect(within(content).queryByText("-")).toBeNull();
    const input = within(content).getByPlaceholderText(SEARCH_SESSIONS);
    fireEvent.change(input, { target: { value: RUN_SUITE } });
    await waitFor(() => expect(within(content).queryByText(STORAGE)).toBeNull());
    expect(within(content).getByText(RUN_SUITE)).toBeTruthy();
    fireEvent.keyDown(input, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId(PICKER_CONTENT)).toBeNull());
    expect(screen.getByTestId("task-manager-dialog")).toBeTruthy();

    fireEvent.click(trigger);
    const reopened = await screen.findByTestId(PICKER_CONTENT);
    fireEvent.click(within(reopened).getByText(RUN_SUITE));
    await waitFor(() => expect(trigger.textContent).toContain(RUN_SUITE));
    expect(screen.queryByTestId(PICKER_CONTENT)).toBeNull();
  });

  it("hides the Output column when no process has output and shows process names with dimmed arguments", async () => {
    const processes: SessionResourceProcess[] = [
      {
        pid: 1,
        parent_pid: 0,
        birth: "1",
        name: "claude-agent-acp",
        command: "/usr/bin/claude-agent-acp --serve",
        overhead: true,
        cpu_cores: 0.1,
        memory_bytes: 1024,
      },
      {
        pid: 2,
        parent_pid: 1,
        birth: "2",
        name: "vitest",
        command: "vitest run --pool=forks",
        cpu_cores: 1.2,
        memory_bytes: 2 * 1024 ** 2,
      },
    ];
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(
      <Harness
        initialTab="processes"
        initialSession="s1"
        workloads={[]}
        frames={{ s1: frameEntryWithProcesses(processes) }}
      />,
    );
    const root = await screen.findByTestId("task-manager-process-1");
    expect(screen.queryByRole("columnheader", { name: "Output" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Open output" })).toBeNull();
    expect(root.querySelectorAll("td")).toHaveLength(5);
    expect(within(root).getByText("claude-agent-acp")).toBeTruthy();
    expect(within(root).getByText("agent")).toBeTruthy();
    const rootCommand = within(root).getByTestId("task-manager-process-command-1");
    expect(rootCommand.getAttribute("title")).toBe("/usr/bin/claude-agent-acp --serve");
    expect(within(rootCommand).getByText("--serve").className).toContain("text-muted-foreground");
    const child = screen.getByTestId("task-manager-process-2");
    expect(child.getAttribute("data-depth")).toBe("1");
    expect(within(child).getByText("vitest")).toBeTruthy();
    expect(within(child).getByText("run --pool=forks").className).toContain(
      "text-muted-foreground",
    );
    expect(within(child).getByTestId("task-manager-process-command-2").getAttribute("title")).toBe(
      "vitest run --pool=forks",
    );
  });

  it("shows the selected session footer with process count, capacity and Open task", async () => {
    const processes: SessionResourceProcess[] = Array.from({ length: 4 }, (_, index) => ({
      pid: 10 + index,
      parent_pid: 0,
      birth: String(index),
      name: `proc-${index}`,
      command: `proc-${index} --run`,
      cpu_cores: 0.5,
      memory_bytes: 1024 ** 2,
    }));
    const entry = frameEntryWithProcesses(processes);
    entry.frame.totals = {
      cpu_cores: 3.29,
      memory_bytes: 4.3 * 1024 ** 3,
      read_bytes_per_second: 0,
      write_bytes_per_second: 0,
    };
    entry.frame.cpu_capacity_cores = 8;
    entry.frame.memory_limit_bytes = 16 * 1024 ** 3;
    const onClose = vi.fn();
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(
      <Harness
        initialTab="processes"
        initialSession="s1"
        onClose={onClose}
        frames={{ s1: entry }}
      />,
    );
    await screen.findByTestId("task-manager-process-10");
    const footer = screen.getByTestId(SESSION_FOOTER);
    expect(footer.textContent).toContain("4 processes");
    expect(footer.textContent).toContain("3.29 of 8 cores");
    expect(footer.textContent).toContain("4.3 GB of 16 GB");
    fireEvent.click(within(footer).getByRole("button", { name: "Open task" }));
    expect(routerPush).toHaveBeenCalledWith("/t/t1?sessionId=s1");
    expect(onClose).toHaveBeenCalled();
  });

  it("omits the process count when no process list was requested", async () => {
    const entry = frameEntryWithProcesses([]);
    delete entry.frame.processes;
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(<Harness initialTab="performance" initialSession="s1" frames={{ s1: entry }} />);
    const footer = await screen.findByTestId(SESSION_FOOTER);
    expect(footer.textContent).toContain("of 4 cores");
    expect(footer.textContent).not.toContain("process");
  });

  it("stacks CPU, RAM and Disk readings in phone cards", async () => {
    responsive.isMobile = true;
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(<Harness />);
    expect(await screen.findByTestId(ROW_S1)).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: /Task/ })).toBeNull();
    expect(screen.getByTestId(CPU_S1).textContent).toBe("1.5 cores");
    const card = within(screen.getByTestId(ROW_S1));
    expect(card.getByText("CPU")).toBeTruthy();
    expect(card.getByText("RAM")).toBeTruthy();
    expect(card.getByText("Disk")).toBeTruthy();
  });

  it("orders processes by parent PID as a tree and formats cores", async () => {
    const processes: SessionResourceProcess[] = [
      {
        pid: 9,
        parent_pid: 8,
        birth: "3",
        name: "grandchild",
        command: "go test ./...",
        cpu_cores: 0.2,
        memory_bytes: 10,
      },
      {
        pid: 8,
        parent_pid: 7,
        birth: "2",
        name: "child",
        command: "sh -c make",
        cpu_cores: 0.5,
        memory_bytes: 20,
      },
      {
        pid: 3,
        parent_pid: 0,
        birth: "4",
        name: "other",
        command: "sleep 10",
        cpu_cores: 0.1,
        memory_bytes: 30,
      },
      {
        pid: 7,
        parent_pid: 0,
        birth: "1",
        name: "root",
        command: "make build",
        cpu_cores: 0.5,
        memory_bytes: 40,
      },
    ];
    mockClient.listResourceSessions.mockResolvedValue({ sessions: ROWS });
    render(
      <Harness
        initialTab="processes"
        initialSession="s1"
        frames={{ s1: frameEntryWithProcesses(processes) }}
      />,
    );
    expect(await screen.findByTestId(PROCESS_7)).toBeTruthy();
    const rows = screen.getAllByTestId(/^task-manager-process-\d+$/);
    expect(rows.map((row) => row.getAttribute("data-testid"))).toEqual([
      "task-manager-process-7",
      "task-manager-process-8",
      "task-manager-process-9",
      "task-manager-process-3",
    ]);
    expect(rows.map((row) => row.getAttribute("data-depth"))).toEqual(["0", "1", "2", "0"]);
    expect(screen.getByTestId("task-manager-process-8").textContent).toContain("0.5 cores");
    expect(orderProcessTree(processes).map(({ process, depth }) => [process.pid, depth])).toEqual([
      [7, 0],
      [8, 1],
      [9, 2],
      [3, 0],
    ]);
  });

  it("ranks a process by the usage of its whole subtree and survives parent cycles", () => {
    const row = (pid: number, parent_pid: number, cpu_cores: number) => ({
      pid,
      parent_pid,
      birth: String(pid),
      name: "p",
      cpu_cores,
    });
    const order = (rows: SessionResourceProcess[]) =>
      orderProcessTree(rows).map(({ process }) => process.pid);
    expect(order([row(1, 0, 0.2), row(2, 0, 0), row(3, 2, 0), row(4, 3, 1.4)])).toEqual([
      2, 3, 4, 1,
    ]);
    expect(order([row(5, 6, 0.1), row(6, 5, 0.1), row(7, 0, 0.5)])).toEqual([7, 5, 6]);
    // Equal subtree CPU: descendant memory decides between siblings, then PID.
    const siblings = [row(1, 0, 0), row(2, 1, 0.5), row(3, 1, 0.5), row(4, 1, 0.5)];
    const heavy = { ...row(5, 4, 0), memory_bytes: 10 };
    expect(order([...siblings.reverse(), heavy])).toEqual([1, 4, 5, 2, 3]);
  });

  it("recovers the authorized page once after denial and offers Retry", async () => {
    let reject: (() => void) | undefined;
    mockClient.onResourceDemandRejected.mockImplementation((listener: () => void) => {
      reject = listener;
      return () => {};
    });
    mockClient.listResourceSessions
      .mockResolvedValueOnce({ sessions: [ROWS[0]] })
      .mockResolvedValueOnce({ sessions: [ROWS[1]] })
      .mockResolvedValueOnce({ sessions: [ROWS[0]] });
    render(<Harness />);
    expect(await screen.findByText(STORAGE)).toBeTruthy();
    fireEvent.click(screen.getByRole("switch", { name: "Hide idle" }));

    act(() => reject?.());
    expect(await screen.findByText(RUN_SUITE)).toBeTruthy();
    expect(screen.queryByText(STORAGE)).toBeNull();

    act(() => reject?.());
    expect(await screen.findByText("Could not refresh tasks")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText(STORAGE)).toBeTruthy();
    expect(mockClient.listResourceSessions).toHaveBeenCalledTimes(3);
  });
});

it("clears stale or ambiguous output selections", () => {
  expect(resolveOutputWorkload([workload()], "w1")?.work_id).toBe("w1");
  expect(resolveOutputWorkload([workload(), workload({ run_id: "run-2" })], "w1")).toBeNull();
  expect(resolveOutputWorkload([workload({ state: "completed" })], "w1")).toBeNull();
  expect(resolveOutputWorkload([workload()], "other")).toBeNull();
});
