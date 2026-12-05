// angular-lang loads Angular, which needs the JIT compiler in plain Node (see library.mjs).
import "@angular/compiler";
import { createParser } from "@openuidev/angular-lang";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { createHandler } from "./index.mjs";
import { library, promptOptions, systemPrompt } from "./library.mjs";

/** The program part of a prompt example (examples start with a "User: ..." line). */
const program = (example) => example.replace(/^User:.*\n+/, "");

test("every prompt example parses against the component library with root first", () => {
  for (const example of promptOptions.examples) {
    const source = program(example);
    assert.match(source, /^root = Stack\(/);
    const result = createParser(library.toJSONSchema(), "Stack").parse(source);
    assert.ok(result.root);
    assert.deepEqual(result.meta.errors, []);
    assert.deepEqual(result.meta.unresolved, []);
  }
});

test("the system prompt is generated from the library, not the hosted Cloud config", () => {
  assert.ok(!systemPrompt.startsWith("]]>openui:config"));
  for (const name of ["Stack(", "Row(", "Card(", "Chart(", "Form(", "Input(", "Button("]) {
    assert.ok(systemPrompt.includes(name), `prompt mentions ${name}`);
  }
});

async function serve(t, options) {
  const server = createServer(createHandler(options));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = `http://127.0.0.1:${server.address().port}`;
  return (body) =>
    fetch(`${url}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
}

const userTurn = (text) => ({ id: "u1", role: "user", parts: [{ type: "text", text }] });

/** A Chat Completions SSE body that streams `content` in two chunks. */
function completion(content) {
  const half = Math.floor(content.length / 2);
  const frames = [
    { choices: [{ index: 0, delta: { role: "assistant", content: content.slice(0, half) } }] },
    { choices: [{ index: 0, delta: { content: content.slice(half) } }] },
    { choices: [{ index: 0, delta: {}, finish_reason: "stop" }] },
  ];
  return new Response(
    frames.map((frame) => `data: ${JSON.stringify({ id: "c1", ...frame })}\n\n`).join("") +
      "data: [DONE]\n\n",
    { headers: { "Content-Type": "text/event-stream" } },
  );
}

test("rejects invalid requests and explains a missing key without calling a provider", async (t) => {
  let calls = 0;
  const post = await serve(t, {
    env: {},
    fetchImpl: async () => {
      calls++;
      throw new Error("must not be called");
    },
  });
  assert.equal((await post("not json")).status, 400);
  assert.equal(
    (await post({ messages: [{ role: "system", parts: [{ type: "text", text: "x" }] }] })).status,
    400,
  );
  const missing = await post({ messages: [userTurn("Hello")] });
  assert.equal(missing.status, 500);
  assert.match((await missing.json()).error, /THESYS_API_KEY.*OPENAI_API_KEY/);
  assert.equal(calls, 0);
});

for (const provider of ["thesys", "openai"]) {
  test(`streams a UI message stream from ${provider === "thesys" ? "OpenUI Cloud" : "an OpenAI-compatible provider"}`, async (t) => {
    const content = program(promptOptions.examples[0]);
    const requests = [];
    const env =
      provider === "thesys"
        ? { THESYS_API_KEY: "test-key" }
        : { OPENAI_API_KEY: "test-key", OPENAI_BASE_URL: "http://llm.test/v1" };
    const post = await serve(t, {
      env,
      fetchImpl: async (url, init) => {
        requests.push({ url: String(url), body: JSON.parse(init.body) });
        return completion(content);
      },
    });
    const response = await post({ messages: [userTurn("How did sales do last month?")] });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /text\/event-stream/);
    const chunks = (await response.text())
      .split("\n\n")
      .map((frame) => frame.replace(/^data: /, ""))
      .filter((data) => data && data !== "[DONE]")
      .map((data) => JSON.parse(data));
    const text = chunks
      .filter((chunk) => chunk.type === "text-delta")
      .map((chunk) => chunk.delta)
      .join("");
    assert.equal(text, content);
    assert.equal(chunks.at(-1).type, "finish");

    assert.equal(requests.length, 1);
    const [{ url, body }] = requests;
    if (provider === "thesys") {
      assert.equal(url, "https://api.thesys.dev/v1/embed/chat/completions");
      assert.equal(body.model, "google/gemini-3.6-flash-free");
      // OpenUI Cloud does not flush deltas when stream_options is set.
      assert.equal(body.stream_options, undefined);
    } else {
      assert.equal(url, "http://llm.test/v1/chat/completions");
      assert.equal(body.model, "gpt-5.4-mini");
    }
    assert.equal(body.stream, true);
    // Reasoning models such as gpt-5.4-mini take the system prompt as a developer message.
    assert.ok(["system", "developer"].includes(body.messages[0].role));
    assert.equal(body.messages[0].content, systemPrompt);
    assert.deepEqual(body.tools.map((tool) => tool.function.name).sort(), [
      "get_stock_price",
      "get_weather",
      "search_web",
    ]);
  });
}

test("OPENUI_MODEL overrides the model", async (t) => {
  let model;
  const post = await serve(t, {
    env: { THESYS_API_KEY: "test-key", OPENUI_MODEL: "openai/gpt-5.4" },
    fetchImpl: async (_url, init) => {
      model = JSON.parse(init.body).model;
      return completion('root = Stack([t])\nt = TextContent("Hi")');
    },
  });
  await (await post({ messages: [userTurn("Hi")] })).text();
  assert.equal(model, "openai/gpt-5.4");
});

test("provider errors reach the client as a stream error with the real message", async (t) => {
  const post = await serve(t, {
    env: { OPENAI_API_KEY: "bad-key" },
    fetchImpl: async () =>
      Response.json(
        { error: { message: "Incorrect API key provided", type: "invalid_request_error" } },
        { status: 401 },
      ),
  });
  const body = await (await post({ messages: [userTurn("Hi")] })).text();
  assert.match(body, /"type":"error"/);
  assert.match(body, /Incorrect API key provided/);
});
