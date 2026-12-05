import { env } from "$env/dynamic/private";
import { library, promptOptions } from "$lib/openui/library";
import { createOpenAI } from "@ai-sdk/openai";
import { convertToModelMessages, createUIMessageStreamResponse, smoothStream, streamText, toUIMessageStream, type UIMessage } from "ai";
import type { RequestHandler } from "./$types";

// OpenUI Cloud when THESYS_API_KEY is set, else any OpenAI-compatible provider
function getModel() {
  if (env.THESYS_API_KEY) {
    const thesys = createOpenAI({
      apiKey: env.THESYS_API_KEY,
      baseURL: "https://api.thesys.dev/v1/embed",
      // Cloud withholds tokens until the end when stream_options is sent, so drop it
      fetch: (input, init) => {
        if (typeof init?.body === "string") {
          const body = JSON.parse(init.body);
          delete body.stream_options;
          init = { ...init, body: JSON.stringify(body) };
        }
        return fetch(input, init);
      },
    });
    return thesys.chat(env.OPENUI_MODEL || "google/gemini-3.6-flash-free");
  }
  if (env.OPENAI_API_KEY) {
    const openai = createOpenAI({ apiKey: env.OPENAI_API_KEY, baseURL: env.OPENAI_BASE_URL || undefined });
    return openai.chat(env.OPENUI_MODEL || "gpt-5.4-mini");
  }
  return null;
}

const systemPrompt = library.prompt(promptOptions);

export const POST: RequestHandler = async ({ request }) => {
  const model = getModel();
  if (!model) return new Response("Set THESYS_API_KEY or OPENAI_API_KEY in .env and restart the dev server.", { status: 500 });

  const { messages } = (await request.json()) as { messages: UIMessage[] };
  const result = streamText({
    model,
    instructions: systemPrompt,
    messages: await convertToModelMessages(messages),
    experimental_transform: smoothStream({ chunking: "line" }),
  });

  return createUIMessageStreamResponse({
    // Show the real error (e.g. a rejected key) instead of the SDK's generic text
    stream: toUIMessageStream({ stream: result.stream, onError: (error) => (error instanceof Error ? error.message : String(error)) }),
    headers: { "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
};
