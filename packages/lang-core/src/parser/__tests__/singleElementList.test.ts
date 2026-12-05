import { describe, expect, it } from "vitest";
import { z } from "zod/v4";
import { createLibrary, defineComponent } from "../../library";
import { createParser } from "../parser";

const comp = (name: string, props: z.ZodObject) =>
  defineComponent({ name, props, description: name, component: null });
const Text = comp("Text", z.object({ text: z.string() }));
const Card = comp("Card", z.object({ title: z.string(), children: z.array(Text.ref) }));
const Stack = comp("Stack", z.object({ children: z.array(z.union([Card.ref, Text.ref])) }));
const library = createLibrary({ components: [Stack, Card, Text], root: "Stack" });
const parse = (program: string) => createParser(library.toJSONSchema(), "Stack").parse(program);

describe("a single element where a list is expected", () => {
  it("renders Stack(Card(...)) like Stack([Card(...)]) and reports the mismatch", () => {
    const single = parse('root = Stack(Card("Open tickets", [Text("T-1"), Text("T-2")]))');
    const list = parse('root = Stack([Card("Open tickets", [Text("T-1"), Text("T-2")])])');
    expect(single.root).not.toBeNull();
    expect(single.root?.props.children).toEqual(list.root?.props.children);
    expect(list.meta.errors).toEqual([]);
    expect(single.meta.errors).toEqual([
      expect.objectContaining({ code: "type-mismatch", component: "Stack", path: "/children" }),
    ]);
  });

  it("wraps a lone element one level down too", () => {
    const nested = parse('root = Stack([Card("Open tickets", Text("T-1"))])');
    const card = (nested.root?.props.children as { props: Record<string, unknown> }[])[0];
    expect(card.props.children).toEqual([expect.objectContaining({ typeName: "Text" })]);
    expect(nested.meta.errors).toEqual([
      expect.objectContaining({ code: "type-mismatch", component: "Card", path: "/children" }),
    ]);
  });
});
