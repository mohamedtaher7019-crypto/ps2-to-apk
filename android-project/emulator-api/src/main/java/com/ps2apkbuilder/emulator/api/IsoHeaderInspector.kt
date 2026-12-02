package com.ps2apkbuilder.emulator.api

import java.io.IOException
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.channels.FileChannel

/**
 * Streaming and seek-based ISO-9660 + PlayStation 2 SYSTEM.CNF inspector.
 * Reads only the Primary Volume Descriptor (Sector 16, 0x8000), Root Directory extent,
 * and SYSTEM.CNF (< 4 KB), allowing >4.7 GB / >8.5 GB PS2 ISOs to be validated
 * without loading the disc image into RAM.
 */
object IsoHeaderInspector {
    private const val SECTOR_SIZE_DEFAULT = 2048
    private const val PVD_SECTOR = 16L
    private const val PVD_OFFSET = PVD_SECTOR * SECTOR_SIZE_DEFAULT // 0x8000
    private const val MAX_DIR_SCAN_BYTES = 64 * 1024 // Cap root directory read at 64 KB
    private const val MAX_SYSTEM_CNF_BYTES = 4096
    private val ISO_MAGIC = byteArrayOf(0x43, 0x44, 0x30, 0x30, 0x31) // "CD001"

    /**
     * Preferred inspection path using a seekable [FileChannel] (O(1) memory, works on >1GB ISOs).
     */
    fun inspectChannel(
        channel: FileChannel,
        displayName: String,
        filePath: String,
        sizeBytes: Long
    ): IsoMetadata {
        if (sizeBytes < PVD_OFFSET + 2048) {
            return invalidResult(
                displayName = displayName,
                filePath = filePath,
                sizeBytes = sizeBytes,
                detail = "File is smaller than 34 KB ($sizeBytes bytes); missing ISO-9660 Sector 16."
            )
        }

        val pvd = readExact(channel, PVD_OFFSET, 2048)
            ?: return invalidResult(
                displayName = displayName,
                filePath = filePath,
                sizeBytes = sizeBytes,
                detail = "Unable to read ISO-9660 Primary Volume Descriptor at offset 0x8000."
            )

        val parsedPvd = parsePvd(pvd, displayName, filePath, sizeBytes) ?: return invalidResult(
            displayName = displayName,
            filePath = filePath,
            sizeBytes = sizeBytes,
            detail = "Sector 16 (0x8000) does not contain a valid ISO-9660 CD001 Primary Volume Descriptor."
        )

        val blockSize = parsedPvd.logicalBlockSize.coerceAtLeast(SECTOR_SIZE_DEFAULT).toLong()
        val rootOffset = parsedPvd.rootExtentLba * blockSize
        val rootLen = parsedPvd.rootDataLength.coerceIn(0, MAX_DIR_SCAN_BYTES)

        if (rootOffset <= 0L || rootLen <= 0 || rootOffset + rootLen > sizeBytes) {
            return parsedPvd.toIsoMetadata(
                isPlayStation2Disc = parsedPvd.systemIdentifier.equals("PLAYSTATION", ignoreCase = true),
                bootExecutable = null,
                videoMode = null,
                validationDetail = "ISO-9660 CD001 verified, but root directory extent is out of bounds."
            )
        }

        val rootDirBytes = readExact(channel, rootOffset, rootLen)
        val systemCnfEntry = rootDirBytes?.let { findFileInDirectory(it, "SYSTEM.CNF") }

        var boot2: String? = null
        var vmode: String? = null

        if (systemCnfEntry != null) {
            val cnfOffset = systemCnfEntry.extentLba * blockSize
            val cnfLength = systemCnfEntry.dataLength.coerceIn(0, MAX_SYSTEM_CNF_BYTES)
            if (cnfOffset > 0L && cnfLength > 0 && cnfOffset + cnfLength <= sizeBytes) {
                val cnfBytes = readExact(channel, cnfOffset, cnfLength)
                if (cnfBytes != null) {
                    val cnfText = String(cnfBytes, Charsets.US_ASCII)
                    val parsedCnf = parseSystemCnf(cnfText)
                    boot2 = parsedCnf.first
                    vmode = parsedCnf.second
                }
            }
        }

        val hasPs2Boot = boot2 != null
        val isPsSystem = parsedPvd.systemIdentifier.equals("PLAYSTATION", ignoreCase = true)
        val isPs2 = hasPs2Boot || isPsSystem

        val detail = when {
            hasPs2Boot -> "Verified readable PS2 ISO (BOOT2: $boot2${vmode?.let { " · $it" } ?: ""})."
            isPsSystem -> "ISO-9660 PLAYSTATION disc detected, but SYSTEM.CNF BOOT2 entry was not found."
            else -> "Valid ISO-9660 image, but not a PlayStation 2 disc (missing PLAYSTATION/BOOT2 signature)."
        }

        return parsedPvd.toIsoMetadata(
            isPlayStation2Disc = isPs2,
            bootExecutable = boot2,
            videoMode = vmode,
            validationDetail = detail
        )
    }

