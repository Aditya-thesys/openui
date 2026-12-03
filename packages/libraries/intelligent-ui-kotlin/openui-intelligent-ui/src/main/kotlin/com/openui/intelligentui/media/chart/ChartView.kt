package com.openui.intelligentui.media.chart

import androidx.compose.ui.unit.Density
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.openui.intelligentui.IntelligentUITheme
import kotlin.math.cos
import kotlin.math.sin

@Composable
internal fun ChartView(model: ChartData, modifier: Modifier = Modifier) {
    val theme = IntelligentUITheme.current
    val palette = theme.colors.charts
    val axisStyle = theme.typography.caption.copy(color = theme.colors.muted)
    val measurer = rememberTextMeasurer()
    val polar = model.kind.isPolar
    val tooltipShape = RoundedCornerShape(theme.radii.sm)
    val legendKeys = if (polar) model.slices.map { it.label } else model.seriesKeys
    // Saved: the series a reader turned off stay off through a rotation or a scroll out of a lazy list.
    var hidden by rememberSaveable(model.kind, legendKeys, stateSaver = HiddenSeriesSaver) { mutableStateOf(emptySet<String>()) }
    var canvasSize by remember { mutableStateOf(IntSize.Zero) }
    val density = LocalDensity.current
    val left = if (polar) 0f else 48f
    val top = if (polar) 0f else 10f
    val right = if (polar) 0f else 18f
    val bottom = if (polar) 0f else 26f
    val plotWidth = canvasSize.width / density.density - left - right
    val plotHeight = canvasSize.height / density.density - top - bottom
    val geometry = remember(model, plotWidth, plotHeight, hidden) { model.geometry(plotWidth, plotHeight, hidden) }
    var hit by remember(geometry) { mutableStateOf<ChartHit?>(null) }
    val axisLabels = remember(geometry, measurer, axisStyle, density) {
        (geometry as? CartesianGeometry)?.let { with(density) { measureAxisLabels(it, measurer, axisStyle, left) } }
    }
    val visible = geometry.legend.filterNot { it.hidden }
    val summary = buildString {
        append(model.kind.name.replaceFirstChar { it.uppercase() })
        append(if (model.stacked) " chart, stacked" else " chart")
        append(", ")
        append(model.rows.size)
        append(if (model.rows.size == 1) " row" else " rows")
        append(" by ")
        append(model.categoryKey)
        if (visible.isNotEmpty()) {
            append(", ")
            append(visible.joinToString { it.label })
        }
    }
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val polarSize = if (maxWidth >= 400.dp) (maxWidth - theme.spacing.group) / 2 else maxWidth
        val plot = @Composable {
            val plotModifier = if (polar) {
                Modifier.size(polarSize.coerceAtMost(300.dp))
            } else {
                Modifier.fillMaxWidth().height((model.height ?: 296.0).coerceAtMost(32_000.0).dp)
            }
            Box(plotModifier, contentAlignment = Alignment.Center) {
                Canvas(
                    Modifier.matchParentSize().onSizeChanged { canvasSize = it }
                        .semantics { contentDescription = summary }
                        .pointerInput(geometry, density) {
                            awaitPointerEventScope {
                                while (true) {
                                    val event = awaitPointerEvent()
                                    val pointer = event.changes.firstOrNull() ?: continue
                                    val point = ChartPoint(pointer.position.x / density.density - left,
                                        pointer.position.y / density.density - top)
                                    when (event.type) {
                                        PointerEventType.Exit -> hit = null
                                        PointerEventType.Enter, PointerEventType.Move ->
                                            if (pointer.type == PointerType.Mouse) hit = geometry.hit(point)
                                        PointerEventType.Release ->
                                            if (!pointer.isConsumed) {
                                                val next = geometry.hit(point)
                                                hit = if (pointer.type != PointerType.Mouse && hit == next) null else next
                                            }
                                    }
                                }
                            }
                        },
                ) {
                    translate(left * this.density, top * this.density) {
                        scale(this.density, pivot = Offset.Zero) {
                            when (geometry) {
                                is CartesianGeometry -> {
                                    val category = hit?.let { model.categories.indexOf(model.rows[it.rowIndex].label) }
                                    drawCartesian(geometry, palette, theme.colors.border, hit, category)
                                }
                                is PolarGeometry -> drawPolar(geometry, palette, hit)
                            }
                        }
                        if (geometry is CartesianGeometry && axisLabels != null) {
                            drawAxes(geometry, axisLabels, left * this.density, right * this.density)
                        }
                    }
                }
                if (model.kind == ChartKind.scatter && model.seriesKeys.isEmpty()) {
                    BasicText("No data available", style = axisStyle)
                }
                hit?.let {
                    BasicText(
                        it.text,
                        Modifier.align(Alignment.TopEnd).padding(theme.spacing.inner)
                            .background(theme.colors.canvas, tooltipShape)
                            .border(1.dp, theme.colors.border, tooltipShape).padding(theme.spacing.inner),
                        style = theme.typography.textSm.copy(color = theme.colors.ink),
                    )
                }
            }
        }
        val legend = @Composable {
            ChartLegend(geometry.legend, palette) { key ->
                hidden = model.toggleLegend(key, hidden)
            }
        }
        if (polar && maxWidth >= 400.dp) {
            Row(horizontalArrangement = Arrangement.spacedBy(theme.spacing.group), verticalAlignment = Alignment.CenterVertically) {
                plot()
                Box(Modifier.weight(1f)) { legend() }
            }
        } else {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(theme.spacing.inner)) {
                plot()
                if (geometry.legend.isNotEmpty()) legend()
            }
        }
    }
}

