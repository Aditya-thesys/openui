import {
  type ActionEvent,
  BuiltinActionType,
  buildMessage,
  parseMessage,
} from "@openuidev/angular-lang";

/**
 * The stored user turn for a continue_conversation action (as react-ui's buildActionUserMessage):
 * the button label is the content line, and the context carries "User clicked: …" plus the
 * form state, so the model sees every submitted value.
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

/** continue_conversation sends a user turn, open_url opens a tab; other actions are ignored. */
export function runChatAction(event: ActionEvent, send: (text: string) => void): void {
  if (event.type === BuiltinActionType.ContinueConversation) {
    send(buildActionUserMessage(event));
  } else if (event.type === BuiltinActionType.OpenUrl) {
    const url = event.params?.["url"];
    if (typeof url === "string") window.open(url, "_blank", "noopener,noreferrer");
  }
}

/** The text a user bubble shows: the content line, without the action context. */
export function displayText(stored: string): string {
  return parseMessage(stored).content.trim();
}
