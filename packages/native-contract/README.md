# @openuidev/native-contract

The DevX contract suite of the native renderers (private, not published). Each scenario is a library, a
program, user interactions and what to observe; `capture` runs every scenario through react-lang's `<Renderer>` in
jsdom and records what react-lang did. The Swift (`packages/swift-lang`, test target `OpenUIContractTests`) and
Kotlin (`packages/kotlin-lang`, module `openui-contract`) suites run the same scenarios natively and compare with
those captures.

- `scripts/scenarios.src.mjs`: the scenarios (DSL in `scripts/dsl.mjs`).
- `scripts/capture.mjs`: writes `<out>/scenarios.json`, `<out>/react/<id>.json` and `<out>/CATALOG.md` (the
  readable catalog, opening with `scripts/findings.mjs`).
- `scripts/compare.mjs`: the one comparison both native suites use: a native run (written in the capture's
  shapes) against react's capture, with its named normalisation rules.
- `intended-diffs.json`: the differences both natives keep on purpose (owner verdicts), per scenario, as the
  native value of each observation; and the scenarios that cannot apply natively.
- `PORTING.md`: how a native suite reads the scenarios and compares.

## Capture

From the repository root, after installing and building react-lang and its workspace dependencies:

```sh
pnpm install --filter "@openuidev/native-contract..."
pnpm --filter "@openuidev/native-contract^..." build
pnpm --filter @openuidev/native-contract capture --out <dir>   # add an id substring to capture a subset
```

## Native suites

Both suites run `node scripts/capture.mjs` at test time into a build folder, run every scenario, write their
observations and have `scripts/compare.mjs` judge them. To use an existing capture folder instead, set
`OPENUI_CONTRACT_DIR=<dir>` (Kotlin: also `-Popenui.contractDir=<dir>`). Without node or the installed and built
packages a suite fails; `OPENUI_CONTRACT_SKIP=1` skips it instead. CI: `.github/workflows/native-contract.yml`
(nightly and on demand).

Scenario time is real time scaled by `OPENUI_CONTRACT_TIME_SCALE` (default 3) in the capture and in both suites
alike: settles, waits and tool delays (not `tools-refresh-interval`, whose interval is written in seconds), so each
runtime's own render time stays small against a step on a slow or loaded machine.

```sh
cd packages/swift-lang && swift test --filter OpenUIContractTests
cd packages/kotlin-lang && ./gradlew :openui-contract:contractTest
```

Each suite's typed test libraries are generated from `scenarios.json` (`gen.py` in each suite) and checked in.
`scenarios.json` carries a `libraryHash` per scenario; a suite fails with "re-run gen.py" when its generated
libraries are not those of the current scenarios.

To compare saved observations again (for example against an edited capture):

```sh
node scripts/compare.mjs --contract <capture dir> --native <observations dir> [id ...]
```
