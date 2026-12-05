import { beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryManager, type QueryNode, type ToolProvider } from "../queryManager";

function node(statementId: string, refreshInterval: number = 0): QueryNode {
  return {
    statementId,
    toolName: "get_data",
    args: {},
    defaults: {},
    deps: null,
    refreshInterval,
    complete: true,
  };
}

/** Flush pending microtasks so in-flight fetches settle, without advancing fake timers. */
async function flushMicrotasks() {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

describe("QueryManager refresh interval lifecycle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("fires the refresh timer periodically on a steady mount", async () => {
    const callTool = vi.fn().mockResolvedValue({ ok: true });
    const qm = createQueryManager({ callTool } as ToolProvider);

    qm.evaluateQueries([node("q1", 5)]);
    await flushMicrotasks();
    const afterMount = callTool.mock.calls.length;

    await vi.advanceTimersByTimeAsync(5_000);
    await flushMicrotasks();
    expect(callTool.mock.calls.length).toBeGreaterThan(afterMount);

    const afterFirstTick = callTool.mock.calls.length;
    await vi.advanceTimersByTimeAsync(5_000);
    await flushMicrotasks();
    expect(callTool.mock.calls.length).toBeGreaterThan(afterFirstTick);
  });

  it("re-creates the refresh timer after dispose() + re-evaluate (StrictMode re-attach)", async () => {
    const callTool = vi.fn().mockResolvedValue({ ok: true });
    const qm = createQueryManager({ callTool } as ToolProvider);

    // Mount 1
    qm.evaluateQueries([node("q1", 5)]);
    await flushMicrotasks();

    // StrictMode cleanup
    qm.dispose();

    // StrictMode re-attach
    qm.activate();
    qm.evaluateQueries([node("q1", 5)]);
    await flushMicrotasks();

    const before = callTool.mock.calls.length;

    // Advance one interval. Before the fix this was a no-op because the
    // guard `newInterval !== q.refreshInterval` stayed false after dispose
    // (which cleared the timer but left refreshInterval at 5), so no new
    // timer was ever set up. After the fix, the timer ticks again.
    await vi.advanceTimersByTimeAsync(5_000);
    await flushMicrotasks();

    expect(callTool.mock.calls.length).toBeGreaterThan(before);
  });

  it("clears the timer when the interval is removed", async () => {
    const callTool = vi.fn().mockResolvedValue({ ok: true });
    const qm = createQueryManager({ callTool } as ToolProvider);

    qm.evaluateQueries([node("q1", 5)]);
    await flushMicrotasks();

    // Drop the refresh interval
    qm.evaluateQueries([node("q1", 0)]);
    await flushMicrotasks();

    const before = callTool.mock.calls.length;
    await vi.advanceTimersByTimeAsync(30_000);
    await flushMicrotasks();
    expect(callTool.mock.calls.length).toBe(before);
  });
});

describe("QueryManager refresh interval bounds", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  async function callsIn(refreshInterval: number, ms: number) {
    const callTool = vi.fn().mockResolvedValue({ ok: true });
    const qm = createQueryManager({ callTool } as ToolProvider);
    qm.evaluateQueries([node("q1", refreshInterval)]);
    await flushMicrotasks();
    const afterMount = callTool.mock.calls.length;
    await vi.advanceTimersByTimeAsync(ms);
    await flushMicrotasks();
    const calls = callTool.mock.calls.length - afterMount;
    const errors = qm.getSnapshot().__openui_errors;
    qm.dispose();
    return { calls, errors };
  }

  it("raises an interval below 1 s to 1 s", async () => {
    expect((await callsIn(0.001, 999)).calls).toBe(0);
    expect((await callsIn(0.001, 5_000)).calls).toBe(5);
  });

  it("caps a huge interval at 2147483 s instead of firing every few ms", async () => {
    for (const seconds of [2_147_484, 1e12, 1e19, Infinity]) {
      const { calls, errors } = await callsIn(seconds, 60_000);
      expect(calls).toBe(0);
      expect(errors).toEqual([]);
    }
  });

  it("does not poll on NaN or a negative interval and reports a runtime error", async () => {
    for (const seconds of [NaN, -5]) {
      const { calls, errors } = await callsIn(seconds, 60_000);
      expect(calls).toBe(0);
      expect(errors).toEqual([
        expect.objectContaining({
          source: "runtime",
          code: "runtime-error",
          statementId: "q1",
          component: "Query",
        }),
      ]);
    }
  });

  it("clears the interval error when the interval becomes valid", async () => {
    const callTool = vi.fn().mockResolvedValue({ ok: true });
    const qm = createQueryManager({ callTool } as ToolProvider);
    qm.evaluateQueries([node("q1", -1)]);
    expect(qm.getSnapshot().__openui_errors).toHaveLength(1);
    qm.evaluateQueries([node("q1", 5)]);
    expect(qm.getSnapshot().__openui_errors).toEqual([]);
  });
});
