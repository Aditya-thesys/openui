// angular-lang loads Angular, which needs the JIT compiler in plain Node (see library.mjs).
import "@angular/compiler";
import { parseMessage } from "@openuidev/angular-lang";
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildActionUserMessage, displayText } from "../src/app/shell/actions.ts";

test("a form action sends the label plus the full form state as context", () => {
  const stored = buildActionUserMessage({
    type: "continue_conversation",
    params: {},
    humanFriendlyMessage: "Join the beta",
    formName: "beta",
    formState: { beta: { name: "Ada", email: "ada@example.com" } },
  });
  const parsed = parseMessage(stored);
  assert.equal(parsed.content, "Join the beta");
  assert.deepEqual(parsed.context, [
    "User clicked: Join the beta",
    { beta: { name: "Ada", email: "ada@example.com" } },
  ]);
  // The user bubble shows only the content line.
  assert.equal(displayText(stored), "Join the beta");
});

test("a follow-up button without form state sends only the click context", () => {
  const stored = buildActionUserMessage({
    type: "continue_conversation",
    params: {},
    humanFriendlyMessage: "Break down by region",
  });
  assert.deepEqual(parseMessage(stored).context, ["User clicked: Break down by region"]);
});
