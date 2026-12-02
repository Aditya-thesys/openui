# Porting the contract suite to Swift and Kotlin

Input: `scenarios.json` (one entry per scenario). Reference: `react/<id>.json` (what react-lang 1.2.0 did).
Each native test builds the scenario's library, renders the program in `OpenUIView`, runs the steps, writes its
observations in the capture's shapes (section 4) and has `scripts/compare.mjs` judge them against the react capture.
A difference is a bug unless `intended-diffs.json` pins it: there it is the native value of that observation,
the same for every platform, with the owner verdict that keeps it.

## 1. The library

`library.components[]` lists, in registration order, `{name, description, props[], role, cfg?}`. The root is
`root`. Each prop is `{name, type, optional?, default?, describe?}`. Types:

| scenarios.json type                                 | zod (react)                       | Swift                                | Kotlin                                        |
| --------------------------------------------------- | --------------------------------- | ------------------------------------ | --------------------------------------------- |
| `"string"` / `"number"` / `"integer"` / `"boolean"` | `z.string()` … `z.number().int()` | `String` / `Double` / `Int` / `Bool` | `String` / `Double` / `Int` / `Boolean`       |
| `"any"`                                             | `z.any()`                         | `OpenUIValue`                        | `OpenUIValue`                                 |
| `"children"`                                        | `z.array(z.any())`                | `OpenUIChildren`                     | `OpenUIChildren`                              |
| `"action"`                                          | `action()`                        | `OpenUIActionPlan?`                  | `OpenUIActionPlan? = null`                    |
| `"rules"`                                           | react-ui `rulesSchema`            | `OpenUIRules?`                       | `OpenUIRules? = null`                         |
| `{enum: [...], name?}`                              | `z.enum` / literal union          | `enum: String, OpenUIChoice`         | `enum class` (+ `@OpenUIName` per entry)      |
| `{literal: v}`                                      | `z.literal`                       | a union case                         | `@OpenUIName("v") data object` case           |
| `{array: T}` / `{record: T}`                        | `z.array` / `z.record`            | `[T]` / `[String: T]`                | `List<T>` / `Map<String, T>`                  |
| `{object: fields, name?}`                           | `z.object`                        | `@OpenUIModel(.inline) struct`       | plain `data class`                            |
| `{component: "X"}`                                  | `X.ref`                           | the component type `X`               | `XComponent`                                  |
| `{union: [...], name?}`                             | `z.union`                         | `@OpenUIModel enum`                  | `sealed interface`                            |
| `{binding: T}`                                      | `reactive(T)`                     | `@OpenUIBinding var`                 | `OpenUIBinding<T>` (nullable T when optional) |
| `name` on a type                                    | `tagSchemaId`                     | `@OpenUIName` on the type            | `@OpenUIName` on the type                     |

A component whose only job is data (`Series`, `Point`) is a model natively (`@OpenUIModel`); react has no models,
so react's tree also shows them rendered. Compare model props through the parent's props, not the tree.

`library.functions[]` gives params, `returns` and `fnSource` (the JS body; port it by hand, it is always tiny).
`library.actions[]` gives custom action params. `tools` gives each tool's behaviour: `returns` (a value, or
`{fnSource}` of `(args, call) => value`, `call` counting from 1), `throws` (message), `failCalls` (which calls
fail), `delayMs` or `delays[]` (per call). `toolProvider: null` means no provider at all.

## 2. Roles: the test components

Each component has a `role`. Write one small native test component per role, generic over the props:

