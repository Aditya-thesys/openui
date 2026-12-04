package dev.openui.examples.orderschat

import com.openui.annotations.OpenUITool
import com.openui.compose.OpenUILibrary
import com.openui.compose.openUITools
import kotlinx.coroutines.delay

/**
 * The user's orders, newest first. status filters them: pending, shipped or delivered; leave it
 * out for all orders.
 */
@OpenUITool
data class GetOrders(val status: String? = null) : OpenUITool.Returns<List<Order>>

/**
 * An order.
 * @property total The total in USD.
 * @property status pending, shipped or delivered.
 * @property placedOn The date the order was placed, YYYY-MM-DD.
 * @property trackingUrl The carrier's tracking page.
 */
data class Order(
    val id: String,
    val item: String,
    val total: Double,
    val status: String,
    val placedOn: String,
    val trackingUrl: String,
)

/** The orders the tool answers with. A real app calls its own API here. */
object OrdersApi {
    suspend fun orders(status: String?): List<Order> {
        delay(400)
        val all = listOf(
            Order("ORD-1048", "Noise-cancelling headphones", 249.0, "pending", "2026-12-02", "https://www.example.com/track/ORD-1048"),
            Order("ORD-1045", "Trail running shoes", 129.0, "shipped", "2026-11-28", "https://www.example.com/track/ORD-1045"),
            Order("ORD-1042", "Espresso grinder", 189.0, "shipped", "2026-11-24", "https://www.example.com/track/ORD-1042"),
            Order("ORD-1039", "Wool blanket", 89.0, "delivered", "2026-11-15", "https://www.example.com/track/ORD-1039"),
            Order("ORD-1033", "Desk lamp", 59.0, "delivered", "2026-11-03", "https://www.example.com/track/ORD-1033"),
        )
        return if (status.isNullOrEmpty()) all else all.filter { it.status == status }
    }
}

// AppOpenUI is generated for the :app module: every component and tool declared here, in source order.
val AppLibrary = OpenUILibrary(AppOpenUI, root = AppCardComponent)

val AppTools = openUITools {
    on(GetOrdersTool) { args -> OrdersApi.orders(args.status) }
}
