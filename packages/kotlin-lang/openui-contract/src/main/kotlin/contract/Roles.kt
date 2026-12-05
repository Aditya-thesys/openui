// What the generated test components (src/b*/, scripts/gen.py) draw and record: the role helpers of
// PORTING.md section 2. Every component draws inside one Node, which records the props it received
// (encoded like react's capture), its meta slots and its interaction handles, and tags its box so the
// driver rebuilds the tree in document order; each prop is drawn into a named Slot (react `<oui-p>`).
package contract

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import com.openui.compose.LocalOpenUIStatementId
import com.openui.compose.OpenUIActionPlan
import com.openui.lang.OpenUIArray
import com.openui.compose.OpenUIChild
import com.openui.compose.OpenUIChildren
import com.openui.lang.OpenUIObject
import com.openui.compose.OpenUIValueContent
import com.openui.compose.OpenUIRules
import com.openui.lang.OpenUIValue
import com.openui.lang.OpenUIActionPlanValue
import com.openui.lang.ActionStep
import com.openui.lang.RefType
import java.util.concurrent.atomic.AtomicLong

/** An interaction on a component (`press`, `type`, `set`, ...): returns the step result, or null. */
typealias Handle = (OpenUIValue?) -> String?

/** One drawn component instance. */
class Inst(val uid: Long, val type: String) {
    var sid: String? = null
    var props: OpenUIValue = OpenUIValue.NULL
    /** The meta slots (react capture `meta(k, v)`): state the test reads, not content; an empty value is no slot. */
    var meta: Map<String, String> = emptyMap()
    var handles: Map<String, Handle> = emptyMap()
    /** A field's form and its validation message now (a validating press reads them). */
    var form: String? = null
    var errorNow: (() -> String?)? = null
}

/** One recorded event (`onError`, `onAction`, `toolCall`, ...) with the step it happened in. */
class Ev(val step: String, val streaming: Boolean, val kind: String, val data: OpenUIValue)

class Recorder {
    val live = HashMap<Long, Inst>()
    val events = ArrayList<Ev>()
    var step = "mount"
    var streaming = false
    var lastProbe: String? = null
    fun add(kind: String, data: OpenUIValue) { events.add(Ev(step, streaming, kind, data)) }
}

/** The recorder of the scenario running now (functions and probes record through it). */
object Rec {
    @Volatile var current: Recorder? = null
}

val LocalRecorder = staticCompositionLocalOf<Recorder?> { null }
private val uids = AtomicLong()

@Composable
fun Node(
    type: String, props: OpenUIValue, meta: Map<String, String> = emptyMap(), handles: Map<String, Handle> = emptyMap(),
    form: String? = null, errorNow: (() -> String?)? = null, content: @Composable () -> Unit,
) {
    val rec = LocalRecorder.current
    val inst = remember { Inst(uids.incrementAndGet(), type) }
    inst.sid = LocalOpenUIStatementId.current
    inst.props = props
    inst.meta = meta
    inst.handles = handles
    inst.form = form
    inst.errorNow = errorNow
    rec?.live?.put(inst.uid, inst)
    DisposableEffect(inst) { onDispose { rec?.live?.remove(inst.uid) } }
    Column(Modifier.testTag("oui:${inst.uid}")) { content() }
}

/** A content slot: what one prop drew (react capture `slot(k, renderNode(props[k]))`). */
@Composable
fun Slot(name: String, content: @Composable () -> Unit) {
    Column(Modifier.testTag("slot:$name")) { content() }
}

// ---- drawing (react renderNode of each prop) ----

fun js(d: Double): String = OpenUIValue.of(d).toJsString()

@Composable fun T(s: String?) { if (!s.isNullOrEmpty()) BasicText(s) }
@Composable fun T(d: Double?) { if (d != null) BasicText(js(d)) }
@Composable fun T(i: Int?) { if (i != null) BasicText(i.toString()) }
@Composable fun T(b: Boolean?) { if (b != null) BasicText(b.toString()) }
@Composable fun R(v: OpenUIValue?) { if (v != null) OpenUIValueContent(v) }

