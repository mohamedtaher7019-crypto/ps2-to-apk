package com.ps2apkbuilder.emulator.ndk

import android.content.Context
import java.io.File

/**
 * Safely checks and loads the official Play! native library (`libPlay.so`)
 * before touching any `com.virtualapplications.play.*` JNI classes whose static
 * initializers call `System.loadLibrary("Play")`.
 */
object PlayCoreLoader {
    const val LIBRARY_NAME = "Play"
    const val SHARED_OBJECT_NAME = "libPlay.so"

    @Volatile
    private var cachedLoaded: Boolean? = null

    fun hasSharedObject(context: Context): Boolean {
        val nativeDir = context.applicationInfo?.nativeLibraryDir ?: return false
        return File(nativeDir, SHARED_OBJECT_NAME).exists()
    }

    fun ensureLoaded(): Boolean {
        cachedLoaded?.let { if (it) return true }
        return synchronized(this) {
            cachedLoaded?.let { if (it) return true }
            val loaded = try {
                System.loadLibrary(LIBRARY_NAME)
                true
            } catch (_: UnsatisfiedLinkError) {
                false
            }
            cachedLoaded = loaded
            loaded
        }
    }
}
