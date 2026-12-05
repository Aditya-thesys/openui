// POST /api/chat streams the answer; with --static it also serves the production build.
// Plain Node needs Angular's JIT compiler before @openuidev/angular-lang loads.
import "@angular/compiler";
import { createOpenAI } from "@ai-sdk/openai";
import { createLibrary, defineComponent, generateSystemPrompt } from "@openuidev/angular-lang";
import {
  convertToModelMessages,
  pipeUIMessageStreamToResponse,
  smoothStream,
  streamText,
  toUIMessageStream,
} from "ai";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { componentSpecs } from "../src/app/openui/component-specs.ts";
import { promptOptions } from "../src/app/openui/prompt-options.ts";

if (existsSync(".env")) process.loadEnvFile(".env");

// The server only needs the component specs (no views) to generate the prompt.
const library = createLibrary({
  root: "Stack",
  components: componentSpecs.map((spec) => defineComponent({ ...spec, component: null })),
});
const systemPrompt = generateSystemPrompt({ library: library.toSpec(), promptOptions });

function createModel() {
  const env = process.env;
  if (env.THESYS_API_KEY) {
    const provider = createOpenAI({
      apiKey: env.THESYS_API_KEY,
      baseURL: "https://api.thesys.dev/v1/embed",
      // OpenUI Cloud only flushes deltas without `stream_options`.
      fetch: (url, init) => {
        const body = JSON.parse(init.body);
        delete body.stream_options;
        return fetch(url, { ...init, body: JSON.stringify(body) });
      },
    });
    return provider.chat(env.OPENUI_MODEL || "google/gemini-3.6-flash-free");
  }
  if (env.OPENAI_API_KEY) {
    const provider = createOpenAI({
      apiKey: env.OPENAI_API_KEY,
      baseURL: env.OPENAI_BASE_URL || undefined,
    });
    return provider.chat(env.OPENUI_MODEL || "gpt-5.4-mini");
  }
  return null;
}

const errorMessage = (error) => (error instanceof Error ? error.message : String(error));

async function handleChat(req, res) {
  const model = createModel();
  if (!model) {
    res.writeHead(500, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: "Set THESYS_API_KEY or OPENAI_API_KEY in .env." }));
  }
  let body = "";
  for await (const chunk of req) body += chunk;
  const { messages } = JSON.parse(body);
  // Stop the model when the browser stops reading (the Stop button).
  const abort = new AbortController();
  res.on("close", () => abort.abort());

  const result = streamText({
    model,
    instructions: systemPrompt,
    messages: await convertToModelMessages(messages),
    experimental_transform: smoothStream({ chunking: "line" }),
    abortSignal: abort.signal,
    onError: ({ error }) => console.error("[chat]", errorMessage(error)),
  });
  await pipeUIMessageStreamToResponse({
    response: res,
    stream: toUIMessageStream({ stream: result.stream, onError: errorMessage }),
  });
}

const dist = resolve("dist/openui-angular/browser");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

async function handleStatic(req, res) {
  const path = new URL(req.url, "http://localhost").pathname;
  let file = join(dist, path);
  if (!file.startsWith(dist) || !existsSync(file) || !extname(file))
    file = join(dist, "index.html");
  res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
  res.end(await readFile(file));
}

const serveStatic = process.argv.includes("--static");
const port = Number(serveStatic ? process.env.PORT || 4200 : process.env.API_PORT || 4300);

createServer((req, res) => {
  const handle =
    req.method === "POST" && req.url === "/api/chat"
      ? handleChat
      : serveStatic
        ? handleStatic
        : null;
  if (!handle) {
    res.writeHead(404);
    return res.end();
  }
  handle(req, res).catch((error) => {
    console.error(error);
    if (res.headersSent) return res.end();
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: errorMessage(error) }));
  });
}).listen(port, "127.0.0.1", () => console.log(`Listening on http://127.0.0.1:${port}`));
