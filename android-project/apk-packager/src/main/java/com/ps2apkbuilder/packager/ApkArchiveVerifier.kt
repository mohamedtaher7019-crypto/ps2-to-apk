package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.charset.StandardCharsets
import java.util.zip.ZipFile

data class ApkArchiveInspection(
    val fileSizeBytes: Long,
    val hasManifest: Boolean,
    val hasDex: Boolean,
    val hasResources: Boolean,
    val hasPlayGameConfig: Boolean,
    val verifiedAbis: List<EmulatorAbi>,
    val hasV1Signature: Boolean,
    val hasApkSigBlockV2OrV3: Boolean,
    val isZipAligned4Bytes: Boolean,
    val failureReason: String? = null
) {
    val isValidSignedApk: Boolean
        get() = failureReason == null &&
            fileSizeBytes > 0L &&
            hasManifest &&
            hasDex &&
            hasResources &&
            hasPlayGameConfig &&
            verifiedAbis.isNotEmpty() &&
            (hasApkSigBlockV2OrV3 || hasV1Signature)
}

/**
 * Pure JVM + Android binary verifier for built APK files.
 * Verifies ZIP container integrity, DEX/Manifest/ARSC presence, Play! GameConfig.xml,
 * genuine ELF32/ELF64 headers inside lib/<abi>/libPlay.so, and APK Signing Block v2/v3 or JAR v1 signature.
 */
object ApkArchiveVerifier {

    private const val APK_SIG_BLOCK_MAGIC = "APK Sig Block 42"
    private const val ELF_CLASS_32 = 1
    private const val ELF_CLASS_64 = 2
    private const val ELF_MACHINE_ARM = 40
    private const val ELF_MACHINE_AARCH64 = 183

