import org.jetbrains.kotlin.gradle.dsl.JvmTarget

// The DevX contract suite (:openui-contract, test only, not published): the scenarios of
// packages/native-contract (scenarios.json, react/<id>.json; PORTING.md) run against this renderer and
// are judged by that package's compare.mjs. The contract folder is written at test time by its
// capture.mjs (node, this repository's built react-lang) into build/openui-contract, or read from
// -Popenui.contractDir=<dir> / OPENUI_CONTRACT_DIR. Without node or the installed and built packages the
// suite fails; OPENUI_CONTRACT_SKIP=1 skips it instead.
//   src/main      the driver and the role helpers (shared)
//   src/b01..     one bucket of typed test components each, written by scripts/gen.py; openui-ksp names
//                 are unique per compilation, so each bucket is its own compilation (its own KSP run)
//   src/test      mergeStatements scenarios
// ./gradlew :openui-contract:contractTest   (verdicts: build/contract-results/<id>.json, observations: .../native/<id>.json)
// :openui-compose is an Android library; the driver renders in a desktop ImageComposeScene, so this module compiles
// openui-compose's sources (openui-compose/src/main, no Android APIs) against Compose Multiplatform 1.12.2, which is AndroidX
// Compose 1.12.1 on Android.
plugins {
    kotlin("jvm")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

// The skiko native runtime of this machine (macos-arm64, linux-x64, windows-x64, ...).
val skikoTarget: String = run {
    val os = System.getProperty("os.name")
    val arch = if (System.getProperty("os.arch") in setOf("aarch64", "arm64")) "arm64" else "x64"
    when {
        os.startsWith("Mac") -> "macos-$arch"
        os.startsWith("Windows") -> "windows-$arch"
        else -> "linux-$arch"
    }
}
sourceSets.main { kotlin.srcDir(rootDir.resolve("openui-compose/src/main/kotlin")) }

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
        optIn.add("com.openui.lang.OpenUIInternalApi")
    }
}
java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

dependencies {
    for (name in listOf("runtime", "ui", "foundation")) implementation("org.jetbrains.compose.$name:$name:1.12.2")
    implementation(project(":openui-lang"))
    implementation(kotlin("test-junit5"))
    implementation("org.jetbrains.skiko:skiko-awt-runtime-$skikoTarget:0.150.2")
    testImplementation(kotlin("test"))
}

ksp {
    arg("openui.compilation", "test")
}

val contractDir: String? = providers.gradleProperty("openui.contractDir").orElse(providers.environmentVariable("OPENUI_CONTRACT_DIR")).orNull
val contractSkip: String = providers.environmentVariable("OPENUI_CONTRACT_SKIP").orElse("").get()
// Scales the scenarios' settles, waits and tool delays (Contract.kt Runner.scale); default 3.
val contractTimeScale: String = providers.gradleProperty("openui.contractTimeScale")
    .orElse(providers.environmentVariable("OPENUI_CONTRACT_TIME_SCALE")).orElse("").get()
val resultsDir = layout.buildDirectory.dir("contract-results").get().asFile
val nativeContract: String = rootDir.resolve("../native-contract").canonicalPath
val captureDir = layout.buildDirectory.dir("openui-contract").get().asFile

val buckets = file("buckets.txt").takeIf { it.isFile }?.readLines()?.filter { it.isNotBlank() } ?: emptyList()
val bucketSets = buckets.map { b ->
    val set = sourceSets.create(b) {
        kotlin.srcDir("src/$b/kotlin")
        compileClasspath += sourceSets.main.get().output
        runtimeClasspath += sourceSets.main.get().output
    }
    configurations[set.implementationConfigurationName].extendsFrom(configurations.implementation.get())
    configurations[set.runtimeOnlyConfigurationName].extendsFrom(configurations.runtimeOnly.get())
    dependencies {
        "ksp${b.replaceFirstChar(Char::uppercase)}"(project(":openui-ksp"))
        "ksp${b.replaceFirstChar(Char::uppercase)}"("org.jetbrains.kotlin:kotlin-compiler-embeddable:2.4.21")
    }
    set
}

tasks.withType<Test>().configureEach {
    useJUnitPlatform()
    contractDir?.let { systemProperty("openui.contractDir", it) }
    systemProperty("openui.contractSkip", contractSkip)
    systemProperty("openui.contractTimeScale", contractTimeScale)
    systemProperty("openui.contractResults", resultsDir.path)
    systemProperty("openui.nativeContract", nativeContract)
    systemProperty("openui.contractCapture", captureDir.path)
    outputs.upToDateWhen { false }
    maxHeapSize = "1g"
}

val contractTest by tasks.registering(Test::class) {
    description = "Runs the contract scenarios of every bucket and the merge scenarios."
    group = "verification"
    testClassesDirs = files(bucketSets.map { it.output.classesDirs }) + sourceSets.test.get().output.classesDirs
    classpath = files(bucketSets.map { it.runtimeClasspath }) + sourceSets.test.get().runtimeClasspath
}
