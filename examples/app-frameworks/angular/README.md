# OpenUI + Angular

A chat app where the model answers with live Angular components: cards, stat tiles, charts, tables and forms that render while the response streams in. Built with [`@openuidev/angular-lang`](../../../packages/angular-lang/).

## Kit

- [Angular](https://angular.dev) 22 (standalone components, signals, zoneless)
- [AI SDK](https://ai-sdk.dev) (`ai`, [`@ai-sdk/angular`](https://ai-sdk.dev/docs/getting-started/angular) `Chat`) for chat state, streaming and tools, served by a small Node server
- [spartan/ui](https://spartan.ng) components (helm copied into `libs/ui` with the spartan CLI, on [`@spartan-ng/brain`](https://www.npmjs.com/package/@spartan-ng/brain)) on [Tailwind CSS v4](https://tailwindcss.com), with charts by [Chart.js](https://www.chartjs.org) themed from the same CSS variables
- [`@openuidev/angular-lang`](../../../packages/angular-lang/README.md) to define the component library and render OpenUI Lang; [`@openuidev/lang-core`](../../../packages/lang-core/) generates the system prompt on the server

## How it works

1. The user sends a message, or clicks a starter.
2. `server/index.mjs` streams the answer with the AI SDK (`streamText`, UI message stream). The system prompt is generated from the component library, so the model knows every component and its arguments.
3. The model writes OpenUI Lang, `root = Stack(...)` first, then the children.
4. `<openui-renderer>` from `@openuidev/angular-lang` parses the stream and renders the components as each line arrives.
5. Buttons send follow-up turns. A form's primary button validates the fields first, then sends the form values with the message.
6. Tool calls (weather, stock prices, web search, all mocked) show as rows with their input and output.

`pnpm dev` starts the API server on a free local port and `ng serve` on `PORT` (default 4200), which proxies `/api` to it. Only the server reads your key.

## Prerequisites

- Node.js 22.22.3+, 24.15.0+ or 26
- pnpm 10
- An OpenUI Cloud API key ([console.thesys.dev/keys](https://console.thesys.dev/keys)), or a key for any OpenAI-compatible provider

## Run

Until `@openuidev/angular-lang` 1.3.0 is published on npm, this example links the packages in this repo. Build them once from the repo root:

```bash
pnpm install --frozen-lockfile --filter @openuidev/angular-lang...
pnpm --filter @openuidev/angular-lang... run build
```

Then, from this example directory:

```bash
pnpm install --ignore-workspace
cp .env.example .env   # then add your key
pnpm dev
```

Open [http://localhost:4200](http://localhost:4200). The dev server uses `PORT` when it is set.

For a production build, run `pnpm build`, then `pnpm start` serves the app and the API on `PORT` (default 4200).

## Environment

| Variable          | Description                                                                                           |
| :---------------- | :---------------------------------------------------------------------------------------------------- |
| `THESYS_API_KEY`  | OpenUI Cloud key. When set, the app uses OpenUI Cloud (default model `google/gemini-3.6-flash-free`). |
| `OPENAI_API_KEY`  | Used when `THESYS_API_KEY` is empty: any OpenAI-compatible provider (default model `gpt-5.4-mini`).   |
| `OPENAI_BASE_URL` | Optional base URL for that provider, e.g. a local or self-hosted server.                              |
| `OPENUI_MODEL`    | Optional: override the model.                                                                         |

`pnpm generate:apiKey` creates an OpenUI Cloud key from the terminal.

## Project structure

```
server/
├── index.mjs                    # POST /api/chat: AI SDK stream with tools; pnpm start serves dist too
├── library.mjs                  # Builds the system prompt from src/app/openui/schema.ts
├── tools.mjs                    # Mock tools: get_weather, get_stock_price, search_web
└── *.test.mjs                   # Server and action tests (node --test)
src/
├── index.html                   # Applies the saved theme before first paint
├── styles.css                   # Tailwind + spartan/ui theme (light and dark)
└── app/
    ├── app.ts                   # Chat: AI SDK Chat, messages, actions, errors
    ├── openui/
    │   ├── schema.ts            # Zod props, descriptions and prompt options (shared with the server)
    │   ├── library.ts           # Binds each schema to its Angular view
    │   └── components/          # Angular views: Stack, Row, Card, Chart, Form, ...
    └── shell/                   # Chat UI: header, welcome, messages, tool calls, composer, theme
libs/ui/                         # spartan/ui helm components (imported as @spartan-ng/helm/*)
```

## Components

| Component                               | Use                                        |
| :-------------------------------------- | :----------------------------------------- |
| `Stack(children, gap?)`                 | Root, vertical layout                      |
| `Row(children)`                         | Stat tiles, Buttons or Cards side by side  |
| `Card(title, children, description?)`   | Group related content                      |
| `TextContent(text)`                     | Markdown text                              |
| `Callout(variant, title, description?)` | Info, success, warning or error message    |
| `Stat(label, value, change?, trend?)`   | KPI tile                                   |
| `Table(columns, rows, caption?)`        | Data table                                 |
| `Chart(type, labels, series, title?)`   | bar, line, area or pie chart               |
| `Form(name, fields, buttons)`           | Form with validation                       |
| `Input`, `Select`, `Textarea`           | Form fields with `rules`                   |
| `Button(label, action?, variant?)`      | Runs an action, e.g. `@ToAssistant("...")` |

## Add a component

1. Add its props schema and description to `src/app/openui/schema.ts`. The key order is the argument order in OpenUI Lang. Add the schema to the children of the containers that may hold it.
2. Create the view in `src/app/openui/components/` with a signal input `readonly props = input.required<YourProps>()`. Render children with `<openui-render-node [value]="props().children" />`; read and write form values with `injectStateField()`.
3. Register it in `src/app/openui/library.ts` with `defineComponent({ name, ...definitions.YourComponent, component: YourView })`. The compiler checks that the view's props accept the schema.

The server builds the system prompt from the same `schema.ts`, so the model sees the new component on the next request. To build on a library instead of editing it, use `library.extend({ components: { add: [MyComponent] } })`.

To add more spartan/ui components, run the spartan CLI (`npx ng g @spartan-ng/cli:ui <name>` after `pnpm add -D @spartan-ng/cli`); it copies them into `libs/ui` and adds the import path to `tsconfig.json`.

See the [`@openuidev/angular-lang` README](../../../packages/angular-lang/README.md) for the full API.

## Verify

```bash
pnpm verify   # typecheck, lint, build and the server tests
```

The tests need no key and make no model calls.
