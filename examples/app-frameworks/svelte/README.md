# OpenUI + Svelte

A chat app where the model answers with live Svelte components: cards, stat tiles, charts, tables and forms that render while the response streams in. Built with [`@openuidev/svelte-lang`](../../../packages/svelte-lang/). The chat has the same look as the React example (rail and panel, pill composer, starter chips), themed through the shadcn variables.

## Kit

- [SvelteKit](https://svelte.dev/docs/kit) for the app and the `/api/chat` endpoint
- [AI SDK](https://ai-sdk.dev) (`ai`, [`@ai-sdk/svelte`](https://ai-sdk.dev/docs/getting-started/svelte) `Chat`) for chat state, streaming and tools
- [shadcn-svelte](https://shadcn-svelte.com) components (copied into `src/lib/components/ui`) on [Tailwind CSS v4](https://tailwindcss.com), with charts by [LayerChart](https://layerchart.com)
- [`@openuidev/svelte-lang`](../../../packages/svelte-lang/README.md) to define the component library, generate the system prompt and render OpenUI Lang

## How it works

1. The user sends a message, or clicks a starter.
2. `src/routes/api/chat/+server.ts` streams the answer with the AI SDK. The system prompt comes from `library.prompt()`, so the model knows every component and its arguments.
3. The model writes OpenUI Lang, `root = Stack(...)` first, then the children.
4. `<Renderer>` from `@openuidev/svelte-lang` parses the stream and renders the components as each line arrives.
5. Buttons send follow-up turns. A form's primary button validates the fields first, then sends the form values with the message.
6. Tool calls (weather, stock prices, web search, all mocked) show as rows with their input and output.

## Prerequisites

- Node.js 20+
- pnpm 10
- An OpenUI Cloud API key ([console.thesys.dev/keys](https://console.thesys.dev/keys)), or a key for any OpenAI-compatible provider

## Run

Until `@openuidev/svelte-lang` 1.3.0 is published on npm, this example links the packages in this repo. Build them once from the repo root:

```bash
pnpm install --frozen-lockfile --filter @openuidev/svelte-lang...
pnpm --filter @openuidev/svelte-lang... run build
```

Then, from this example directory:

```bash
pnpm install --ignore-workspace
cp .env.example .env   # then add your key
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173). The dev server uses `PORT` when it is set.

## Environment

| Variable          | Description                                                                                       |
| :---------------- | :------------------------------------------------------------------------------------------------ |
| `THESYS_API_KEY`  | OpenUI Cloud key. When set, the app uses OpenUI Cloud (default model `google/gemini-3.6-flash-free`). |
| `OPENAI_API_KEY`  | Used when `THESYS_API_KEY` is empty: any OpenAI-compatible provider (default model `gpt-5.4-mini`). |
| `OPENAI_BASE_URL` | Optional base URL for that provider, e.g. a local or self-hosted server.                          |
| `OPENUI_MODEL`    | Optional: override the model.                                                                     |

`pnpm generate:apiKey` creates an OpenUI Cloud key from the terminal.

## Project structure

```
src/
├── app.css                      # Tailwind + shadcn-svelte theme (light and dark)
├── app.html                     # Applies the saved theme before first paint
├── routes/
│   ├── +page.svelte             # Chat: AI SDK Chat, rail + panel layout, messages, actions, errors
│   ├── +layout.svelte           # Global styles, follows the OS theme
│   └── api/chat/+server.ts      # Streams the model's answer with tools
└── lib/
    ├── openui/
    │   ├── library.ts           # The component library and prompt options
    │   ├── rules.ts             # Validation rules shared by the form fields
    │   └── components/          # One .svelte file per component; each exports its own schema
    ├── chat/                    # Chat UI: new chat, starter chips, messages, tool calls, composer
    ├── components/ui/           # shadcn-svelte components
    └── tools.ts                 # Mock tools: get_weather, get_stock_price, search_web
```

## Components

| Component                                          | Use                                     |
| :------------------------------------------------- | :-------------------------------------- |
| `Stack(children, gap?)`                            | Root, vertical layout                   |
| `Row(children)`                                    | Stat tiles, Buttons or Cards side by side |
| `Card(title, children, description?)`              | Group related content                   |
| `TextContent(text)`                                | Markdown text                           |
| `Callout(variant, title, description?)`            | Info, success, warning or error message |
| `Stat(label, value, change?, trend?)`              | KPI tile                                |
| `Table(columns, rows, caption?)`                   | Data table                              |
| `Chart(type, labels, series, title?)`              | bar, line, area or pie chart            |
| `Form(name, fields, buttons)`                      | Form with validation                    |
| `Input`, `Select`, `Textarea`                      | Form fields with `rules`                |
| `Button(label, action?, variant?)`                 | Runs an action, e.g. `@ToAssistant("...")` |

## Add a component

1. Create `src/lib/openui/components/YourComponent.svelte`. Export its props schema from `<script module>`; the key order is the argument order in OpenUI Lang:

   ```svelte
   <script module lang="ts">
     import { z } from "zod/v4";
     export const schema = z.object({ title: z.string(), children: z.array(z.unknown()) });
   </script>

   <script lang="ts">
     import type { ComponentRenderProps } from "@openuidev/svelte-lang";
     let { props, renderNode }: ComponentRenderProps<typeof schema> = $props();
   </script>

   <section><h3>{props.title}</h3>{@render renderNode(props.children)}</section>
   ```

   Read the streaming state and fire actions through `const ui = getOpenUIContext()` (`ui.isStreaming`, `ui.triggerAction(label, ui.formName, props.action)`). A field keeps its value with `createStateField(() => props.name)` and binds it with `bind:value={field.value}`.
2. Register it in `src/lib/openui/library.ts`: `import YourComponent, { schema as YourComponentSchema } from "./components/YourComponent.svelte"` and `defineComponent({ name, props: YourComponentSchema, description, component: YourComponent })`. Add its schema to the children of the containers that may hold it (Stack, Card, Row).

The system prompt is generated from the library (`library.prompt(promptOptions)`), so the model sees the new component on the next request. To build on a library instead of editing it, use `library.extend({ components: { add: [MyComponent] } })`.

See the [`@openuidev/svelte-lang` README](../../../packages/svelte-lang/README.md) for the full API.

## Verify

```bash
pnpm verify   # typecheck, lint and build
```