@Composable
private fun ChartLegend(entries: List<ChartLegendEntry>, palette: List<Color>, toggle: (String) -> Unit) {
    val theme = IntelligentUITheme.current
    FlowRow(horizontalArrangement = Arrangement.spacedBy(theme.spacing.inner)) {
        entries.forEach { entry ->
            val color = palette[entry.colorIndex]
            Row(
                Modifier.toggleable(!entry.hidden, role = Role.Checkbox, onValueChange = { toggle(entry.key) })
                    .padding(theme.spacing.tight),
                horizontalArrangement = Arrangement.spacedBy(theme.spacing.tight),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.size(8.dp).background(if (entry.hidden) color.copy(alpha = 0.3f) else color, RoundedCornerShape(theme.radii.sm)))
                BasicText(
                    listOfNotNull(entry.label, entry.value).joinToString(" "),
                    style = theme.typography.caption.copy(color = if (entry.hidden) theme.colors.muted else theme.colors.ink),
                )
            }
        }
    }
}

private fun DrawScope.drawCartesian(
    geometry: CartesianGeometry,
    palette: List<Color>,
    grid: Color,
    hit: ChartHit?,
    activeCategory: Int?,
) {
    val (width, height) = geometry.plot
    if (width <= 0 || height <= 0) return
    geometry.yTicks.forEach { drawLine(grid, Offset(0f, it.position), Offset(width, it.position), 1f) }
    val activeTick = activeCategory?.let { geometry.xTicks.getOrNull(it) }
    activeTick?.let {
        val band = width / geometry.xTicks.size
        if (geometry.bars.isNotEmpty()) {
            drawRect(grid.copy(alpha = 0.4f), Offset(it.position - band / 2, 0f), Size(band, height))
        } else drawLine(grid, Offset(it.position, 0f), Offset(it.position, height), 1f)
    }
    for (bar in geometry.bars) {
        val bounds = bar.bounds
        val color = palette[bar.colorIndex]
        drawRect(
            if (hit == null || hit.rowIndex == bar.rowIndex) color else color.copy(alpha = 0.45f),
            Offset(bounds.left, bounds.top),
            Size(bounds.right - bounds.left, bounds.bottom - bounds.top),
        )
    }
    for (curve in geometry.curves) {
        val first = curve.points.firstOrNull() ?: continue
        val path = Path().apply {
            moveTo(first.x, first.y)
            curve.points.drop(1).forEach { lineTo(it.x, it.y) }
        }
        val color = palette[curve.colorIndex]
        if (curve.baseline.isNotEmpty()) {
            val area = Path().apply {
                addPath(path)
                curve.baseline.asReversed().forEach { lineTo(it.x, it.y) }
                close()
            }
            drawPath(area, color.copy(alpha = 0.25f))
        }
        drawPath(path, color, style = Stroke(width = 2f))
        val active = activeTick?.let { tick -> curve.points.firstOrNull { it.x == tick.position } }
        (active ?: curve.points.singleOrNull())?.let { drawCircle(color, 4f, Offset(it.x, it.y)) }
    }
    for (dot in geometry.dots) {
        drawCircle(palette[dot.colorIndex], if (dot.hit == hit) 6f else 4f, Offset(dot.position.x, dot.position.y))
    }
}

