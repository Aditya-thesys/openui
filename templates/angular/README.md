This is an [OpenUI](https://openui.com) Angular project bootstrapped with [`openui-cli`](https://openui.com/docs/chat/quick-start).

An Angular chat where the model answers with live Angular components (cards, stat tiles, charts, tables and forms) that render while the response streams in. Built with [`@openuidev/angular-lang`](https://www.npmjs.com/package/@openuidev/angular-lang), the [AI SDK](https://ai-sdk.dev) (`@ai-sdk/angular`), [spartan/ui](https://spartan.ng) and [Chart.js](https://www.chartjs.org).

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

Open [http://localhost:4200](http://localhost:4200) (or the `PORT` you set). `pnpm dev` starts the chat API on a free local port and `ng serve`, which proxies `/api` to it. Only the API server reads your key.

For production, `pnpm build` then `pnpm start` serves the app and the API on `PORT` (default 4200).

## Where to edit

- `server/index.mjs`: the AI route (`POST /api/chat`). Picks the provider, streams the answer with the AI SDK.
- `server/tools.mjs`: tools the model can call (mocked weather, stock price and web search).
- `src/app/openui/schema.ts`: each component's props, its description and the prompt options (preamble, rules, examples). The server builds the system prompt from this file (`server/library.mjs`).
- `src/app/openui/components/` and `src/app/openui/library.ts`: each component's Angular view and the library that binds them.
- `src/app/app.ts` and `src/app/shell/`: the chat UI.
- `libs/ui/`: [spartan/ui](https://spartan.ng) helm components. Add more with `pnpm add -D @spartan-ng/cli` and `npx ng g @spartan-ng/cli:ui <name>`.

## Add a component

1. Add its props schema and description to `src/app/openui/schema.ts`. The key order is the argument order in OpenUI Lang. Add the schema to the children of the containers that may hold it.
2. Create the view in `src/app/openui/components/` with `readonly props = input.required<YourProps>()`.
3. Register it in `src/app/openui/library.ts` with `defineComponent({ name, ...definitions.YourComponent, component: YourView })`.

The model sees the new component on the next request. See the [`@openuidev/angular-lang` README](https://www.npmjs.com/package/@openuidev/angular-lang) for the full API.

## Checks

```bash
pnpm typecheck
pnpm lint
pnpm build
pnpm test
```
