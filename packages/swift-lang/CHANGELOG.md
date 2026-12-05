# Changelog

## 1.3.1 (unreleased)

- `OpenUIView` passes only `mailto:` and `tel:` links on to the app's `openURL` (http and https stay
  `.openURL` action events); a link of any other scheme, such as a model-written `otherapp://`, is
  dropped and reported to `.onOpenUIError` as a runtime warning. An `openURL` a component sets
  itself still sees every link.

## 1.3.0 (unreleased)

First release: OpenUI Lang rendering for SwiftUI, following `@openuidev/react-lang` 1.3.

- `OpenUILang`: the OpenUI Lang parser and headless runtime, a port of `@openuidev/lang-core` 1.3.
- `OpenUI`: `OpenUIView(text, isStreaming:, state:)` with the setup modifiers (`.openUILibrary`,
  `.openUITool`, `.openUITools`, `.onOpenUIAction`, `.onOpenUIError`); the macros
  `@OpenUIComponent`, `@OpenUIModel`, `@OpenUIName`, `@OpenUIBinding`, `@OpenUIAction`,
  `@OpenUIFunction` and `@OpenUITool`; `OpenUIFormField` and `OpenUIForm`; `OpenUIRender`;
  `OpenUILibrary` and `extend`, which stop the app on a wrong definition
  (`OpenUILibrary: <reason>`), with throwing `OpenUILibrary.validated(...)` and
  `validatedExtend(...)`; `OpenUI.exportSpec(_:to:)`.
- An unknown action step is skipped silently; the rest of the plan runs (react-lang).
- Not in the renderer: a theme, layout or markdown helpers (react-ui's look belongs to a component
  library), a builder API for components, per-prop limits, a command plugin for the spec.
