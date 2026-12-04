package com.openui.intelligentui

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.ImageComposeScene
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import com.openui.annotations.OpenUIComponent
import com.openui.annotations.OpenUIName
import com.openui.compose.OpenUILibrary
import com.openui.compose.OpenUIView
import java.util.concurrent.atomic.AtomicInteger
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlin.test.assertFalse

private const val PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aH0sAAAAASUVORK5CYII="

class ImageTest {
    @Test
    fun sourceAndRatioRules() {
        assertEquals("https://example.invalid/a%20b", imageSource(" https://example.invalid/a b "))
        assertNull(imageSource("file:///tmp/picture.png"))
        assertNull(imageSource("https:picture.png"))
        assertEquals(1.5f, imageRatio(0.2))
        assertEquals(1.5f, imageRatio(5.0))
        assertEquals(1.5f, imageRatio(Double.NaN))
        assertEquals(2f, imageRatio(2.0))
        assertEquals("a+b#", decodeImageData("data:image/png,a+b%23#fragment")?.decodeToString())
        assertNull(decodeImageData("data:image/png;base64,!!!"))
    }

    @Test
    fun decoderAndLeastRecentlyUsedEviction() {
        Render.assumeAvailable()
        val bitmap = assertNotNull(decodePhoto(assertNotNull(decodeImageData("data:image/png;base64,$PIXEL"))))
        assertEquals(1, bitmap.width)
        assertEquals(1, bitmap.height)
        assertNull(decodePhoto(byteArrayOf(1, 2, 3)))
        assertNull(decodePhoto(ByteArray(4 * 1024 * 1024 + 1)))
        val cache = PhotoCache(pixelLimit = 2)
        cache.put("one", bitmap)
        cache.put("two", bitmap)
        assertEquals(bitmap, cache["one"])
        cache.put("three", bitmap)
        assertNull(cache["two"])
        assertEquals(bitmap, cache["one"])
        assertEquals(bitmap, cache["three"])
        // What the platform asks for when memory runs low.
        cache.clear()
        assertNull(cache["one"])
        assertNull(cache["three"])
        cache.put("four", bitmap)
        assertEquals(bitmap, cache["four"])
    }

    @Test
    fun aLargePhotoIsScaledDownAsItIsDecoded() {
        Render.assumeAvailable()
        val bytes = org.jetbrains.skia.Surface.makeRasterN32Premul(3000, 2000).use { surface ->
            surface.canvas.clear(0xFF3366CC.toInt())
            surface.makeImageSnapshot().use { it.encodeToData()!!.bytes }
        }
        val photo = assertNotNull(decodePhoto(bytes))
        assertTrue(photo.width.toLong() * photo.height <= PHOTO_PIXELS, "${photo.width} x ${photo.height}")
        assertEquals(1.5f, photo.width.toFloat() / photo.height, 0.01f)
    }

    @Test
    fun imagesKeepAltSemantics() = photoScreen {
        show("""root = Col([PhotoFixture([Image("https://example.invalid/ok", " Valid "), Image("bad", "Empty")])])""")
        assertEquals(listOf("Valid", "Empty"), nodes().filter { prop(it, SemanticsProperties.Role) == Role.Image }.map(::description))
        assertEquals(emptyList(), lastErrors)
    }

    @Test
    fun injectedBytesReplaceThePlaceholder() {
        Render.assumeAvailable()
        val loads = AtomicInteger()
        val loader = IntelligentUIImageLoader {
            loads.incrementAndGet()
            decodeImageData("data:image/png;base64,$PIXEL")
        }
        val scene = ImageComposeScene(120, 100) {
            CompositionLocalProvider(LocalIntelligentUIImageLoader provides loader) {
                OpenUIView(
                    """root = Col([Image("https://example.invalid/ok", "Valid")])""",
                    isStreaming = false,
                    library = OpenUILibrary.IntelligentUI,
                )
            }
        }
        try {
            val initial = scene.encodedFrame(0)
            var updated = initial
            // The decode runs off the main thread: wait for it for up to 4 s (it takes a few ms; a busy machine more).
            repeat(2000) { frame ->
                if (initial.contentEquals(updated)) {
                    Thread.sleep(2)
                    updated = scene.encodedFrame((frame + 1) * 16_000_000L)
                }
            }
            assertEquals(1, loads.get())
            assertFalse(initial.contentEquals(updated))
        } finally {
            scene.close()
        }
    }

    @Test
    fun imageExamplesDraw() {
        for (name in listOf("Image-1", "Image-2", "Image-3")) photoScreen {
            val program = Render.example(name).replace("root = ", "example = ")
            show("root = Col([PhotoFixture([example])])\n$program")
            assertEquals(emptyList(), lastErrors, name)
            assertNotNull(nodes().firstOrNull { prop(it, SemanticsProperties.Role) == Role.Image }, name)
        }
    }
}

@OpenUIName("PhotoFixture")
@OpenUIComponent
@Composable
internal fun photoFixture(children: List<OIUNode>, modifier: Modifier = Modifier) {
    val cache = remember { PhotoCache() }
    val loader = remember {
        IntelligentUIImageLoader { source ->
            if (source.endsWith("missing.png") || source.endsWith("drawing.svg")) null
            else decodeImageData("data:image/png;base64,$PIXEL")
        }
    }
    CompositionLocalProvider(LocalIntelligentUIImageLoader provides loader, LocalOIUImageCache provides cache) {
        Column(modifier) { OIUNodes(children) }
    }
}

/** A screen whose PhotoFixture serves every image from memory: the image tests never touch the network. */
internal inline fun <T> photoScreen(block: Screen.() -> T): T {
    Render.assumeAvailable()
    return Screen(library = OpenUILibrary.IntelligentUI.extend(components = listOf(photoFixtureComponent))).use { it.block() }
}

internal fun ImageComposeScene.encodedFrame(time: Long): ByteArray = render(time).use { image ->
    checkNotNull(image.encodeToData()).use { it.bytes }
}
