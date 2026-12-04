import Charts
import OpenUI
import SwiftUI

// The components the model can use. Each one's stored properties are its props, in order, and
// its `///` summary is what the model reads about it.

/// The root card: a title and any components below it.
@OpenUIComponent
struct Card: View {
    var title: String
    var children: OpenUIChildren

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(title).font(.title3.bold())
            children
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.background.secondary, in: .rect(cornerRadius: 16))
    }
}

enum TextVariant: String, OpenUIChoice {
    case title, body, caption
}

/// A line of text. variant is title, body (the default) or caption.
@OpenUIName("Text")
@OpenUIComponent
struct AppText: View {
    var content: String
    var variant: TextVariant = .body

    var body: some View {
        switch variant {
        case .title: Text(content).font(.headline)
        case .body: Text(content)
        case .caption: Text(content).font(.caption).foregroundStyle(.secondary)
        }
    }
}

/// A list of rows.
@OpenUIName("List")
@OpenUIComponent
struct AppList: View {
    var rows: [ListRow]

    var body: some View {
        VStack(spacing: 0) {
            ForEach(rows.indices, id: \.self) { index in
                if index > 0 { Divider() }
                rows[index]
            }
        }
    }
}

/// One row of a List: a title, an optional subtitle, an optional trailing value, and an optional
/// action run when the row is tapped (such as @OpenUrl).
@OpenUIComponent
struct ListRow: View {
    var title: String
    var subtitle: String?
    var trailing: String?
    var action: OpenUIActionPlan?

    var body: some View {
        Button {
            action?()
        } label: {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                    if let subtitle { Text(subtitle).font(.caption).foregroundStyle(.secondary) }
                }
                Spacer()
                if let trailing { Text(trailing).monospacedDigit() }
                if action != nil { Image(systemName: "chevron.right").font(.caption).foregroundStyle(.tertiary) }
            }
            .padding(.vertical, 8)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .disabled(action == nil)
    }
}

/// A bar chart: one bar per label, values in the same order as labels.
@OpenUIComponent
struct BarChart: View {
    var title: String
    var labels: [String]
    var values: [Double]

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.subheadline.weight(.semibold))
            Chart(Array(zip(labels, values).enumerated()), id: \.offset) { _, bar in
                BarMark(x: .value("Label", bar.0), y: .value("Value", bar.1))
                    .foregroundStyle(.tint)
            }
            .frame(height: 180)
        }
    }
}

/// A button. Without an action, the label is sent as the next message.
@OpenUIName("Button")
@OpenUIComponent
struct AppButton: View {
    var label: String
    var action: OpenUIActionPlan?
    @Environment(\.openUITrigger) private var trigger
    @Environment(\.openUIIsStreaming) private var isStreaming

    var body: some View {
        Button(label) { trigger(label, action, validateForm: true) }
            .buttonStyle(.borderedProminent)
            .disabled(isStreaming)
    }
}

/// A form. Put its fields and its submit Button in children.
@OpenUIName("Form")
@OpenUIComponent
struct AppForm: View {
    var name: String
    var children: OpenUIChildren

    var body: some View {
        OpenUIForm(name) { _ in
            VStack(alignment: .leading, spacing: 12) { children }
        }
    }
}

/// A text field in a Form.
@OpenUIName("TextField")
@OpenUIComponent
struct AppTextField: View {
    var name: String
    var label: String
    var placeholder: String?
    var rules: OpenUIRules?
    @OpenUIBinding var value: String?
    @FocusState private var focused: Bool

    var body: some View {
        OpenUIFormField(name, value: $value, rules: rules) { field in
            VStack(alignment: .leading, spacing: 4) {
                Text(label).font(.caption.weight(.medium))
                // The field's value is optional (nil until the user types); a TextField edits a String.
                TextField(placeholder ?? "", text: Binding(get: { field.value ?? "" }, set: { field.value = $0 }))
                    .textFieldStyle(.roundedBorder)
                    .focused($focused)
                    .onChange(of: focused) { _, now in field.focusChanged(now) }
                    .disabled(!field.enabled)
                if let error = field.error { Text(error).font(.caption).foregroundStyle(.red) }
            }
        }
    }
}

/// A choice between a few options, in a Form.
@OpenUIComponent
struct ChoiceField: View {
    var name: String
    var label: String
    var options: [String]
    var rules: OpenUIRules?
    @OpenUIBinding var value: String?

    var body: some View {
        OpenUIFormField(name, value: $value, rules: rules) { field in
            // A model often binds a field to `$reason = ""`: an empty string is no choice yet.
            let picked = field.value.flatMap { $0.isEmpty ? nil : $0 }
            VStack(alignment: .leading, spacing: 4) {
                Text(label).font(.caption.weight(.medium))
                Menu {
                    ForEach(options, id: \.self) { option in
                        Button(option) {
                            field.value = option
                            field.validate() // a pick validates at once, as react-ui's Select
                        }
                    }
                } label: {
                    HStack {
                        Text(picked ?? "Choose")
                        Image(systemName: "chevron.up.chevron.down").font(.caption)
                    }
                }
                .disabled(!field.enabled)
                if let error = field.error { Text(error).font(.caption).foregroundStyle(.red) }
            }
        }
    }
}

#Preview("ListRow") {
    ListRow(title: "Trail running shoes", subtitle: "ORD-1042 · shipped", trailing: "$129.00",
            action: OpenUIActionPlan { print("tapped") })
        .padding()
}
