package dev.openui.examples.orderschat

import android.Manifest
import android.os.Build
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.openui.compose.OpenUIActionEvent
import com.openui.compose.OpenUIView
import com.openui.compose.rememberOpenUIState

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MaterialTheme { ChatScreen() }
        }
    }
}

@Composable
fun AssistantMessage(message: ChatMessage, chat: ChatViewModel) {
    val state = rememberOpenUIState(message.savedState)
    val uriHandler = LocalUriHandler.current
    OpenUIView(
        source = message.text,
        isStreaming = message.isStreaming,
        library = AppLibrary,
        state = state,
        tools = AppTools,
        onAction = { event ->
            when (event) {
                is OpenUIActionEvent.ContinueConversation ->
                    chat.send(userTurn(event.message, event.context?.toJson(), event.formState?.toJson()), event.message)
                is OpenUIActionEvent.OpenUrl -> uriHandler.openUri(event.url)
                is OpenUIActionEvent.Custom -> Log.i("OrdersChat", "${event.name} ${event.params}")
            }
        },
        onError = { errors -> errors.forEach { Log.w("OpenUI", "${it.code.wire}: ${it.message}") } },
        onStateUpdate = { message.savedState = state.toJson() },
    )
}

@Composable
fun ChatScreen(chat: ChatViewModel = viewModel()) {
    var draft by remember { mutableStateOf("") }
    val listState = rememberLazyListState()
    val focus = LocalFocusManager.current
    val suggestions = listOf("Show my recent orders with a chart of their totals", "I want to return something")

    // Android 17 asks before an app reaches the local network (the backend on your computer).
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= 37) permission.launch(Manifest.permission.ACCESS_LOCAL_NETWORK)
    }
    // Follow the reply as it streams in.
    val last = chat.messages.lastOrNull()
    LaunchedEffect(chat.messages.size, last?.text?.length) {
        if (chat.messages.isNotEmpty()) listState.scrollToItem(chat.messages.size - 1, Int.MAX_VALUE)
    }

    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface).safeDrawingPadding().imePadding()) {
        Text("Orders", Modifier.fillMaxWidth().padding(12.dp), style = MaterialTheme.typography.titleMedium)
        LazyColumn(
            Modifier.weight(1f).fillMaxWidth(),
            state = listState,
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            if (chat.messages.isEmpty()) {
                items(suggestions) { suggestion ->
                    OutlinedButton(onClick = { chat.send(suggestion) }) { Text(suggestion) }
                }
            }
            items(chat.messages, key = { it.id }) { message ->
                if (message.role == "user") {
                    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.CenterEnd) {
                        Text(
                            message.label ?: message.text,
                            Modifier
                                .background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(12.dp))
                                .padding(10.dp),
                        )
                    }
                } else if (message.text.isEmpty() && message.isStreaming) {
                    CircularProgressIndicator(Modifier.padding(4.dp))
                } else {
                    AssistantMessage(message, chat)
                }
            }
        }
        Row(Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = draft,
                onValueChange = { draft = it },
                modifier = Modifier.weight(1f),
                placeholder = { Text("Ask about your orders") },
            )
            TextButton(
                onClick = {
                    chat.send(draft)
                    draft = ""
                    focus.clearFocus()
                },
                enabled = draft.isNotBlank() && !chat.isBusy,
            ) { Text("Send") }
        }
    }
}