/** The axis labels of one layout of a chart, measured once: drawing only places them. A null x label is one left out. */
private class ChartAxisLabels(val y: List<TextLayoutResult>, val x: List<TextLayoutResult?>)

/**
 * Measures the axis labels. The x axis shows every label whole: when they do not fit side by side it
 * shows every second, third, ... one, as upstream's charts do, and never cuts a label short unless
 * it alone is wider than the plot.
 */
private fun Density.measureAxisLabels(geometry: CartesianGeometry, measurer: TextMeasurer, style: TextStyle, left: Float): ChartAxisLabels {
    val (width, _) = geometry.plot
    val yRoom = ((left - 6) * density).toInt().coerceAtLeast(1)
    val y = geometry.yTicks.map {
        measurer.measure(it.label, style, maxLines = 1, overflow = TextOverflow.Ellipsis, constraints = Constraints(maxWidth = yRoom))
    }
    val ticks = geometry.xTicks
    val plotWidth = (width * density).toInt().coerceIn(1, 30_000)
    val whole = ticks.map {
        measurer.measure(it.label, style, maxLines = 1, overflow = TextOverflow.Ellipsis, constraints = Constraints(maxWidth = plotWidth))
    }
    val slot = width * density / maxOf(1, if (geometry.xScale == null) ticks.size else ticks.size - 1)
    val widest = whole.maxOfOrNull { it.size.width } ?: 0
    val step = if (slot <= 0f) 1 else kotlin.math.ceil((widest + 8.dp.toPx()) / slot).toInt().coerceAtLeast(1)
    return ChartAxisLabels(y, whole.mapIndexed { index, label -> label.takeIf { index % step == 0 } })
}

private fun DrawScope.drawAxes(geometry: CartesianGeometry, labels: ChartAxisLabels, left: Float, right: Float) {
    val (width, height) = geometry.plot
    if (width <= 0 || height <= 0) return
    geometry.yTicks.forEachIndexed { index, tick ->
        val label = labels.y.getOrNull(index) ?: return@forEachIndexed
        drawText(label, topLeft = Offset(-label.size.width - 6.dp.toPx(), tick.position * density - label.size.height / 2f))
    }
    geometry.xTicks.forEachIndexed { index, tick ->
        val label = labels.x.getOrNull(index) ?: return@forEachIndexed
        val x = tick.position * density - label.size.width / 2f
        drawText(label, topLeft = Offset(
            x.coerceIn(-left, (width * density + right - label.size.width).coerceAtLeast(-left)),
            height * density + 4.dp.toPx(),
        ))
    }
}

private fun DrawScope.drawPolar(geometry: PolarGeometry, palette: List<Color>, hit: ChartHit?) {
    val (x, y) = geometry.center
    val outer = geometry.outerRadius
    val inner = geometry.innerRadius
    for (sector in geometry.sectors) {
        val active = hit == sector.hit
        val cx = x + if (active) sector.hoverOffset.x else 0f
        val cy = y + if (active) sector.hoverOffset.y else 0f
        val color = palette[sector.colorIndex].let { if (hit == null || active) it else it.copy(alpha = 0.55f) }
        if (sector.outerArc.sweepDegrees >= 360f) {
            if (inner == 0f) drawCircle(color, outer, Offset(cx, cy))
            else drawCircle(color, (outer + inner) / 2, Offset(cx, cy), style = Stroke(outer - inner))
        } else {
            val path = Path().apply {
                arcTo(Rect(cx - outer, cy - outer, cx + outer, cy + outer), sector.outerArc.startDegrees,
                    sector.outerArc.sweepDegrees, forceMoveTo = true)
                val end = sector.innerArc.start + sector.innerArc.sweep
                lineTo(cx + (sin(end) * inner).toFloat(), cy - (cos(end) * inner).toFloat())
                if (sector.innerArc.sweep > 0) {
                    arcTo(Rect(cx - inner, cy - inner, cx + inner, cy + inner),
                        sector.innerArc.startDegrees + sector.innerArc.sweepDegrees,
                        -sector.innerArc.sweepDegrees, forceMoveTo = false)
                }
                close()
            }
            drawPath(path, color)
        }
    }
}

/** A set of series names as a list, which every platform's saved state can hold. */
private val HiddenSeriesSaver = listSaver<Set<String>, String>(save = { it.toList() }, restore = { it.toSet() })
