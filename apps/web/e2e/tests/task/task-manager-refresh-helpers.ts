import type { Page } from "@playwright/test";
import type { SessionResourceProcess } from "../../../lib/types/session-resources";

export type TaskManagerSessionFixture = {
  sessionId: string;
  taskId: string;
  taskTitle: string;
  executionId: string;
  executorType?: string;
};

export type TaskManagerReadingFixture = {
  session: TaskManagerSessionFixture;
  cpuCores: number;
  processes?: SessionResourceProcess[];
};

export async function installTaskManagerSessionFixtures(
  page: Page,
  sessions: TaskManagerSessionFixture[],
) {
  const sessionIds = new Set(sessions.map((session) => session.sessionId));
  await page.routeWebSocket(/\/ws(?:\?.*)?$/, (socket) => {
    const server = socket.connectToServer();
    server.onMessage((data) => {
      if (typeof data !== "string") {
        socket.send(data);
        return;
      }
      const outgoing: string[] = [];
      for (const part of data.split("\n")) {
        if (!part.trim()) continue;
        let message: {
          type?: string;
          action?: string;
          payload?: unknown;
          [key: string]: unknown;
        };
        try {
          message = JSON.parse(part) as typeof message;
        } catch {
          outgoing.push(part);
          continue;
        }
        if (message.action === "system.resources.list" && message.type === "response") {
          outgoing.push(
            JSON.stringify({
              ...message,
              payload: {
                sessions: sessions.map((session) => ({
                  session_id: session.sessionId,
                  task_id: session.taskId,
                  task_title: session.taskTitle,
                  session_name: session.taskTitle,
                  executor_type: session.executorType ?? "local",
                  executor_label: session.executorType === "ssh" ? "SSH build" : "Local",
                  execution_id: session.executionId,
                })),
              },
            }),
          );
          continue;
        }
        const payload = message.payload as { session_id?: string } | undefined;
        if (
          message.action === "system.resources.updated" &&
          sessionIds.has(payload?.session_id ?? "")
        )
          continue;
        outgoing.push(part);
      }
      if (outgoing.length > 0) socket.send(outgoing.join("\n"));
    });
  });
}

export async function publishTaskManagerReadings(
  page: Page,
  readings: TaskManagerReadingFixture[],
) {
  await page.evaluate((fixtures) => {
    const store = (
      window as Window & {
        __KANDEV_E2E_STORE__?: {
          setState: (
            updater: (state: { system: { resources: Record<string, unknown> } }) => void,
          ) => void;
        };
      }
    ).__KANDEV_E2E_STORE__;
    if (!store) throw new Error("E2E store bridge is unavailable");
    store.setState((state) => {
      const resources = { ...state.system.resources };
      for (const { session, cpuCores, processes } of fixtures) {
        resources[session.sessionId] = {
          receivedAt: Date.now(),
          frame: {
            generation: 1,
            session_id: session.sessionId,
            task_id: session.taskId,
            execution_id: session.executionId,
            observed_at: new Date().toISOString(),
            interval_seconds: 5,
            available: true,
            cpu_capacity_cores: 4,
            memory_limit_bytes: 8 * 1024 ** 3,
            totals: {
              cpu_cores: cpuCores,
              memory_bytes: 1_000,
              read_bytes_per_second: 0,
              write_bytes_per_second: 0,
            },
            workload: { cpu_cores: cpuCores, memory_bytes: 1_000 },
            processes: processes ?? [],
          },
        };
      }
      state.system.resources = resources;
    });
  }, readings);
}
