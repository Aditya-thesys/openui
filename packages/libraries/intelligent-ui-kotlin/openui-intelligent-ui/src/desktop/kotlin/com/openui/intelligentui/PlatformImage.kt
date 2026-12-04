// The desktop half of image decoding. The Android artifact has its own file of the same name;
// everything else in the library is one set of sources built for both.
package com.openui.intelligentui

import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asComposeImageBitmap
import androidx.compose.ui.graphics.toComposeImageBitmap
import org.jetbrains.skia.Bitmap
import org.jetbrains.skia.FilterMipmap
import org.jetbrains.skia.FilterMode
import org.jetbrains.skia.Image
import org.jetbrains.skia.MipmapMode
import kotlin.math.sqrt

/**
 * Decodes an image file's bytes into at most [maxPixels] pixels, scaling a larger image down.
 * Null when the bytes are no image, or declare more than [MAX_SOURCE_PIXELS].
 */
internal fun decodeImageBitmap(bytes: ByteArray, maxPixels: Long): ImageBitmap? =
    Image.makeFromEncoded(bytes).use { image ->
        val pixels = image.width.toLong() * image.height
        when {
            pixels > MAX_SOURCE_PIXELS -> null
            pixels <= maxPixels -> image.toComposeImageBitmap()
            else -> {
                val scale = sqrt(maxPixels.toDouble() / pixels)
                val bitmap = Bitmap()
                bitmap.allocN32Pixels((image.width * scale).toInt().coerceAtLeast(1), (image.height * scale).toInt().coerceAtLeast(1))
                val target = bitmap.peekPixels()
                if (target != null && image.scalePixels(target, FilterMipmap(FilterMode.LINEAR, MipmapMode.LINEAR), false)) {
                    bitmap.setImmutable()
                    bitmap.asComposeImageBitmap()
                } else {
                    bitmap.close()
                    null
                }
            }
        }
    }

/** The pixels the app-wide photo cache may hold: 16 MP, 64 MB of bitmaps. */
internal fun photoCachePixels(): Long = 8 * PHOTO_PIXELS

/** Nothing on the desktop: the JVM's heap is the app's own to size. */
@androidx.compose.runtime.Composable
internal fun PhotoMemoryEffect() {
}
