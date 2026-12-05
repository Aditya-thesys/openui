package com.openui.intelligentui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.ImageComposeScene
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.toComposeImageBitmap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The shared press look and the theme shadow, drawn. */
class PressLookTest {
    @Test
    fun pressingWashesTheElementInInk() {
        Render.assumeAvailable()
        var clicks = 0
        val scene = ImageComposeScene(40, 40, Density(1f)) {
            IntelligentUITheme(darkTheme = false) {
                Box(Modifier.background(Color.White).size(40.dp).oiuPressable(onClick = { clicks++ }, shape = RectangleShape))
            }
        }
        try {
            val before = scene.render(0).toComposeImageBitmap().toPixelMap()[20, 20]
            scene.sendPointerEvent(PointerEventType.Press, Offset(20f, 20f))
            val pressed = scene.render(16_000_000).toComposeImageBitmap().toPixelMap()[20, 20]
            scene.sendPointerEvent(PointerEventType.Release, Offset(20f, 20f))
            scene.render(32_000_000)
            assertEquals(Color.White, before)
            // An 8% ink wash over white.
            assertTrue(pressed.red < 0.95f && pressed.red > 0.85f, "$pressed")
            assertEquals(1, clicks)
        } finally {
            scene.close()
        }
    }

    @Test
    fun theThemeShadowDrawsOutsideTheShape() {
        val px = pixels(60, 60) {
            Box(Modifier.padding(10.dp).size(40.dp).oiuShadow(IntelligentTheme.Dark.shadow, RoundedCornerShape(8.dp)).background(Color.White))
        }
        // Below the box, the shadow darkens the white page a little.
        assertTrue(px[30, 52].red < 0.99f, "${px[30, 52]}")
        assertEquals(Color.White, px[30, 30])
    }
}
