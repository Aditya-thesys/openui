// The one comparison of the native contract suites: a native run (written by the Swift or Kotlin suite in
// capture.mjs's shapes, PORTING.md section 4) against react-lang's capture (react/<id>.json), with the
// differences both natives keep on purpose (../intended-diffs.json). Both suites call this, so they
// compare the same observations the same way, and a pinned difference holds for both platforms.
//
//   node compare.mjs --contract <dir> --native <dir> [id ...]   compare <native dir>/<id>.json (every file
//                                                                when no id), one verdict line each, then counts
//   node compare.mjs --contract <dir> --serve                    one request per stdin line,
//                                                                {"id", "native": "<file>"}, one verdict line each
//
// A verdict is {id, verdict: PASS | INTENDED-DIFF | FAIL | N/A, diffs: [...], notes: [...]}.
//
// Every observation becomes one entry of a map `key -> value` per side (observe() below); the native map
// must equal react's map with the scenario's pins applied. The keys:
//   steps                          the number of steps
//   step <n> text                  the visible text after step n (meta slots left out)
//   step <n> tree                  the tree's shape: types, statement ids, slots, nesting and the meta slots
//                                  (name, form, error, disabled, loading, streaming); `value` and `reactive`
//                                  are left out of the shape (rules meta-value, reactive-meta)
//   step <n> result                what the step's handle returned (a press: "plan started" or "blocked: form
//                                  invalid"; "ignored: ..."; an edit: the merged text), null when nothing
//   step <n> events                every onError, onAction, onStateUpdate, toolCall and toolResult of the
//                                  step, in order, with its payload and streaming flag
//   step <n> <Type>#<i> value      the `value` meta slot of the i-th <Type> in document order
//   step <n> <Type>#<i> props.<p>  each prop the component received (child components one level deep)
//   probe                          the probe's {loading}/{streaming} transitions
//   functionCalls                  the distinct arguments each library function was called with
//   signature <Name>, functionSignature <Name>, actionSignature <Name>, defsOrder, prompt
//   output                         a mergeStatements scenario's merged text
// Component entries are compared only for a step whose expected tree equals the native tree (otherwise the
// tree difference is the finding).
//
// The normalisations, by name (each applies to both sides unless it says react):
const RULES = {
  "absent-is-null":
    "absent, undefined ($undefined) and null are the same value; null object keys are dropped",
  "no-componentType":
    "react's `componentType` key (onStateUpdate, onAction) has no native counterpart",
  "child-one-level":
    "a child component inside a prop is {$component, props}, its props one level deep (react's capture expands one element level); `partial` is informational",
  "child-ref-drawn-parts":
    "inside a child component reference, its statement id, its slot props (children, components) and its two-way props are left out: they are compared where the child and its content are drawn (the tree, the value meta slot)",
  "plan-steps":
    "an action plan is its step list; a @Set step's value expression is not observable (`valueAST`)",
  "models-are-data":
    "components the library uses as data (Series, Point, Line) are models natively and draw nothing: react's tree and text are read without them",
  "loading-wrapper":
    "react's renderer wrapper around a loading message (busy box, spinner) is unwrapped: natively it sits outside the components; loading is compared through the probe",
  "meta-value":
    "a meta `value` slot is compared as a value; react's undefined/null equals the native type's empty value (\"\", 0, false, [])",
  "reactive-meta": "react's `reactive` meta slot has no native counterpart",
  "binding-prop-via-value":
    "a two-way ($binding) prop natively holds the current value, react the written prop: it is compared through the `value` meta slot and the text",
  "onStateUpdate-once":
    "react fires onStateUpdate twice per field edit, the same payload back to back; natively once (owner verdict f): react's adjacent repeats in a step count once",
  "open-url-form":
    "an open_url action's formName and formState are not compared (Swift used to open links itself, where they were not observable; it now delivers them to onAction and matches react with them compared)",
  "react-console": "react's console warnings (kind `console`) have no native counterpart",
  "plan-completion":
    "react's planDone / planThrew (when a pressed plan's promise settled) have no native counterpart; what the plan did is in the events",
  "probe-transitions":
    "the probe is compared as its sequence of distinct loading/streaming transitions over the run (when within a step a flag flips depends on how long the step took)",
  "function-calls-as-set":
    "library function calls are compared as the set of distinct arguments (how often a function is evaluated is an implementation detail)",
  "typed-bool-field":
    "a Boolean field cannot hold text natively: typing \"yes\" into one checks it; react's capture of REACT_REWRITES' scenarios is read with that text as true (react)",
};
/** typed-bool-field: text replacements in react/<id>.json before it is read. */
const REACT_REWRITES = {
  "forms-own-form-statement-id-field": [
    ['\\"yes\\"', "true"],
    ['"yes"', "true"],
  ],
};

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PKG = path.resolve(HERE, "..");
export const INTENDED = JSON.parse(fs.readFileSync(path.join(PKG, "intended-diffs.json"), "utf8"));
export { RULES };

