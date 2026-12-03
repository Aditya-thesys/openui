// Runs every scenario through react-lang's <Renderer> in jsdom and records what is observable.
// Writes <out>/scenarios.json, <out>/react/<id>.json and <out>/CATALOG.md, using this workspace's
// built react-lang and lang-core. Usage:
//   node capture.mjs --out <dir> [id-filter]      (or: pnpm --filter @openuidev/native-contract capture --out <dir>)
process.env.OPENUI_TELEMETRY_DISABLED = "1";
process.env.DO_NOT_TRACK = "1";
process.env.NODE_ENV = "test";

import { createHash } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { componentZodText, propText, zodText } from "./dsl.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const outAt = args.indexOf("--out");
if (outAt < 0 || !args[outAt + 1]) {
  console.error("usage: node capture.mjs --out <dir> [id-filter]");
  process.exit(2);
}
const OUT = path.resolve(args[outAt + 1]);
args.splice(outAt, 2);
// The workspace packages, through this package's node_modules (pnpm links them to packages/*).
const PKG = path.resolve(HERE, "..");
const RL = fs.realpathSync(path.join(PKG, "node_modules/@openuidev/react-lang"));
const CORE = fs.realpathSync(path.join(PKG, "node_modules/@openuidev/lang-core"));
// react and react-dom from react-lang's folder: the instances its dist imports.
const req = createRequire(path.join(RL, "package.json"));
const reqCore = createRequire(path.join(CORE, "package.json"));

// ── jsdom globals (before react-dom loads) ──
const { JSDOM } = createRequire(path.join(PKG, "package.json"))("jsdom");
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  pretendToBeVisual: true,
  url: "http://localhost/",
});
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (key in globalThis) continue;
  try {
    globalThis[key] = dom.window[key];
  } catch {}
}
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const React = req("react");
const { act } = React;
const { createRoot } = req("react-dom/client");
const zodPkg = path.dirname(reqCore.resolve("zod/package.json"));
const { z } = await import(pathToFileURL(path.join(zodPkg, "v4/index.js")).href);
const RLX = await import(pathToFileURL(path.join(RL, "dist/index.mjs")).href);
const {
  Renderer,
  createLibrary,
  defineComponent,
  defineAction,
  defineFunction,
  action: actionSchema,
  reactive,
  tagSchemaId,
  ACTION_STEPS,
  BuiltinActionType,
  FormNameContext,
  FormValidationContext,
  useCreateFormValidation,
  useFormValidation,
  useFormName,
  useIsStreaming,
  useIsQueryLoading,
  useStateField,
  useTriggerAction,
  useSetDefaultValue,
  parseStructuredRules,
  mergeStatements,
} = RLX;
const REACT_LANG_VERSION = JSON.parse(
  fs.readFileSync(path.join(RL, "package.json"), "utf8"),
).version;
const LANG_CORE_VERSION = JSON.parse(
  fs.readFileSync(path.join(CORE, "package.json"), "utf8"),
).version;
const h = React.createElement;

const { SCENARIOS } = await import(pathToFileURL(path.join(HERE, "scenarios.src.mjs")).href);

// ─────────────────────────── recording ───────────────────────────
let REC = null; // current scenario recorder
function record(kind, payload) {
  if (!REC) return;
  REC.events.push({ step: REC.stepLabel, streaming: REC.isStreaming, kind, ...payload });
}

