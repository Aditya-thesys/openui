// The same component definitions as the Angular library (src/app/openui/schema.ts), bound to no
// renderer: the server only needs them to generate the system prompt.
import { createLibrary, defineComponent, generateSystemPrompt } from "@openuidev/lang-core";
import { definitions, promptOptions } from "../src/app/openui/schema.ts";

export { promptOptions };

export const library = createLibrary({
  root: "Stack",
  components: Object.entries(definitions).map(([name, { props, description }]) =>
    defineComponent({ name, props, description, component: null }),
  ),
});

/** The full system prompt generated from the library (the model writes `root` first). */
export const systemPrompt = generateSystemPrompt({ library: library.toSpec(), promptOptions });
