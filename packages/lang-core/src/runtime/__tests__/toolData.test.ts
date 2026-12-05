import { describe, expect, it, vi } from "vitest";
import { isElementNode, markToolData } from "../../parser/types";
import { createQueryManager, type ToolProvider } from "../queryManager";

const element = () => ({
  type: "element",
  typeName: "Button",
  props: { label: "x" },
  partial: false,
});

describe("tool data is never a component", () => {
  it("markToolData makes element-shaped objects fail isElementNode, at any depth", () => {
    const top = element();
    const nested = element();
    const data = { top, rows: [{ cell: nested }] };
    expect(isElementNode(top)).toBe(true);
    expect(markToolData(data)).toBe(data);
    expect(isElementNode(top)).toBe(false);
    expect(isElementNode(nested)).toBe(false);
    expect(data).toEqual({ top: element(), rows: [{ cell: element() }] });
    // program elements are unaffected
    expect(isElementNode(element())).toBe(true);
  });

  it("handles cycles", () => {
    const a: Record<string, unknown> = { type: "element" };
    a.self = a;
    expect(() => markToolData(a)).not.toThrow();
  });

  it("marks query and mutation results", async () => {
    const result = { item: element() };
    const callTool = vi.fn().mockResolvedValue(result);
    const qm = createQueryManager({ callTool } as ToolProvider);
    qm.evaluateQueries([
      { statementId: "q", toolName: "t", args: {}, defaults: null, deps: null, complete: true },
    ]);
    await vi.waitFor(() => expect(qm.getResult("q")).toBe(result));
    expect(isElementNode(result.item)).toBe(false);

    const mutationResult = { item: element() };
    callTool.mockResolvedValue(mutationResult);
    qm.registerMutations([{ statementId: "m", toolName: "t" }]);
    await qm.fireMutation("m", {});
    expect(qm.getMutationResult("m")?.data).toBe(mutationResult);
    expect(isElementNode(mutationResult.item)).toBe(false);
  });
});