// ─────────────────────────── value serialization ───────────────────────────
function isElement(v) {
  return v && typeof v === "object" && v.type === "element" && typeof v.typeName === "string";
}
// elDepth: how many element levels to expand; deeper elements become stubs {$component, statementId}.
function ser(v, depth = 0, elDepth = Infinity) {
  if (depth > 40) return "<depth>";
  if (v === undefined) return { $undefined: true };
  if (v === null) return null;
  if (typeof v === "number") {
    if (Number.isNaN(v)) return { $number: "NaN" };
    if (!Number.isFinite(v)) return { $number: String(v) };
    if (Object.is(v, -0)) return { $number: "-0" };
    return v;
  }
  if (typeof v === "string" || typeof v === "boolean") return v;
  if (typeof v === "function") return { $function: true };
  if (Array.isArray(v)) return v.map((x) => ser(x, depth + 1, elDepth));
  if (isElement(v)) {
    const out = { $component: v.typeName };
    if (v.statementId) out.statementId = v.statementId;
    if (v.partial) out.partial = true;
    if (elDepth > 0) out.props = serProps(v.props, depth + 1, elDepth - 1);
    return out;
  }
  if (v.__reactive === "assign") return { $binding: v.target };
  if (Array.isArray(v.steps)) return { $action: v.steps.map((s) => serStep(s, depth + 1)) };
  if (v.k && typeof v.k === "string" && Object.keys(v).length <= 4) return { $ast: v.k };
  const out = {};
  for (const k of Object.keys(v)) out[k] = ser(v[k], depth + 1, elDepth);
  return out;
}
function serProps(props, depth = 0, elDepth = Infinity) {
  const out = {};
  for (const k of Object.keys(props ?? {})) out[k] = ser(props[k], depth, elDepth);
  return out;
}
function serStep(s, depth) {
  const out = {};
  for (const k of Object.keys(s)) {
    if (k === "valueAST") out[k] = "<ast>";
    else out[k] = ser(s[k], depth + 1);
  }
  return out;
}

// ─────────────────────────── zod from DSL ───────────────────────────
const rulesSchema = z
  .object({
    required: z.boolean().optional(),
    email: z.boolean().optional(),
    url: z.boolean().optional(),
    numeric: z.boolean().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
  })
  .optional();

function zt(t, defs) {
  if (typeof t === "string") {
    switch (t) {
      case "string":
        return z.string();
      case "number":
        return z.number();
      case "integer":
        return z.number().int();
      case "boolean":
        return z.boolean();
      case "any":
        return z.any();
      case "null":
        return z.null();
      case "children":
        return z.array(z.any());
      case "action":
        return actionSchema();
      case "rules":
        return rulesSchema;
    }
    throw new Error("unknown type " + t);
  }
  let s;
  if (t.enum)
    s = t.enum.every((v) => typeof v === "string")
      ? z.enum(t.enum)
      : z.union(t.enum.map((v) => z.literal(v)));
  else if ("literal" in t) s = z.literal(t.literal);
  else if (t.array) s = z.array(zt(t.array, defs));
  else if (t.record) s = z.record(z.string(), zt(t.record, defs));
  else if (t.object) s = zObject(t.object, defs);
  else if (t.component) {
    const d = defs.get(t.component);
    if (!d) throw new Error("component used before definition: " + t.component);
    s = d.ref;
  } else if (t.union) s = z.union(t.union.map((x) => zt(x, defs)));
  else if (t.binding) s = zt(t.binding, defs);
  else if (t.nullable) s = zt(t.nullable, defs).nullable();
  else throw new Error("bad type " + JSON.stringify(t));
  if (t.name) tagSchemaId(s, t.name);
  return s;
}
function zProp(pr, defs) {
  if (pr.type === "rules") return rulesSchema;
  let s = zt(pr.type, defs);
  if (pr.default !== undefined) s = s.default(pr.default);
  else if (pr.optional) s = s.optional();
  if (pr.type && pr.type.binding) s = reactive(s);
  if (pr.describe) s = s.describe(pr.describe);
  return s;
}
function zObject(fields, defs) {
  const shape = {};
  for (const f of fields) shape[f.name] = zProp(f, defs);
  return z.object(shape);
}

// ─────────────────────────── test renderers (roles) ───────────────────────────
// Every component renders <oui-c data-type data-sid> and named <oui-p data-k> slots; the
// snapshot reads them back. Handles (press/type/focus/blur/set) live on the DOM node.

function useMark(type, statementId, props, handles, extra) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    if (ref.current) ref.current.__oui = { type, statementId, props, handles, extra };
  });
  return ref;
}
const slot = (k, children) => h("oui-p", { "data-k": k, key: "slot-" + k }, children);
// Meta slots (state the test reads, not content) are left out of `text`.
const meta = (k, children) =>
  h("oui-p", { "data-k": k, "data-meta": "", key: "slot-" + k }, children);
const shell = (ref, type, statementId, slots) =>
  h("oui-c", { ref, "data-type": type, "data-sid": statementId ?? "" }, slots);

function propSlots(props, renderNode, skip = []) {
  return Object.keys(props ?? {})
    .filter((k) => !skip.includes(k))
    .map((k) => slot(k, renderNode(props[k])));
}

