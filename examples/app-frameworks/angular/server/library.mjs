// angular-lang's entry point also loads Angular, whose packages are partially compiled: in plain
// Node (no Angular build) the JIT compiler has to be loaded first.
import "@angular/compiler";
import { createLibrary, defineComponent, generateSystemPrompt } from "@openuidev/angular-lang";
import { componentSpecs } from "../src/app/openui/component-specs.ts";
import { promptOptions } from "../src/app/openui/prompt-options.ts";

export { promptOptions };

// The same components as the Angular library (src/app/openui/library.ts), without their views:
// the server only generates the system prompt from them.
export const library = createLibrary({
  root: "Stack",
  components: componentSpecs.map((spec) => defineComponent({ ...spec, component: null })),
});

/** The full system prompt generated from the library (the model writes `root` first). */
export const systemPrompt = generateSystemPrompt({ library: library.toSpec(), promptOptions });
