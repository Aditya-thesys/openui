// The Android half of image decoding. The desktop artifact has its own file of the same name;
// everything else in the library is one set of sources built for both.
package com.openui.intelligentui

import android.graphics.BitmapFactory
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap

/** Decodes an image file's bytes, or null when they are no image or have more than [maxPixels] pixels. */
internal fun decodeImageBitmap(bytes: ByteArray, maxPixels: Long): ImageBitmap? {
    // Read the size first, so an oversized image is never allocated.
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, bounds)
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0 || bounds.outWidth.toLong() * bounds.outHeight > maxPixels) return null
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()
}