// ─────────────────────────── values ───────────────────────────

/** A value as both sides are compared (absent-is-null, no-componentType, child-one-level, plan-steps). */
export function norm(v, level = 0) {
  if (v === undefined || v === null) return null;
  if (Array.isArray(v)) return v.map((x) => norm(x, level));
  if (typeof v === "object") {
    if (v.$undefined) return null;
    if (Array.isArray(v.$action)) return { $action: v.$action.map(normStep) };
    if (typeof v.$component === "string") {
      const out = { $component: v.$component };
      if (level < 1) {
        // child-ref-drawn-parts
        const props = Object.fromEntries(
          Object.entries(v.props ?? {}).filter(([, x]) => !holdsComponent(x)),
        );
        out.props = normObject(props, level + 1);
      }
      return out;
    }
    return normObject(v, level);
  }
  return v;
}
function holdsComponent(v) {
  if (Array.isArray(v)) return v.some(holdsComponent);
  return !!v && typeof v === "object" && typeof v.$component === "string";
}
function normObject(o, level) {
  const out = {};
  for (const k of Object.keys(o).sort()) {
    if (k === "componentType") continue;
    const x = norm(o[k], level);
    if (x !== null) out[k] = x;
  }
  return out;
}
function normStep(s) {
  const { valueAST, ...rest } = s ?? {};
  return normObject(rest, 1);
}

export function canon(v) {
  if (v === undefined) return "null";
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  return (
    "{" +
    Object.keys(v)
      .sort()
      .map((k) => JSON.stringify(k) + ":" + canon(v[k]))
      .join(",") +
    "}"
  );
}
const same = (a, b) => canon(a ?? null) === canon(b ?? null);
const collapse = (s) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();
const show = (v) => {
  const s = canon(v ?? null);
  return s.length > 1200 ? s.slice(0, 1200) + "…" : s;
};

// ─────────────────────────── trees ───────────────────────────
const MODELS = new Set(["Series", "Point", "Line"]);

/** loading-wrapper */
function unwrapped(items) {
  return (items ?? []).flatMap((item) => {
    if (!item || typeof item !== "object") return [item];
    if (item.wrapper) return unwrapped(item.items);
    const rendered = {};
    for (const [k, v] of Object.entries(item.rendered ?? {}))
      rendered[k] = Array.isArray(v) ? unwrapped(v) : v;
    return [{ ...item, rendered }];
  });
}

/** models-are-data */
function withoutModels(items) {
  return (items ?? []).flatMap((item) => {
    if (!item || typeof item !== "object") return [item];
    if (MODELS.has(item.type)) return [];
    const rendered = {};
    for (const [k, v] of Object.entries(item.rendered ?? {})) {
      if (!Array.isArray(v)) {
        rendered[k] = v;
        continue;
      }
      const kept = withoutModels(v);
      if (kept.length)
        rendered[k] = kept.length === 1 && typeof kept[0] === "string" ? kept[0] : kept;
    }
    return [{ ...item, rendered }];
  });
}

const META = new Set([
  "name",
  "value",
  "reactive",
  "form",
  "error",
  "disabled",
  "loading",
  "streaming",
]);