// ---- encoding what a component received, as react's capture does ----

fun j(s: String?): OpenUIValue = if (s == null) OpenUIValue.NULL else OpenUIValue.of(s)
fun j(d: Double?): OpenUIValue = if (d == null) OpenUIValue.NULL else OpenUIValue.of(d)
fun j(i: Int?): OpenUIValue = if (i == null) OpenUIValue.NULL else OpenUIValue.of(i.toDouble())
fun j(b: Boolean?): OpenUIValue = if (b == null) OpenUIValue.NULL else OpenUIValue.of(b)
fun jo(vararg p: Pair<String, OpenUIValue>): OpenUIValue = OpenUIObject(p.toList())
fun <T> jl(l: List<T>?, f: (T) -> OpenUIValue): OpenUIValue = if (l == null) OpenUIValue.NULL else OpenUIArray(l.map(f))
fun <T> jm(m: Map<String, T>?, f: (T) -> OpenUIValue): OpenUIValue = if (m == null) OpenUIValue.NULL else OpenUIObject(m.map { (k, v) -> k to f(v) })
fun jc(name: String, props: OpenUIValue): OpenUIValue = jo("\$component" to j(name), "props" to props)
/** An `any` value; parser-made elements as react's `{$component, props}`. */
fun jAny(v: OpenUIValue?): OpenUIValue = when (v) {
    null -> OpenUIValue.NULL
    is com.openui.lang.OpenUIElement -> jc(v.typeName, jAny(v.props))
    is OpenUIObject -> OpenUIObject(v.keys.map { it to jAny(v[it]) })
    is OpenUIArray -> OpenUIArray(v.items.map { jAny(it) })
    else -> v
}

/** A two-way prop: react's capture shows the raw prop (a literal or `$binding`), the driver compares the value through the meta slot. */
fun jb(v: OpenUIValue): OpenUIValue = jo("\$bindingValue" to v)
/**
 * The plan an action prop holds. OpenUIActionPlan keeps it internal (a component calls the plan, it does
 * not read it); the contract reads it to compare the steps with react's.
 */
private val planField = OpenUIActionPlan::class.java.getDeclaredField("plan").apply { isAccessible = true }
fun planOf(p: OpenUIActionPlan?): OpenUIActionPlanValue? = p?.let { planField.get(it) as OpenUIActionPlanValue? }

/** A plan as react's capture writes it: `{$action: [steps]}`. */
fun jPlan(p: OpenUIActionPlan?): OpenUIValue =
    if (p == null) OpenUIValue.NULL else jo("\$action" to OpenUIArray((planOf(p)?.steps ?: emptyList()).map(::jStep)))

fun jStep(s: ActionStep): OpenUIValue = when (s) {
    is ActionStep.Run -> jo("type" to j("run"), "statementId" to j(s.statementId), "refType" to j(s.refType.name.lowercase()))
    is ActionStep.ContinueConversation -> jo("type" to j("continue_conversation"), "message" to j(s.message), "context" to jAny(s.context))
    is ActionStep.OpenUrl -> jo("type" to j("open_url"), "url" to j(s.url))
    is ActionStep.SetState -> jo("type" to j("set"), "target" to j(s.target), "valueAST" to j("<ast>"))
    is ActionStep.Reset -> jo("type" to j("reset"), "targets" to OpenUIArray(s.targets.map { j(it) }))
    is ActionStep.Custom -> jo("type" to j("custom_action"), "name" to j(s.name), "params" to jAny(s.params))
    is ActionStep.Unknown -> jo("type" to j("<unknown>"), "value" to jAny(s.raw))
}

/** Rules as written (react: the `rules` object). */
fun jRules(r: OpenUIRules?): OpenUIValue = if (r == null) OpenUIValue.NULL else OpenUIObject(listOfNotNull(
    r.required?.let { "required" to j(it) }, r.email?.let { "email" to j(it) }, r.url?.let { "url" to j(it) },
    r.numeric?.let { "numeric" to j(it) }, r.min?.let { "min" to j(it) }, r.max?.let { "max" to j(it) },
    r.minLength?.let { "minLength" to j(it) }, r.maxLength?.let { "maxLength" to j(it) }, r.pattern?.let { "pattern" to j(it) },
))

