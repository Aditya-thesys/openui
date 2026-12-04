// This example builds OpenUI from this repository: the com.openui plugin and the libraries it adds come
// from packages/kotlin-lang (included builds). In your own app, use the published coordinates (README).
pluginManagement {
    includeBuild("../../../../packages/kotlin-lang/openui-gradle-plugin")
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
includeBuild("../../../../packages/kotlin-lang")

rootProject.name = "OrdersChat"
include(":app")
