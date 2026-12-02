// The DevX contract suite (packages/native-contract/PORTING.md): every scenario of scenarios.json runs
// through OpenUIView, its observations are written in capture.mjs's shapes, and
// packages/native-contract/scripts/compare.mjs (the comparison the Kotlin suite uses too) judges them
// against react-lang 1.2's capture with the shared pins of packages/native-contract/intended-diffs.json:
// - PASS: every observation equals react's.
// - FAIL: native differs from react (an XCTest failure listing the differences).
// - INTENDED-DIFF: native differs from react exactly where intended-diffs.json pins it (an owner verdict).
// - N/A: cannot apply natively (intended-diffs.json `notApplicable`).
// The contract (scenarios.json, react/<id>.json) is written at test time by packages/native-contract
// (`node scripts/capture.mjs --out .build/openui-contract`) from this repository's built react-lang;
// OPENUI_CONTRACT_DIR names an existing contract folder instead. Without node or the installed and built
// packages the suite FAILS; OPENUI_CONTRACT_SKIP=1 skips it instead.
// A JSON report of every verdict goes to OPENUI_CONTRACT_REPORT (default: a temporary file); the native
// observations to OPENUI_CONTRACT_NATIVE_OUT (default: .build/openui-contract-native-swift).
#if os(macOS)
import AppKit
import Foundation
@testable import OpenUI
@testable import OpenUILang
import XCTest