/**
 * A button role's press (react capture `onClick`): [trigger] runs it; the result is react's handle's:
 * "blocked: form invalid" when the press validated its form ([validates]: react-ui Button's rule) and a
 * field of that form failed, else "plan started". Validation replaces every message of the form.
 */
fun pressResult(form: String?, validates: Boolean, action: OpenUIActionPlan?, trigger: () -> Unit): String {
    trigger()
    val needs = action == null || planOf(action)?.steps.orEmpty().any {
        it is ActionStep.ContinueConversation || it is ActionStep.Custom || (it is ActionStep.Run && it.refType == RefType.Mutation)
    }
    if (!validates || !needs || form == null) return "plan started"
    val failed = Rec.current?.live?.values?.any { it.form == form && it.errorNow?.invoke() != null } == true
    return if (failed) "blocked: form invalid" else "plan started"
}

fun jKids(c: OpenUIChildren?, enc: (OpenUIChild) -> OpenUIValue?): OpenUIValue {
    if (c == null) return OpenUIValue.NULL
    return OpenUIArray(c.map { child ->
        enc(child) ?: child.typeName?.let { jc(it, OpenUIValue.NULL) } ?: jAny(child.value)
    })
}

// ---- inspect role ----

/** JSON as JSON.stringify writes it, null entries left out (natively absent and null are one). */
fun jsJson(v: OpenUIValue): String = when (v) {
    is OpenUIObject -> v.keys.filter { v[it]?.isNull == false }.joinToString(",", "{", "}") { OpenUIValue.of(it).toJson() + ":" + jsJson(v[it]!!) }
    is OpenUIArray -> v.items.joinToString(",", "[", "]") { jsJson(it) }
    is OpenUIValue.Num -> v.toJsString()
    else -> v.toJson()
}

fun inspectLine(v: OpenUIValue): String {
    val o = v as? OpenUIObject ?: return "null:null"
    return (o["\$component"]?.stringOrNull() ?: "?") + jsJson(o["props"] ?: OpenUIObject.Empty)
}

fun inspectKids(c: OpenUIChildren, enc: (OpenUIChild) -> OpenUIValue?): String = c.joinToString(" | ") { child ->
    val h = enc(child)
    when {
        h != null -> inspectLine(h)
        child.typeName != null -> child.typeName + "{}"
        else -> when (val s = child.value) {
            null -> "?"
            is OpenUIValue.Str -> "string:" + s.toJson()
            is OpenUIValue.Num -> "number:" + s.toJsString()
            is OpenUIValue.Bool -> "boolean:" + s.toJson()
            is OpenUIArray -> "array(${s.size})"
            else -> if (s.isNull) "null:null" else "object:" + jsJson(s)
        }
    }
}

// ---- probe, functions ----

fun probe(loading: Boolean, streaming: Boolean) {
    val r = Rec.current ?: return
    val key = "$loading/$streaming"
    if (r.lastProbe != key) {
        r.lastProbe = key
        r.add("probe", jo("loading" to j(loading), "isStreaming" to j(streaming)))
    }
}

fun fnCall(name: String, vararg args: Pair<String, OpenUIValue>) {
    Rec.current?.add("functionCall", jo("name" to j(name), "args" to jo(*args)))
}

// ---- values written by a step (`type`, `set`), converted to the binding's type ----

fun jsString(v: OpenUIValue?): String? = v?.stringOrNull() ?: v?.takeIf { it.numberOrNull() != null || it.boolOrNull() != null }?.toJsString()
fun jsNumber(v: OpenUIValue?): Double? = v?.numberOrNull() ?: v?.stringOrNull()?.toDoubleOrNull()
fun jsBool(v: OpenUIValue?): Boolean? = v?.boolOrNull() ?: v?.stringOrNull()?.let { it == "true" }
fun <T> jsList(v: OpenUIValue?, f: (OpenUIValue) -> T?): List<T>? = (v as? OpenUIArray)?.items?.mapNotNull(f)
