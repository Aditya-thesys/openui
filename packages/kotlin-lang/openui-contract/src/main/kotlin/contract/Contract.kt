// The generic driver of the DevX contract suite: runs one scenario of scenarios.json against the Kotlin
// renderer (OpenUIView in a desktop ImageComposeScene) the way packages/native-contract/scripts/capture.mjs ran it against
// react-lang, writes what it observed in capture.mjs's shapes, and has packages/native-contract/scripts/compare.mjs
// (the comparison the Swift suite uses too) judge it against react/<id>.json with the shared pins of
// packages/native-contract/intended-diffs.json (PORTING.md sections 3 and 4).
package contract

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.ImageComposeScene
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.Density
import com.openui.compose.OpenUIActionEvent
import com.openui.lang.OpenUIArray
import com.openui.compose.OpenUILibrary
import com.openui.lang.OpenUIObject
import com.openui.compose.OpenUIToolNotFoundException
import com.openui.compose.OpenUIToolProvider
import com.openui.lang.OpenUIValue
import com.openui.compose.OpenUIView
import com.openui.compose.rememberOpenUIState
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking
import org.junit.jupiter.api.Assumptions.assumeTrue
import org.junit.jupiter.api.DynamicTest
import org.junit.jupiter.api.TestFactory
import java.io.BufferedReader
import java.io.File
import java.io.Writer
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/** One bucket's scenarios (generated, src/b*): scenario id to its typed library. */
interface ContractBucket {
    val libraries: Map<String, () -> OpenUILibrary>
}

/** The JUnit entry of one bucket: one dynamic test per scenario. A FAIL fails it; INTENDED-DIFF and N/A pass with their record. */
abstract class ContractSuite(private val bucket: ContractBucket) {
    @TestFactory
    fun scenarios(): List<DynamicTest> {
        if (Contract.dir == null) return listOf(DynamicTest.dynamicTest("contract dir missing") { Contract.requireDir() })
        return bucket.libraries.map { (id, lib) -> DynamicTest.dynamicTest(id) { Contract.judge(id, lib) } }
    }
}

object Contract {
    /** Why [dir] is null. */
    private var missing = ""

    /**
     * The contract folder (scenarios.json, react/<id>.json, CATALOG.md): -Dopenui.contractDir or
     * OPENUI_CONTRACT_DIR when given, otherwise written now by packages/native-contract's capture.mjs
     * from this repository's built react-lang (-Dopenui.nativeContract, into -Dopenui.contractCapture).
     * Null when node or the installed and built packages are missing, or the capture failed.
     */
    val dir: File? by lazy {
        val pkg = File(System.getProperty("openui.nativeContract").orEmpty()).absoluteFile
        listOf(File(pkg, "node_modules"), File(pkg, "../react-lang/dist/index.mjs"), File(pkg, "../lang-core/dist")).firstOrNull { !it.exists() }?.let {
            missing = "${it.canonicalPath} is missing: install and build the contract packages (pnpm install --filter \"@openuidev/native-contract...\", " +
                "then pnpm --filter \"@openuidev/native-contract^...\" build)"
            return@lazy null
        }
        if (!runCatching { ProcessBuilder("node", "--version").start().waitFor() == 0 }.getOrDefault(false)) {
            missing = "node is not installed"
            return@lazy null
        }
        val given = System.getProperty("openui.contractDir")?.takeIf { it.isNotEmpty() } ?: System.getenv("OPENUI_CONTRACT_DIR")
        if (given == null) return@lazy capture(pkg)
        File(given).takeIf { File(it, "scenarios.json").isFile }.also { if (it == null) missing = "$given has no scenarios.json (OPENUI_CONTRACT_DIR / -Popenui.contractDir)" }
    }

    /** OPENUI_CONTRACT_SKIP=1: skip the suite when the contract cannot be made, instead of failing it. */
    private val skip: Boolean get() = (System.getProperty("openui.contractSkip") ?: System.getenv("OPENUI_CONTRACT_SKIP")) == "1"

    /** Fails the calling test when there is no contract folder (skips it with OPENUI_CONTRACT_SKIP=1). */
    fun requireDir() {
        if (dir != null) return
        if (skip) assumeTrue(false, "$missing (skipped: OPENUI_CONTRACT_SKIP=1)")
        throw AssertionError("$missing; OPENUI_CONTRACT_SKIP=1 skips the suite")
    }

