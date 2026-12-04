import { BuiltinActionType, buildMessage, parseMessage, type ActionEvent } from "@openuidev/vue-lang";
import type { UIMessage } from "ai";

/**
 * The user turn a button sends: its label as the visible content, plus a context with what was
 * clicked and the form values, so the model sees the submitted data.
 */
export function buildActionUserMessage(event: ActionEvent): string {
  const context: unknown[] = [`User clicked: ${event.humanFriendlyMessage}`];
  const actionContext = event.params?.["context"];
  if (event.formState || actionContext !== undefined) context.push(event.formState ?? {});
  if (actionContext !== undefined) context.push(actionContext);
  const built = buildMessage({ content: event.humanFriendlyMessage, context });
  // No label: store the message without its content line.
  return event.humanFriendlyMessage ? built : built.slice(built.indexOf("\n") + 1);
}

/** continue_conversation sends a user turn; open_url opens a tab. */
export function runChatAction(event: ActionEvent, send: (text: string) => void): void {
  if (event.type === BuiltinActionType.ContinueConversation) {
    send(buildActionUserMessage(event));
  } else if (event.type === BuiltinActionType.OpenUrl) {
    const url = event.params?.["url"];
    if (typeof url === "string") window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function messageText(message: UIMessage): string {
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
}

/** What a user bubble shows: the content line only, without the `]]>openui:context` part. */
export function userDisplayText(message: UIMessage): string {
  return parseMessage(messageText(message)).content;
}

const STORAGE_KEY = "openui-vue:messages";

export function loadMessages(): UIMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as UIMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveMessages(messages: UIMessage[]): void {
  try {
    if (messages.length === 0) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Storage full or blocked: the chat still works, it just is not restored on reload.
  }
}
