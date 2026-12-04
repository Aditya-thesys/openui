package com.openui.intelligentui.media.table

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.openui.intelligentui.IntelligentUITheme
import com.openui.intelligentui.OIUInlineText
import com.openui.intelligentui.OIUNode
import com.openui.intelligentui.OIUNodeItem
import com.openui.intelligentui.OIUPlace

@Composable
internal fun TableView(model: TableData, modifier: Modifier = Modifier) {
    if (model.columns.isEmpty()) return
    val theme = IntelligentUITheme.current
    val body = theme.typography.textSm.copy(color = IntelligentUITheme.contentColor)
    val header = body.copy(fontWeight = theme.typography.semibold)
    val measurer = rememberTextMeasurer(cacheSize = 0)
    // A streamed table is a new model on every chunk, a row longer each time. The width of a cell's
    // text is kept by its words, so a chunk measures only the cells it brought.
    val cellWidths = remember(measurer, body, header) { HashMap<String, Int>() }
    val textWidths = remember(model, cellWidths) {
        model.columns.mapIndexed { column, spec ->
            var width = measurer.measure(spec.title, header, softWrap = false).size.width
            for (row in model.rows) {
                val cell = row[column] as? TableCell.Text ?: continue
                width = maxOf(width, cellWidths.getOrPut(cell.text) { measurer.measure(cell.text, body, softWrap = false).size.width })
            }
            width
        }
    }

    val shape = RoundedCornerShape(theme.radii.xl)
    BoxWithConstraints(
        modifier.fillMaxWidth().clip(shape).border(1.dp, theme.colors.border, shape)
            .padding(1.dp).semantics { collectionInfo = CollectionInfo(model.rows.size + 1, model.columns.size) },
    ) {
        val compact = maxWidth <= 640.dp
        val inset = if (compact) 12.dp else 16.dp
        val componentLimit = maxWidth
        val density = LocalDensity.current
        val componentWidths = remember(model, componentLimit, density) { mutableStateMapOf<Int, Int>() }
        val tracks = with(density) {
            val minimums = textWidths.mapIndexed { column, text ->
                maxOf(text, componentWidths[column] ?: 0) + 2 * inset.toPx()
            }
            TableTracks(tableTrackWidths(minimums, maxWidth.takeIf { constraints.hasBoundedWidth }?.toPx()).map { it.toDp() })
        }
        val gridWidth = tracks.widths.fold(0.dp, Dp::plus)
        val scroll = if (constraints.hasBoundedWidth) Modifier.horizontalScroll(rememberScrollState()) else Modifier
        Column(scroll.width(gridWidth)) {
            Row(Modifier.fillMaxWidth().background(theme.colors.surface), verticalAlignment = Alignment.CenterVertically) {
                model.columns.forEachIndexed { column, spec ->
                    TableViewCell(tracks.widths[column], inset, 11.dp, spec.rightAligned) {
                        BasicText(spec.title, Modifier.semantics { heading() }, header, softWrap = false)
                    }
                }
            }
            val look = TableRowLook(tracks, inset, if (compact) 11.dp else 13.dp, componentLimit, body)
            model.rows.forEachIndexed { index, row ->
                Box(Modifier.fillMaxWidth().height(1.dp).background(theme.colors.border))
                TableRowView(index, TableRowCells(row), TableColumns(model.columns), look) { column, width ->
                    if (width > (componentWidths[column] ?: 0)) componentWidths[column] = width
                }
            }
        }
    }
}

/** The column widths of one layout of the table. */
@Immutable
private data class TableTracks(val widths: List<Dp>)

@Immutable
private data class TableRowCells(val cells: List<TableCell>)

@Immutable
private data class TableColumns(val columns: List<TableColumn>)

/** What every body row of a table shares. */
@Immutable
private data class TableRowLook(val tracks: TableTracks, val inset: Dp, val padding: Dp, val componentLimit: Dp, val body: TextStyle)

/**
 * One body row. Its inputs are immutable values compared by content, so a row that did not change
 * is skipped when a streamed chunk adds the next one.
 */
@Composable
private fun TableRowView(index: Int, row: TableRowCells, columns: TableColumns, look: TableRowLook, onComponentWidth: (column: Int, width: Int) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        row.cells.forEachIndexed { column, cell ->
            TableViewCell(look.tracks.widths[column], look.inset, look.padding, columns.columns[column].rightAligned) {
                when (cell) {
                    is TableCell.Text -> TableText(cell, look.body)
                    is TableCell.Component -> OIUPlace("$index-$column") {
                        OIUNodeItem(
                            OIUNode.Any(cell.value),
                            Modifier.wrapContentWidth(Alignment.Start, unbounded = true)
                                .widthIn(max = look.componentLimit)
                                .onSizeChanged { size -> onComponentWidth(column, size.width) },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TableViewCell(
    width: Dp,
    inset: Dp,
    padding: Dp,
    rightAligned: Boolean,
    content: @Composable () -> Unit,
) {
    Box(
        Modifier.width(width).padding(horizontal = inset, vertical = padding),
        contentAlignment = if (rightAligned) Alignment.CenterEnd else Alignment.CenterStart,
    ) { content() }
}

@Composable
private fun TableText(cell: TableCell.Text, style: TextStyle) {
    if (cell.markdown) OIUInlineText(cell.text, style)
    else BasicText(cell.text, style = style, softWrap = false)
}