    private fun capture(pkg: File): File? {
        val out = File(System.getProperty("openui.contractCapture") ?: "build/openui-contract").absoluteFile
        out.deleteRecursively()
        out.mkdirs()
        val log = File(out.path + ".log")
        val p = ProcessBuilder("node", File(pkg, "scripts/capture.mjs").path, "--out", out.path)
            .redirectErrorStream(true).redirectOutput(log).start()
        if (!p.waitFor(600, TimeUnit.SECONDS) || p.exitValue() != 0) {
            p.destroy()
            missing = "native-contract capture.mjs failed, see $log"
            return null
        }
        return out
    }

    private val resultsDir: File by lazy {
        File(System.getProperty("openui.contractResults") ?: "build/contract-results").also { it.deleteRecursively(); it.mkdirs() }
    }
    private val nativeDir: File by lazy { File(resultsDir, "native").also { it.mkdirs() } }

    val scenarios: Map<String, OpenUIObject> by lazy {
        val all = OpenUIValue.fromJson(File(dir, "scenarios.json").readText()) as OpenUIObject
        (all["scenarios"] as OpenUIArray).items.associate { (it as OpenUIObject)["id"]!!.stringOrNull()!! to it as OpenUIObject }
    }

    /** What scripts/gen.py generated the buckets from (src/main/resources/generated-libraries.json). */
    class Generated(val hashes: Map<String, String>, val notGenerated: Set<String>)

    val generated: Generated by lazy {
        val text = Contract::class.java.getResourceAsStream("/generated-libraries.json")?.readBytes()?.decodeToString()
            ?: return@lazy Generated(emptyMap(), emptySet())
        val o = OpenUIValue.fromJson(text) as OpenUIObject
        val h = o["hashes"] as OpenUIObject
        Generated(h.keys.associateWith { h[it]!!.stringOrNull()!! }, (o["notGenerated"] as OpenUIArray).items.map { it.stringOrNull()!! }.toSet())
    }

    // ------------------------------------------------------------------ verdicts

    /** `node compare.mjs --serve`: one request line in, one verdict line out. */
    private object Compare {
        private var writer: Writer? = null
        private var reader: BufferedReader? = null

        @Synchronized
        fun ask(id: String, native: File): OpenUIObject {
            if (writer == null) {
                val script = File(System.getProperty("openui.nativeContract"), "scripts/compare.mjs").absolutePath
                val p = ProcessBuilder("node", script, "--contract", dir!!.absolutePath, "--serve")
                    .redirectError(ProcessBuilder.Redirect.INHERIT).start()
                writer = p.outputStream.bufferedWriter()
                reader = p.inputStream.bufferedReader()
            }
            writer!!.write(jo("id" to j(id), "native" to j(native.absolutePath)).toJson() + "\n")
            writer!!.flush()
            val line = reader!!.readLine() ?: throw AssertionError("compare.mjs ended without a verdict for $id")
            return OpenUIValue.fromJson(line) as OpenUIObject
        }
    }

    /** Writes [native] (the observations) and returns compare.mjs's verdict, recorded in the results folder. */
    fun verdict(id: String, native: OpenUIValue): OpenUIObject {
        val file = File(nativeDir, "$id.json").apply { writeText(native.toJson()) }
        val v = Compare.ask(id, file)
        File(resultsDir, "$id.json").writeText(v.toJson())
        return v
    }

    private fun fail(v: OpenUIObject) {
        if (v["verdict"]?.stringOrNull() != "FAIL") return
        val diffs = (v["diffs"] as? OpenUIArray)?.items?.mapNotNull { it.stringOrNull() } ?: emptyList()
        throw AssertionError("${v["id"]?.stringOrNull()}: " + diffs.joinToString("\n  ", "\n  "))
    }

    fun judge(id: String, lib: () -> OpenUILibrary) {
        val scn = scenarios[id] ?: throw AssertionError("$id is no longer in scenarios.json: re-run scripts/gen.py")
        if (generated.hashes[id] != scn["libraryHash"]?.stringOrNull())
            throw AssertionError("the library of $id changed since scripts/gen.py ran: re-run gen.py")
        val native = try {
            val library = lib()
            val obs = run(id, library)
            jo("id" to j(id), "platform" to j("kotlin"), "spec" to OpenUIValue.fromJson(library.specJson), "steps" to OpenUIArray(obs))
        } catch (t: Throwable) {
            throw AssertionError("$id: threw ${t::class.simpleName}: ${t.message?.take(300)}", t)
        }
        fail(verdict(id, native))
    }