    fun verify(apkFile: File, expectedAbis: Set<EmulatorAbi>): ApkArchiveInspection {
        if (!apkFile.exists() || !apkFile.isFile) {
            return ApkArchiveInspection(
                fileSizeBytes = 0L,
                hasManifest = false,
                hasDex = false,
                hasResources = false,
                hasPlayGameConfig = false,
                verifiedAbis = emptyList(),
                hasV1Signature = false,
                hasApkSigBlockV2OrV3 = false,
                isZipAligned4Bytes = false,
                failureReason = "APK file does not exist at ${apkFile.absolutePath}."
            )
        }

        val sizeBytes = apkFile.length()
        if (sizeBytes <= 0L) {
            return ApkArchiveInspection(
                fileSizeBytes = 0L,
                hasManifest = false,
                hasDex = false,
                hasResources = false,
                hasPlayGameConfig = false,
                verifiedAbis = emptyList(),
                hasV1Signature = false,
                hasApkSigBlockV2OrV3 = false,
                isZipAligned4Bytes = false,
                failureReason = "APK file is empty (0 bytes) at ${apkFile.absolutePath}."
            )
        }

        return try {
            var hasManifest = false
            var hasDex = false
            var hasResources = false
            var hasGameConfig = false
            var hasManifestMf = false
            var hasSigFile = false
            var hasCertFile = false
            val verifiedAbis = mutableListOf<EmulatorAbi>()

            ZipFile(apkFile).use { zip ->
                hasManifest = zip.getEntry("AndroidManifest.xml") != null
                hasDex = zip.getEntry("classes.dex") != null
                hasResources = zip.getEntry("resources.arsc") != null
                hasGameConfig = zip.getEntry("assets/GameConfig.xml") != null

                val entries = zip.entries()
                while (entries.hasMoreElements()) {
                    val name = entries.nextElement().name
                    if (name.equals("META-INF/MANIFEST.MF", ignoreCase = true)) {
                        hasManifestMf = true
                    } else if (name.startsWith("META-INF/", ignoreCase = true) && name.endsWith(".SF", ignoreCase = true)) {
                        hasSigFile = true
                    } else if (
                        name.startsWith("META-INF/", ignoreCase = true) &&
                        (name.endsWith(".RSA", ignoreCase = true) ||
                            name.endsWith(".EC", ignoreCase = true) ||
                            name.endsWith(".DSA", ignoreCase = true))
                    ) {
                        hasCertFile = true
                    }
                }

                for (abi in expectedAbis) {
                    val soEntry = zip.getEntry("lib/${abi.abiName}/libPlay.so") ?: continue
                    val header = ByteArray(24)
                    val bytesRead = zip.getInputStream(soEntry).use { input ->
                        var total = 0
                        while (total < header.size) {
                            val r = input.read(header, total, header.size - total)
                            if (r <= 0) break
                            total += r
                        }
                        total
                    }
                    if (bytesRead >= 20 && isValidElfForAbi(header, abi)) {
                        verifiedAbis += abi
                    }
                }
            }

            val hasV1 = hasManifestMf && hasSigFile && hasCertFile
            val hasV2OrV3 = hasApkSigningBlockMagic(apkFile)
            val aligned4Bytes = checkStoredEntriesAligned(apkFile)

            val failure = when {
                !hasManifest -> "Missing compiled AndroidManifest.xml in APK."
                !hasDex -> "Missing classes.dex (D8 DEX output) in APK."
                !hasResources -> "Missing resources.arsc (AAPT2 compiled resources) in APK."
                !hasGameConfig -> "Missing assets/GameConfig.xml from Play! engine assets."
                verifiedAbis.size != expectedAbis.size -> {
                    val missing = expectedAbis.filterNot { verifiedAbis.contains(it) }
                        .joinToString(", ") { "lib/${it.abiName}/libPlay.so" }
                    "Missing or invalid ELF native Play! libraries: $missing."
                }
                !hasV2OrV3 && !hasV1 -> "APK is unsigned (missing APK Signing Block v2/v3 and META-INF v1 signature)."
                else -> null
            }

            ApkArchiveInspection(
                fileSizeBytes = sizeBytes,
                hasManifest = hasManifest,
                hasDex = hasDex,
                hasResources = hasResources,
                hasPlayGameConfig = hasGameConfig,
                verifiedAbis = verifiedAbis,
                hasV1Signature = hasV1,
                hasApkSigBlockV2OrV3 = hasV2OrV3,
                isZipAligned4Bytes = aligned4Bytes,
                failureReason = failure
            )
        } catch (err: Exception) {
            ApkArchiveInspection(
                fileSizeBytes = sizeBytes,
                hasManifest = false,
                hasDex = false,
                hasResources = false,
                hasPlayGameConfig = false,
                verifiedAbis = emptyList(),
                hasV1Signature = false,
                hasApkSigBlockV2OrV3 = false,
                isZipAligned4Bytes = false,
                failureReason = "Corrupted or unreadable APK archive: ${err.message}"
            )
        }
    }

    private fun isValidElfForAbi(header: ByteArray, abi: EmulatorAbi): Boolean {
        if (header[0] != 0x7F.toByte() ||
            header[1] != 'E'.code.toByte() ||
            header[2] != 'L'.code.toByte() ||
            header[3] != 'F'.code.toByte()
        ) {
            return false
        }
        val elfClass = header[4].toInt() and 0xFF
        val eMachine = ByteBuffer.wrap(header, 18, 2)
            .order(ByteOrder.LITTLE_ENDIAN)
            .short.toInt() and 0xFFFF

        return when (abi) {
            EmulatorAbi.ARM64_V8A -> elfClass == ELF_CLASS_64 && eMachine == ELF_MACHINE_AARCH64
            EmulatorAbi.ARMEABI_V7A -> elfClass == ELF_CLASS_32 && eMachine == ELF_MACHINE_ARM
        }
    }