/** The visible text of a tree (meta slots left out), slots in the component's prop order. */
function textOf(items) {
  const parts = [];
  const walk = (xs) => {
    for (const x of xs ?? []) {
      if (typeof x === "string") parts.push(x);
      else if (x && typeof x === "object") {
        const order = Object.keys(x.props ?? {});
        const keys = Object.keys(x.rendered ?? {})
          .filter((k) => !META.has(k))
          .sort((a, b) => rank(order, a) - rank(order, b));
        for (const k of keys) {
          const v = x.rendered[k];
          if (typeof v === "string") parts.push(v);
          else walk(v);
        }
      }
    }
  };
  walk(items);
  return collapse(parts.join(""));
}
const rank = (order, k) =>
  k === "inspect" || k === "label" ? -1 : order.indexOf(k) < 0 ? 1000 : order.indexOf(k);

/** The shape: types, statement ids, slots (content text and meta but value / reactive), nesting. */
function skeleton(items) {
  return (items ?? [])
    .map((item) => {
      if (typeof item === "string") return JSON.stringify(collapse(item));
      if (!item || typeof item !== "object") return "?";
      const sid = item.statementId ? "@" + item.statementId : "";
      const slots = Object.keys(item.rendered ?? {})
        .sort()
        .filter((k) => k !== "value" && k !== "reactive")
        .map((k) => {
          const v = item.rendered[k];
          return typeof v === "string"
            ? `${k}=${JSON.stringify(collapse(v))}`
            : `${k}=[${skeleton(v)}]`;
        });
      return `${item.type}${sid}{${slots.join(",")}}`;
    })
    .join(",");
}

/** Components in document order (a node, then its slots by name). */
function components(items, out = []) {
  for (const node of items ?? []) {
    if (!node || typeof node !== "object") continue;
    out.push(node);
    for (const k of Object.keys(node.rendered ?? {}).sort())
      if (Array.isArray(node.rendered[k])) components(node.rendered[k], out);
  }
  return out;
}

function parseJson(s) {
  if (typeof s !== "string") return null;
  try {
    return norm(JSON.parse(s));
  } catch {
    return s;
  }
}

/** meta-value: react's null equals the native type's empty value. */
function sameMetaValue(expected, native) {
  if (same(expected, native)) return true;
  if (expected !== null) return false;
  return (
    native === "" ||
    native === 0 ||
    native === false ||
    (Array.isArray(native) && native.length === 0)
  );
}

// ─────────────────────────── events ───────────────────────────
const ERROR_FIELDS = [
  "code",
  "message",
  "statementId",
  "component",
  "path",
  "toolName",
  "severity",
  "hint",
  "source",
];

function eventView(e) {
  const out = { kind: e.kind, streaming: !!e.streaming };
  switch (e.kind) {
    case "onError":
      out.codes = e.codes ?? [];
      out.errors = (e.errors ?? []).map((x) =>
        normObject(Object.fromEntries(ERROR_FIELDS.map((f) => [f, x?.[f]])), 1),
      );
      break;
    case "onAction": {
      const a = e.event ?? {};
      const view = {
        type: a.type ?? null,
        params: norm(a.params ?? {}) ?? {},
        humanFriendlyMessage: a.humanFriendlyMessage ?? "",
      };
      if (a.type !== "open_url") {
        view.formName = a.formName ?? null; // open-url-form
        view.formState = norm(a.formState ?? null);
      }
      out.event = normObject(view, 1);
      break;
    }
    case "onStateUpdate":
      out.state = norm(e.state ?? {}) ?? {};
      break;
    case "toolCall":
      Object.assign(out, { tool: e.tool, call: e.call, args: norm(e.args ?? null) });
      break;
    case "toolResult":
      Object.assign(
        out,
        e.ok
          ? { tool: e.tool, call: e.call, ok: true, value: norm(e.value ?? null) }
          : { tool: e.tool, call: e.call, ok: false, error: e.error ?? "" },
      );
      break;
  }
  return normObject(out, 1);
}
const STEP_KINDS = new Set(["onError", "onAction", "onStateUpdate", "toolCall", "toolResult"]);

