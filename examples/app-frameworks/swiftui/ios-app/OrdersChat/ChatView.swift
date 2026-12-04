import OpenUI
import SafariServices
import SwiftUI

/// The backend's chat route. `localhost` reaches your Mac from the simulator; on a device, use
/// your Mac's LAN IP (http://192.168.x.x:3000/api/chat).
let backendURL = URL(string: "http://localhost:3000/api/chat")!

struct ChatMessage: Identifiable {
    enum Role: String { case user, assistant }
    let id = UUID()
    var role: Role
    var text = ""
    var label: String? // what the bubble shows, when it differs from the text sent
    var isStreaming = false
    var state = OpenUIState([:]) // one state per message
}

@MainActor @Observable
final class Chat {
    var messages: [ChatMessage] = []
    var isBusy: Bool { messages.last?.isStreaming == true }

    /// Sends a user turn and streams the assistant's reply into a new message.
    func send(_ text: String, label: String? = nil) {
        guard !isBusy else { return } // one turn at a time: a second press would cost a second model turn
        messages.append(ChatMessage(role: .user, text: text, label: label))
        let history = messages.map { ["role": $0.role.rawValue, "content": $0.text] }
        messages.append(ChatMessage(role: .assistant, isStreaming: true))
        let index = messages.count - 1
        Task { await receive(history: history, into: index) }
    }

    private struct Delta: Decodable { let delta: String? }

    /// Reads the route's SSE frames (`data: {"delta": "..."}`) into the message.
    private func receive(history: [[String: String]], into index: Int) async {
        defer { messages[index].isStreaming = false }
        var request = URLRequest(url: backendURL)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try? JSONSerialization.data(withJSONObject: ["messages": history])
        do {
            let (bytes, response) = try await URLSession.shared.bytes(for: request)
            if let http = response as? HTTPURLResponse, http.statusCode != 200 {
                var body = ""
                for try await line in bytes.lines { body += line }
                print("Backend error \(http.statusCode): \(body)")
                return
            }
            for try await line in bytes.lines where line.hasPrefix("data: ") {
                let chunk = try JSONDecoder().decode(Delta.self, from: Data(line.dropFirst(6).utf8))
                if let delta = chunk.delta { messages[index].text += delta }
            }
        } catch {
            print("Network error: \(error.localizedDescription)")
        }
    }
}

/// The next user turn: the press's message, the action's context, and the submitted form.
func userTurn(_ text: String, _ context: OpenUIValue?, _ formState: OpenUIState?) -> String {
    var turn = text
    if let context { turn += "\nContext: \(context.jsonString)" }
    if let formState { turn += "\nForm state: \(formState.json)" }
    return turn
}

struct AssistantMessage: View {
    @Binding var message: ChatMessage
    var send: (_ turn: String, _ label: String) -> Void
    var open: (URL) -> Void

    var body: some View {
        OpenUIView(message.text, isStreaming: message.isStreaming, state: $message.state)
            .openUILibrary(AppLibrary.library)
            .openUITool(GetOrders.self) { args in
                try await OrdersAPI.orders(status: args.status)
            }
            .onOpenUIAction { event in
                switch event {
                case .continueConversation(let text, let context, _):
                    send(userTurn(text, context, event.formState), text)
                case .openURL(let url, _):
                    open(url)
                case .custom(let name, let params, _):
                    print(name, params.jsonString)
                }
            }
            .onOpenUIError { errors in
                for error in errors { print("OpenUI", error.code.rawValue, error.message) }
            }
    }
}

struct ChatView: View {
    @State private var chat = Chat()
    @State private var draft = ""
    @State private var openedURL: URL?
    @FocusState private var inputFocused: Bool

    private let suggestions = [
        "Show my recent orders with a chart of their totals",
        "I want to return something",
    ]

    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 16) {
                    if chat.messages.isEmpty {
                        ForEach(suggestions, id: \.self) { suggestion in
                            Button(suggestion) { chat.send(suggestion) }
                                .buttonStyle(.bordered)
                        }
                    }
                    ForEach($chat.messages) { $message in
                        switch message.role {
                        case .user:
                            Text(message.label ?? message.text)
                                .padding(10)
                                .background(.tint.opacity(0.15), in: .rect(cornerRadius: 12))
                                .frame(maxWidth: .infinity, alignment: .trailing)
                        case .assistant:
                            if message.text.isEmpty && message.isStreaming {
                                ProgressView()
                            } else {
                                AssistantMessage(message: $message, send: { chat.send($0, label: $1) }, open: { openedURL = $0 })
                            }
                        }
                    }
                }
                .padding()
            }
            .defaultScrollAnchor(.bottom) // follow the reply as it streams in
            .safeAreaInset(edge: .bottom) {
                HStack {
                    TextField("Ask about your orders", text: $draft, axis: .vertical)
                        .textFieldStyle(.roundedBorder)
                        .focused($inputFocused)
                    Button("Send") {
                        chat.send(draft)
                        draft = ""
                        inputFocused = false
                    }
                    .disabled(draft.isEmpty || chat.isBusy)
                }
                .padding()
                .background(.bar)
            }
            .navigationTitle("Orders")
            .navigationBarTitleDisplayMode(.inline)
        }
        .sheet(item: $openedURL) { SafariView(url: $0).ignoresSafeArea() }
    }
}

extension URL: @retroactive Identifiable { public var id: String { absoluteString } }

/// Opens an @OpenUrl link in an in-app Safari sheet.
struct SafariView: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> SFSafariViewController { SFSafariViewController(url: url) }
    func updateUIViewController(_ controller: SFSafariViewController, context: Context) {}
}