function makeRenderer(c) {
  const role = c.role;
  const cfg = c.cfg ?? {};
  const type = c.name;

  if (role === "view")
    return function View({ props, renderNode, statementId }) {
      const ref = useMark(type, statementId, props, {});
      return shell(ref, type, statementId, propSlots(props, renderNode));
    };

  if (role === "inspect")
    return function Inspect({ props, renderNode, statementId }) {
      const key = cfg.key ?? "children";
      const items = props[key];
      const lines = (Array.isArray(items) ? items : items == null ? [] : [items]).map((it) => {
        if (isElement(it)) {
          const pick = cfg.read ? { [cfg.read]: ser(it.props?.[cfg.read]) } : serProps(it.props);
          return `${it.typeName}${JSON.stringify(pick)}`;
        }
        if (Array.isArray(it)) return `array(${it.length})`;
        return `${it === null ? "null" : typeof it}:${JSON.stringify(ser(it))}`;
      });
      const ref = useMark(type, statementId, props, {});
      return shell(ref, type, statementId, [
        slot("inspect", lines.join(" | ")),
        ...(cfg.alsoRender ? [slot(key, renderNode(items))] : []),
      ]);
    };

  if (role === "probe")
    return function Probe({ props, renderNode, statementId }) {
      const loading = useIsQueryLoading();
      const streaming = useIsStreaming();
      const last = React.useRef(null);
      const key = `${loading}/${streaming}`;
      if (last.current !== key) {
        last.current = key;
        record("probe", { loading, isStreaming: streaming });
      }
      const ref = useMark(type, statementId, props, {});
      return shell(ref, type, statementId, [
        meta("loading", String(loading)),
        meta("streaming", String(streaming)),
        ...propSlots(props, renderNode),
      ]);
    };

  if (role === "thrower")
    return function Thrower({ props, renderNode, statementId }) {
      const ref = useMark(type, statementId, props, {});
      if (props.fail) throw new Error(String(props.message ?? "boom"));
      return shell(ref, type, statementId, propSlots(props, renderNode));
    };

  if (role === "form")
    return function FormRole({ props, renderNode, statementId }) {
      const validation = useCreateFormValidation();
      const ref = useMark(type, statementId, props, {});
      return h(
        FormValidationContext.Provider,
        { value: validation },
        h(
          FormNameContext.Provider,
          { value: props.name },
          shell(ref, type, statementId, propSlots(props, renderNode, ["name"])),
        ),
      );
    };

  if (role === "field")
    // react-ui Input semantics: useStateField + register rules after streaming,
    // focus clears the error, change clears it, blur validates the shown value.
    return function FieldRole({ props, renderNode, statementId }) {
      const isStreaming = useIsStreaming();
      const fv = useFormValidation();
      const formName = useFormName();
      const name = props[cfg.nameProp ?? "name"] ?? statementId ?? type;
      const field = useStateField(name, props[cfg.valueProp ?? "value"]);
      const rules = React.useMemo(() => parseStructuredRules(props.rules), [props.rules]);
      const hasRules = rules.length > 0;
      const getFieldValue = RLX.useGetFieldValue();
      if (cfg.storeDefault)
        // react-ui Select/CheckBox style: store the literal once streaming ends
        useSetDefaultValue({
          formName,
          componentType: type,
          name: field.name,
          existingValue: field.isReactive ? null : getFieldValue(formName, field.name),
          defaultValue: field.isReactive ? undefined : props[cfg.valueProp ?? "value"],
        });
      React.useEffect(() => {
        if (!isStreaming && hasRules && fv) {
          fv.registerField(field.name, rules, () => field.value);
          return () => fv.unregisterField(field.name);
        }
        return undefined;
      }, [field.name, field.value, fv, hasRules, isStreaming, rules]);
      const shown = field.value ?? "";
      const handles = {
        type: (text) => {
          if (isStreaming) return "ignored: disabled while streaming";
          field.setValue(text);
          if (hasRules) fv?.clearFieldError(field.name);
        },
        focus: () => {
          if (isStreaming) return "ignored: disabled while streaming";
          fv?.clearFieldError(field.name);
        },
        blur: () => {
          if (isStreaming) return "ignored: disabled while streaming";
          if (hasRules) fv?.validateField(field.name, shown, rules);
        },
      };
      const ref = useMark(type, statementId, props, handles);
      return shell(ref, type, statementId, [
        meta("name", field.name),
        meta("value", JSON.stringify(ser(field.value))),
        meta("reactive", String(field.isReactive)),
        meta("form", formName ?? "(none)"),
        meta("error", fv?.errors?.[field.name] ?? ""),
        meta("disabled", String(isStreaming)),
      ]);
    };

  if (role === "binding")
    // A name-less two-way prop (react: useStateField(propName, props[propName])).
    return function BindingRole({ props, renderNode, statementId }) {
      const isStreaming = useIsStreaming();
      const prop = cfg.prop ?? "value";
      const field = useStateField(prop, props[prop]);
      const handles = {
        set: (v) => field.setValue(v),
      };
      const ref = useMark(type, statementId, props, handles);
      return shell(ref, type, statementId, [
        meta("value", JSON.stringify(ser(field.value))),
        meta("reactive", String(field.isReactive)),
        meta("disabled", String(isStreaming)),
        ...propSlots(props, renderNode, [prop]),
      ]);
    };

  if (role === "button" || role === "trigger" || role === "itembutton")
    return function ButtonRole({ props, renderNode, statementId }) {
      const triggerAction = useTriggerAction();
      const formName = useFormName();
      const isStreaming = useIsStreaming();
      const fv = useFormValidation();
      const label = props.label;
      const onClick = () => {
        let act = props.action;
        if (role === "itembutton")
          act = withItemContext(act, { itemIndex: props.index, itemTitle: label });
        if (role === "button" && fv && (props.variant ?? "primary") === "primary") {
          if (act?.steps) {
            const needs = act.steps.some(
              (s) =>
                s.type === ACTION_STEPS.ToAssistant ||
                s.type === "custom_action" ||
                (s.type === ACTION_STEPS.Run && s.refType === "mutation"),
            );
            if (needs && !fv.validateForm()) return "blocked: form invalid";
          } else if (!fv.validateForm()) return "blocked: form invalid";
        }
        return triggerAction(label, formName, act);
      };
      const handles = {
        press: () => (isStreaming ? "ignored: disabled while streaming" : onClick()),
        forcePress: () => onClick(),
      };
      const ref = useMark(type, statementId, props, handles);
      return shell(ref, type, statementId, [
        slot("label", renderNode(label)),
        meta("disabled", String(isStreaming)),
        meta("form", formName ?? "(none)"),
      ]);
    };

  throw new Error("unknown role " + role);
}