| role         | does                                                                                                                                                                                                                                                            | react source of the semantics                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `view`       | draws every prop with `OpenUIRender` into a named slot                                                                                                                                                                                                          | `renderNode(props[k])`                                                              |
| `inspect`    | for `cfg.key`, writes one line per child: `Type{props json}`, `string:"s"`, `null:null`, `array(n)`                                                                                                                                                             | reads `child.typeName`, `child.props`                                               |
| `field`      | a form field: `cfg.nameProp` (name, or the statement id when absent), `cfg.valueProp`, `rules`; `type` writes the value and clears the error, `focus` clears the error, `blur` validates the shown value; `cfg.storeDefault` stores the literal after streaming | react-ui `Input` (`useStateField` + `useFormValidation`); Select for `storeDefault` |
| `form`       | opens a form named by its `name` prop around its other props                                                                                                                                                                                                    | react-ui `Form` (`FormNameContext` + `useCreateFormValidation`)                     |
| `button`     | press: if inside a form and variant is primary (default), validate first when the plan has `@ToAssistant`, a library action or a mutation run, or when there is no plan; then trigger(label, plan)                                                              | react-ui `Button` = native `trigger(label, action, validateForm: true)`             |
| `trigger`    | press: trigger(label, plan) with no validation                                                                                                                                                                                                                  | `useTriggerAction()` directly                                                       |
| `itembutton` | press: trigger with item context `{itemIndex: index, itemTitle: label}`                                                                                                                                                                                         | react-ui `withItemContext`                                                          |
| `binding`    | a name-less two-way prop `cfg.prop`; `set` writes it                                                                                                                                                                                                            | `useStateField(propName, props[propName])`                                          |
| `probe`      | shows query-loading and streaming flags                                                                                                                                                                                                                         | `useIsQueryLoading`, `useIsStreaming`                                               |
| `thrower`    | throws while rendering when `fail`                                                                                                                                                                                                                              | react only; natively not applicable                                                 |

Every press honours `disabled` (true while streaming) except `forcePress`, which calls the trigger anyway (what a
stale closure or a programmatic call would do).

## 3. Steps

Without `chunk` steps (and without `chunks`), the program is mounted complete (`isStreaming: false`). With `chunks`,
each chunk is appended with `isStreaming: true`, then the stream ends; explicit `chunk`/`end` steps in `steps`
interleave interactions with the stream.

| step                                                      | native action                                                                                                                                                    |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{chunk}` / `{end}`                                       | pass the text so far with `isStreaming` true / false                                                                                                             |
| `{press: T}` / `{forcePress: T}`                          | the component's trigger; do not await the plan (a later step may act while it runs)                                                                              |
| `{type: T, text}`                                         | write the field value (`field.value = text`)                                                                                                                     |
| `{focus: T}` / `{blur: T}`                                | `field.focusChanged(true)` / `(false)`                                                                                                                           |
| `{set: T, value}`                                         | write the binding                                                                                                                                                |
| `{rerender: {program?, isStreaming?, newToolsIdentity?}}` | new source text / streaming flag / a new tool-handler value                                                                                                      |
| `{edit: patch, rootId?}`                                  | an incremental edit: `mergeStatements(currentText, patch, rootId ?? "root") + "\n"` becomes the new text, not streaming (the merged text is the step's `result`) |
| `{unmount}`                                               | remove the view                                                                                                                                                  |
| `{remount: {initialState}}`                               | a fresh view; `"$lastState"` is the last `onStateUpdate` payload                                                                                                 |
| `{wait: ms}`                                              | let real (or virtual) time pass                                                                                                                                  |
| `settle` on any step                                      | how long to settle after it (default 15 ms)                                                                                                                      |

Targets: `Type` is the first instance of that component in document order, `Type#n` the n-th (1-based), `@id` the
one drawn for statement `id` (`\.openUIStatementId` / `LocalOpenUIStatementId`).

After every step, let the runtime settle (tasks, query fetches, recomposition), then snapshot.

## 4. Observations