function stepEvents(events, isReact) {
  const out = [];
  for (const e of events ?? []) {
    if (!STEP_KINDS.has(e.kind)) continue; // react-console, plan-completion; probe and functionCall below
    const v = eventView(e);
    // onStateUpdate-once (react)
    if (isReact && e.kind === "onStateUpdate" && out.length && same(out[out.length - 1], v))
      continue;
    out.push(v);
  }
  return out;
}

// ─────────────────────────── observations ───────────────────────────

const isSlotType = (t) =>
  t === "children" ||
  (!!t &&
    typeof t === "object" &&
    (!!t.component || isSlotType(t.array) || (t.union ?? []).some(isSlotType)));

/** The library's two-way props and slot props: component name -> {binding: Set(prop), slot: Set(prop)}. */
function propKinds(scn) {
  const out = new Map();
  for (const c of scn.library?.components ?? []) {
    out.set(c.name, {
      binding: new Set(
        c.props
          .filter((p) => p.type && typeof p.type === "object" && p.type.binding)
          .map((p) => p.name),
      ),
      slot: new Set(c.props.filter((p) => isSlotType(p.type)).map((p) => p.name)),
    });
  }
  return out;
}

/** child-ref-drawn-parts: a normalised value with each child reference's slot and two-way props left out. */
function withoutDrawnParts(v, kinds) {
  if (Array.isArray(v)) return v.map((x) => withoutDrawnParts(x, kinds));
  if (!v || typeof v !== "object") return v;
  if (typeof v.$component === "string" && v.props) {
    const k = kinds.get(v.$component);
    const props = {};
    for (const [p, x] of Object.entries(v.props))
      if (!k?.binding.has(p) && !k?.slot.has(p)) props[p] = withoutDrawnParts(x, kinds);
    return { ...v, props };
  }
  return Object.fromEntries(Object.entries(v).map(([p, x]) => [p, withoutDrawnParts(x, kinds)]));
}

/**
 * One side's observations: {map: Map(key -> value), trees: [skeleton per step], nodes: [Map per step]}.
 * The component entries of each step are kept apart (compared only where the trees match).
 */
export function observe(scn, run, side, prompt) {
  const map = new Map();
  const isReact = side === "react";
  if (scn.merge) {
    map.set("output", run.threw !== undefined ? "threw: " + run.threw : (run.output ?? null));
    return { map, trees: [], nodes: [] };
  }
  const hasModels = (scn.library?.components ?? []).some((c) => MODELS.has(c.name));
  const kinds = propKinds(scn);
  const steps = run.steps ?? [];
  map.set("steps", steps.length);
  const trees = [];
  const nodes = [];
  const probes = [];
  const fnCalls = new Set();
  steps.forEach((s, i) => {
    const n = i + 1;
    const tree = withoutModels(unwrapped(s.tree ?? []));
    map.set(`step ${n} text`, isReact && hasModels ? textOf(tree) : collapse(s.text)); // models-are-data
    const sk = skeleton(tree);
    map.set(`step ${n} tree`, sk);
    trees.push(sk);
    map.set(`step ${n} result`, s.result ?? null);
    map.set(`step ${n} events`, stepEvents(s.events, isReact));
    for (const e of s.events ?? []) {
      if (e.kind === "probe") probes.push(`${e.loading}/${e.isStreaming}`);
      if (e.kind === "functionCall")
        fnCalls.add(canon({ name: e.name, args: norm(e.args ?? {}) ?? {} }));
    }
    const comps = new Map();
    const seen = new Map();
    for (const c of components(tree)) {
      const k = (seen.get(c.type) ?? 0) + 1;
      seen.set(c.type, k);
      const who = `step ${n} ${c.type}#${k}`;
      if ("value" in (c.rendered ?? {})) comps.set(`${who} value`, parseJson(c.rendered.value));
      const skip = kinds.get(c.type)?.binding ?? new Set();
      for (const p of Object.keys(c.props ?? {})) {
        if (skip.has(p)) continue; // binding-prop-via-value
        const v = withoutDrawnParts(norm(c.props[p]), kinds);
        if (v !== null) comps.set(`${who} props.${p}`, v);
      }
    }
    nodes.push(comps);
  });
  for (const f of run.functionCalls ?? [])
    fnCalls.add(canon({ name: f.name, args: norm(f.args ?? {}) ?? {} }));
  map.set(
    "probe",
    probes.filter((p, i) => i === 0 || probes[i - 1] !== p),
  ); // probe-transitions
  map.set("functionCalls", [...fnCalls].sort()); // function-calls-as-set
  // signatures, $defs order, prompt
  const sigs = isReact
    ? {
        signature: run.signatures,
        functionSignature: run.functionSignatures,
        actionSignature: run.actionSignatures,
      }
    : {
        signature: mapValues(run.spec?.components, (x) => x.signature),
        functionSignature: mapValues(run.spec?.functions, (x) => x.signature),
        actionSignature: mapValues(run.spec?.actions, (x) => x.signature),
      };
  for (const [group, m] of Object.entries(sigs))
    for (const [name, sig] of Object.entries(m ?? {})) map.set(`${group} ${name}`, sig ?? null);
  map.set(
    "defsOrder",
    isReact ? (run.jsonSchemaDefsOrder ?? []) : Object.keys(run.spec?.schema?.$defs ?? {}),
  );
  map.set("prompt", isReact ? "ok" : prompt(run.spec, sigs));
  return { map, trees, nodes };
}
const mapValues = (o, f) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, f(v)]));