// react-ui cardActionUtils.withItemContext (copied: react-ui is not installed here)
function withItemContext(action, itemContext) {
  const context = Object.fromEntries(
    Object.entries(itemContext).filter(([, v]) => v !== undefined),
  );
  if (action === undefined || action === null)
    return { type: BuiltinActionType.ContinueConversation, params: context };
  if (Array.isArray(action?.steps)) {
    if (Object.keys(context).length === 0) return action;
    const suffix = `Selected item: ${JSON.stringify(context)}`;
    return {
      ...action,
      steps: action.steps.map((step) => {
        if (step.type !== ACTION_STEPS.ToAssistant) return step;
        if (step.context == null) return { ...step, context: suffix };
        const existing =
          typeof step.context === "string" ? step.context : JSON.stringify(step.context);
        return { ...step, context: `${existing}\n${suffix}` };
      }),
    };
  }
  return {
    type: action.type ?? BuiltinActionType.ContinueConversation,
    params: { ...(action.params ?? {}), ...context },
  };
}

// ─────────────────────────── library ───────────────────────────
function buildLibrary(scn) {
  const defs = new Map();
  for (const c of scn.components) {
    const shape = {};
    for (const pr of c.props) shape[pr.name] = zProp(pr, defs);
    const d = defineComponent({
      name: c.name,
      props: z.object(shape),
      description: c.description,
      component: makeRenderer(c),
    });
    defs.set(c.name, d);
  }
  const functions = (scn.functions ?? []).map((f) =>
    defineFunction({
      name: f.name,
      description: f.description ?? f.name,
      params: zObject(f.params, defs),
      ...(f.returns ? { returns: zt(f.returns, defs) } : {}),
      fn: (args) => {
        record("functionCall", { name: f.name, args: ser(args) });
        return f.fn(args);
      },
    }),
  );
  const actions = (scn.actions ?? []).map((a) =>
    defineAction({
      name: a.name,
      description: a.description ?? a.name,
      params: zObject(a.params, defs),
    }),
  );
  const library = createLibrary({
    root: scn.root ?? scn.components[scn.components.length - 1].name,
    components: [...defs.values()],
    ...(functions.length ? { functions } : {}),
    ...(actions.length ? { actions } : {}),
  });
  return library;
}

