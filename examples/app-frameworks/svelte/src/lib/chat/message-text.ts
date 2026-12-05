import { parseMessage } from "@openuidev/svelte-lang";
import type { UIMessage } from "ai";

/** A user turn's visible text: an action turn also carries a `]]>openui:context` part with form data. */
export function messageText(message: UIMessage): string {
  const text = message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
  return parseMessage(text).content;
}
