plugins {
    kotlin("jvm") version "2.4.21" apply false
    id("com.android.library") version "9.5.3" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.4.21" apply false
    id("com.google.devtools.ksp") version "2.3.14" apply false
}

// Packaged as kotlin-lang packages its own artifacts: the same coordinates script (group com.openui, the
// runtime's version) and the same publishing script (POM, sources and javadoc jars, optional signing,
// the `local` folder repository). A build that includes this one gets these projects substituted for
// the coordinates.
val descriptions = mapOf(
    "openui-intelligent-ui" to "Intelligent UI for Jetpack Compose (desktop JVM): the Intelligent UI component library for OpenUI.",
    "openui-intelligent-ui-android" to "Intelligent UI for Jetpack Compose (Android): the Intelligent UI component library for OpenUI.",
)
val kotlinLang = rootDir.resolve("../../kotlin-lang")

// Anything else in this build (a local demo) is not published.
val published = subprojects.filter { it.name in descriptions }
subprojects {
    apply(from = kotlinLang.resolve("gradle/openui-coordinates.gradle.kts"))
}
configure(published) {
    description = descriptions.getValue(project.name)
    plugins.withId("org.jetbrains.kotlin.jvm") {
        apply(plugin = "maven-publish")
        extensions.configure<PublishingExtension> {
            publications.create<MavenPublication>("maven") { from(components["java"]) }
        }
        apply(from = kotlinLang.resolve("gradle/openui-publishing.gradle.kts"))
    }
    // The Android library publishes its release variant (the module declares singleVariant("release")).
    plugins.withId("com.android.library") {
        apply(plugin = "maven-publish")
        extensions.configure<PublishingExtension> {
            publications.create<MavenPublication>("maven") { afterEvaluate { from(components["release"]) } }
        }
        apply(from = kotlinLang.resolve("gradle/openui-publishing.gradle.kts"))
    }
}

// As in kotlin-lang (publish the runtime and the com.openui plugin from there first):
//   ./gradlew publishToMavenLocal
//   ./gradlew publishAllToLocalRepository -Popenui.localRepo=/path/to/repo   (a folder, not ~/.m2)
tasks.register("publishToMavenLocal") {
    group = "publishing"
    description = "Publishes the Intelligent UI artifacts to the local Maven repository"
    dependsOn(published.map { "${it.path}:publishToMavenLocal" })
}
tasks.register("publishAllToLocalRepository") {
    group = "publishing"
    description = "Publishes the Intelligent UI artifacts to the folder -Popenui.localRepo names"
    dependsOn(published.map { "${it.path}:publishAllPublicationsToLocalRepository" })
}
