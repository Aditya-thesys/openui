// A small Node server: POST /api/chat streams an AI SDK UI message stream; with --static it also
// serves the production build (pnpm start).
import { createOpenAI } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  isStepCount,
  pipeUIMessageStreamToResponse,
  smoothStream,
  streamText,
  toUIMessageStream,
} from "ai";
import { existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { systemPrompt } from "./library.mjs";
import { tools } from "./tools.mjs";

export class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/**
 * Pick the model from the environment: OpenUI Cloud when THESYS_API_KEY is set, otherwise any
 * OpenAI-compatible provider with OPENAI_API_KEY (and optional OPENAI_BASE_URL).
 * OPENUI_MODEL overrides the model in both cases. Returns null when no key is set.
 */
export function createModel(env = process.env, fetchImpl = fetch) {
  if (env.THESYS_API_KEY) {
    const provider = createOpenAI({
      apiKey: env.THESYS_API_KEY,
      baseURL: "https://api.thesys.dev/v1/embed",
      fetch: withoutStreamOptions(fetchImpl),
    });
    return provider.chat(env.OPENUI_MODEL || "google/gemini-3.6-flash-free");
  }
  if (env.OPENAI_API_KEY) {
    const provider = createOpenAI({
      apiKey: env.OPENAI_API_KEY,
      baseURL: env.OPENAI_BASE_URL || undefined,
      fetch: fetchImpl,
    });
    return provider.chat(env.OPENUI_MODEL || "gpt-5.4-mini");
  }
  return null;
}

/** OpenUI Cloud only flushes deltas without `stream_options`, so drop it from the request. */
function withoutStreamOptions(fetchImpl) {
  return (url, init) => {
    if (typeof init?.body === "string") {
      const body = JSON.parse(init.body);
      delete body.stream_options;
      init = { ...init, body: JSON.stringify(body) };
    }
    return fetchImpl(url, init);
  };
}

/** Accept only user and assistant UI messages from the browser; the server owns the system prompt. */
export function validateMessages(body) {
  const messages = body?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 100) {
    throw new RequestError("Send between 1 and 100 conversation messages.");
  }
  for (const message of messages) {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      !Array.isArray(message.parts)
    ) {
      throw new RequestError("Messages must be user or assistant messages with parts.");
    }
  }
  if (messages.at(-1).role !== "user") {
    throw new RequestError("The last message must be from the user.");
  }
  return messages;
}

function errorMessage(error) {
  if (error instanceof Error) return error.message;
  return typeof error === "string" ? error : "The model request failed.";
}

export function createHandler({ env = process.env, fetchImpl = fetch } = {}) {
  return async function handleChat(req, res) {
    const json = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(body));
    };
    if (req.method === "GET" && req.url === "/api/health") {
      return json(200, { configured: Boolean(env.THESYS_API_KEY || env.OPENAI_API_KEY) });
    }
    if (req.method !== "POST" || req.url !== "/api/chat") return json(404, { error: "Not found" });

    const controller = new AbortController();
    res.on("close", () => {
      if (!res.writableEnded) controller.abort();
    });
    try {
      if (!req.headers["content-type"]?.startsWith("application/json")) {
        throw new RequestError("Expected a JSON request.", 415);
      }
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 2_000_000) {
          throw new RequestError("The conversation is too large. Start a new chat.", 413);
        }
        chunks.push(chunk);
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        throw new RequestError("Invalid JSON request.");
      }
      const messages = validateMessages(body);
      const model = createModel(env, fetchImpl);
      if (!model) {
        throw new RequestError(
          "No model configured. Set THESYS_API_KEY (OpenUI Cloud) or OPENAI_API_KEY in .env, then restart the server.",
          500,
        );
      }

      const result = streamText({
        model,
        instructions: systemPrompt,
        messages: await convertToModelMessages(messages, { tools }),
        tools,
        stopWhen: isStepCount(5),
        experimental_transform: smoothStream({ chunking: "line" }),
        abortSignal: controller.signal,
        onError: ({ error }) => console.error("[chat]", errorMessage(error)),
      });
      await pipeUIMessageStreamToResponse({
        response: res,
        headers: { "Cache-Control": "no-cache, no-transform" },
        stream: toUIMessageStream({
          stream: result.stream,
          tools,
          onError: errorMessage,
        }),
      });
    } catch (error) {
      if (res.headersSent) return res.end();
      json(error instanceof RequestError ? error.status : 500, { error: errorMessage(error) });
    }
  };
}

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
};

/** Serves the Angular production build, falling back to index.html for client routes. */
function createStaticHandler(root) {
  return async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let file = resolve(join(root, path));
    if (!file.startsWith(root)) file = join(root, "index.html");
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) file = join(root, "index.html");
    res.writeHead(200, {
      "Content-Type": contentTypes[extname(file)] ?? "application/octet-stream",
    });
    res.end(await readFile(file));
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (existsSync(".env")) process.loadEnvFile(".env");
  const serveStatic = process.argv.includes("--static");
  const handleChat = createHandler();
  const dist = resolve("dist/openui-angular/browser");
  const handleStatic = serveStatic ? createStaticHandler(dist) : null;
  if (serveStatic && !existsSync(dist)) {
    console.error("No production build found. Run `pnpm build` first.");
    process.exit(1);
  }
  const port = Number(serveStatic ? process.env.PORT || 4200 : process.env.API_PORT || 4300);
  createServer((req, res) =>
    handleStatic && !req.url?.startsWith("/api/") ? handleStatic(req, res) : handleChat(req, res),
  ).listen(port, serveStatic ? undefined : "127.0.0.1", () => {
    const configured = process.env.THESYS_API_KEY
      ? "OpenUI Cloud"
      : process.env.OPENAI_API_KEY
        ? "OpenAI-compatible provider"
        : "no model key set";
    console.log(
      `${serveStatic ? "App: http://localhost" : "Chat API: http://127.0.0.1"}:${port} (${configured})`,
    );
  });
}