// ─────────────────────────── tools ───────────────────────────
// Real time is scaled (settles, waits and tool delays alike) as the native suites scale theirs, so
// react's own render time (act(), jsdom) stays small against a step on a slow or loaded machine:
// OPENUI_CONTRACT_TIME_SCALE, default 3. A refresh interval is written in seconds in the program and
// cannot scale: tools-refresh-interval runs at 1.
const TIME_SCALE = Number(process.env.OPENUI_CONTRACT_TIME_SCALE) || 3;
let scale = TIME_SCALE;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * scale));
function buildTools(scn) {
  if (scn.toolProvider === null) return null;
  const map = {};
  for (const [name, t] of Object.entries(scn.tools ?? {})) {
    let n = 0;
    map[name] = async (args) => {
      const call = ++n;
      record("toolCall", { tool: name, call, args: ser(args) });
      const delay = Array.isArray(t.delays) ? (t.delays[call - 1] ?? 0) : (t.delayMs ?? 0);
      if (delay) await sleep(delay);
      const fails = Array.isArray(t.failCalls) ? t.failCalls.includes(call) : !!t.throws;
      if (fails) {
        record("toolResult", { tool: name, call, ok: false, error: t.throws ?? "failed" });
        throw new Error(t.throws ?? "failed");
      }
      const value = typeof t.returns === "function" ? t.returns(args, call) : t.returns;
      record("toolResult", { tool: name, call, ok: true, value: ser(value) });
      return value;
    };
  }
  return map;
}

// ─────────────────────────── snapshot ───────────────────────────
function snapNode(el) {
  const items = [];
  let text = "";
  const flush = () => {
    if (text) items.push(text);
    text = "";
  };
  for (const ch of el.childNodes) {
    if (ch.nodeType === 3) text += ch.nodeValue;
    else if (ch.nodeType === 1) {
      const tag = ch.tagName.toLowerCase();
      if (tag === "oui-c") {
        flush();
        items.push(snapComp(ch));
      } else if (tag === "oui-p") {
        flush();
        items.push({ slot: ch.getAttribute("data-k"), items: snapNode(ch) });
      } else {
        // Renderer's own wrappers (View, spinner): keep their content, mark hidden/dimmed
        const inner = snapNode(ch);
        const attrs = {};
        if (ch.hasAttribute("hidden")) attrs.hidden = true;
        if (ch.getAttribute("aria-busy") === "true") attrs.busy = true;
        if (ch.getAttribute("role") === "progressbar" || /spinner/i.test(ch.className || ""))
          attrs.spinner = true;
        if (Object.keys(attrs).length) {
          flush();
          items.push({ wrapper: attrs, items: inner });
        } else {
          for (const x of inner) {
            if (typeof x === "string") text += x;
            else {
              flush();
              items.push(x);
            }
          }
        }
      }
    }
  }
  flush();
  return items;
}
function snapComp(el) {
  const m = el.__oui ?? {};
  const out = { type: el.getAttribute("data-type") };
  const sid = el.getAttribute("data-sid");
  if (sid) out.statementId = sid;
  out.props = serProps(m.props, 0, 1);
  const slots = {};
  for (const it of snapNode(el)) {
    if (it && it.slot !== undefined) {
      const v = it.items;
      if (v.length === 0) continue;
      slots[it.slot] = v.length === 1 && typeof v[0] === "string" ? v[0] : v;
    }
  }
  out.rendered = slots;
  return out;
}
function textOf(el) {
  const c = el.cloneNode(true);
  for (const m of c.querySelectorAll("[data-meta]")) m.remove();
  return (c.textContent ?? "").replace(/\s+/g, " ").trim();
}

function findTarget(container, target) {
  const all = [...container.querySelectorAll("oui-c")];
  let found;
  if (target.startsWith("@"))
    found = all.filter((e) => e.getAttribute("data-sid") === target.slice(1));
  else {
    const [t, n] = target.split("#");
    found = all.filter((e) => e.getAttribute("data-type") === t);
    if (n) found = found.slice(Number(n) - 1, Number(n));
  }
  return found[0] ?? null;
}

