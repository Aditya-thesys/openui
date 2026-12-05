// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { z } from "zod/v4";
import { createLibrary, defineComponent } from "../../library";
import { Renderer } from "../../Renderer";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const Text = defineComponent({
  name: "Text",
  description: "",
  props: z.object({ text: z.any() }),
  component: ({ props }) => <p>{String(props.text)}</p>,
});
const Stack = defineComponent({
  name: "Stack",
  description: "",
  props: z.object({ children: z.array(z.any()) }),
  component: ({ props, renderNode }) => <div>{renderNode(props.children)}</div>,
});
const library = createLibrary({ components: [Stack, Text], root: "Stack" });

function render(response: string, initialState?: Record<string, unknown>): string[] {
  const node = document.createElement("div");
  const root = createRoot(node);
  act(() => {
    root.render(
      <Renderer
        library={library}
        response={response}
        isStreaming={false}
        initialState={initialState}
      />,
    );
  });
  const texts = [...node.querySelectorAll("p")].map((p) => p.textContent ?? "");
  act(() => root.unmount());
  return texts;
}

it("keeps every field of a $state object that has a value key", () => {
  const texts = render(
    [
      `$sel = {value: "a", label: "Apple"}`,
      `$o = {value: 1, other: "keep", n: 2}`,
      `root = Stack([Text($sel.value), Text($sel.label), Text($o.other), Text($o.n)])`,
    ].join("\n"),
  );
  expect(texts).toEqual(["a", "Apple", "keep", "2"]);
});

it("still unwraps a restored { value, componentType } field entry", () => {
  const program = [`$name = ""`, `root = Stack([Text($name)])`].join("\n");
  expect(render(program, { $name: { value: "Ada", componentType: "Input" } })).toEqual(["Ada"]);
  expect(render(program, { $name: { value: "Ada" } })).toEqual(["Ada"]);
});
