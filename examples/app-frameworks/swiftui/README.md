# OpenUI SwiftUI Example

A full-stack example that renders OpenUI Lang with native SwiftUI views on iOS, using the [`OpenUI` Swift package](../../../packages/swift-lang) and a Next.js API backend. The model streams its reply in [OpenUI Lang](https://www.openui.com/docs/openui-lang/overview), and the app draws it with its own components as it arrives: a card, text, a list of orders, a bar chart, and a form whose submit sends the next turn. A `Query` runs the app's `get_orders` tool, and `@OpenUrl` opens an order's tracking page in an in-app Safari sheet.

<video src="../../../docs/public/videos/swiftui-example-demo.mp4"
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
│   SwiftUI app (ios-app/)    │  HTTP  │   Next.js backend (API)      │
│                             │ ──────►│                              │
│  • Chat UI                  │        │  • /api/chat  (POST)         │
│  • OpenUIView renders the   │◄────── │  • Prompt from the app's     │
│    streamed OpenUI Lang     │  SSE   │    openui-spec.json          │
│  • get_orders tool, links   │        │  • Streams via OpenUI Cloud  │
└─────────────────────────────┘        └──────────────────────────────┘
```

## Project Structure

```
swiftui/
├── backend/                       # Next.js API server
│   ├── openui-spec.json           # The app's library, exported by SpecExportTests
│   ├── src/
│   │   ├── library.ts             # Builds the system prompt from openui-spec.json
│   │   └── app/api/chat/route.ts  # Streaming chat endpoint (SSE)
│   └── env.example
└── ios-app/                       # Xcode project (iOS 17+)
    ├── OrdersChat/
    │   ├── Components.swift       # The components the model can use
    │   ├── AppLibrary.swift       # The get_orders tool and the OpenUILibrary
    │   └── ChatView.swift         # Chat, streaming, actions; the backend URL
    └── OrdersChatTests/
        └── SpecExportTests.swift  # Writes backend/openui-spec.json
```

## Getting Started

### Prerequisites

- Xcode 27 or later (Swift 6.4), with an iOS 17+ simulator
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

Open `ios-app/OrdersChat.xcodeproj` in Xcode, pick an iPhone simulator, and run. If Xcode asks you to trust the `OpenUIMacros` macro, click **Trust & Enable**.

The app reaches the backend at `backendURL` in `ChatView.swift`, `http://localhost:3000/api/chat`. `localhost` is your Mac from the simulator. On a device, use your Mac's LAN IP (`http://192.168.x.x:3000/api/chat`); the app allows plain HTTP to local network addresses.

## What's in This Example

### The app (`ios-app/`)

The project depends on the package in this repository by path (the repository root's `Package.swift`), so it builds against the code next to it. In your own app, add the package by URL instead:

```swift
dependencies: [.package(url: "https://github.com/thesysdev/openui", branch: "main")],
// in your target's dependencies:
.product(name: "OpenUI", package: "openui"),
```

In Xcode: **File > Add Package Dependencies**, enter `https://github.com/thesysdev/openui`, and add the `OpenUI` product.

`Components.swift` declares the library with `@OpenUIComponent`. Each view's stored properties are its props, and its `///` summary is what the model reads:

| Component     | Swift type     | Description                                                  |
| ------------- | -------------- | ------------------------------------------------------------ |
| `Card`        | `Card`         | The root: a title and any components                         |
| `Text`        | `AppText`      | Text with a `title`, `body`, or `caption` variant            |
| `List`        | `AppList`      | Rows separated by dividers                                   |
| `ListRow`     | `ListRow`      | A title, subtitle, trailing value, and an action when tapped |
| `BarChart`    | `BarChart`     | A Swift Charts bar chart from labels and values              |
| `Button`      | `AppButton`    | Runs its action, or sends its label as the next message      |
| `Form`        | `AppForm`      | Validates its fields before its button's action runs         |
| `TextField`   | `AppTextField` | A text field with validation rules                           |
| `ChoiceField` | `ChoiceField`  | A menu of options with validation rules                      |

SwiftUI already uses `Text`, `List`, `Button`, `Form`, and `TextField`, so those types have their own names and `@OpenUIName` gives the model the usual ones.

`AppLibrary.swift` declares the `get_orders` tool with `@OpenUITool` and registers everything in an `OpenUILibrary`. `ChatView.swift` renders each assistant message with one `OpenUIView` and handles what the user does:

- `.openUITool(GetOrders.self)` answers the model's `Query("get_orders", ...)` with the app's data.
- `.continueConversation` (a `@ToAssistant` press or a submitted form) sends the message, its context, and the form state as the next user turn.
- `.openURL` (`@OpenUrl`) opens the link in an `SFSafariViewController` sheet.

### The spec (`backend/openui-spec.json`)

The backend never sees Swift code: it builds the prompt from the library's spec, which `SpecExportTests` writes with `OpenUI.exportSpec`. Run it after you change a component or tool, in Xcode with **Product > Test**, or:

```bash
cd ios-app
xcodebuild test -project OrdersChat.xcodeproj -scheme OrdersChat \
  -destination 'platform=iOS Simulator,name=iPhone 18 Pro' -only-testing:OrdersChatTests/SpecExportTests
```

Use any simulator from `xcrun simctl list devices`.

### The backend (`backend/`)

`src/library.ts` builds the system prompt from the spec with `generateSystemPrompt` from `@openuidev/lang-core`. It passes the spec's tools, `toolExamples` written with this app's components, and `additionalRules` with today's date and a rule that the React form components the prompt mentions (`FormControl`, `Input`, `Select`) do not exist in this app.

`src/app/api/chat/route.ts` sends the prompt and the conversation to OpenUI Cloud through the OpenAI SDK (`https://api.thesys.dev/v1/embed`) and streams the reply as SSE frames, `data: {"delta": "..."}`, then `data: {"done": true}`. To use another OpenAI-compatible endpoint, set `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` in `.env.local` (see `env.example`).

## Learn More

- [OpenUI Lang overview](https://www.openui.com/docs/openui-lang/overview)
- [`OpenUI` Swift package](../../../packages/swift-lang)
- [System prompts](https://www.openui.com/docs/openui-lang/system-prompts)

## Verify

```bash
(cd backend && pnpm verify)
(cd ios-app && xcodebuild build -project OrdersChat.xcodeproj -scheme OrdersChat -destination 'generic/platform=iOS Simulator')
```