// ─────────────────────────── run one scenario ───────────────────────────
async function runMerge(scn) {
  const { existing, patch, rootId } = scn.merge;
  let output, error;
  try {
    output =
      rootId === undefined
        ? mergeStatements(existing, patch)
        : mergeStatements(existing, patch, rootId);
  } catch (e) {
    error = String(e?.message ?? e);
  }
  return {
    id: scn.id,
    reactLang: REACT_LANG_VERSION,
    langCore: LANG_CORE_VERSION,
    merge: { existing, patch, ...(rootId !== undefined ? { rootId } : {}) },
    ...(error !== undefined ? { threw: error } : { output }),
    summary: { finalText: error !== undefined ? `threw: ${error}` : output },
  };
}

async function runScenario(scn) {
  if (scn.merge) return runMerge(scn);
  scale = scn.id === "tools-refresh-interval" ? 1 : TIME_SCALE;
  const library = buildLibrary(scn);
  const spec = library.toSpec();
  REC = { events: [], stepLabel: "mount", isStreaming: false };
  const steps = [];
  const consoleSeen = [];
  const origWarn = console.warn;
  const origErr = console.error;
  console.warn = (...a) => {
    const s = a.map(String).join(" ");
    if (s.includes("[openui]")) record("console", { level: "warn", message: s });
  };
  console.error = (...a) => {
    const s = a.map((x) => (x instanceof Error ? x.message : String(x))).join(" ");
    if (s.includes("[openui]")) record("console", { level: "error", message: s });
    else consoleSeen.push(s.slice(0, 200));
  };

  let tools = buildTools(scn);
  let lastState = null;
  const container = document.createElement("div");
  document.body.appendChild(container);
  let root = createRoot(container);
  let response = "";
  let isStreaming = false;
  let initialState = scn.initialState;
  let mounted = false;

  const onAction = (e) => record("onAction", { event: ser(e) });
  const onStateUpdate = (s) => {
    lastState = JSON.parse(JSON.stringify(s));
    record("onStateUpdate", { state: ser(s) });
  };
  const onError = (errs) =>
    record("onError", { codes: errs.map((e) => e.code), errors: errs.map((e) => ser(e)) });

  const render = () =>
    root.render(
      h(Renderer, {
        response,
        library,
        isStreaming,
        onAction,
        onStateUpdate,
        onError,
        toolProvider: tools,
        initialState,
        publishObservability: false,
      }),
    );

  // Plan: chunk steps (streaming) first when the scenario streams, then its interactions.
  const plan = [];
  const userSteps = scn.steps ?? [];
  if (!userSteps.some((s) => "chunk" in s)) {
    if (scn.chunks) {
      for (const c of scn.chunks) plan.push({ chunk: c });
      plan.push({ end: true });
    } else plan.push({ mount: true });
  }
  plan.push(...userSteps);

  let i = 0;
  for (const step of plan) {
    i++;
    const label = `${i}:${stepName(step)}`;
    REC.stepLabel = label;
    let result;
    await act(async () => {
      if ("chunk" in step) {
        response = response + step.chunk;
        isStreaming = true;
        REC.isStreaming = true;
        render();
        mounted = true;
      } else if (step.end) {
        isStreaming = false;
        REC.isStreaming = false;
        render();
      } else if (step.mount) {
        response = scn.program;
        isStreaming = false;
        render();
        mounted = true;
      } else if (step.rerender) {
        const r = step.rerender;
        if (r.program !== undefined) response = r.program;
        if (r.isStreaming !== undefined) {
          isStreaming = r.isStreaming;
          REC.isStreaming = isStreaming;
        }
        if (r.newToolsIdentity) tools = buildTools(scn);
        render();
      } else if (step.edit !== undefined) {
        // An incremental edit: the host merges the patch into the current text and renders the result.
        response = mergeStatements(response, step.edit, step.rootId ?? "root") + "\n";
        result = response;
        render();
      } else if (step.unmount) {
        root.unmount();
        mounted = false;
      } else if (step.remount) {
        if (mounted) root.unmount();
        root = createRoot(container);
        initialState =
          step.remount.initialState === "$lastState" ? lastState : step.remount.initialState;
        tools = buildTools(scn);
        if (step.remount.program !== undefined) response = step.remount.program;
        isStreaming = false;
        REC.isStreaming = false;
        render();
        mounted = true;
      } else if (step.wait !== undefined) {
        await sleep(step.wait);
      } else {
        const kind = ["press", "forcePress", "type", "focus", "blur", "set"].find((k) => k in step);
        const el = findTarget(container, step[kind]);
        if (!el) result = `target not found: ${step[kind]}`;
        else {
          const fn = el.__oui?.handles?.[kind];
          if (!fn) result = `no ${kind} handle on ${step[kind]}`;
          else {
            const arg = kind === "type" ? step.text : kind === "set" ? step.value : undefined;
            const r = fn(arg);
            // A press returns triggerAction's promise: not awaited, so a later step can act
            // while a mutation is in flight (a user can tap again or leave).
            if (r && typeof r.then === "function") {
              result = "plan started";
              r.then(
                () => record("planDone", { target: step[kind] }),
                (e) => record("planThrew", { error: String(e) }),
              );
            } else result = r;
          }
        }
      }
    });
    await act(async () => {
      await sleep(step.settle ?? scn.settle ?? 15);
    });
    const tree = snapNode(container);
    const stepOut = {
      step: label,
      input: ser(step),
      isStreaming,
      ...(result !== undefined ? { result: ser(result) } : {}),
      tree,
      text: textOf(container),
      events: REC.events.filter((e) => e.step === label).map(({ step, ...rest }) => rest),
    };
    steps.push(stepOut);
  }
  // Late events (after the last step's settle) are attached to the last step already.
  if (mounted) await act(async () => root.unmount());
  container.remove();
  console.warn = origWarn;
  console.error = origErr;
  const all = REC.events;
  REC = null;

  const lastErr = [...all].reverse().find((e) => e.kind === "onError");
  return {
    id: scn.id,
    reactLang: REACT_LANG_VERSION,
    langCore: LANG_CORE_VERSION,
    jsonSchemaDefsOrder: Object.keys(library.toJSONSchema().$defs ?? {}),
    signatures: Object.fromEntries(
      Object.entries(spec.components ?? {}).map(([k, v]) => [k, v.signature]),
    ),
    ...(spec.functions
      ? {
          functionSignatures: Object.fromEntries(
            Object.entries(spec.functions).map(([k, v]) => [k, v.signature]),
          ),
        }
      : {}),
    ...(spec.actions
      ? {
          actionSignatures: Object.fromEntries(
            Object.entries(spec.actions).map(([k, v]) => [k, v.signature]),
          ),
        }
      : {}),
    steps,
    summary: {
      finalText: steps[steps.length - 1]?.text ?? "",
      finalErrorCodes: lastErr ? lastErr.codes : [],
      onErrorCalls: all
        .filter((e) => e.kind === "onError")
        .map((e) => ({ step: e.step, streaming: e.streaming, codes: e.codes })),
      onAction: all
        .filter((e) => e.kind === "onAction")
        .map((e) => ({
          step: e.step,
          type: e.event.type,
          humanFriendlyMessage: e.event.humanFriendlyMessage,
          params: e.event.params,
          formName: e.event.formName,
        })),
      onStateUpdateCount: all.filter((e) => e.kind === "onStateUpdate").length,
      lastState: ser(lastState),
      toolCalls: all
        .filter((e) => e.kind === "toolCall")
        .map((e) => ({ step: e.step, tool: e.tool, args: e.args })),
      ...(consoleSeen.length ? { reactConsoleErrors: [...new Set(consoleSeen)].slice(0, 5) } : {}),
    },
  };
}
function stepName(s) {
  if ("chunk" in s)
    return `chunk ${JSON.stringify(s.chunk.length > 30 ? s.chunk.slice(0, 30) + "…" : s.chunk)}`;
  const k = Object.keys(s).filter((x) => x !== "settle")[0];
  const v = s[k];
  return v === true
    ? k
    : `${k} ${typeof v === "object" ? JSON.stringify(v).slice(0, 60) : v}${s.text !== undefined ? " " + JSON.stringify(s.text) : ""}${s.value !== undefined && k === "set" ? " " + JSON.stringify(s.value) : ""}`;
}

