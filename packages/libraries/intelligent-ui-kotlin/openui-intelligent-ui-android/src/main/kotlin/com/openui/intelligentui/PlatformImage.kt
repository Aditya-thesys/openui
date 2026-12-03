// The Android half of image decoding. The desktop artifact has its own file of the same name;
// everything else in the library is one set of sources built for both.
package com.openui.intelligentui

import android.graphics.BitmapFactory
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap

/**
 * Decodes an image file's bytes into at most [maxPixels] pixels, scaling a larger image down.
 * Null when the bytes are no image, or declare more than [MAX_SOURCE_PIXELS].
 */
internal fun decodeImageBitmap(bytes: ByteArray, maxPixels: Long): ImageBitmap? {
    // Read the size first, so a large photo is never allocated at its full size.
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    val width = bounds.outWidth
    val height = bounds.outHeight
    if (width <= 0 || height <= 0 || width.toLong() * height > MAX_SOURCE_PIXELS) return null
    // The decoder halves a photo cheaply as it reads it: halve until it fits.
    var sample = 1
    while ((width / sample).toLong() * (height / sample) > maxPixels) sample *= 2
    val options = BitmapFactory.Options().apply { inSampleSize = sample }
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, options)?.asImageBitmap()
}