    private fun hasApkSigningBlockMagic(apkFile: File): Boolean {
        if (apkFile.length() < 64L) return false
        return try {
            RandomAccessFile(apkFile, "r").use { raf ->
                val eocdOffset = findEocdOffset(raf) ?: return false
                if (eocdOffset < 24L) return false
                raf.seek(eocdOffset + 16L)
                val cdOffsetBuf = ByteArray(4)
                raf.readFully(cdOffsetBuf)
                val cdOffset = ByteBuffer.wrap(cdOffsetBuf).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
                if (cdOffset < 24L || cdOffset > raf.length()) return false
                raf.seek(cdOffset - 16L)
                val magicBuf = ByteArray(16)
                raf.readFully(magicBuf)
                String(magicBuf, StandardCharsets.US_ASCII) == APK_SIG_BLOCK_MAGIC
            }
        } catch (_: Exception) {
            false
        }
    }

    private fun checkStoredEntriesAligned(apkFile: File): Boolean {
        return try {
            RandomAccessFile(apkFile, "r").use { raf ->
                val eocdOffset = findEocdOffset(raf) ?: return false
                raf.seek(eocdOffset + 10L)
                val meta = ByteArray(10)
                raf.readFully(meta)
                val buf = ByteBuffer.wrap(meta).order(ByteOrder.LITTLE_ENDIAN)
                val totalEntries = buf.short.toInt() and 0xFFFF
                buf.int // cd size
                val cdOffset = buf.int.toLong() and 0xFFFFFFFFL

                raf.seek(cdOffset)
                for (i in 0 until totalEntries) {
                    val cdHeader = ByteArray(46)
                    raf.readFully(cdHeader)
                    val cdBuf = ByteBuffer.wrap(cdHeader).order(ByteOrder.LITTLE_ENDIAN)
                    val sig = cdBuf.int
                    if (sig != 0x02014b50) return false
                    cdBuf.position(10)
                    val compressionMethod = cdBuf.short.toInt() and 0xFFFF
                    cdBuf.position(28)
                    val nameLen = cdBuf.short.toInt() and 0xFFFF
                    val extraLen = cdBuf.short.toInt() and 0xFFFF
                    val commentLen = cdBuf.short.toInt() and 0xFFFF
                    cdBuf.position(42)
                    val localHeaderOffset = cdBuf.int.toLong() and 0xFFFFFFFFL

                    val nameBytes = ByteArray(nameLen)
                    raf.readFully(nameBytes)
                    raf.skipBytes(extraLen + commentLen)

                    if (compressionMethod == 0) { // STORED
                        val savedPos = raf.filePointer
                        raf.seek(localHeaderOffset + 26L)
                        val lhLens = ByteArray(4)
                        raf.readFully(lhLens)
                        val lhBuf = ByteBuffer.wrap(lhLens).order(ByteOrder.LITTLE_ENDIAN)
                        val lhNameLen = lhBuf.short.toInt() and 0xFFFF
                        val lhExtraLen = lhBuf.short.toInt() and 0xFFFF
                        val dataOffset = localHeaderOffset + 30L + lhNameLen + lhExtraLen
                        if (dataOffset % 4L != 0L) {
                            return false
                        }
                        raf.seek(savedPos)
                    }
                }
                true
            }
        } catch (_: Exception) {
            false
        }
    }

    private fun findEocdOffset(raf: RandomAccessFile): Long? {
        val len = raf.length()
        if (len < 22L) return null
        val maxSearch = minOf(len, 65535L + 22L).toInt()
        val start = len - maxSearch
        raf.seek(start)
        val tail = ByteArray(maxSearch)
        raf.readFully(tail)
        for (i in tail.size - 22 downTo 0) {
            if (tail[i] == 0x50.toByte() &&
                tail[i + 1] == 0x4b.toByte() &&
                tail[i + 2] == 0x05.toByte() &&
                tail[i + 3] == 0x06.toByte()
            ) {
                return start + i
            }
        }
        return null
    }
}
