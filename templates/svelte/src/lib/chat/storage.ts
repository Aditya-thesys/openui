import type { UIMessage } from "ai";

const MESSAGES_KEY = "openui-svelte:messages";

export function loadMessages(): UIMessage[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(MESSAGES_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as UIMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveMessages(messages: UIMessage[]) {
  try {
    if (messages.length) localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    else localStorage.removeItem(MESSAGES_KEY);
  } catch {
    /* storage full or unavailable */
  }
}
