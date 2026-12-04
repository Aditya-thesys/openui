import { env } from "$env/dynamic/private";
import { library, promptOptions } from "$lib/openui/library";
import { tools } from "$lib/tools";
import { createOpenAI } from "@ai-sdk/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  smoothStream,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import type { RequestHandler } from "./$types";

/**
 * OpenUI Cloud when THESYS_API_KEY is set; otherwise any OpenAI-compatible provider
 * (OPENAI_API_KEY, optional OPENAI_BASE_URL). OPENUI_MODEL overrides the model in both cases.
 */
function getModel() {
  if (env.THESYS_API_KEY) {
    const thesys = createOpenAI({
      apiKey: env.THESYS_API_KEY,
      baseURL: "https://api.thesys.dev/v1/embed",
      // AI SDK always sends stream_options.include_usage; Cloud Completions
      // then withholds tokens until the stream ends. Drop it so deltas flush.
      fetch: (input, init) => {
        if (typeof init?.body === "string") {
          try {
            const body = JSON.parse(init.body) as { stream_options?: unknown };
            if (body.stream_options) {
              delete body.stream_options;
              init = { ...init, body: JSON.stringify(body) };
            }
          } catch {
            /* leave the body unchanged */
          }
        }
        return globalThis.fetch(input, init);
      },
    });
    return thesys.chat(env.OPENUI_MODEL || "google/gemini-3.6-flash-free");
  }
  if (env.OPENAI_API_KEY) {
    const openai = createOpenAI({
      apiKey: env.OPENAI_API_KEY,
      baseURL: env.OPENAI_BASE_URL || undefined,
    });
    return openai.chat(env.OPENUI_MODEL || "gpt-5.4-mini");
  }
  return null;
}

// The full prompt generated from the component library: syntax, every component's signature,
// and the examples. It asks for `root = Stack(...)` first, so the UI shell streams in first.
const systemPrompt = generateSystemPrompt({
  library: library.toSpec(),
  promptOptions,
});

export const POST: RequestHandler = async ({ request }) => {
  const model = getModel();
  if (!model) {
    return new Response(
      "No API key found. Set THESYS_API_KEY (OpenUI Cloud) or OPENAI_API_KEY (any OpenAI-compatible provider) in .env and restart the dev server.",
      { status: 500 },
    );
  }

  const { messages } = (await request.json()) as { messages: UIMessage[] };

  const result = streamText({
    model,
    instructions: systemPrompt,
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: isStepCount(5),
    experimental_transform: smoothStream({ chunking: "line" }),
  });

  const uiStream = toUIMessageStream({
    stream: result.stream,
    // Pass the real error (for example a rejected key) to the client instead of the SDK's generic text.
    onError: (error) => (error instanceof Error ? error.message : String(error)),
  });

  return createUIMessageStreamResponse({
    stream: uiStream,
    headers: {
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
};