// ─────────────────────────── the prompt ───────────────────────────
let generateSystemPrompt;
async function loadPrompt() {
  if (generateSystemPrompt) return;
  const rl = fs.realpathSync(path.join(PKG, "node_modules/@openuidev/react-lang"));
  ({ generateSystemPrompt } = await import(pathToFileURL(path.join(rl, "dist/index.mjs")).href));
}
/** lang-core's prompt of the native spec: "ok" when it builds and prints every native signature. */
function promptOf(spec, sigs) {
  if (!spec) return "no spec";
  let text;
  try {
    text = generateSystemPrompt({ library: spec, promptOptions: { tools: spec.tools } });
  } catch (e) {
    return "threw: " + String(e?.message ?? e).slice(0, 300);
  }
  if (typeof text !== "string" || !text) return "empty";
  const missing = Object.values(sigs)
    .flatMap((m) => Object.values(m ?? {}))
    .filter((s) => s && !text.includes(s));
  return missing.length ? "missing: " + missing.join(" ; ") : "ok";
}

// ─────────────────────────── verdicts ───────────────────────────

/** The pinned native value of `key` (a `step * ...` key pins every step), or undefined. */
function pinned(pin, key) {
  if (!pin) return undefined;
  if (key in pin) return pin[key];
  const m = /^step \d+ (.*)$/.exec(key);
  if (m && `step * ${m[1]}` in pin) return pin[`step * ${m[1]}`];
  return undefined;
}

