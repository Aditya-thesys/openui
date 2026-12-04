# OpenUI Jetpack Compose Example

A full-stack example that renders OpenUI Lang with native composables on Android, using the [OpenUI Kotlin library](../../../packages/kotlin-lang) and a Next.js API backend. The model streams its reply in [OpenUI Lang](https://www.openui.com/docs/openui-lang/overview), and the app draws it with its own Material 3 components as it arrives: a card, text, a list of orders, a bar chart, and a form whose submit sends the next turn. A `Query` runs the app's `get_orders` tool, and `@OpenUrl` opens an order's tracking page in the browser.

<video src="../../../docs/public/videos/jetpack-compose-example-demo.mp4"
    noControls
    playsInline
    muted
    preload="metadata"
    className="h-[600px] rounded-lg m-auto"
    autoPlay
    loop
/>

## Architecture

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  Compose app (android-app/) │  HTTP  │   Next.js backend (API)      │
│                             │ ──────►│                              │
│  • Chat UI                  │        │  • /api/chat  (POST)         │
│  • OpenUIView renders the   │◄────── │  • Prompt from the app's     │
│    streamed OpenUI Lang     │  SSE   │    openui-spec.json          │
│  • get_orders tool, links   │        │  • Streams via OpenUI Cloud  │
└─────────────────────────────┘        └──────────────────────────────┘
```

## Project Structure

```
jetpack-compose/
├── backend/                       # Next.js API server
│   ├── openui-spec.json           # The app's library, exported by openuiExportSpec
│   ├── src/
│   │   ├── library.ts             # Builds the system prompt from openui-spec.json
│   │   └── app/api/chat/route.ts  # Streaming chat endpoint (SSE)
│   └── env.example
└── android-app/                   # Gradle project (minSdk 26)
    └── app/src/main/java/dev/openui/examples/orderschat/
        ├── Components.kt          # The components the model can use
        ├── AppLibrary.kt          # The get_orders tool, the OpenUILibrary and its tools
        ├── Chat.kt                # Chat state and streaming; the backend URL
        └── MainActivity.kt        # The chat screen and the actions
```

## Getting Started

### Prerequisites

- JDK 17+ and the Android SDK (compileSdk 37.2), with an emulator or a device
- Node.js 18+ and pnpm, npm, or Bun
- An OpenUI Cloud API key (https://console.thesys.dev/keys)

### 1. Start the backend

```bash
cd backend
pnpm install --ignore-workspace
cp env.example .env.local   # then set THESYS_API_KEY=sk-th-...
pnpm dev
```

The API is available at `http://localhost:3000/api/chat`.

### 2. Run the app

Open `android-app/` in Android Studio and run the `app` configuration, or from the command line:

```bash
cd android-app
./gradlew :app:installDebug
```

The app reaches the backend at `BACKEND_URL` in `Chat.kt`, `http://10.0.2.2:3000/api/chat`. `10.0.2.2` is your computer from the emulator, and `res/xml/network_security_config.xml` allows plain HTTP to it. On a device, use your computer's LAN IP (`http://192.168.x.x:3000/api/chat`) and add it to `network_security_config.xml`, or run `adb reverse tcp:3000 tcp:3000` and use `http://localhost:3000/api/chat`. On Android 17 the app asks for the local network permission (`ACCESS_LOCAL_NETWORK`) when it starts.

## What's in This Example

### The app (`android-app/`)

The project builds OpenUI from this repository: `settings.gradle.kts` includes `packages/kotlin-lang` and its Gradle plugin as included builds, so the `com.openui` plugin and the libraries it adds are the code next to it. In your own app, use the published coordinates instead. Until they are on Maven Central and the Gradle Plugin Portal, publish them to your local Maven repository from a clone of this repository (`cd packages/kotlin-lang && ./gradlew publishToMavenLocal`), then:

```kotlin
// settings.gradle.kts: add mavenLocal() to pluginManagement.repositories and
// dependencyResolutionManagement.repositories, next to google() and mavenCentral()

// app/build.gradle.kts
plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.openui") version "0.1.0" // adds com.openui:openui, KSP and the OpenUI processor
}

openui { library = "AppLibrary" } // the library openuiExportSpec writes
```

`Components.kt` declares the library with `@OpenUIComponent`. Each composable's parameters are its props, and its KDoc summary is what the model reads:

| Component     | Kotlin function | Description                                                  |
| ------------- | --------------- | ------------------------------------------------------------ |
| `Card`        | `AppCard`       | The root: a title and any components                         |
| `Text`        | `AppText`       | Text with a `title`, `body`, or `caption` variant            |
| `List`        | `AppList`       | Rows separated by dividers                                   |
| `ListRow`     | `ListRow`       | A title, subtitle, trailing value, and an action when tapped |
| `BarChart`    | `BarChart`      | Bars drawn with Compose layouts from labels and values       |
| `Button`      | `AppButton`     | Runs its action, or sends its label as the next message      |
| `Form`        | `AppForm`       | Validates its fields before its button's action runs         |
| `TextField`   | `AppTextField`  | A text field with validation rules                           |
| `ChoiceField` | `ChoiceField`   | A menu of options with validation rules                      |

Material and Kotlin already use `Card`, `Text`, `List`, `Button`, and `TextField`, so those functions have their own names and `@OpenUIName` gives the model the usual ones. The build generates a handle for each (`AppCardComponent`) and `AppOpenUI`, which lists everything the `:app` module declares.

`AppLibrary.kt` declares the `get_orders` tool with `@OpenUITool`, builds `AppLibrary` from `AppOpenUI`, and answers the tool in `AppTools`. `MainActivity.kt` renders each assistant message with one `OpenUIView` and handles what the user does:

- `tools = AppTools` answers the model's `Query("get_orders", ...)` with the app's data.
- `ContinueConversation` (a `@ToAssistant` press or a submitted form) sends the message, its context, and the form state as the next user turn.
- `OpenUrl` (`@OpenUrl`) opens the link with `LocalUriHandler`.

### The spec (`backend/openui-spec.json`)

The backend never sees Kotlin code: it builds the prompt from the library's spec. Export it after you change a component or tool:

```bash
cd android-app
./gradlew :app:openuiExportSpec -Popenui.specFile=../backend/openui-spec.json
```

### The backend (`backend/`)

`src/library.ts` builds the system prompt from the spec with `generateSystemPrompt` from `@openuidev/lang-core`. It passes the spec's tools, `toolExamples` written with this app's components, and `additionalRules` with today's date and a rule that the React form components the prompt mentions (`FormControl`, `Input`, `Select`) do not exist in this app.

`src/app/api/chat/route.ts` sends the prompt and the conversation to OpenUI Cloud through the OpenAI SDK (`https://api.thesys.dev/v1/embed`) and streams the reply as SSE frames, `data: {"delta": "..."}`, then `data: {"done": true}`. To use another OpenAI-compatible endpoint, set `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` in `.env.local` (see `env.example`).

## Learn More

- [OpenUI Lang overview](https://www.openui.com/docs/openui-lang/overview)
- [OpenUI Kotlin library](../../../packages/kotlin-lang)
- [System prompts](https://www.openui.com/docs/openui-lang/system-prompts)

## Verify

```bash
(cd backend && pnpm verify)
(cd android-app && ./gradlew :app:assembleDebug)
```
