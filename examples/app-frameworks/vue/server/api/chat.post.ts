import { createOpenAI } from "@ai-sdk/openai";
import { createLibrary, defineComponent, generateSystemPrompt } from "@openuidev/vue-lang";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  smoothStream,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import type { z } from "zod/v4";
import { definitions, promptOptions } from "../../app/components/openui/definitions";

// THESYS_API_KEY selects OpenUI Cloud; otherwise OPENAI_API_KEY (+ OPENAI_BASE_URL) for any
// OpenAI-compatible API. OPENUI_MODEL overrides the model.
function createProvider() {
  const thesysKey = process.env.THESYS_API_KEY;
  if (thesysKey) {
    const provider = createOpenAI({
      apiKey: thesysKey,
      baseURL: "https://api.thesys.dev/v1/embed",
      // OpenUI Cloud holds tokens back until the end when stream_options is set: drop it.
      fetch: (input, init) => {
        if (typeof init?.body === "string" && init.body.includes('"stream_options"')) {
          const body = JSON.parse(init.body) as { stream_options?: unknown };
          delete body.stream_options;
          init = { ...init, body: JSON.stringify(body) };
        }
        return globalThis.fetch(input, init);
      },
    });
    return provider.chat(process.env.OPENUI_MODEL || "google/gemini-3.6-flash-free");
  }
  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    const provider = createOpenAI({
      apiKey: openaiKey,
      baseURL: process.env.OPENAI_BASE_URL || undefined,
    });
    return provider.chat(process.env.OPENUI_MODEL || "gpt-5.4-mini");
  }
  return null;
}

// A server route cannot load .vue files: the prompt only needs names, props and descriptions.
const promptLibrary = createLibrary({
  root: "Stack",
  components: Object.values(definitions).map(
    (definition: { name: string; description: string; props: z.ZodObject }) =>
      defineComponent({ ...definition, component: () => null }),
  ),
});
const systemPrompt = generateSystemPrompt({ library: promptLibrary.toSpec(), promptOptions });

export default defineEventHandler(async (event) => {
  const model = createProvider();
  if (!model) {
    return new Response(
      "No model provider is configured. Set THESYS_API_KEY or OPENAI_API_KEY in .env, then restart the dev server.",
      { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }
  const { messages } = await readBody<{ messages: UIMessage[] }>(event);

  const result = streamText({
    model,
    instructions: systemPrompt,
    messages: await convertToModelMessages(messages),
    experimental_transform: smoothStream({ chunking: "line" }),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      // Show the real error (e.g. a rejected key) instead of a generic message.
      onError: (error) => (error instanceof Error ? error.message : String(error)),
    }),
    headers: { "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
});
