import { BuiltinActionType, buildMessage, type ActionEvent } from "@openuidev/svelte-lang";

/**
 * The user turn for a ContinueConversation action: the visible message plus a
 * `]]>openui:context` part with the form state, so the model sees what was submitted.
 */
export function buildActionUserMessage(event: ActionEvent): string {
  const context: unknown[] = [`User clicked: ${event.humanFriendlyMessage}`];
  const actionContext = event.params?.["context"];
  if (event.formState || actionContext !== undefined) context.push(event.formState ?? {});
  if (actionContext !== undefined) context.push(actionContext);
  const built = buildMessage({ content: event.humanFriendlyMessage, context });
  // Without a message the stored turn starts at the context part
  return event.humanFriendlyMessage ? built : built.slice(built.indexOf("\n") + 1);
}

/** ContinueConversation sends a user turn; OpenUrl opens a new tab. */
export function runAction(event: ActionEvent, send: (text: string) => void) {
  if (event.type === BuiltinActionType.ContinueConversation) {
    send(buildActionUserMessage(event));
  } else if (event.type === BuiltinActionType.OpenUrl) {
    const url = event.params?.["url"];
    if (typeof url === "string" && url) window.open(url, "_blank", "noopener,noreferrer");
  }
}
