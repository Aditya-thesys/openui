package dev.openui.examples.orderschat

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.openui.annotations.OpenUIComponent
import com.openui.annotations.OpenUIName
import com.openui.compose.LocalOpenUIIsStreaming
import com.openui.compose.LocalOpenUITrigger
import com.openui.compose.OpenUIActionPlan
import com.openui.compose.OpenUIBinding
import com.openui.compose.OpenUIChildren
import com.openui.compose.OpenUIForm
import com.openui.compose.OpenUIRules
import com.openui.compose.rememberOpenUIField

// The components the model can use. Each one's parameters are its props, in order, and its KDoc
// summary is what the model reads about it. Material already uses Card, Text, Button and
// TextField, so those functions have their own names and give the model the usual ones.

/** The root card: a title and any components below it. */
@OpenUIName("Card")
@OpenUIComponent
@Composable
fun AppCard(title: String, children: OpenUIChildren, modifier: Modifier = Modifier) {
    Column(
        modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surfaceContainer, RoundedCornerShape(16.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        children.forEach { it.Content() }
    }
}

@Suppress("EnumEntryName")
enum class TextVariant { title, body, caption }

/** A line of text. variant is title, body (the default) or caption. */
@OpenUIName("Text")
@OpenUIComponent
@Composable
fun AppText(content: String, variant: TextVariant = TextVariant.body, modifier: Modifier = Modifier) {
    when (variant) {
        TextVariant.title -> Text(content, modifier, style = MaterialTheme.typography.titleSmall)
        TextVariant.body -> Text(content, modifier, style = MaterialTheme.typography.bodyMedium)
        TextVariant.caption -> Text(
            content, modifier,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/** A list of rows. */
@OpenUIName("List")
@OpenUIComponent
@Composable
fun AppList(rows: List<ListRowComponent>, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth()) {
        rows.forEachIndexed { index, row ->
            if (index > 0) HorizontalDivider()
            row()
        }
    }
}

/**
 * One row of a List: a title, an optional subtitle, an optional trailing value, and an optional
 * action run when the row is tapped (such as @OpenUrl).
 */
@OpenUIComponent
@Composable
fun ListRow(
    title: String,
    subtitle: String? = null,
    trailing: String? = null,
    action: OpenUIActionPlan? = null,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier
            .fillMaxWidth()
            .clickable(enabled = action != null) { action?.invoke() }
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            if (subtitle != null) {
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        if (trailing != null) Text(trailing, style = MaterialTheme.typography.bodyLarge)
        if (action != null) Text("  ›", color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

/** A bar chart: one bar per label, values in the same order as labels. */
@OpenUIComponent
@Composable
fun BarChart(title: String, labels: List<String>, values: List<Double>, modifier: Modifier = Modifier) {
    val max = values.maxOrNull()?.takeIf { it > 0 } ?: 1.0
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, style = MaterialTheme.typography.labelLarge)
        Row(
            Modifier.fillMaxWidth().height(160.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.Bottom,
        ) {
            values.forEachIndexed { index, value ->
                Column(Modifier.weight(1f).fillMaxHeight(), verticalArrangement = Arrangement.Bottom) {
                    Text(
                        "%.0f".format(value),
                        Modifier.align(Alignment.CenterHorizontally),
                        style = MaterialTheme.typography.labelSmall,
                    )
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .fillMaxHeight((value / max).toFloat().coerceIn(0.02f, 0.85f))
                            .background(MaterialTheme.colorScheme.primary, RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp)),
                    )
                    Text(
                        labels.getOrElse(index) { "" },
                        Modifier.align(Alignment.CenterHorizontally),
                        style = MaterialTheme.typography.labelSmall,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}

/** A button. Without an action, the label is sent as the next message. */
@OpenUIName("Button")
@OpenUIComponent
@Composable
fun AppButton(label: String, action: OpenUIActionPlan? = null, modifier: Modifier = Modifier) {
    val trigger = LocalOpenUITrigger.current
    Button(
        onClick = { trigger(label, action, validateForm = true) },
        modifier = modifier,
        enabled = !LocalOpenUIIsStreaming.current,
    ) { Text(label) }
}

/** A form. Put its fields and its submit Button in children. */
@OpenUIName("Form")
@OpenUIComponent
@Composable
fun AppForm(name: String, children: OpenUIChildren, modifier: Modifier = Modifier) {
    OpenUIForm(name) {
        Column(modifier, verticalArrangement = Arrangement.spacedBy(12.dp)) { children.forEach { it.Content() } }
    }
}

/** A text field in a Form. */
@OpenUIName("TextField")
@OpenUIComponent
@Composable
fun AppTextField(
    name: String,
    label: String,
    placeholder: String? = null,
    rules: OpenUIRules? = null,
    value: OpenUIBinding<String?>,
    modifier: Modifier = Modifier,
) {
    val field = rememberOpenUIField(name, value, rules)
    OutlinedTextField(
        value = field.value ?: "",
        onValueChange = { field.value = it },
        modifier = modifier.fillMaxWidth().onFocusChanged { field.focusChanged(it.isFocused) },
        label = { Text(label) },
        placeholder = placeholder?.let { { Text(it) } },
        singleLine = true,
        enabled = field.enabled,
        isError = field.error != null,
        supportingText = field.error?.let { { Text(it) } },
    )
}

/** A choice between a few options, in a Form. */
@OpenUIComponent
@Composable
fun ChoiceField(
    name: String,
    label: String,
    options: List<String>,
    rules: OpenUIRules? = null,
    value: OpenUIBinding<String?>,
    modifier: Modifier = Modifier,
) {
    val field = rememberOpenUIField(name, value, rules)
    // A model often binds a field to `$reason = ""`: an empty string is no choice yet.
    val picked = field.value?.takeIf { it.isNotEmpty() }
    var expanded by remember { mutableStateOf(false) }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(label, style = MaterialTheme.typography.labelMedium)
        Box {
            OutlinedButton(onClick = { expanded = true }, enabled = field.enabled) { Text(picked ?: "Choose") }
            DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
                options.forEach { option ->
                    DropdownMenuItem(text = { Text(option) }, onClick = {
                        field.value = option
                        field.validate() // a pick validates at once, as react-ui's Select
                        expanded = false
                    })
                }
            }
        }
        field.error?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
    }
}
