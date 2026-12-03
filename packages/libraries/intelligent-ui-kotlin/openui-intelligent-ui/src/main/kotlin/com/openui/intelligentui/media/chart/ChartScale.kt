package com.openui.intelligentui.media.chart

import com.openui.intelligentui.functions.jsText
import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode
import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.util.Locale
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.pow

internal data class ChartTick(val position: Float, val label: String, val value: Double? = null)

/** A numeric axis in normalized units. Use [fraction] with original numeric values. */
internal data class ChartScale(
    val minimum: Double,
    val maximum: Double,
    val tickValues: List<Double>,
    private val low: Double,
    private val high: Double,
    private val unit: Double,
) {
    fun fraction(value: Double): Double = fractionInUnits(value / unit)

    internal fun fractionInUnits(value: Double): Double = (value - low) / (high - low)

    /** Maps ticks to pixels, with zero at the top or left. */
    fun ticks(length: Float, invert: Boolean = false): List<ChartTick> = tickValues.map {
        val fraction = fraction(it)
        val label = if (abs(it) < 1) jsText(it) else formatChartValue(it)
        ChartTick(((if (invert) 1 - fraction else fraction) * length).toFloat(), label, it)
    }
}

/** Builds a domain with roughly [tickCount] ticks at multiples of 1, 2, or 5 times powers of ten. */
internal fun niceChartScale(minimum: Double, maximum: Double, tickCount: Int = 5): ChartScale {
    val unit = chartUnit(maxOf(abs(minimum), abs(maximum)))
    return scaleInUnits(minimum / unit, maximum / unit, unit, tickCount)
}

internal fun chartUnit(peak: Double): Double = when {
    !peak.isFinite() || peak == 0.0 || peak in 1e-100..1e100 -> 1.0
    else -> 10.0.pow(floor(log10(peak)).coerceAtLeast(-323.0))
}

internal fun scaleInUnits(minimum: Double, maximum: Double, unit: Double, count: Int = 5): ChartScale {
    var low = minimum.takeIf { it.isFinite() } ?: 0.0
    var high = maximum.takeIf { it.isFinite() } ?: 100.0
    if (low >= high) {
        val margin = if (low == 0.0) 1.0 else abs(low) / 10
        low -= margin
        high = low + 2 * margin
    }
    val rough = (high - low) / (count.coerceIn(2, 20) - 1)
    val power = 10.0.pow(floor(log10(rough)))
    val step = when {
        rough <= power -> power
        rough <= power * 2 -> power * 2
        rough <= power * 5 -> power * 5
        else -> power * 10
    }
    val first = floor(low / step)
    val last = ceil(high / step)
    if (!step.isFinite() || step <= 0 || abs(first) >= 1e15 || abs(last) >= 1e15) {
        return ChartScale(low * unit, high * unit, listOf(low * unit, high * unit), low, high, unit)
    }
    low = first * step
    high = last * step
    val ticks = (first.toLong()..last.toLong()).mapNotNull { index ->
        val value = index * step * unit
        if (!value.isFinite()) null
        else BigDecimal.valueOf(value).round(MathContext(15)).toDouble()
            .takeIf { it.isFinite() } ?: value
    }.distinct()
    return ChartScale(low * unit, high * unit, ticks, low, high, unit)
}

/** Formats a value, or a fractional share for percent. Locale applies to noncompact numbers. */
internal fun formatChartValue(
    value: Double,
    format: ChartFormat = ChartFormat.number,
    locale: Locale = Locale.US,
): String {
    if (format == ChartFormat.percent) {
        val percent = value * 100
        if (!percent.isFinite() || abs(percent) >= 1e21) return jsText(percent) + "%"
        val rounded = BigDecimal(if (percent == 0.0) 0.0 else percent).setScale(1, RoundingMode.HALF_UP)
        return (if (percent < 0 && rounded.signum() == 0) "-" else "") + rounded.toPlainString() + "%"
    }
    val magnitude = abs(value)
    if (magnitude >= 100_000 && magnitude.isFinite()) {
        val exponent = (floor(log10(magnitude)).toInt() / 3).coerceIn(1, 4)
        val scaled = magnitude / 1_000.0.pow(exponent)
        val compact = if (scaled > Double.MAX_VALUE / 10) scaled else floor(scaled * 10) / 10
        return (if (value < 0) "-" else "") + jsText(compact) + "KMBT"[exponent - 1]
    }
    val formatter = DecimalFormat("#,##0.###", DecimalFormatSymbols(locale))
    return if (value.isFinite()) {
        formatter.format(BigDecimal.valueOf(value).setScale(3, RoundingMode.HALF_UP))
    } else formatter.format(value)
}
