# @openuidev/native-contract

The DevX contract suite of the native renderers (private, not published). Each scenario is a library, a
program, user interactions and what to observe; `capture` runs every scenario through react-lang's `<Renderer>` in
jsdom and records what react-lang did. The Swift (`packages/swift-lang`, test target `OpenUIContractTests`) and
Kotlin (`packages/kotlin-lang`, module `openui-contract`) suites run the same scenarios natively and compare with
those captures.

- `scripts/scenarios.src.mjs`: the scenarios (DSL in `scripts/dsl.mjs`).
- `scripts/capture.mjs`: writes `<out>/scenarios.json`, `<out>/react/<id>.json` and `<out>/CATALOG.md` (the
  readable catalog, opening with `scripts/findings.mjs`).
- `PORTING.md`: how a native suite reads the scenarios and compares.

## Capture

From the repository root, after installing and building react-lang and its workspace dependencies:

```sh
pnpm install --filter "@openuidev/native-contract..."
pnpm --filter "@openuidev/native-contract^..." build
pnpm --filter @openuidev/native-contract capture --out <dir>   # add an id substring to capture a subset
```

## Native suites

Both suites run `node scripts/capture.mjs` at test time into a build folder and skip, with the reason, when node or
the installed and built packages are missing. To use an existing capture folder instead, set
`OPENUI_CONTRACT_DIR=<dir>` (Kotlin: also `-Popenui.contractDir=<dir>`).

```sh
cd packages/swift-lang && swift test --filter OpenUIContractTests
cd packages/kotlin-lang && ./gradlew :openui-contract:contractTest
```
