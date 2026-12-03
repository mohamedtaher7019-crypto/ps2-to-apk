package com.ps2apkbuilder.emulator.api

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayInputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.channels.FileChannel
import java.nio.file.Files

class IsoHeaderInspectorTest {

    @Test
    fun inspectChannel_validPs2IsoWithSystemCnf_extractsMetadata() {
        val tempFile = Files.createTempFile("ps2_test_", ".iso").toFile()
        try {
            val totalSectors = 22
            val image = ByteArray(totalSectors * 2048)

            // Sector 16: ISO-9660 Primary Volume Descriptor
            val pvdOffset = 16 * 2048
            image[pvdOffset] = 0x01
            "CD001".toByteArray(Charsets.US_ASCII).copyInto(image, pvdOffset + 1)
            image[pvdOffset + 6] = 0x01
            "PLAYSTATION".padEnd(32, ' ').toByteArray(Charsets.US_ASCII).copyInto(image, pvdOffset + 8)
            "ARMY_MEN_RTS".padEnd(32, ' ').toByteArray(Charsets.US_ASCII).copyInto(image, pvdOffset + 40)
            ByteBuffer.wrap(image, pvdOffset + 80, 4).order(ByteOrder.LITTLE_ENDIAN).putInt(totalSectors)
            ByteBuffer.wrap(image, pvdOffset + 128, 2).order(ByteOrder.LITTLE_ENDIAN).putShort(2048)

            // Root directory record at PVD+156 -> Sector 18
            val rootExtentSector = 18
            val rootDirLength = 2048
            ByteBuffer.wrap(image, pvdOffset + 156 + 2, 4).order(ByteOrder.LITTLE_ENDIAN).putInt(rootExtentSector)
            ByteBuffer.wrap(image, pvdOffset + 156 + 10, 4).order(ByteOrder.LITTLE_ENDIAN).putInt(rootDirLength)

            // Sector 18: Root directory entry for SYSTEM.CNF;1 -> Sector 19
            val rootOffset = rootExtentSector * 2048
            val cnfText = "BOOT2 = cdrom0:\\SLUS_204.66;1\r\nVER = 1.00\r\nVMODE = NTSC\r\n"
            val cnfBytes = cnfText.toByteArray(Charsets.US_ASCII)
            val entryName = "SYSTEM.CNF;1".toByteArray(Charsets.US_ASCII)
            val recordLen = 33 + entryName.size
            image[rootOffset] = recordLen.toByte()
            ByteBuffer.wrap(image, rootOffset + 2, 4).order(ByteOrder.LITTLE_ENDIAN).putInt(19)
            ByteBuffer.wrap(image, rootOffset + 10, 4).order(ByteOrder.LITTLE_ENDIAN).putInt(cnfBytes.size)
            image[rootOffset + 32] = entryName.size.toByte()
            entryName.copyInto(image, rootOffset + 33)

            // Sector 19: SYSTEM.CNF contents
            cnfBytes.copyInto(image, 19 * 2048)
            tempFile.writeBytes(image)

            val metadata = FileChannel.open(tempFile.toPath()).use { channel ->
                IsoHeaderInspector.inspectChannel(
                    channel = channel,
                    displayName = "ArmyMenRTS.iso",
                    filePath = tempFile.absolutePath,
                    sizeBytes = image.size.toLong()
                )
            }

            assertTrue(metadata.hasIso9660Signature)
            assertTrue(metadata.isPlayStation2Disc)
            assertEquals("PLAYSTATION", metadata.systemIdentifier)
            assertEquals("ARMY_MEN_RTS", metadata.volumeIdentifier)
            assertEquals("cdrom0:\\SLUS_204.66;1", metadata.bootExecutable)
            assertEquals("NTSC", metadata.videoMode)
            assertEquals(2048, metadata.logicalBlockSize)
        } finally {
            tempFile.delete()
        }
    }

    @Test
    fun inspectStream_nonIsoBytes_reportsInvalidSignature() {
        val junk = ByteArray(40 * 1024) { 0x41 }
        val metadata = IsoHeaderInspector.inspectStream(
            inputStream = ByteArrayInputStream(junk),
            displayName = "broken.iso",
            filePath = "/tmp/broken.iso",
            sizeBytes = junk.size.toLong()
        )
        assertFalse(metadata.hasIso9660Signature)
        assertFalse(metadata.isPlayStation2Disc)
    }
}
