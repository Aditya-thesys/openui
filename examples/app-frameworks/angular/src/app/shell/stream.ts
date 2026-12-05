export type ChatMessage = { id: string; role: "user" | "assistant"; content: string };

/** Posts the thread to /api/chat and yields the text of each Chat Completions SSE chunk. */
export async function* streamChat(
  messages: ChatMessage[],
  signal: AbortSignal,
): AsyncGenerator<string> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: messages.map(({ role, content }) => ({ role, content })) }),
    signal,
  });
  if (!response.ok || !response.body) throw new Error(await errorMessage(response));

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6).trim();
      if (data === "[DONE]") return;
      const chunk = JSON.parse(data) as {
        error?: string;
        choices?: { delta?: { content?: string | null } }[];
      };
      if (chunk.error) throw new Error(chunk.error);
      const text = chunk.choices?.[0]?.delta?.content;
      if (text) yield text;
    }
  }
}

// The route answers errors as JSON { error }
async function errorMessage(response: Response): Promise<string> {
  const text = await response.text();
  try {
    const body = JSON.parse(text) as { error?: string | { message?: string }; message?: string };
    const message =
      typeof body.error === "string" ? body.error : (body.error?.message ?? body.message);
    if (message) return message;
  } catch {
    // Not JSON
  }
  return text || `Request failed with status ${response.status}`;
}
