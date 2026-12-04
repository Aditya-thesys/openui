import type { UIMessage } from "ai";

const STORAGE_KEY = "openui-angular-chat";

/** Messages saved by a previous visit, or [] (storage can be unavailable or hold bad data). */
export function loadMessages(): UIMessage[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (message): message is UIMessage =>
        typeof message?.id === "string" &&
        (message.role === "user" || message.role === "assistant") &&
        Array.isArray(message.parts),
    );
  } catch {
    return [];
  }
}

export function saveMessages(messages: UIMessage[]): void {
  try {
    if (messages.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Quota exceeded or storage disabled: the conversation still works for this page.
  }
}
