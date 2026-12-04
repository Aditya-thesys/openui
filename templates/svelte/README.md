This is an [OpenUI](https://openui.com) Svelte project bootstrapped with [`openui-cli`](https://openui.com/docs/chat/quick-start).

A SvelteKit chat where the model answers with live Svelte components (cards, stat tiles, charts, tables and forms) that render while the response streams in.

## OpenUI: guide for coding agents

This project is built with [OpenUI](https://www.openui.com). Before changing it, read the maintained OpenUI skill for coding agents published at [thesysdev/skills](https://raw.githubusercontent.com/thesysdev/skills/refs/heads/main/skills/openui/SKILL.md).

## Setup

The CLI writes `.env` with `THESYS_API_KEY` for you. If you cloned the project elsewhere, copy `.env.example` to `.env` and run `pnpm generate:apiKey` to mint a key.

No OpenUI Cloud key? Leave `THESYS_API_KEY` empty and set `OPENAI_API_KEY` (and optionally `OPENAI_BASE_URL`) to use any OpenAI-compatible provider. `OPENUI_MODEL` overrides the model in both cases.

## Getting Started

```bash
pnpm install
pnpm dev
```

For an npm project, use `npm install` and `npm run dev` instead.

Open [http://localhost:5173](http://localhost:5173) (or the `PORT` you set).

## Where to edit

- `src/routes/api/chat/+server.ts`: the AI route. Picks the provider, builds the system prompt from the component library, streams the answer with the AI SDK.
- `src/lib/tools.ts`: tools the model can call (mocked weather, stock price and web search).
- `src/lib/openui/library.ts`: the component library and prompt options (preamble, rules, examples).
- `src/lib/openui/schemas.ts` and `src/lib/openui/components/`: each component's props and its Svelte renderer.
- `src/lib/chat/` and `src/routes/+page.svelte`: the chat UI.
- `src/lib/components/ui/`: [shadcn-svelte](https://shadcn-svelte.com) components. Add more with `npx shadcn-svelte@latest add <name>`.

## Add a component

1. Add its props schema to `src/lib/openui/schemas.ts`. The key order is the argument order in OpenUI Lang.
2. Create the renderer in `src/lib/openui/components/`, typed with `ComponentRenderProps<YourProps>`.
3. Register it in `src/lib/openui/library.ts` with `defineComponent({ name, props, description, component })` and add it to the children of the containers that may hold it.

The model sees the new component on the next request. See the [`@openuidev/svelte-lang` README](https://www.npmjs.com/package/@openuidev/svelte-lang) for the full API.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm build
```
