// The desktop half of image decoding. The Android artifact has its own file of the same name;
// everything else in the library is one set of sources built for both.
package com.openui.intelligentui

import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.toComposeImageBitmap
import org.jetbrains.skia.Image

/** Decodes an image file's bytes, or null when they are no image or have more than [maxPixels] pixels. */
internal fun decodeImageBitmap(bytes: ByteArray, maxPixels: Long): ImageBitmap? =
    Image.makeFromEncoded(bytes).use { image ->
        if (image.width.toLong() * image.height > maxPixels) null else image.toComposeImageBitmap()
    }