export function compare(scn, react, native) {
  const id = scn.id;
  const entry = INTENDED.scenarios[id];
  const pin = entry?.native;
  const diffs = [];
  const notes = [];
  const r = observe(scn, react, "react", promptOf);
  const n = observe(scn, native, "native", promptOf);
  const check = (key, rv, nv, isValue) => {
    const pv = pinned(pin, key);
    const expected = pv === undefined ? rv : pv;
    const ok = isValue ? sameMetaValue(expected ?? null, nv ?? null) : same(expected, nv);
    if (pv !== undefined && same(pv, rv))
      diffs.push(`${key}: the pin equals react's value ${show(rv)} (remove the pin)`);
    if (ok) return;
    diffs.push(
      pv === undefined
        ? `${key}: react ${show(rv)} | native ${show(nv)}`
        : `${key}: pinned ${show(pv)} (react ${show(rv)}) | native ${show(nv)}`,
    );
  };
  for (const key of new Set([...r.map.keys(), ...n.map.keys()]))
    check(key, r.map.get(key), n.map.get(key), false);
  const steps = Math.max(r.nodes.length, n.nodes.length);
  for (let i = 0; i < steps; i++) {
    const expectedTree = pinned(pin, `step ${i + 1} tree`) ?? r.trees[i];
    if (expectedTree !== n.trees[i]) continue; // the tree difference is the finding
    const rn = r.nodes[i] ?? new Map();
    const nn = n.nodes[i] ?? new Map();
    for (const key of new Set([...rn.keys(), ...nn.keys()]))
      check(key, rn.get(key) ?? null, nn.get(key) ?? null, key.endsWith(" value"));
  }
  // A pin on a key neither side has is stale.
  for (const key of Object.keys(pin ?? {})) {
    if (key.startsWith("step * ")) continue;
    const known =
      r.map.has(key) ||
      n.map.has(key) ||
      r.nodes.some((m) => m.has(key)) ||
      n.nodes.some((m) => m.has(key));
    if (!known && pin[key] !== null) diffs.push(`${key}: pinned but not observed on either side`);
  }
  let verdict;
  if (INTENDED.notApplicable[id]) {
    verdict = "N/A";
    notes.push(INTENDED.notApplicable[id]);
  } else if (diffs.length) verdict = "FAIL";
  else if (entry) verdict = "INTENDED-DIFF";
  else verdict = "PASS";
  if (entry) notes.push(`differs from react on purpose (${entry.verdict}): ${entry.reason}`);
  return { id, verdict, diffs, notes };
}

// ─────────────────────────── CLI ───────────────────────────
function loadContract(dir) {
  const scenarios = new Map(
    JSON.parse(fs.readFileSync(path.join(dir, "scenarios.json"), "utf8")).scenarios.map((s) => [
      s.id,
      s,
    ]),
  );
  const reactOf = (id) => {
    let text = fs.readFileSync(path.join(dir, "react", `${id}.json`), "utf8");
    for (const [from, to] of REACT_REWRITES[id] ?? []) text = text.split(from).join(to);
    return JSON.parse(text);
  };
  return { scenarios, reactOf };
}

function judge(contract, id, nativeFile) {
  try {
    const scn = contract.scenarios.get(id);
    if (!scn)
      return { id, verdict: "FAIL", diffs: [`no scenario ${id} in scenarios.json`], notes: [] };
    const react = contract.reactOf(id);
    const native = JSON.parse(fs.readFileSync(nativeFile, "utf8"));
    return compare(scn, react, native);
  } catch (e) {
    return { id, verdict: "FAIL", diffs: [`compare threw: ${e?.stack ?? e}`], notes: [] };
  }
}

const isMain =
  process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    if (i < 0) return undefined;
    const [, v] = args.splice(i, 2);
    return v;
  };
  const contractDir = opt("--contract");
  const nativeDir = opt("--native");
  const serve = args.includes("--serve");
  if (!contractDir || (!nativeDir && !serve)) {
    console.error("usage: node compare.mjs --contract <dir> (--native <dir> [id ...] | --serve)");
    process.exit(2);
  }
  await loadPrompt();
  const contract = loadContract(contractDir);
  if (serve) {
    const rl = readline.createInterface({ input: process.stdin });
    for await (const line of rl) {
      if (!line.trim()) continue;
      const req = JSON.parse(line);
      process.stdout.write(JSON.stringify(judge(contract, req.id, req.native)) + "\n");
    }
  } else {
    const ids = args.filter((a) => a !== "--serve");
    const files = ids.length
      ? ids
      : fs
          .readdirSync(nativeDir)
          .filter((f) => f.endsWith(".json"))
          .map((f) => f.slice(0, -5))
          .sort();
    const counts = {};
    for (const id of files) {
      const v = judge(contract, id, path.join(nativeDir, `${id}.json`));
      counts[v.verdict] = (counts[v.verdict] ?? 0) + 1;
      process.stdout.write(JSON.stringify(v) + "\n");
    }
    console.error(
      Object.entries(counts)
        .map(([k, v]) => `${k} ${v}`)
        .join(", "),
    );
    process.exit(counts.FAIL ? 1 : 0);
  }
}
