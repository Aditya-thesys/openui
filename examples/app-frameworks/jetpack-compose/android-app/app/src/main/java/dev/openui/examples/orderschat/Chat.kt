package dev.openui.examples.orderschat

import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * The backend's chat route. 10.0.2.2 is your computer as the emulator sees it; on a device, use
 * your computer's LAN IP (http://192.168.x.x:3000/api/chat) and allow it in network_security_config.xml.
 */
const val BACKEND_URL = "http://10.0.2.2:3000/api/chat"

class ChatMessage(val id: Int, val role: String, text: String = "", val label: String? = null) {
    var text by mutableStateOf(text) // a user turn, or the assistant's OpenUI Lang so far
    var isStreaming by mutableStateOf(false)
    var savedState: String? = null // the message's OpenUI state, as JSON
}

class ChatViewModel : ViewModel() {
    val messages = mutableStateListOf<ChatMessage>()
    val isBusy: Boolean get() = messages.lastOrNull()?.isStreaming == true
    private val http = OkHttpClient.Builder().readTimeout(60, TimeUnit.SECONDS).build()

    /** Sends a user turn and streams the assistant's reply into a new message. */
    fun send(text: String, label: String? = null) {
        if (isBusy) return // one turn at a time: a second press would cost a second model turn
        messages += ChatMessage(messages.size, "user", text, label)
        val history = JSONArray()
        messages.forEach { history.put(JSONObject().put("role", it.role).put("content", it.text)) }
        val reply = ChatMessage(messages.size, "assistant").apply { isStreaming = true }
        messages += reply
        val request = Request.Builder()
            .url(BACKEND_URL)
            .post(JSONObject().put("messages", history).toString().toRequestBody("application/json".toMediaType()))
            .build()
        viewModelScope.launch {
            try {
                receive(request) { reply.text += it }
            } catch (e: Exception) {
                Log.w("OrdersChat", "Network error", e)
            }
            reply.isStreaming = false
        }
    }

    // Reads the route's SSE frames (data: {"delta": "..."}) and calls onDelta on the main thread.
    private suspend fun receive(request: Request, onDelta: (String) -> Unit) = withContext(Dispatchers.IO) {
        http.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                Log.w("OrdersChat", "Backend error ${response.code}: ${response.body.string()}")
                return@use
            }
            val source = response.body.source()
            while (true) {
                val line = source.readUtf8Line() ?: break
                if (!line.startsWith("data: ")) continue
                val frame = JSONObject(line.removePrefix("data: "))
                val delta = frame.optString("delta")
                if (delta.isNotEmpty()) withContext(Dispatchers.Main) { onDelta(delta) }
                if (frame.has("error")) Log.w("OrdersChat", "Model error: ${frame.getString("error")}")
            }
        }
    }
}

/** The next user turn: the press's message, the action's context, and the submitted form. */
fun userTurn(message: String, context: String?, formState: String?): String =
    listOfNotNull(message, context?.let { "Context: $it" }, formState?.let { "Form state: $it" })
        .joinToString("\n")