    /**
     * Fallback streaming inspection when the SAF provider does not support a seekable FileDescriptor.
     * Reads sequentially without buffering the full file in RAM.
     */
    fun inspectStream(
        inputStream: InputStream,
        displayName: String,
        filePath: String,
        sizeBytes: Long
    ): IsoMetadata {
        if (sizeBytes > 0L && sizeBytes < PVD_OFFSET + 132) {
            return invalidResult(
                displayName = displayName,
                filePath = filePath,
                sizeBytes = sizeBytes,
                detail = "File is smaller than 32 KB; missing ISO-9660 Primary Volume Descriptor."
            )
        }

        skipFully(inputStream, PVD_OFFSET)
        val pvd = readStreamExact(inputStream, 2048)
        if (pvd.size < 190) {
            return invalidResult(
                displayName = displayName,
                filePath = filePath,
                sizeBytes = sizeBytes,
                detail = "Unable to read ISO-9660 Sector 16 from stream."
            )
        }

        val parsedPvd = parsePvd(pvd, displayName, filePath, sizeBytes) ?: return invalidResult(
            displayName = displayName,
            filePath = filePath,
            sizeBytes = sizeBytes,
            detail = "Sector 16 (0x8000) does not match ISO-9660 CD001."
        )

        val isPsSystem = parsedPvd.systemIdentifier.equals("PLAYSTATION", ignoreCase = true)
        return parsedPvd.toIsoMetadata(
            isPlayStation2Disc = isPsSystem,
            bootExecutable = null,
            videoMode = null,
            validationDetail = if (isPsSystem) {
                "Verified ISO-9660 PLAYSTATION volume via stream."
            } else {
                "ISO-9660 CD001 verified, but PLAYSTATION system identifier not present."
            }
        )
    }

    private data class ParsedPvd(
        val displayName: String,
        val filePath: String,
        val sizeBytes: Long,
        val systemIdentifier: String?,
        val volumeIdentifier: String?,
        val volumeSpaceBlocks: Long,
        val logicalBlockSize: Int,
        val rootExtentLba: Long,
        val rootDataLength: Int
    ) {
        fun toIsoMetadata(
            isPlayStation2Disc: Boolean,
            bootExecutable: String?,
            videoMode: String?,
            validationDetail: String
        ) = IsoMetadata(
            displayName = displayName,
            filePath = filePath,
            sizeBytes = sizeBytes,
            hasIso9660Signature = true,
            isPlayStation2Disc = isPlayStation2Disc,
            volumeIdentifier = volumeIdentifier,
            systemIdentifier = systemIdentifier,
            bootExecutable = bootExecutable,
            videoMode = videoMode,
            logicalBlockSize = logicalBlockSize,
            volumeSpaceBlocks = volumeSpaceBlocks,
            validationDetail = validationDetail
        )
    }

    private data class DirEntry(
        val extentLba: Long,
        val dataLength: Int
    )

    private fun parsePvd(
        pvd: ByteArray,
        displayName: String,
        filePath: String,
        sizeBytes: Long
    ): ParsedPvd? {
        if (pvd.size < 190) return null
        val typeCode = pvd[0].toInt() and 0xFF
        val magicMatches = (0 until 5).all { pvd[1 + it] == ISO_MAGIC[it] }
        if (typeCode != 0x01 || !magicMatches) return null

        val sysId = String(pvd, 8, 32, Charsets.US_ASCII).trim().ifEmpty { null }
        val volId = String(pvd, 40, 32, Charsets.US_ASCII).trim().ifEmpty { null }
        val blocks = ByteBuffer.wrap(pvd, 80, 4).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
        val blockSize = ByteBuffer.wrap(pvd, 128, 2).order(ByteOrder.LITTLE_ENDIAN).short.toInt() and 0xFFFF

        // Root directory record starts at offset 156 within PVD
        val rootExtentLba = ByteBuffer.wrap(pvd, 156 + 2, 4).order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
        val rootDataLength = ByteBuffer.wrap(pvd, 156 + 10, 4).order(ByteOrder.LITTLE_ENDIAN).int

        return ParsedPvd(
            displayName = displayName,
            filePath = filePath,
            sizeBytes = sizeBytes,
            systemIdentifier = sysId,
            volumeIdentifier = volId,
            volumeSpaceBlocks = blocks,
            logicalBlockSize = blockSize,
            rootExtentLba = rootExtentLba,
            rootDataLength = rootDataLength
        )
    }