`react/<id>.json` has `steps[]`, each with `tree`, `text`, `events` (in order) and `result`, plus `signatures`,
`functionSignatures`, `actionSignatures`, `jsonSchemaDefsOrder` and a `summary`. A native suite writes the same
shapes (`steps[]` with `step`, `result`, `tree`, `text`, `events`; its library's exported `spec`), and
`scripts/compare.mjs` compares them. Every scenario compares every observation:

- **`text`**: the visible text of the content slots, whitespace collapsed.
- **`tree`**: components in document order, `{type, statementId?, props, rendered: {slot: …}}`. `rendered` has the
  content slots (each prop drawn into a named slot) and the meta slots the role adds (`name`, `value`, `reactive`,
  `form`, `error`, `disabled`, `loading`, `streaming`; an empty one is no slot). The shape (types, statement ids,
  nesting, slots and meta slots) is compared as a whole; then each component's `value` and props.
- **`props`**: what the component received at its last render in that step. Natively: the stored properties
  of the Swift struct when `body` runs, and the parameters of the Kotlin composable. Encodings: a child component is
  `{$component, statementId?, partial?, props}` (one level deep); a plan is `{$action: [steps]}`; rules are the
  rules object; a bound `$var` is `{$binding: "$name"}`; `{$undefined: true}` is a present key holding `undefined`;
  `{$number: "NaN"}` for non-finite numbers.
- **`events`** of each step, in order, with their `streaming` flag: `onError` (`codes` and every error field by
  field), `onAction` (`{event: {type, params, humanFriendlyMessage, formName, formState}}`), `onStateUpdate`
  (`{state}`), `toolCall` (`{tool, call, args}`) and `toolResult` (`{tool, call, ok, value|error}`). A step's events
  are the ones recorded until its snapshot. Native mapping of actions: `continue_conversation` =
  `ContinueConversation` / `.continueConversation`; a library action = `Custom(name, params)` / `.custom`;
  `open_url` = Kotlin `OpenUrl(url)`, while Swift sends links to the `openURL` environment value (record its URLs).
- **`result`** of each step: what the handle returned (`blocked: form invalid`, `plan started`, `ignored: disabled
while streaming`, `target not found: …`; the merged text of an edit), null when nothing.
- **`probe`** (`{loading, isStreaming}` transitions) and **`functionCall`** (`{name, args}`) events.
- **Signatures and `$defs`**: the prompt signature of every component, function and action, and the key order of
  the library JSON Schema `$defs` (natively: the exported spec); lang-core must build a prompt from the spec.

`compare.mjs` lists its normalisations by name (`RULES`): absent = undefined = null, no `componentType`, child
references one level deep without their drawn parts, models as data, the loading wrapper, meta `value` as a value
(react's null equals the type's empty value), `reactive` and two-way props through `value`, react's doubled
`onStateUpdate` per edit counted once (owner verdict f), open_url form fields, react's console and plan-completion
events, probe transitions, function calls as a set, and typed Boolean fields.

## 5. mergeStatements scenarios

Scenarios with a `merge` field (`existing`, `patch`, optional `rootId`) render nothing: call the native
`mergeStatements` (Swift `OpenUILang` Merge.swift, Kotlin `openui-lang` Merge.kt) and compare its string with
`react/<id>.json` `output` byte for byte (no trailing newline). A `threw` field would mean react threw.

## 6. Where react is not the target

`CATALOG.md` opens with the react behaviours that look accidental (unions not validated, tool data drawn as
components, runtime values never coerced, writes accepted while streaming, the doubled `onStateUpdate`, `onError([])`
at mount). Where the owner decided the natives keep their own behaviour, `intended-diffs.json` pins it: per
scenario the verdict, the reason and `native`, the native value of each observation that differs (keys as
`compare.mjs` prints them: `step 2 tree`, `step 1 Card#3 props.image`, `step 4 events`, `output`, …). The
scenario passes as INTENDED-DIFF only when the native observations equal react's with exactly those values
replaced; a pin that equals react's value, or one no longer seen, fails. `notApplicable` lists the scenarios a
native cannot run (`errors-render-error`).

## 7. Regenerating

`scenarios.json`, `react/<id>.json` and `CATALOG.md` are not checked in: the native test suites write them at test
time with this package (see `README.md`). By hand, from the repository root:

```sh
pnpm install --filter "@openuidev/native-contract..."
pnpm --filter "@openuidev/native-contract^..." build
pnpm --filter @openuidev/native-contract capture --out <dir>   # add an id substring to capture a subset
```

Scenarios live in `scripts/scenarios.src.mjs` (DSL in `scripts/dsl.mjs`); the hand-written findings in
`scripts/findings.mjs`.
