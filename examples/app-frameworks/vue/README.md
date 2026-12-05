# OpenUI + Vue

A chat app where the assistant answers with live UI (stats, charts, tables, callouts and forms), rendered by [`@openuidev/vue-lang`](../../../packages/vue-lang/) while the answer streams.

Built with [Nuxt 4](https://nuxt.com), the [AI SDK](https://ai-sdk.dev) (`streamText` on the server, the `@ai-sdk/vue` `Chat` class in the browser), [shadcn-vue](https://www.shadcn-vue.com) with Tailwind CSS v4, and [Chart.js](https://www.chartjs.org).

## How it works

1. `server/api/chat.post.ts` generates the system prompt from the component definitions and streams the model's answer.
2. The model writes OpenUI Lang; `<Renderer.Root>` in `AssistantMessage.vue` parses it on every chunk and renders the components in `app/components/openui/`.
3. Buttons run their action: `@ToAssistant(...)` sends a new user turn with the form values attached (`buildMessage` in `app/lib/chat.ts`); `@OpenUrl(...)` opens a tab.

## Run

Until `@openuidev/vue-lang` 1.3.0 is on npm, this example links the workspace packages, so build them first. From the repository root:

```bash
pnpm install --frozen-lockfile --filter @openuidev/vue-lang...
pnpm --filter @openuidev/vue-lang... run build
```

Then from this folder (Node.js 22.22+ or 24.15+):

```bash
pnpm install --ignore-workspace
cp .env.example .env   # then add your key
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). `pnpm verify` runs the typecheck, lint and build.

## Environment

| Variable          | Used for                                                                                       |
| :---------------- | :--------------------------------------------------------------------------------------------- |
| `THESYS_API_KEY`  | OpenUI Cloud ([console.thesys.dev/keys](https://console.thesys.dev/keys), or `pnpm generate:apiKey`). Default model `google/gemini-3.6-flash-free`. |
| `OPENAI_API_KEY`  | Any OpenAI-compatible API, used when `THESYS_API_KEY` is empty. Default model `gpt-5.4-mini`.  |
| `OPENAI_BASE_URL` | Optional base URL for that API (defaults to OpenAI).                                           |
| `OPENUI_MODEL`    | Optional model id, for either provider.                                                        |

## Project structure

```
app/
├── app.vue                    # The chat page: header, messages, error, composer, scrolling
├── components/
│   ├── chat/                  # AssistantMessage (the Renderer) and Composer
│   ├── openui/
│   │   ├── definitions.ts     # Each component's props schema, name and description; prompt options
│   │   ├── library.ts         # The Renderer's library: definitions + Vue views
│   │   └── *.vue              # One view per component
│   └── ui/                    # shadcn-vue components
└── lib/                       # Action handling, markdown
server/api/chat.post.ts        # Streaming chat route (provider by env)
```

`definitions.ts` imports no `.vue` files, because the server route builds the prompt from it.

## Adding a component

1. Add its props schema and a `definitions` entry (name, description, schema) in `definitions.ts`. Positional arguments follow the schema's key order.
2. Write the view, `app/components/openui/YourComponent.vue`: `defineProps<ComponentRenderProps<typeof YourComponentSchema>>()`, read `p.props`, and render children with `<RenderNode :value="p.props.children" />`. A form field binds `v-model` to `useStateField(() => p.props.name).value`.
3. Add `defineComponent({ ...definitions.YourComponent, component: YourComponent })` to `library.ts`, and the schema to a parent's children union (e.g. `StackSchema`).

The system prompt picks it up on the next request.
