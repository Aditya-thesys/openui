// Hand-written digest of the surprising react behaviours, verified against react/*.json.
export const FINDINGS = `## What react-lang 1.2 actually does that a port might not expect

Each item is captured; check the scenario id. This is react's behaviour, not necessarily the intended contract: for
each one, decide "match" or "documented deviation".

**Validation**
1. Values from \`$variables\`, queries and functions are never checked against the prop type. A number reaches a
   \`string\` prop as a number (\`props-runtime-number-to-string\`); \`"12"\` reaches a \`number\` prop
   (\`props-runtime-string-to-number\`, \`bindings-wrong-type-var\`). A function that throws or returns null for a
   required prop still draws the component with \`null\` (\`functions-throwing-required-prop\`).
2. Parse-time checks have holes: \`z.number().int()\` accepts 2.6 with no error (\`props-integer-fraction\`); record
   values are not checked (\`{x: 1}\` for \`Record<string, boolean>\`, \`props-record\`); inline objects keep unknown
   keys (\`props-inline-object\`); **union props are not checked at all**: \`Row(5)\` for \`string | Icon\`, \`{alt}\`
   without the required \`src\`, \`"wide"\` for \`"auto" | number\` all reach the component with no error
   (\`unions-string-or-component\`, \`unions-object-or-string\`, \`unions-literal-or-number\`). An overlapping object
   union keeps every written key (\`unions-overlapping-objects\`), where a native "first case that fits" decode
   loses fields.
3. An explicit \`null\` on a defaulted prop gets the default (\`props-default-explicit-null\`). An absent optional
   prop is absent from \`props\`, not \`undefined\` (\`props-optional-absent\`).
4. A component-only slot accepts any component: \`Text\` in a \`Header\` slot, \`Other\` in \`Item[]\` and in
   \`(Text | Icon)[]\` (\`children-single-component-slot\`, \`children-exact-type-wrong-child\`,
   \`unions-components-list\`).
5. A tool result shaped like \`{type: "element", typeName, props}\` is drawn as a real component
   (\`children-tool-result-shaped-like-component\` renders "INJECTED"). Both native READMEs say it stays data.

**onError**
6. \`onError([])\` fires at mount for a clean program (\`errors-initial-empty-list\`), and \`[]\` fires twice around
   a new stream: when streaming starts and again when it ends (\`errors-cleared-when-stream-starts\`).
7. \`Text(@Nope())\` gives both \`unknown-function\` and \`null-required\` (\`errors-multiple-order\`); a missing tool
   also logs \`console.error\` (\`tools-not-found\`). Nothing is reported while streaming, and a component whose
   required prop has not arrived is simply absent, its siblings closing up
   (\`streaming-required-prop-never-arrives\`, \`streaming-required-prop-late-in-list\`).

**State and forms**
8. \`onStateUpdate\` fires twice per field edit and per literal-binding edit, once per \`$var\` edit, and once per
   \`@Set\`/\`@Reset\` step: \`Action([@Set($n, 9), @Set($m, 1)])\` fires twice, the first payload already holding
   the auto-declared \`$m: null\` (\`state-field-edit-payload\`, \`bindings-literal\`, \`actions-reset\`).
9. A press inside a form whose entry does not exist yet sends the whole page state as \`formState\` while
   \`formName\` is set (\`forms-hidden-field-not-validated\`: \`{"$show": false}\`; \`forms-var-bound-field\`).
10. A field's literal value is shown but not stored: submitting untouched sends \`formState {}\`
    (\`forms-literal-value-not-stored\`). Only react-ui's Select-style fields store it, without \`onStateUpdate\`
    (\`forms-literal-value-stored-default\`).
11. Streaming does not block runtime writes: \`useStateField.setValue\` during streaming lands and fires
    \`onStateUpdate\`, and \`triggerAction\` during streaming delivers \`onAction\`; only the control's \`disabled\`
    stops a real tap (\`bindings-set-while-streaming\`, \`forms-disabled-while-streaming\`).

**Actions and tools**
12. Plans skip what they cannot run and continue: an unknown \`@Step\` (\`actions-unknown-step\`), a library action
    with wrong args (dropped with \`type-mismatch\`, \`actions-custom-wrong-args\`), \`@Run\` on a value statement
    (\`actions-run-unknown-ref\`). A plain list \`[@Set(...), @ToAssistant(...)]\` is not a plan: the press sends the
    button's label and the \`@Set\` never runs (\`actions-plain-list-not-action\`).
13. A failing mutation halts the plan (\`actions-mutation-failure-halts\`). Pressing again while the mutation loads
    ends the second plan silently: no tool call, no event (\`tools-double-press-during-mutation\`). If the view
    goes away mid-mutation the call completes but the later \`@ToAssistant\` never fires
    (\`tools-mutation-after-unmount\`).
14. Two query statements with the same tool and args fetch once (\`tools-identical-queries-two-statements\`); a new
    tool-provider identity refetches nothing (\`tools-new-provider-identity\`).
15. \`useIsQueryLoading\` is false while a plain program streams, and the first render after the stream ends still
    shows false before the fetch starts (\`loading-while-streaming\`, \`loading-first-fetch\`). A running mutation is
    never "loading" (\`loading-mutation-not-query-loading\`).

**Smaller things**
16. A statement used twice yields two elements with the same \`statementId\` (\`children-statement-referenced-twice\`);
    two fields with one name share one value (\`forms-same-name-twice\`, \`children-field-statement-twice\`).
17. \`@Round(-2.5)\` is -2 (JS \`Math.round\`); \`"" + 0.1 + 0.2\` is \`"0.10.2"\`; \`10 / 0\` and \`7 % 0\` print
    \`0\` (\`functions-builtins\`, \`props-expression-coercion\`).
18. \`$defs\` order: components in registration order, each named type right after the first component that uses it
    (\`Icon, Row, Leading, Tone, Pic, ImageRef, Tone2, Page\`; \`props-named-types-defs-order\`).

**Reactive variables and incremental editing**
19. A \`$var\` takes whatever is written: a text field bound to the same \`$v\` as a number stepper hands the stepper
    \`"abc"\` (\`reactive-binding-and-field-different-types\`). An expression on a binding prop (\`Stepper($a + 1)\`) is
    not two-way: writes go to the page key \`count\` (\`reactive-expression-to-binding-prop\`). A component is a
    valid state default and is drawn (\`reactive-var-holding-component\`). A user write before the declaration
    streams in wins over the arriving default (\`reactive-written-before-declared-stream\`).
20. \`mergeStatements\` returns text with no trailing newline. It merges an unclosed patch statement verbatim
    (\`title = Text("Bro\` lands in the output, \`merge-malformed-patch\`); \`name = null\` deletes but leaves the
    dangling reference (\`merge-delete-null\`); \`$\` statements are never collected; with no statement named
    rootId nothing is collected (\`merge-wrong-root-id\`), nor with an empty existing program
    (\`merge-empty-existing\`); an \`@Each\` loop variable named like a statement keeps that statement alive
    (\`merge-each-loop-var\`); \`@Run(m)\` counts as a reference (\`merge-query-and-mutation-reachability\`).
21. After an edit: user-set \`$vars\` and form values survive, an untouched \`$var\` takes its new default
    (\`edit-var-default-untouched\`), a field removed and added back keeps its value, a mutation keeps its result,
    an unchanged query does not refetch, but the same query under a new statement name fetches again
    (\`edit-query-renamed\`). Renaming a form orphans its entry and the next press sends the old entry as
    \`formState\` (item 9; \`edit-form-renamed\`).
`;
