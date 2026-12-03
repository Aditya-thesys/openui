// Language-neutral scenario DSL. Pure data helpers: no React, no zod.
// The same shapes go to scenarios.json for the Swift and Kotlin test generators.

export const S = "string";
export const N = "number";
export const INT = "integer";
export const B = "boolean";
export const ANY = "any"; // z.any()  -> `any`
export const CHILDREN = "children"; // z.array(z.any()) -> `any[]`
export const ACTION = "action"; // react-lang action() -> `ActionExpression`
export const RULES = "rules"; // react-ui rulesSchema (always optional)

export const arr = (of) => ({ array: of });
export const rec = (of) => ({ record: of });
export const obj = (fields, name) => ({ object: fields, ...(name ? { name } : {}) });
export const en = (values, name) => ({ enum: values, ...(name ? { name } : {}) });
export const lit = (value) => ({ literal: value });
export const ref = (component) => ({ component });
export const uni = (of, name) => ({ union: of, ...(name ? { name } : {}) });
/** `.nullable()`: the type or null (a native optional). */
export const nul = (of) => ({ nullable: of });
export const bind = (of) => ({ binding: of });

/** Required prop / field. */
export const p = (name, type, extra = {}) => ({ name, type, ...extra });
/** Optional prop / field (`default` makes it optional too). */
export const o = (name, type, extra = {}) => ({ name, type, optional: true, ...extra });

/**
 * A component. role says what the test renderer does (see roles in PORTING.md):
 * view (default), inspect, field, form, button, trigger, itembutton, binding, probe, thrower.
 */
export const comp = (name, props, extra = {}) => ({
  name,
  description: extra.description ?? `${name} test component`,
  props,
  role: extra.role ?? "view",
  ...(extra.cfg ? { cfg: extra.cfg } : {}),
});

// ── Reusable test components ──
export const Text = comp("Text", [p("text", S)]);
export const Stack = comp("Stack", [p("children", CHILDREN)]);
export const Field = (extra = {}) =>
  comp(extra.name ?? "Field", [p("name", S), o("rules", RULES), o("value", bind(S))], {
    role: "field",
    cfg: { nameProp: "name", valueProp: "value", ...(extra.cfg ?? {}) },
  });
export const Form = comp("Form", [p("name", S), p("fields", CHILDREN), o("buttons", CHILDREN)], {
  role: "form",
  description: "Form: fields drawn inside store under name and validate together (react-ui Form)",
});
export const Button = comp(
  "Button",
  [p("label", S), o("action", ACTION), o("variant", en(["primary", "secondary"]))],
  { role: "button", description: "Button with react-ui Button semantics" },
);
export const Probe = comp("Probe", [o("label", S)], {
  role: "probe",
  description: "Shows useIsQueryLoading / useIsStreaming",
});

/** Render a type as zod source text (for CATALOG.md and scenarios.json). */
export function zodText(t) {
  if (typeof t === "string") {
    return {
      string: "z.string()",
      number: "z.number()",
      integer: "z.number().int()",
      boolean: "z.boolean()",
      any: "z.any()",
      null: "z.null()",
      children: "z.array(z.any())",
      action: "action()",
      rules: "rulesSchema",
    }[t];
  }
  let s;
  if (t.enum) {
    s = t.enum.every((v) => typeof v === "string")
      ? `z.enum(${JSON.stringify(t.enum)})`
      : `z.union([${t.enum.map((v) => `z.literal(${JSON.stringify(v)})`).join(", ")}])`;
  } else if ("literal" in t) s = `z.literal(${JSON.stringify(t.literal)})`;
  else if (t.array) s = `z.array(${zodText(t.array)})`;
  else if (t.record) s = `z.record(z.string(), ${zodText(t.record)})`;
  else if (t.object) s = `z.object({ ${t.object.map(propText).join(", ")} })`;
  else if (t.component) s = `${t.component}.ref`;
  else if (t.union) s = `z.union([${t.union.map(zodText).join(", ")}])`;
  else if (t.binding) s = zodText(t.binding);
  else if (t.nullable) s = `${zodText(t.nullable)}.nullable()`;
  else throw new Error("bad type " + JSON.stringify(t));
  if (t.name) s = `tagSchemaId(${s}, ${JSON.stringify(t.name)})`;
  return s;
}

export function propText(pr) {
  let s = zodText(pr.type);
  if (pr.type === RULES) return `${pr.name}: rulesSchema /* optional */`;
  if (pr.default !== undefined) s += `.default(${JSON.stringify(pr.default)})`;
  else if (pr.optional) s += ".optional()";
  if (pr.type && pr.type.binding) s = `reactive(${s})`;
  if (pr.describe) s += `.describe(${JSON.stringify(pr.describe)})`;
  return `${safeKey(pr.name)}: ${s}`;
}

const safeKey = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k));

export function componentZodText(c) {
  return `defineComponent({ name: ${JSON.stringify(c.name)}, props: z.object({ ${c.props
    .map(propText)
    .join(", ")} }) })  // role: ${c.role}${c.cfg ? " " + JSON.stringify(c.cfg) : ""}`;
}
