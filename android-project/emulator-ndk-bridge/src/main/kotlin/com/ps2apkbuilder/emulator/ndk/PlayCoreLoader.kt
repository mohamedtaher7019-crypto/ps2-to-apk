package com.ps2apkbuilder.emulator.ndk

import android.content.Context
import java.io.File
import java.io.InputStream
import java.util.zip.ZipFile

/**
 * Safely checks, verifies ELF architecture headers, and loads the official Play!
 * native library (`libPlay.so`) before touching any `com.virtualapplications.play.*`
 * JNI classes whose static initializers call `System.loadLibrary("Play")`.
 */
object PlayCoreLoader {
    const val LIBRARY_NAME = "Play"
    const val SHARED_OBJECT_NAME = "libPlay.so"

    private const val ELF_MACHINE_ARM = 40      // EM_ARM (armeabi-v7a)
    private const val ELF_MACHINE_AARCH64 = 183 // EM_AARCH64 (arm64-v8a)
    private const val ELF_TYPE_DYN = 3          // ET_DYN (shared object)

    @Volatile
    private var cachedLoaded: Boolean? = null

    fun hasSharedObject(context: Context, abiName: String = BuildConfig.TARGET_ABI): Boolean {
        val nativeDir = context.applicationInfo?.nativeLibraryDir
        if (nativeDir != null) {
            val extracted = File(nativeDir, SHARED_OBJECT_NAME)
            if (extracted.isFile && extracted.length() > 64L) {
                return true
            }
        }
        val sourceApk = context.applicationInfo?.sourceDir
        if (sourceApk != null) {
            val entryFound = runCatching {
                ZipFile(sourceApk).use { zip ->
                    val entry = zip.getEntry("lib/$abiName/$SHARED_OBJECT_NAME")
                    entry != null && entry.size > 64L
                }
            }.getOrDefault(false)
            if (entryFound) return true
        }
        return false
    }

    fun verifyElfForAbi(context: Context, abiName: String): Boolean {
        val expectedMachine = when (abiName) {
            "arm64-v8a" -> ELF_MACHINE_AARCH64
            "armeabi-v7a" -> ELF_MACHINE_ARM
            else -> return false
        }
        val expectedClass = when (abiName) {
            "arm64-v8a" -> 2   // ELFCLASS64
            "armeabi-v7a" -> 1 // ELFCLASS32
            else -> return false
        }

        val nativeDir = context.applicationInfo?.nativeLibraryDir
        if (nativeDir != null) {
            val extracted = File(nativeDir, SHARED_OBJECT_NAME)
            if (extracted.isFile && extracted.length() > 64L) {
                val valid = runCatching {
                    extracted.inputStream().use { parseElfHeader(it, expectedClass, expectedMachine) }
                }.getOrDefault(false)
                if (valid) return true
            }
        }

        val sourceApk = context.applicationInfo?.sourceDir ?: return false
        return runCatching {
            ZipFile(sourceApk).use { zip ->
                val entry = zip.getEntry("lib/$abiName/$SHARED_OBJECT_NAME") ?: return@use false
                zip.getInputStream(entry).use { parseElfHeader(it, expectedClass, expectedMachine) }
            }
        }.getOrDefault(false)
    }

    private fun parseElfHeader(input: InputStream, expectedClass: Int, expectedMachine: Int): Boolean {
        val header = ByteArray(20)
        var read = 0
        while (read < header.size) {
            val count = input.read(header, read, header.size - read)
            if (count <= 0) return false
            read += count
        }
        // ELF magic: 0x7F 'E' 'L' 'F'
        if (header[0] != 0x7F.toByte() ||
            header[1] != 'E'.code.toByte() ||
            header[2] != 'L'.code.toByte() ||
            header[3] != 'F'.code.toByte()
        ) {
            return false
        }
        val eiClass = header[4].toInt() and 0xFF
        val eiData = header[5].toInt() and 0xFF // 1 = little-endian
        if (eiClass != expectedClass || eiData != 1) return false

        val eType = (header[16].toInt() and 0xFF) or ((header[17].toInt() and 0xFF) shl 8)
        val eMachine = (header[18].toInt() and 0xFF) or ((header[19].toInt() and 0xFF) shl 8)
        return eType == ELF_TYPE_DYN && eMachine == expectedMachine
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
