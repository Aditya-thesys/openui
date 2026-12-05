# OpenUI + Vue

A chat app where the assistant answers with live UI: KPI tiles, charts, tables, callouts and forms with validation, rendered by [`@openuidev/vue-lang`](../../../packages/vue-lang/) while the answer streams.

## Kit

- [Nuxt 4](https://nuxt.com) (client-rendered, with a Nitro API route)
- [AI SDK](https://ai-sdk.dev) 7: `streamText` on the server, the [`@ai-sdk/vue`](https://ai-sdk.dev/docs/getting-started/nuxt) `Chat` class in the browser
- [shadcn-vue](https://www.shadcn-vue.com) components (on [Reka UI](https://reka-ui.com)) with [Tailwind CSS v4](https://tailwindcss.com)
- [Chart.js](https://www.chartjs.org) for charts, themed from the shadcn `--chart-1..5` colors
- [marked](https://marked.js.org) + [DOMPurify](https://github.com/cure53/DOMPurify) for markdown in `TextContent`

## How it works

1. The chat route (`server/api/chat.post.ts`) generates the system prompt from the component library with `generateSystemPrompt`, then streams the model's answer with `streamText`.
2. The model writes OpenUI Lang: `root = Stack([...])` first, then the children, so the layout appears before the data.
3. `<Renderer.Root>` parses the stream on every chunk and renders the components in `app/components/openui/`; its `@action` handles the buttons.
4. Buttons run their action: `@ToAssistant(...)` sends a new user turn, with the form's values attached as context (`buildMessage`), so the model can answer with what was submitted.
5. Tool calls (`get_weather`, `get_stock_price`, `search_web`, all mocked) show as a quiet row above the answer; expand it for the input and output.

## Prerequisites

- Node.js 22.22+ or 24.15+ (what Nuxt 4.7 requires)
- pnpm (`npx pnpm@10 ...` works too)
- An OpenUI Cloud API key ([console.thesys.dev/keys](https://console.thesys.dev/keys)), or a key for any OpenAI-compatible API

## Run

Until `@openuidev/vue-lang` 1.3.0 is on npm, this example links the workspace packages, so build them first. From the repository root:

```bash
pnpm install --frozen-lockfile --filter @openuidev/vue-lang...
pnpm --filter @openuidev/vue-lang... run build
```

Then from this folder:

```bash
pnpm install --ignore-workspace
cp .env.example .env   # then add your key
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) (`PORT=4000 pnpm dev` serves on another port).

## Environment

| Variable          | Used for                                                                                   |
| :---------------- | :----------------------------------------------------------------------------------------- |
| `THESYS_API_KEY`  | OpenUI Cloud. When set, the route uses it (default model `google/gemini-3.6-flash-free`).  |
| `OPENAI_API_KEY`  | Any OpenAI-compatible API, used when `THESYS_API_KEY` is empty (default model `gpt-5.4-mini`). |
| `OPENAI_BASE_URL` | Optional base URL for that provider (defaults to OpenAI).                                  |
| `OPENUI_MODEL`    | Optional model id, for either provider.                                                    |

`pnpm generate:apiKey` creates an OpenUI Cloud key from the terminal.

## Project structure

```
app/
├── app.vue                      # The chat: Chat class, messages, actions, persistence, scrolling
├── assets/css/main.css          # Tailwind + shadcn theme (light/dark), chart colors, markdown styles
├── components/
│   ├── chat/                    # Header, rail, theme toggle, messages, tool calls, starters, composer
│   ├── openui/
│   │   ├── Card.vue             # The Vue view of each OpenUI component (Stack, Card, Chart, Form, ...)
│   │   ├── Card.schema.ts       # ...next to its props schema
│   │   ├── definitions.ts       # Each component's name, description and schema; prompt options
│   │   └── library.ts           # The library with its Vue views, used by <Renderer.Root>
│   └── ui/                      # shadcn-vue components
├── composables/useTheme.ts      # Light/dark theme
└── lib/
    ├── chat.ts                  # Action → user turn (buildMessage), user display text, localStorage
    └── markdown.ts              # marked + DOMPurify
server/
├── api/chat.post.ts             # Streaming chat route (provider by env)
└── utils/tools.ts               # Mock tools
```

A Nuxt server route cannot load `.vue` files, so `definitions.ts` holds what the prompt needs and imports no views: the chat route builds its prompt library from it with empty views, and `library.ts` builds the Renderer's library from it with the Vue views.

## Adding a component

1. Write its props schema in `app/components/openui/YourComponent.schema.ts` (positional arguments follow the key order of the schema).
2. Write the view next to it, `YourComponent.vue`: declare `defineProps<ComponentRenderProps<typeof YourComponentSchema>>()`, read `p.props`, and render children with `<RenderNode :value="p.props.children" />`. A form field reads its value with `useStateField(() => p.props.name)` and binds it with `v-model="field.value"`.
3. Add its name, description and schema to `definitions.ts`, and `defineComponent({ ...definitions.YourComponent, component: YourComponent })` to `library.ts`.

The system prompt picks it up on the next request. To add components to an existing library without editing it, use `library.extend({ components: { add: [YourComponent] } })`.

## Checks

```bash
pnpm verify   # typecheck + lint + build
```
