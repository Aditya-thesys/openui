import { BuiltinActionType, buildMessage, parseMessage, type ActionEvent } from "@openuidev/vue-lang";
import type { UIMessage } from "ai";

// A button's user turn: its label as the content, plus what was clicked and the form values.
function buildActionUserMessage(event: ActionEvent): string {
  const context: unknown[] = [`User clicked: ${event.humanFriendlyMessage}`];
  const actionContext = event.params?.["context"];
  if (event.formState || actionContext !== undefined) context.push(event.formState ?? {});
  if (actionContext !== undefined) context.push(actionContext);
  const built = buildMessage({ content: event.humanFriendlyMessage, context });
  // No label: drop the empty content line.
  return event.humanFriendlyMessage ? built : built.slice(built.indexOf("\n") + 1);
}

export function runChatAction(event: ActionEvent, send: (text: string) => void): void {
  if (event.type === BuiltinActionType.ContinueConversation) {
    send(buildActionUserMessage(event));
  } else if (event.type === BuiltinActionType.OpenUrl) {
    const url = event.params?.["url"];
    if (typeof url === "string") window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function messageText(message: UIMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}

// A user bubble shows the content line only, without the `]]>openui:context` part.
export function userDisplayText(message: UIMessage): string {
  return parseMessage(messageText(message)).content;
}
