This is an [OpenUI](https://openui.com) Vue project bootstrapped with [`openui-cli`](https://openui.com/docs/chat/quick-start): a Nuxt chat app where the assistant answers with live UI (KPI tiles, charts, tables, callouts and forms with validation), rendered by [`@openuidev/vue-lang`](https://www.npmjs.com/package/@openuidev/vue-lang) while the answer streams.

Built with [Nuxt 4](https://nuxt.com), the [AI SDK](https://ai-sdk.dev) (`@ai-sdk/vue` `Chat`), [shadcn-vue](https://www.shadcn-vue.com) on Tailwind CSS v4, and [Chart.js](https://www.chartjs.org).

## OpenUI: guide for coding agents

This project is built with [OpenUI](https://www.openui.com). Before changing it, read the maintained OpenUI skill for coding agents published at [thesysdev/skills](https://raw.githubusercontent.com/thesysdev/skills/refs/heads/main/skills/openui/SKILL.md).

## Setup

The CLI writes `.env` with `THESYS_API_KEY` for you. If you cloned the generated project elsewhere, run `pnpm generate:apiKey` to mint a key, or copy `.env.example` to `.env` and fill it in.

Without an OpenUI Cloud key, set `OPENAI_API_KEY` (and `OPENAI_BASE_URL` for any other OpenAI-compatible provider) instead. `OPENUI_MODEL` picks the model for either one.

## Getting Started

Install dependencies, then run the development server:

```bash
pnpm install
pnpm dev
```

For an npm project, use `npm install` and `npm run dev` instead.

Open [http://localhost:3000](http://localhost:3000) with your browser (the dev server uses `PORT` when it is set).

## Where to edit

- `server/api/chat.post.ts`: the chat route. It builds the system prompt from the component library and streams the answer with `streamText`; pick the provider and model here.
- `server/utils/tools.ts`: the tools the model can call (mock weather, stock price and web search). Replace them with your own.
- `shared/openui/library.ts`: the component library (names, props, descriptions) and the prompt options (preamble, rules, examples).
- `app/components/openui/`: the Vue view of each component. Register a new view in `app/lib/library.ts`.
- `app/app.vue` and `app/components/chat/`: the chat shell (messages, tool calls, composer, theme toggle).

To add a component, add its schema and `defineComponent` entry in `shared/openui/library.ts`, write its view in `app/components/openui/`, and pass the view in `app/lib/library.ts`. The prompt picks it up on the next request.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm build
```
