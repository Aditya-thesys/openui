# CLI templates

Starter apps for `openui create`. `templates.json` is the catalog file.

| Templates                            |
| ------------------------------------ |
| `openui-cloud` (interactive default) |
| `openui-self-hosted`                 |
| `svelte`                             |
| `vue`                                |
| `angular`                            |

`openui create --template <key>` picks a template; without it the CLI uses `openui-cloud`.

The Next.js templates (`openui-cloud`, `openui-self-hosted`) have base directories that are complete LangGraph apps using Chat Completions.
The CLI copies them directly for the default backend; other frameworks use overlays.
Vercel AI SDK and Vercel Eve remain available through `--backend-framework`.

Both Next.js templates and their overlays render answers with `@openuidev/intelligent-ui-library`
(root `Col`) and share its generated spec and prompt options. `@openuidev/react-ui`
provides the chat window; the answer theme follows the chat's light/dark mode.

The `svelte`, `vue` and `angular` templates are single apps with no overlays: an
AI SDK route answers through OpenUI Cloud (or any OpenAI-compatible provider with `OPENAI_API_KEY`) and the chat renders answers with that
framework's OpenUI renderer (`@openuidev/svelte-lang`, `@openuidev/vue-lang`,
`@openuidev/angular-lang`) and a component library built on the framework's shadcn
port. Their first catalog overlay, `vercel-ai-sdk`, names the base app itself. They
mirror the examples in `examples/app-frameworks/`.
