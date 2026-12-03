// The library for Android: the SAME sources as :openui-intelligent-ui, compiled against AndroidX Compose.
// A second artifact is needed because Compose's Popup, Path, key events and bitmaps compile to different
// classes on Android and on desktop, so one jar built against desktop Compose crashes on a device.
plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.openui")
}

android {
    namespace = "com.openui.intelligentui"
    compileSdk {
        version = release(37) { minorApiLevel = 0 }
    }
    defaultConfig {
        minSdk = 26
    }
    publishing {
        singleVariant("release") { withSourcesJar() }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    sourceSets["main"].kotlin.srcDir("../openui-intelligent-ui/src/main/kotlin")
    // The bundled Lucide catalog, read from the classpath.
    sourceSets["main"].resources.srcDir("../openui-intelligent-ui/src/main/resources")
}

openui {
    moduleName.set("IntelligentUI")
    // The library openuiExportSpec writes: OpenUILibrary.IntelligentUI (IntelligentUI.kt).
    library.set("IntelligentUI")
}

dependencies {
    api("com.openui:openui:${project.version}")
}
