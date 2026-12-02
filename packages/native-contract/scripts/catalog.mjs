// Builds <out>/CATALOG.md from <out>/scenarios.json and <out>/react/*.json (capture.mjs calls it).
import fs from "node:fs";
import path from "node:path";
import { FINDINGS } from "./findings.mjs";

export function writeCatalog(OUT) {
  const { scenarios, reactLang } = JSON.parse(
    fs.readFileSync(path.join(OUT, "scenarios.json"), "utf8"),
  );

  const areas = [];
  for (const s of scenarios) {
    let a = areas.find((x) => x.name === s.area);
    if (!a) areas.push((a = { name: s.area, list: [] }));
    a.list.push(s);
  }

  const j = (v) => JSON.stringify(v);
  function stepText(st) {
    const k = Object.keys(st).filter((x) => x !== "settle")[0];
    if (k === "chunk") return `stream chunk ${j(st.chunk)}`;
    if (k === "end") return "end of stream";
    if (k === "type") return `type ${j(st.text)} into ${st.type}`;
    if (k === "set") return `set ${st.set} to ${j(st.value)}`;
    if (k === "wait") return `wait ${st.wait} ms`;
    if (k === "rerender") return `re-render with ${j(st.rerender)}`;
    if (k === "remount") return `remount with initialState ${j(st.remount.initialState)}`;
    if (k === "unmount") return "remove the view";
    if (k === "edit") return `apply edit (mergeStatements) ${j(st.edit)}`;
    return `${k} ${st[k]}`;
  }

  function reactLine(r) {
    const s = r.summary;
    const parts = [];
    parts.push(`final text ${j(s.finalText)}`);
    const errs = s.onErrorCalls.map(
      (c) => `${c.step.split(":")[0]}${c.streaming ? "(streaming)" : ""}:[${c.codes.join(",")}]`,
    );
    parts.push(`onError ${errs.length ? errs.join(" ") : "never"}`);
    if (s.onAction.length)
      parts.push(
        `onAction ${s.onAction
          .map(
            (a) =>
              `${a.type}${a.humanFriendlyMessage ? " " + j(a.humanFriendlyMessage) : ""}${a.params && Object.keys(a.params).length ? " " + j(a.params) : ""}`,
          )
          .join("; ")}`,
      );
    if (s.onStateUpdateCount)
      parts.push(`onStateUpdate x${s.onStateUpdateCount}, last ${j(s.lastState)}`);
    if (s.toolCalls.length)
      parts.push(`tool calls ${s.toolCalls.map((t) => `${t.tool}${j(t.args)}`).join(", ")}`);
    return parts.join(" · ");
  }

  let md = `# OpenUI native DevX contract suite

${scenarios.length} scenarios. Each lists the library (as zod, with the test renderer's role), the program, the
user interactions and what to observe. "react" is a one-line digest of what \`@openuidev/react-lang\` ${reactLang}
actually did; the full capture (tree per step, the props every component received, every onError / onAction /
onStateUpdate / tool call with the step it happened in) is \`react/<id>.json\`. Machine-readable input:
\`scenarios.json\`. How to port: \`PORTING.md\`. Regenerate: \`pnpm --filter @openuidev/native-contract capture --out <dir>\`.

| Area | Scenarios |
| --- | --- |
${areas.map((a) => `| ${a.name} | ${a.list.length} |`).join("\n")}

${FINDINGS}
`;

  for (const a of areas) {
    md += `\n## ${a.name} (${a.list.length})\n`;
    for (const s of a.list) {
      const r = JSON.parse(fs.readFileSync(path.join(OUT, "react", `${s.id}.json`), "utf8"));
      md += `\n### \`${s.id}\`: ${s.title}\n\n`;
      if (s.merge) {
        md += `\`mergeStatements(existing, patch${s.merge.rootId !== undefined ? ", " + j(s.merge.rootId) : ""})\`\n\nexisting:\n\n\`\`\`openui\n${s.merge.existing}\n\`\`\`\npatch:\n\n\`\`\`openui\n${s.merge.patch}\n\`\`\`\n`;
        md += `**Observe:** ${s.observe}\n\n`;
        if (s.nativeNotes) md += `**Native note:** ${s.nativeNotes}\n\n`;
        md +=
          r.threw !== undefined
            ? `**react:** threw \`${r.threw}\`\n`
            : `**react output** (exact bytes, no trailing newline; JSON: \`${j(r.output)}\`):\n\n\`\`\`openui\n${r.output}\n\`\`\`\n`;
        continue;
      }
      md += "```ts\n" + s.library.zod.join("\n") + "\n```\n";
      if (s.tools)
        md += `Tools: \`${j(s.tools)}\`${s.toolProvider === null ? " (no tool provider)" : ""}\n\n`;
      else if (s.toolProvider === null) md += "Tool provider: none.\n\n";
      if (s.initialState) md += `initialState: \`${j(s.initialState)}\`\n\n`;
      md += s.chunks
        ? `Streamed in chunks: ${s.chunks.map((c) => "`" + j(c) + "`").join(" · ")}\n\n`
        : "```openui\n" + s.program + "```\n";
      const steps = (s.steps ?? []).filter((x) => !("chunk" in x) || !s.chunks);
      if (steps.length) md += `Interactions: ${steps.map(stepText).join(" → ")}\n\n`;
      md += `**Observe:** ${s.observe}\n\n`;
      if (s.nativeNotes) md += `**Native note:** ${s.nativeNotes}\n\n`;
      md += `**react:** ${reactLine(r)}\n`;
    }
  }
  fs.writeFileSync(path.join(OUT, "CATALOG.md"), md);
  console.log("CATALOG.md", scenarios.length, "scenarios");
}