// ─────────────────────────── scenarios.json ───────────────────────────
function scenarioJson(scn) {
  if (scn.merge)
    return {
      id: scn.id,
      area: scn.area,
      title: scn.title,
      merge: scn.merge,
      observationKeys: ["output"],
      observe: scn.observe,
      ...(scn.native ? { nativeNotes: scn.native } : {}),
    };
  const library = {
    components: scn.components,
    ...(scn.functions
      ? {
          functions: scn.functions.map((f) => ({
            ...f,
            fn: undefined,
            fnSource: f.fn.toString(),
          })),
        }
      : {}),
    ...(scn.actions ? { actions: scn.actions } : {}),
    zod: [
      ...scn.components.map(componentZodText),
      ...(scn.functions ?? []).map(
        (f) =>
          `defineFunction({ name: ${JSON.stringify(f.name)}, params: z.object({ ${f.params.map(propText).join(", ")} })${f.returns ? `, returns: ${zodText(f.returns)}` : ""}, fn: ${f.fn.toString()} })`,
      ),
      ...(scn.actions ?? []).map(
        (a) =>
          `defineAction({ name: ${JSON.stringify(a.name)}, params: z.object({ ${a.params.map(propText).join(", ")} }) })`,
      ),
    ],
  };
  return {
    id: scn.id,
    area: scn.area,
    title: scn.title,
    program: scn.program,
    ...(scn.chunks ? { chunks: scn.chunks } : {}),
    root: scn.root ?? scn.components[scn.components.length - 1].name,
    library,
    // What the native suites' generated libraries were made from (their gen.py copies it): a
    // mismatch at test time means "re-run gen.py". The library JSON includes the function bodies.
    libraryHash: createHash("sha256").update(JSON.stringify(library)).digest("hex").slice(0, 16),
    ...(scn.tools
      ? {
          tools: Object.fromEntries(
            Object.entries(scn.tools).map(([k, t]) => [
              k,
              {
                ...t,
                returns:
                  typeof t.returns === "function" ? { fnSource: t.returns.toString() } : t.returns,
              },
            ]),
          ),
        }
      : {}),
    ...(scn.toolProvider === null ? { toolProvider: null } : {}),
    ...(scn.initialState ? { initialState: scn.initialState } : {}),
    steps: scn.steps ?? [],
    observationKeys: [
      "tree",
      "text",
      "props",
      "onError",
      ...((scn.steps ?? []).some((x) => "press" in x || "forcePress" in x) ? ["onAction"] : []),
      ...((scn.steps ?? []).some((x) =>
        ["type", "set", "press", "forcePress", "remount"].some((k) => k in x),
      ) || scn.initialState
        ? ["onStateUpdate"]
        : []),
      ...(scn.tools || scn.toolProvider === null ? ["toolCalls", "toolResults"] : []),
      ...(scn.functions ? ["functionCalls"] : []),
      ...(scn.components.some((c) => c.role === "probe") ? ["probe"] : []),
      "signatures",
      "jsonSchemaDefsOrder",
    ],
    observe: scn.observe,
    ...(scn.native ? { nativeNotes: scn.native } : {}),
  };
}

