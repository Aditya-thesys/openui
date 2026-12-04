import OpenUI

/// The user's orders, newest first. status filters them: pending, shipped or delivered; leave it
/// out for all orders.
@OpenUITool(returns: [Order].self)
struct GetOrders {
    var status: String?
}

/// An order.
@OpenUIModel(.inline)
struct Order {
    var id: String
    var item: String
    /// The total in USD.
    var total: Double
    /// pending, shipped or delivered.
    var status: String
    /// The date the order was placed, YYYY-MM-DD.
    var placedOn: String
    /// The carrier's tracking page.
    var trackingUrl: String
}

/// The orders the tool answers with. A real app calls its own API here.
enum OrdersAPI {
    static func orders(status: String?) async throws -> [Order] {
        try await Task.sleep(for: .milliseconds(400))
        let all = [
            Order(id: "ORD-1048", item: "Noise-cancelling headphones", total: 249, status: "pending",
                  placedOn: "2026-12-02", trackingUrl: "https://www.example.com/track/ORD-1048"),
            Order(id: "ORD-1045", item: "Trail running shoes", total: 129, status: "shipped",
                  placedOn: "2026-11-28", trackingUrl: "https://www.example.com/track/ORD-1045"),
            Order(id: "ORD-1042", item: "Espresso grinder", total: 189, status: "shipped",
                  placedOn: "2026-11-24", trackingUrl: "https://www.example.com/track/ORD-1042"),
            Order(id: "ORD-1039", item: "Wool blanket", total: 89, status: "delivered",
                  placedOn: "2026-11-15", trackingUrl: "https://www.example.com/track/ORD-1039"),
            Order(id: "ORD-1033", item: "Desk lamp", total: 59, status: "delivered",
                  placedOn: "2026-11-03", trackingUrl: "https://www.example.com/track/ORD-1033"),
        ]
        guard let status, !status.isEmpty else { return all }
        return all.filter { $0.status == status }
    }
}

enum AppLibrary {
    static let library = OpenUILibrary(
        root: Card.self,
        components: [
            Card.self, AppText.self, AppList.self, ListRow.self, BarChart.self,
            AppButton.self, AppForm.self, AppTextField.self, ChoiceField.self,
        ],
        tools: [GetOrders.self]
    )
}