@MainActor
final class Contract {
    static let shared = Contract()
    nonisolated static let packages = URL(fileURLWithPath: #filePath).appendingPathComponent("../../../..").standardized.path
    let dir: String
    let nativeOut: String
    let scenarios: [[String: Any]]
    /// Why the suite cannot run: (true, reason) skips it (OPENUI_CONTRACT_SKIP=1), (false, reason) fails it.
    let missing: (skip: Bool, reason: String)?
    var report: [[String: Any]] = []
    private var compare: CompareServer?

    private init() {
        let env = ProcessInfo.processInfo.environment
        let optOut = env["OPENUI_CONTRACT_SKIP"] == "1"
        var missing: String?
        let node = Contract.node()
        let needed = [Contract.packages + "/native-contract/node_modules", Contract.packages + "/react-lang/dist/index.mjs",
                      Contract.packages + "/lang-core/dist"]
        if let absent = needed.first(where: { !FileManager.default.fileExists(atPath: $0) }) {
            missing = "\(absent) is missing: install and build the contract packages (pnpm install --filter \"@openuidev/native-contract...\", then pnpm --filter \"@openuidev/native-contract^...\" build)"
        } else if node == nil {
            missing = "node is not installed"
        }
        let root = URL(fileURLWithPath: #filePath).appendingPathComponent("../../../.build").standardized.path
        nativeOut = env["OPENUI_CONTRACT_NATIVE_OUT"] ?? root + "/openui-contract-native-swift"
        if let given = env["OPENUI_CONTRACT_DIR"] {
            dir = given
        } else {
            dir = root + "/openui-contract"
            if missing == nil, let node { missing = Contract.capture(node: node, into: dir) }
        }
        if missing == nil, let node { compare = CompareServer(node: node, contract: dir) }
        let data = FileManager.default.contents(atPath: dir + "/scenarios.json")
        scenarios = data.flatMap { (try? JSONSerialization.jsonObject(with: $0)) as? [String: Any] }?["scenarios"] as? [[String: Any]] ?? []
        if missing == nil, scenarios.isEmpty { missing = "no scenarios.json at \(dir)" }
        self.missing = missing.map { (optOut, $0 + (optOut ? " (skipped: OPENUI_CONTRACT_SKIP=1)" : "; OPENUI_CONTRACT_SKIP=1 skips the suite")) }
        try? FileManager.default.removeItem(atPath: nativeOut)
        try? FileManager.default.createDirectory(atPath: nativeOut, withIntermediateDirectories: true)
    }

    static func node() -> String? {
        let paths = (ProcessInfo.processInfo.environment["PATH"] ?? "").split(separator: ":").map(String.init) + ["/opt/homebrew/bin", "/usr/local/bin"]
        return paths.map { $0 + "/node" }.first { FileManager.default.isExecutableFile(atPath: $0) }
    }

    /// Runs packages/native-contract's capture.mjs into `dir` (its output goes to `dir`.log); the reason when it failed.
    static func capture(node: String, into dir: String) -> String? {
        let fm = FileManager.default
        try? fm.removeItem(atPath: dir)
        try? fm.createDirectory(atPath: dir, withIntermediateDirectories: true)
        let log = dir + ".log"
        fm.createFile(atPath: log, contents: nil)
        let process = Process()
        process.executableURL = URL(fileURLWithPath: node)
        process.arguments = [packages + "/native-contract/scripts/capture.mjs", "--out", dir]
        process.standardOutput = FileHandle(forWritingAtPath: log)
        process.standardError = process.standardOutput
        do { try process.run() } catch { return "could not run node: \(error)" }
        process.waitUntilExit()
        return process.terminationStatus == 0 ? nil : "native-contract capture.mjs failed, see \(log)"
    }

    /// Writes the native observations of `id` and returns compare.mjs's verdict.
    /// `spec`: the library's exported spec JSON, written as it is (its key order is observed: `$defs`).
    func judge(_ id: String, _ native: [String: Any], spec: String? = nil) -> (verdict: String, diffs: [String], notes: [String]) {
        let file = "\(nativeOut)/\(id).json"
        do {
            var native = native
            if spec != nil { native["spec"] = "<spec>" }
            var text = String(decoding: try JSONSerialization.data(withJSONObject: native, options: [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]), as: UTF8.self)
            if let spec { text = text.replacingOccurrences(of: "\"spec\" : \"<spec>\"", with: "\"spec\" : " + spec) }
            try Data(text.utf8).write(to: URL(fileURLWithPath: file))
        } catch {
            return ("FAIL", ["native observations not written: \(error)"], [])
        }
        guard let reply = compare?.ask(["id": id, "native": file]) else { return ("FAIL", ["compare.mjs did not answer"], []) }
        return (reply["verdict"] as? String ?? "FAIL", reply["diffs"] as? [String] ?? [], reply["notes"] as? [String] ?? [])
    }

    func writeReport() {
        let path = ProcessInfo.processInfo.environment["OPENUI_CONTRACT_REPORT"]
            ?? (NSTemporaryDirectory() as NSString).appendingPathComponent("openui-contract-swift.json")
        let data = try! JSONSerialization.data(withJSONObject: report, options: [.prettyPrinted, .sortedKeys])
        FileManager.default.createFile(atPath: path, contents: data)
    }
}

/// `node compare.mjs --serve`: one JSON request line in, one verdict line out.
final class CompareServer {
    let process = Process()
    let input = Pipe()
    let output = Pipe()
    var buffer = Data()

    init(node: String, contract: String) {
        process.executableURL = URL(fileURLWithPath: node)
        process.arguments = [Contract.packages + "/native-contract/scripts/compare.mjs", "--contract", contract, "--serve"]
        process.standardInput = input
        process.standardOutput = output
        try? process.run()
    }

    func ask(_ request: [String: Any]) -> [String: Any]? {
        guard process.isRunning, let line = try? JSONSerialization.data(withJSONObject: request) else { return nil }
        input.fileHandleForWriting.write(line + Data("\n".utf8))
        while true {
            if let nl = buffer.firstIndex(of: 0x0A) {
                let reply = buffer[..<nl]
                buffer.removeSubrange(...nl)
                return (try? JSONSerialization.jsonObject(with: reply)) as? [String: Any]
            }
            let more = output.fileHandleForReading.availableData
            if more.isEmpty { return nil }
            buffer += more
        }
    }

    deinit { process.terminate() }
}

@MainActor
final class ContractTests: XCTestCase {
    func run(area: String) throws {
        let contract = Contract.shared
        if let missing = contract.missing {
            if missing.skip { throw XCTSkip(missing.reason) }
            return XCTFail(missing.reason)
        }
        let only = ProcessInfo.processInfo.environment["OPENUI_CONTRACT_ONLY"]
        var counts: [String: Int] = [:]
        for scn in contract.scenarios where scn["area"] as? String == area {
            let id = scn["id"] as! String
            if let only, !id.contains(only) { continue }
            let (verdict, diffs, notes) = evaluate(scn)
            counts[verdict, default: 0] += 1
            contract.report.removeAll { $0["id"] as? String == id }
            contract.report.append(["id": id, "area": area, "verdict": verdict, "diffs": diffs, "notes": notes])
            let line = "[\(verdict)] \(id)" + notes.map { " — " + $0 }.joined() + diffs.map { "\n    " + $0 }.joined()
            print(line)
            if verdict == "FAIL" { XCTFail(line) }
        }
        contract.writeReport()
        print("AREA \(area): " + ["PASS", "INTENDED-DIFF", "FAIL", "N/A"].map { "\($0) \(counts[$0] ?? 0)" }.joined(separator: ", "))
    }

    func evaluate(_ scn: [String: Any]) -> (String, [String], [String]) {
        let id = scn["id"] as! String
        var native: [String: Any] = ["id": id, "platform": "swift"]
        var spec: String?
        if let merge = scn["merge"] as? [String: Any] {
            let existing = merge["existing"] as! String, patch = merge["patch"] as! String
            native["output"] = mergeStatements(LangText(existing), LangText(patch), rootId: merge["rootId"] as? String ?? "root").string
        } else {
            guard let make = ContractLibraries.all[id] else {
                return ("FAIL", ["no generated library for \(id): re-run codegen/gen.py"], [])
            }
            if ContractLibraries.hashes[id] != scn["libraryHash"] as? String {
                return ("FAIL", ["the library of \(id) changed since codegen/gen.py ran: re-run gen.py"], [])
            }
            let library: OpenUILibrary
            do { library = try make() } catch { return ("FAIL", ["library: \(error)"], []) }
            CRec.childDecoders = ContractLibraries.childDecoders[id] ?? []
            let run = ScenarioRunner(scn, library: library).run()
            spec = library.specJSON
            native["steps"] = run.steps.map { s -> [String: Any] in
                ["step": s.label, "result": s.result ?? NSNull(), "tree": snapshotPlain(s.tree), "text": s.text, "events": s.events]
            }
            native["functionCalls"] = run.functionCalls.map { ["name": $0.0, "args": cplain($0.1)] }
        }
        return Contract.shared.judge(id, native, spec: spec)
    }

    /// The generated libraries are the ones of this scenarios.json: same scenarios, same library hashes.
    func testGeneratedLibrariesMatchScenarios() throws {
        let contract = Contract.shared
        if let missing = contract.missing {
            if missing.skip { throw XCTSkip(missing.reason) }
            return XCTFail(missing.reason)
        }
        var expected: [String: String] = [:]
        for scn in contract.scenarios where scn["library"] != nil { expected[scn["id"] as! String] = scn["libraryHash"] as? String ?? "" }
        let generated = Set(ContractLibraries.all.keys)
        XCTAssertEqual(Set(expected.keys).subtracting(generated).sorted(), [], "scenarios without a generated library: re-run codegen/gen.py")
        XCTAssertEqual(generated.subtracting(expected.keys).sorted(), [], "generated libraries of removed scenarios: re-run codegen/gen.py")
        let stale = expected.filter { ContractLibraries.hashes[$0.key] != $0.value }.keys.sorted()
        XCTAssertEqual(stale, [], "libraries changed since codegen/gen.py ran: re-run gen.py")
    }

    func testComponentsAndProps() throws { try run(area: "components & props") }
    func testChildren() throws { try run(area: "children") }
    func testUnions() throws { try run(area: "unions") }
    func testModels() throws { try run(area: "models") }
    func testTwoWayBindings() throws { try run(area: "two-way bindings") }
    func testForms() throws { try run(area: "forms") }
    func testActions() throws { try run(area: "actions") }
    func testFunctions() throws { try run(area: "functions") }
    func testTools() throws { try run(area: "tools") }
    func testStreaming() throws { try run(area: "streaming") }
    func testQueryLoading() throws { try run(area: "query loading") }
    func testOnError() throws { try run(area: "onError") }
    func testSavedState() throws { try run(area: "saved state") }
    func testReactiveVariables() throws { try run(area: "reactive variables") }
    func testMergeStatements() throws { try run(area: "incremental editing: mergeStatements") }
    func testIncrementalEditingRuntime() throws { try run(area: "incremental editing: runtime") }
}
#endif