    /** A mergeStatements scenario: [output] is the native merge (or what it threw). */
    fun judgeMerge(id: String, output: Result<String>) {
        val native = output.fold({ jo("id" to j(id), "output" to j(it)) }, { jo("id" to j(id), "threw" to j(it.toString())) })
        fail(verdict(id, native))
    }

    // ------------------------------------------------------------------ running

    fun run(id: String, library: OpenUILibrary): List<OpenUIValue> {
        val scn = scenarios[id]!!
        val exec = Executors.newSingleThreadExecutor { r -> Thread(r, "contract-$id").apply { isDaemon = true } }
        val ctx = exec.asCoroutineDispatcher()
        try {
            return runBlocking(ctx) { Runner(scn, library, ctx).go() }
        } finally {
            ctx.close()
            exec.awaitTermination(1, TimeUnit.SECONDS)
        }
    }

    private class Runner(val scn: OpenUIObject, val library: OpenUILibrary, val ctx: kotlin.coroutines.CoroutineContext) {
        val rec = Recorder()
        var source by mutableStateOf("")
        var streaming by mutableStateOf(false)
        var mounted by mutableStateOf(false)
        var generation by mutableIntStateOf(0)
        var tools by mutableStateOf<OpenUIToolProvider?>(null)
        var initialState: String? = scn["initialState"]?.takeUnless { it.isNull }?.toJson()
        var lastState: String? = null
        val t0 = System.nanoTime()
        lateinit var scene: ImageComposeScene

        /**
         * Real time is scaled (settles, waits and tool delays alike) so the renderer's own scheduling
         * (recompositions, coroutine hops) fits inside a step on a slow or loaded machine as react's act()
         * flushes promises: OPENUI_CONTRACT_TIME_SCALE (-Dopenui.contractTimeScale), default 3. A refresh
         * interval is written in seconds in the program and cannot scale: tools-refresh-interval runs at 1.
         */
        val scale: Double = if (scn["id"]?.stringOrNull() == "tools-refresh-interval") 1.0
            else (System.getProperty("openui.contractTimeScale")?.takeIf { it.isNotEmpty() } ?: System.getenv("OPENUI_CONTRACT_TIME_SCALE"))
                ?.toDoubleOrNull() ?: 3.0

        /** [ms] of scenario time in real milliseconds. */
        fun scaled(ms: Double): Long = (ms * scale).toLong()

        fun buildTools(): OpenUIToolProvider? {
            if (scn.keys.contains("toolProvider") && scn["toolProvider"]!!.isNull) return null
            val specs = (scn["tools"] as? OpenUIObject) ?: OpenUIObject.Empty
            return ToolCaller(specs, HashMap())
        }

        inner class ToolCaller(val specs: OpenUIObject, val counters: HashMap<String, Int>) : OpenUIToolProvider {
            override suspend fun call(name: String, arguments: OpenUIValue): OpenUIValue {
                val t = specs[name] as? OpenUIObject ?: throw OpenUIToolNotFoundException(name, specs.keys)
                val call = counters.merge(name, 1, Int::plus)!!
                rec.add("toolCall", jo("tool" to j(name), "call" to j(call), "args" to arguments))
                val delays = t["delays"] as? OpenUIArray
                val ms = scaled(delays?.getOrNull(call - 1)?.numberOrNull() ?: if (delays != null) 0.0 else t["delayMs"]?.numberOrNull() ?: 0.0)
                if (ms > 0) delay(ms)
                val failCalls = t["failCalls"] as? OpenUIArray
                val fails = if (failCalls != null) failCalls.items.any { it.numberOrNull()?.toInt() == call } else t["throws"] != null
                if (fails) {
                    val msg = t["throws"]?.stringOrNull() ?: "failed"
                    rec.add("toolResult", jo("tool" to j(name), "call" to j(call), "ok" to j(false), "error" to j(msg)))
                    throw RuntimeException(msg)
                }
                val r = t["returns"]
                val value = (r as? OpenUIObject)?.get("fnSource")?.stringOrNull()?.let { ToolFns.run(it, arguments, call) } ?: r ?: OpenUIValue.NULL
                rec.add("toolResult", jo("tool" to j(name), "call" to j(call), "ok" to j(true), "value" to value))
                return value
            }
        }

