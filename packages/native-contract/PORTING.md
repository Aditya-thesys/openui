# Porting the contract suite to Swift and Kotlin

Input: `scenarios.json` (one entry per scenario). Reference: `react/<id>.json` (what react-lang 1.2.0 did).
Each native test builds the scenario's library, renders the program in `OpenUIView`, runs the steps, and compares
its observations with the react capture. Every mismatch gets one of three verdicts: equal, documented deviation
(name it in the README's deviation list), or bug. Keep that verdict in the test as an explicit
`expectDeviation("reason")`, not a silently loosened assert.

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

## 4. Observations (`observationKeys`)

`react/<id>.json` has `steps[]`, each with `tree`, `text`, `events` (in order), plus a `summary`.

- **`text`**: the visible text of the content slots, whitespace collapsed. The first thing to compare.
- **`tree`**: components in document order, `{type, statementId?, props, rendered: {slot: …}}`. `rendered` has the
  content slots (each prop drawn with `OpenUIRender`) and meta slots the role adds (`value`, `error`, `reactive`,
  `form`, `disabled`, `loading`, `streaming`).
- **`props`**: what the component received at its last render in that step. Natively: the stored properties
  of the Swift struct when `body` runs, and the parameters of the Kotlin composable (equal to the `XComponent`
  fields). Encodings: a child component is `{$component, statementId?, partial?, props}` (one level deep; the
  child's own node has its full props); a plan is `{$action: [steps]}` (natively compare the step list a plan holds,
  or the events it produces); a bound `$var` is `{$binding: "$name"}`; `{$undefined: true}` is a present key holding
  `undefined`; `{$number: "NaN"}` for non-finite numbers. Natively, absent, `undefined` and `null` all read as
  nil/null: compare them as equal unless the scenario is about that difference
  (`props-optional-*`, `props-default-*`). `partial` is informational.
- **`onError`**: every call with its list (`codes` and full `errors`) and the step it happened in, `streaming`
  telling whether the message was streaming then. Compare the sequence of code lists; then `message`, `hint`,
  `path`, `statementId`, `component`, `toolName`, `severity`. Native `source` and `code` use the same wire strings.
- **`onAction`**: `{type, params, humanFriendlyMessage, formName, formState}`. Native mapping:
  `continue_conversation` = `ContinueConversation` / `.continueConversation`; a library action = `Custom(name,
params)` / `.custom` (or the typed handler); `open_url` = Kotlin `OpenUrl(url)`, while Swift sends links to the
  `openURL` environment value (install one in the test and record its URLs as the open_url events).
- **`onStateUpdate`**: each payload. Natively compare `state.toJson()`; react's `componentType` key (undefined or a
  component name) has no native counterpart. Call counts differ by design (react: twice per field edit); compare
  the last payload and whether a call happened at all.
- **`toolCalls` / `toolResults`**: `{tool, call, args}` and `{ok, value|error}` in order. Native: record inside the
  tool handler.
- **`functionCalls`**: arguments each library function received, per evaluation. Counts are implementation detail;
  compare the argument values.
- **`probe`**: transitions of `{loading, isStreaming}` seen by the probe (`\.openUIQueryLoading`,
  `LocalOpenUIQueryLoading.current`, `\.openUIIsStreaming`, `LocalOpenUIIsStreaming.current`).
- **`signatures`, `jsonSchemaDefsOrder`**: the prompt signature per component and the key order of the library
  JSON Schema `$defs` (natively: the exported spec).
- **`result`** on a step: what the handle returned (`blocked: form invalid`, `ignored: disabled while streaming`,
  `plan started`, `target not found`).
- `planDone` / `planThrew` events mark when a pressed plan finished.

## 5. mergeStatements scenarios

Scenarios with a `merge` field (`existing`, `patch`, optional `rootId`) render nothing: call the native
`mergeStatements` (Swift `OpenUILang` Merge.swift, Kotlin `openui-lang` Merge.kt) and compare its string with
`react/<id>.json` `output` byte for byte (no trailing newline). A `threw` field would mean react threw.

## 6. Where react is not the target

`CATALOG.md` opens with the react behaviours that look accidental (unions not validated, tool data drawn as
components, runtime values never coerced, writes accepted while streaming, the doubled `onStateUpdate`, `onError([])`
at mount). The natives already document several opposite choices; such a test asserts the native behaviour and
names the react value as the deviation. `errors-render-error` is not applicable natively.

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
