# OpenUI + Svelte

A chat app where the model answers with live Svelte components (cards, stats, tables, charts, forms) that render while the response streams in. Built with SvelteKit, the [AI SDK](https://ai-sdk.dev) `Chat` class, [shadcn-svelte](https://shadcn-svelte.com) and [`@openuidev/svelte-lang`](../../../packages/svelte-lang/README.md).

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
├── routes/
│   ├── +page.svelte             # The chat page
│   └── api/chat/+server.ts      # Picks the provider and streams the answer
└── lib/
    ├── chat/                    # Messages, composer and the action handler
    ├── openui/
    │   ├── library.ts           # The component library and prompt options
    │   └── components/          # One .svelte file per component; each exports its own schema
    └── components/ui/           # shadcn-svelte components
```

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