        suspend fun settle(ms: Long) {
            val end = System.nanoTime() + ms * 1_000_000
            var frames = 0
            do {
                // The frame is a native 800x8000 image: closed now, or the native memory waits for the GC.
                scene.render(System.nanoTime() - t0).close()
                frames++
                delay(1)
            } while (System.nanoTime() < end || frames < 3)
        }

        private val roots: List<SemanticsNode> get() = scene.semanticsOwners.map { it.unmergedRootSemanticsNode }

        /** The drawn instances in document order (step targets). */
        fun instances(): List<Inst> {
            val out = ArrayList<Inst>()
            fun visit(n: SemanticsNode) {
                val tag = n.config.getOrNull(SemanticsProperties.TestTag)
                if (tag != null && tag.startsWith("oui:")) rec.live[tag.removePrefix("oui:").toLong()]?.let(out::add)
                n.children.forEach(::visit)
            }
            roots.forEach(::visit)
            return out
        }

        /** capture.mjs `snapNode`: adjacent text joined, components with their props and slots. */
        private class SlotItem(val name: String, val items: List<OpenUIValue>)

        private fun items(nodes: List<SemanticsNode>): List<Any> {
            val out = ArrayList<Any>()
            val text = StringBuilder()
            fun flush() {
                if (text.isNotEmpty()) out.add(j(text.toString()))
                text.setLength(0)
            }
            fun visit(n: SemanticsNode) {
                val tag = n.config.getOrNull(SemanticsProperties.TestTag)
                when {
                    tag != null && tag.startsWith("oui:") -> { flush(); component(n, tag.removePrefix("oui:").toLong())?.let(out::add) }
                    tag != null && tag.startsWith("slot:") -> { flush(); out.add(SlotItem(tag.removePrefix("slot:"), values(items(n.children)))) }
                    else -> {
                        n.config.getOrNull(SemanticsProperties.Text)?.forEach { text.append(it.text) }
                        n.children.forEach(::visit)
                    }
                }
            }
            nodes.forEach(::visit)
            flush()
            return out
        }

        private fun values(items: List<Any>): List<OpenUIValue> = items.filterIsInstance<OpenUIValue>()

        private fun component(n: SemanticsNode, uid: Long): OpenUIValue? {
            val inst = rec.live[uid] ?: return null
            val rendered = ArrayList<Pair<String, OpenUIValue>>()
            for (slot in items(n.children).filterIsInstance<SlotItem>()) {
                val v = slot.items
                if (v.isEmpty()) continue
                rendered.add(slot.name to (if (v.size == 1 && v[0].stringOrNull() != null) v[0] else OpenUIArray(v)))
            }
            for ((k, v) in inst.meta) if (v.isNotEmpty()) rendered.add(k to j(v))
            return OpenUIObject(listOfNotNull("type" to j(inst.type), inst.sid?.let { "statementId" to j(it) }, "props" to inst.props, "rendered" to OpenUIObject(rendered)))
        }

        /** The step's observations, react `stepOut`: its events are those recorded until now. */
        fun snapshot(label: String, result: String?): OpenUIValue {
            val all = roots
            val text = StringBuilder()
            fun visit(n: SemanticsNode) {
                n.config.getOrNull(SemanticsProperties.Text)?.forEach { text.append(it.text) }
                n.children.forEach(::visit)
            }
            all.forEach(::visit)
            val events = rec.events.filter { it.step == label }.map { e ->
                OpenUIObject(listOf("kind" to j(e.kind), "streaming" to j(e.streaming)) + ((e.data as? OpenUIObject)?.let { d -> d.keys.map { it to d[it]!! } } ?: emptyList()))
            }
            return jo("step" to j(label), "result" to j(result), "tree" to OpenUIArray(values(items(all))),
                "text" to j(text.toString().replace(Regex("\\s+"), " ").trim()), "events" to OpenUIArray(events))
        }

        fun target(t: String, nodes: List<Inst>): Inst? {
            if (t.startsWith("@")) return nodes.firstOrNull { it.sid == t.substring(1) }
            val parts = t.split("#")
            val all = nodes.filter { it.type == parts[0] }
            return if (parts.size > 1) all.getOrNull(parts[1].toInt() - 1) else all.firstOrNull()
        }

