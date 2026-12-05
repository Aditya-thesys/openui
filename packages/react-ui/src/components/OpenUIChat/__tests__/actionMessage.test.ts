import { BuiltinActionType, parseMessage, type ActionEvent } from "@openuidev/react-lang";
import { expect, it, vi } from "vitest";
import { buildActionUserMessage, runChatAction } from "../utils/actionMessage";

const contextOf = (params: Record<string, unknown>, formState?: Record<string, unknown>) =>
  parseMessage(
    buildActionUserMessage({
      type: BuiltinActionType.ContinueConversation,
      humanFriendlyMessage: "Save",
      params,
      formState,
    }),
  ).context;

it("adds the @ToAssistant context as the third element, holding the form slot", () => {
  expect(contextOf({ context: 0 })).toEqual(["User clicked: Save", {}, 0]);
  expect(contextOf({}, { $a: 1 })).toEqual(["User clicked: Save", { $a: 1 }]);
});

it("sends continue_conversation itself and hands a custom action to onAction", () => {
  const send = vi.fn();
  const onAction = vi.fn();
  const event = (type: string): ActionEvent => ({ type, params: {}, humanFriendlyMessage: "Go" });
  runChatAction(event(BuiltinActionType.ContinueConversation), send, onAction);
  runChatAction(event("CopyToClipboard"), send, onAction);
  expect(send).toHaveBeenCalledTimes(1);
  expect(onAction.mock.calls.map(([e]) => e.type)).toEqual(["CopyToClipboard"]);
});

it("opens only http, https and mailto URLs and warns about the rest", () => {
  const open = vi.fn();
  vi.stubGlobal("window", { open, location: { href: "https://app.test/chat" } });
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const openUrl = (url: string) =>
    runChatAction(
      { type: BuiltinActionType.OpenUrl, params: { url }, humanFriendlyMessage: "Open" },
      vi.fn(),
    );
  for (const url of [
    "https://example.com",
    "http://example.com",
    "mailto:a@example.com",
    "/docs",
  ]) {
    openUrl(url);
  }
  for (const url of [
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "java\tscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:x",
    "file:///etc/passwd",
  ]) {
    openUrl(url);
  }
  expect(open.mock.calls.map(([url]) => url)).toEqual([
    "https://example.com",
    "http://example.com",
    "mailto:a@example.com",
    "/docs",
  ]);
  expect(warn).toHaveBeenCalledTimes(6);
  vi.unstubAllGlobals();
  warn.mockRestore();
});
