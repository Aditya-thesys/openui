import org.jetbrains.kotlin.gradle.dsl.JvmTarget

// Intelligent UI (:openui-intelligent-ui): upstream's Intelligent UI library as Compose views, written
// with the typed API of com.openui:openui. It depends on the runtime and on Compose foundation only
// (the runtime's own Compose version): no Material, no web view. This is the desktop JVM artifact; :openui-intelligent-ui-android
// compiles the same sources for Android.
// The render tests run on the desktop JVM with the Skia runtime of the machine running them.
plugins {
    kotlin("jvm")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.openui")
}
apply(from = rootDir.resolve("../../kotlin-lang/gradle/skiko.gradle.kts"))

kotlin {
    explicitApi()
    // The desktop half of the few platform pieces (see openui-intelligent-ui-android for the other).
    sourceSets["main"].kotlin.srcDir("src/desktop/kotlin")
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}
java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

openui {
    moduleName.set("IntelligentUI")
    // The library openuiExportSpec writes: OpenUILibrary.IntelligentUI (IntelligentUI.kt).
    library.set("IntelligentUI")
}

dependencies {
    api("com.openui:openui:${project.version}")
    testImplementation(kotlin("test"))
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.9.0")
    // Desktop rendering for the render tests, for the OS the tests run on (tests never ship).
    testImplementation("org.jetbrains.skiko:skiko-awt-runtime-${project.extra["skikoTarget"]}:0.150.2")
}

tasks.withType<Test>().configureEach {
    useJUnitPlatform()
    systemProperty("java.awt.headless", "true")
    // The screenshot tool (ScreenshotTool) runs only when given a folder: -Poiu.shots=<dir>.
    providers.gradleProperty("oiu.shots").orNull?.let { systemProperty("oiu.shots", it) }
}
