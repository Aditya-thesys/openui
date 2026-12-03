package contract

import com.openui.compose.OpenUIObject
import com.openui.lang.mergeStatements
import org.junit.jupiter.api.DynamicTest
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.TestFactory
import kotlin.test.assertEquals

/** The `merge` scenarios (PORTING.md section 5): Kotlin's mergeStatements, judged by compare.mjs against react's output byte for byte. */
class MergeContractTest {
    @TestFactory
    fun merge(): List<DynamicTest> {
        if (Contract.dir == null) return listOf(DynamicTest.dynamicTest("contract dir missing") { Contract.requireDir() })
        return Contract.scenarios.values.filter { it["merge"] != null }.map { scn ->
            val id = scn["id"]!!.stringOrNull()!!
            DynamicTest.dynamicTest(id) {
                val m = scn["merge"] as OpenUIObject
                Contract.judgeMerge(id, runCatching { mergeStatements(m["existing"]!!.stringOrNull()!!, m["patch"]!!.stringOrNull()!!, m["rootId"]?.stringOrNull() ?: "root") })
            }
        }
    }
}

/** The generated buckets are the ones of this scenarios.json: same scenarios, same library hashes (else: re-run scripts/gen.py). */
class GeneratedLibrariesTest {
    @Test
    fun generatedLibrariesMatchScenarios() {
        Contract.requireDir()
        val expected = Contract.scenarios.filterValues { it["library"] != null }.mapValues { it.value["libraryHash"]?.stringOrNull() ?: "" }
        val g = Contract.generated
        assertEquals(emptyList(), (expected.keys - g.hashes.keys - g.notGenerated).sorted(), "scenarios without a generated library: re-run scripts/gen.py")
        assertEquals(emptyList(), (g.hashes.keys - expected.keys).sorted(), "generated libraries of removed scenarios: re-run scripts/gen.py")
        assertEquals(emptyList(), g.hashes.filter { expected[it.key] != null && expected[it.key] != it.value }.keys.sorted(), "libraries changed since scripts/gen.py ran: re-run gen.py")
    }
}