        suspend fun go(): List<OpenUIValue> {
            Rec.current = rec
            tools = buildTools()
            scene = ImageComposeScene(800, 8000, Density(1f), coroutineContext = ctx) {
                CompositionLocalProvider(LocalRecorder provides rec) {
                    if (mounted) key(generation) {
                        val st = rememberOpenUIState(initialState)
                        OpenUIView(source, streaming, library, state = st, tools = tools,
                            onAction = { rec.add("onAction", jo("event" to encEvent(it))) },
                            onError = { errs -> rec.add("onError", jo("codes" to OpenUIArray(errs.map { j(it.code.wire) }), "errors" to OpenUIArray(errs.map { e ->
                                jo("code" to j(e.code.wire), "message" to j(e.message), "statementId" to j(e.statementId), "component" to j(e.component),
                                    "path" to j(e.path), "toolName" to j(e.toolName), "hint" to j(e.hint), "severity" to j(e.severity?.name?.lowercase()), "source" to j(e.source.wire))
                            }))) },
                            onStateUpdate = { s -> lastState = s.toJson(); rec.add("onStateUpdate", jo("state" to s.value)) })
                    }
                }
            }
            val user = (scn["steps"] as? OpenUIArray)?.items?.map { it as OpenUIObject } ?: emptyList()
            val plan = ArrayList<OpenUIObject>()
            if (user.none { it.keys.contains("chunk") }) {
                val chunks = scn["chunks"] as? OpenUIArray
                if (chunks != null) {
                    chunks.items.forEach { plan.add(OpenUIObject.of("chunk" to it)) }
                    plan.add(OpenUIObject.of("end" to j(true)))
                } else plan.add(OpenUIObject.of("mount" to j(true)))
            }
            plan.addAll(user)
            val steps = ArrayList<OpenUIValue>()
            for ((i, step) in plan.withIndex()) {
                val label = "${i + 1}:" + step.keys.first { it != "settle" }
                rec.step = label
                var result: String? = null
                when {
                    step.keys.contains("chunk") -> { source += step["chunk"]!!.stringOrNull()!!; streaming = true; rec.streaming = true; mounted = true }
                    step.keys.contains("end") -> { streaming = false; rec.streaming = false }
                    step.keys.contains("mount") -> { source = scn["program"]!!.stringOrNull()!!; streaming = false; mounted = true }
                    step.keys.contains("rerender") -> {
                        val r = step["rerender"] as OpenUIObject
                        r["program"]?.stringOrNull()?.let { source = it }
                        r["isStreaming"]?.boolOrNull()?.let { streaming = it; rec.streaming = it }
                        if (r["newToolsIdentity"]?.boolOrNull() == true) tools = buildTools()
                    }
                    step.keys.contains("edit") -> {
                        source = com.openui.lang.mergeStatements(source, step["edit"]!!.stringOrNull()!!, step["rootId"]?.stringOrNull() ?: "root") + "\n"
                        result = source
                    }
                    step.keys.contains("unmount") -> mounted = false
                    step.keys.contains("remount") -> {
                        val r = step["remount"] as OpenUIObject
                        val init = r["initialState"]
                        initialState = if (init?.stringOrNull() == "\$lastState") lastState else init?.takeUnless { it.isNull }?.toJson()
                        tools = buildTools()
                        r["program"]?.stringOrNull()?.let { source = it }
                        streaming = false; rec.streaming = false
                        generation++
                        mounted = true
                    }
                    step.keys.contains("wait") -> settle(scaled(step["wait"]!!.numberOrNull()!!))
                    else -> {
                        val kind = listOf("press", "forcePress", "type", "focus", "blur", "set").first { step.keys.contains(it) }
                        val t = step[kind]!!.stringOrNull()!!
                        val inst = target(t, instances())
                        result = when {
                            inst == null -> "target not found: $t"
                            inst.handles[kind] == null -> "no $kind handle on $t"
                            else -> inst.handles[kind]!!(if (kind == "type") step["text"] else if (kind == "set") step["value"] else null)
                        }
                    }
                }
                settle(scaled((step["settle"] ?: scn["settle"])?.numberOrNull() ?: 15.0))
                steps.add(snapshot(label, result))
            }
            mounted = false
            settle(5)
            scene.close()
            Rec.current = null
            return steps
        }
    }

    fun encEvent(e: OpenUIActionEvent): OpenUIValue = jo(
        "type" to j(e.type), "params" to e.params, "humanFriendlyMessage" to j(e.humanFriendlyMessage),
        "formName" to j(e.formName), "formState" to (e.formState?.value ?: OpenUIValue.NULL),
    )
}
