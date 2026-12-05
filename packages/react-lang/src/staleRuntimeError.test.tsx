// @vitest-environment jsdom
import type { OpenUIError } from "@openuidev/lang-core";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { z } from "zod/v4";
import { createLibrary, defineComponent, defineFunction } from "./index";
import { Renderer } from "./Renderer";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const Text = defineComponent({
  name: "Text",
  props: z.object({ value: z.string() }),
  description: "Shows a value",
  component: ({ props }) => createElement("span", null, props.value),
});
const boom = defineFunction({
  name: "Boom",
  description: "Always fails",
  params: z.object({}),
  returns: z.string(),
  fn: () => {
    throw new Error("boom");
  },
});
const library = createLibrary({ root: "Text", components: [Text], functions: [boom] });

it.each([
  ["a program without root", "$x = 1"],
  ["an empty reply", ""],
])("drops the old program's runtime error when it is replaced by %s", (_, next) => {
  const reports: OpenUIError[][] = [];
  const onError = (errors: OpenUIError[]) => reports.push(errors);
  const root = createRoot(document.createElement("div"));
  act(() =>
    root.render(createElement(Renderer, { library, response: "root = Text(@Boom())", onError })),
  );
  expect(reports.at(-1)?.map((e) => e.code)).toContain("runtime-error");
  act(() => root.render(createElement(Renderer, { library, response: next, onError })));
  expect(reports.at(-1)?.map((e) => e.code)).not.toContain("runtime-error");
  act(() => root.unmount());
});