// ─────────────────────────── main ───────────────────────────
const filter = args[0];
const list = SCENARIOS.filter((s) => !filter || s.id.includes(filter));
const ids = new Set();
for (const s of SCENARIOS) {
  if (ids.has(s.id)) throw new Error("duplicate id " + s.id);
  ids.add(s.id);
}
fs.mkdirSync(path.join(OUT, "react"), { recursive: true });
let failed = 0;
for (const scn of list) {
  try {
    const res = await runScenario(scn);
    fs.writeFileSync(
      path.join(OUT, "react", `${scn.id}.json`),
      JSON.stringify(res, null, 2) + "\n",
    );
    process.stdout.write(`ok   ${scn.id}  ${res.summary.finalText.slice(0, 70)}\n`);
  } catch (e) {
    failed++;
    process.stdout.write(`FAIL ${scn.id}: ${e.stack}\n`);
  }
}
if (!filter) {
  fs.writeFileSync(
    path.join(OUT, "scenarios.json"),
    JSON.stringify(
      {
        version: 1,
        reactLang: REACT_LANG_VERSION,
        langCore: LANG_CORE_VERSION,
        scenarios: SCENARIOS.map(scenarioJson),
      },
      null,
      2,
    ) + "\n",
  );
}
if (!filter && !failed) {
  const { writeCatalog } = await import(pathToFileURL(path.join(HERE, "catalog.mjs")).href);
  writeCatalog(OUT);
}
console.log(`${list.length - failed}/${list.length} captured`);
process.exit(failed ? 1 : 0);