    private fun findFileInDirectory(dirBytes: ByteArray, targetName: String): DirEntry? {
        var offset = 0
        while (offset < dirBytes.size) {
            val recordLen = dirBytes[offset].toInt() and 0xFF
            if (recordLen == 0) {
                // ISO-9660 pads remaining bytes in a 2048-byte sector with zeros
                val nextSector = ((offset / SECTOR_SIZE_DEFAULT) + 1) * SECTOR_SIZE_DEFAULT
                if (nextSector <= offset || nextSector >= dirBytes.size) break
                offset = nextSector
                continue
            }
            if (offset + recordLen > dirBytes.size || recordLen < 34) break

            val nameLen = dirBytes[offset + 32].toInt() and 0xFF
            if (nameLen > 0 && offset + 33 + nameLen <= dirBytes.size) {
                val rawName = String(dirBytes, offset + 33, nameLen, Charsets.US_ASCII)
                val normalized = rawName.substringBefore(';').trim()
                if (normalized.equals(targetName, ignoreCase = true)) {
                    val extentLba = ByteBuffer.wrap(dirBytes, offset + 2, 4)
                        .order(ByteOrder.LITTLE_ENDIAN).int.toLong() and 0xFFFFFFFFL
                    val dataLength = ByteBuffer.wrap(dirBytes, offset + 10, 4)
                        .order(ByteOrder.LITTLE_ENDIAN).int
                    return DirEntry(extentLba, dataLength)
                }
            }
            offset += recordLen
        }
        return null
    }

    private fun parseSystemCnf(cnfText: String): Pair<String?, String?> {
        var boot2: String? = null
        var vmode: String? = null
        cnfText.lineSequence().forEach { line ->
            val trimmed = line.trim()
            if (trimmed.startsWith("BOOT2", ignoreCase = true) && trimmed.contains("=")) {
                boot2 = trimmed.substringAfter("=").trim()
            } else if (trimmed.startsWith("VMODE", ignoreCase = true) && trimmed.contains("=")) {
                vmode = trimmed.substringAfter("=").trim()
            }
        }
        return boot2 to vmode
    }

    private fun readExact(channel: FileChannel, offset: Long, length: Int): ByteArray? {
        return try {
            val buffer = ByteBuffer.allocate(length)
            channel.position(offset)
            while (buffer.hasRemaining()) {
                val read = channel.read(buffer)
                if (read <= 0) break
            }
            if (buffer.position() == 0) null else buffer.array().copyOf(buffer.position())
        } catch (_: IOException) {
            null
        }
    }

    private fun skipFully(stream: InputStream, bytesToSkip: Long) {
        var remaining = bytesToSkip
        val scratch = ByteArray(8192)
        while (remaining > 0) {
            val skipped = stream.skip(remaining)
            if (skipped > 0) {
                remaining -= skipped
            } else {
                val read = stream.read(scratch, 0, minOf(scratch.size.toLong(), remaining).toInt())
                if (read <= 0) break
                remaining -= read
            }
        }
    }

    private fun readStreamExact(stream: InputStream, length: Int): ByteArray {
        val out = ByteArray(length)
        var total = 0
        while (total < length) {
            val read = stream.read(out, total, length - total)
            if (read <= 0) break
            total += read
        }
        return if (total == length) out else out.copyOf(total)
    }

    private fun invalidResult(
        displayName: String,
        filePath: String,
        sizeBytes: Long,
        detail: String
    ) = IsoMetadata(
        displayName = displayName,
        filePath = filePath,
        sizeBytes = sizeBytes,
        hasIso9660Signature = false,
        isPlayStation2Disc = false,
        volumeIdentifier = null,
        systemIdentifier = null,
        bootExecutable = null,
        videoMode = null,
        logicalBlockSize = 0,
        volumeSpaceBlocks = 0L,
        validationDetail = detail
    )
}
