// OpenUIView passes only http, https (as action events), mailto and tel (to the app's openURL) on;
// a link of any other scheme a component opens, e.g. model-written markdown, is dropped and reported.
import AppKit
@testable import OpenUI
import SwiftUI
import XCTest

@MainActor enum LinkProbe {
    static var ownOpenURL: OpenURLAction?
    static var ownOpened: [URL] = []
    static func reset() { ownOpenURL = nil; ownOpened = [] }
}

/// A component that sets its own `openURL`, as an app opting into its own scheme does.
@OpenUIName("OwnLink")
@OpenUIComponent
struct LinkOwnHandler: View {
    var label: String
    var body: some View {
        LinkOwnProbe().environment(\.openURL, OpenURLAction { url in
            LinkProbe.ownOpened.append(url)
            return .handled
        })
    }
}

struct LinkOwnProbe: View {
    @Environment(\.openURL) private var openURL
    var body: some View {
        let _ = LinkProbe.ownOpenURL = openURL
        Text("own")
    }
}

final class LinkSchemeTests: ParityCase {
    static let library = OpenUILibrary(root: RFStack.self, components: [RFStack.self, QACall.self, LinkOwnHandler.self])

    override func setUp() {
        super.setUp()
        MainActor.assumeIsolated { QA.reset(); LinkProbe.reset() }
    }

    func hostWindow(_ session: OpenUISession, opened: @escaping (URL) -> Void) -> NSWindow {
        let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 390, height: 600), styleMask: [.borderless], backing: .buffered, defer: false)
        window.contentView = NSHostingView(rootView: OpenUIView(session: session).frame(width: 358)
            .environment(\.openURL, OpenURLAction { url in opened(url); return .handled }))
        window.orderFront(nil)
        return window
    }

    /// `otherapp://` and `javascript:` never reach the app's openURL; each scheme is reported once
    /// as a runtime warning. mailto, tel (any case) still go through; https is still an action event.
    func testOtherSchemesAreDroppedWithAWarning() {
        var opened: [URL] = []
        var events: [OpenUIActionEvent] = []
        var errors: [OpenUIError] = []
        let session = OpenUISession(library: Self.library, onAction: { events.append($0) }, onError: { errors = $0 })
        session.update(source: "root = Stack([Call(\"Call\")])", isStreaming: false)
        let window = hostWindow(session) { opened.append($0) }
        settle(until: { QA.openURL != nil })
        QA.openURL?(URL(string: "otherapp://pay?amount=100")!)
        QA.openURL?(URL(string: "otherapp://again")!)
        QA.openURL?(URL(string: "javascript:alert(1)")!)
        QA.openURL?(URL(string: "TEL:+449999")!)
        QA.openURL?(URL(string: "Mailto:a@b.c")!)
        QA.openURL?(URL(string: "https://example.com")!)
        settle(until: { errors.count == 2 })
        XCTAssertEqual(opened.map(\.absoluteString), ["TEL:+449999", "Mailto:a@b.c"])
        XCTAssertEqual(events.count, 1)
        if case .openURL(let url, _)? = events.first { XCTAssertEqual(url.absoluteString, "https://example.com") } else { XCTFail("\(events)") }
        XCTAssertEqual(errors.map(\.message), ["A link with the scheme \"otherapp\" was not opened",
                                               "A link with the scheme \"javascript\" was not opened"])
        XCTAssertEqual(errors.map(\.severity), [.warning, .warning])
        XCTAssertEqual(errors.map(\.source), [.runtime, .runtime])
        XCTAssertEqual(errors.map(\.code), [.runtimeError, .runtimeError])
        _ = window
    }

    /// A new message forgets the dropped links of the old one.
    func testANewMessageClearsDroppedLinkWarnings() {
        var errors: [OpenUIError] = []
        let session = OpenUISession(library: Self.library, onError: { errors = $0 })
        session.update(source: "root = Stack([Call(\"Call\")])", isStreaming: false)
        let window = hostWindow(session) { _ in }
        settle(until: { QA.openURL != nil })
        QA.openURL?(URL(string: "otherapp://x")!)
        settle(until: { !errors.isEmpty })
        XCTAssertEqual(errors.count, 1)
        session.update(source: "root = Stack([Call(\"Other\")])", isStreaming: false)
        settle(until: { errors.isEmpty })
        XCTAssertEqual(errors, [])
        _ = window
    }

    /// An `openURL` a component sets itself sees every link, its own scheme included.
    func testAComponentsOwnOpenURLSeesEveryScheme() {
        var opened: [URL] = []
        var errors: [OpenUIError] = []
        let session = OpenUISession(library: Self.library, onError: { errors = $0 })
        session.update(source: "root = Stack([OwnLink(\"Own\")])", isStreaming: false)
        let window = hostWindow(session) { opened.append($0) }
        settle(until: { LinkProbe.ownOpenURL != nil })
        LinkProbe.ownOpenURL?(URL(string: "myapp://order/1")!)
        LinkProbe.ownOpenURL?(URL(string: "https://example.com")!)
        settle()
        XCTAssertEqual(LinkProbe.ownOpened.map(\.absoluteString), ["myapp://order/1", "https://example.com"])
        XCTAssertEqual(opened, [])
        XCTAssertEqual(errors, [])
        _ = window
    }
}
