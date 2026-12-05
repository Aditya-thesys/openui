import { createOpenAI } from "@ai-sdk/openai";
import { createLibrary, defineComponent, generateSystemPrompt } from "@openuidev/vue-lang";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  smoothStream,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import type { z } from "zod/v4";
import { definitions, promptOptions } from "../../app/components/openui/definitions";
import { tools } from "../utils/tools";

/**
 * Provider by env: with THESYS_API_KEY, OpenUI Cloud; otherwise any OpenAI-compatible API with
 * OPENAI_API_KEY (and OPENAI_BASE_URL for a provider other than OpenAI). OPENUI_MODEL overrides
 * the model in both cases.
 */
function createProvider() {
  const thesysKey = process.env.THESYS_API_KEY;
  if (thesysKey) {
    const provider = createOpenAI({
      apiKey: thesysKey,
      baseURL: "https://api.thesys.dev/v1/embed",
      // The AI SDK always sends stream_options.include_usage; OpenUI Cloud then holds the tokens
      // back until the stream ends. Drop it so the deltas flush as they arrive.
      fetch: (input, init) => {
        if (typeof init?.body === "string") {
          try {
            const body = JSON.parse(init.body) as { stream_options?: unknown };
            if (body.stream_options) {
              delete body.stream_options;
              init = { ...init, body: JSON.stringify(body) };
            }
          } catch {
            // Not JSON: send the body unchanged.
          }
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

// The prompt needs each component's name, props and description, not its view: a Nuxt server
// route cannot load `.vue` files, so the views stay empty here (the browser's library has them).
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
    // Plain text, so the chat's error banner shows it as is.
    return new Response(
      "No model provider is configured. Set THESYS_API_KEY (OpenUI Cloud) or OPENAI_API_KEY (any OpenAI-compatible API) in .env, then restart the dev server.",
      { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }
  const { messages } = await readBody<{ messages: UIMessage[] }>(event);

  const result = streamText({
    model,
    instructions: systemPrompt,
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: isStepCount(5),
    experimental_transform: smoothStream({ chunking: "line" }),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      // Pass the real error (for example a rejected key) to the client instead of a generic text.
      onError: (error) => (error instanceof Error ? error.message : String(error)),
    }),
    headers: {
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
});
