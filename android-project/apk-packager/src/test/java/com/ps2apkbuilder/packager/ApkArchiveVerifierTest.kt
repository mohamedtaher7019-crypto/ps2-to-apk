package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

class ApkArchiveVerifierTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    @Test
    fun verify_rejectsEmptyFile() {
        val emptyFile = tempFolder.newFile("empty.apk")
        val result = ApkArchiveVerifier.verify(emptyFile, setOf(EmulatorAbi.ARM64_V8A))
        assertFalse(result.isValidSignedApk)
        assertEquals(0L, result.fileSizeBytes)
    }

    @Test
    fun verify_rejectsUnsignedArchive() {
        val apkFile = tempFolder.newFile("unsigned.apk")
        ZipOutputStream(FileOutputStream(apkFile)).use { zos ->
            writeZipEntry(zos, "AndroidManifest.xml", byteArrayOf(1, 2, 3, 4))
            writeZipEntry(zos, "classes.dex", byteArrayOf(0x64, 0x65, 0x78, 0x0A))
            writeZipEntry(zos, "resources.arsc", byteArrayOf(2, 0, 12, 0))
            writeZipEntry(zos, "assets/GameConfig.xml", "<GameConfig />".toByteArray())
            writeZipEntry(zos, "lib/arm64-v8a/libPlay.so", createMinimalElfHeader(is64Bit = true))
        }

        val result = ApkArchiveVerifier.verify(apkFile, setOf(EmulatorAbi.ARM64_V8A))
        assertFalse(result.isValidSignedApk)
        assertTrue(result.hasManifest)
        assertTrue(result.hasDex)
        assertTrue(result.hasResources)
        assertTrue(result.hasPlayGameConfig)
        assertEquals(listOf(EmulatorAbi.ARM64_V8A), result.verifiedAbis)
        assertFalse(result.hasV1Signature)
        assertFalse(result.hasApkSigBlockV2OrV3)
    }

    @Test
    fun verify_rejectsWrongAbiElfHeader() {
        val apkFile = tempFolder.newFile("wrong-abi.apk")
        ZipOutputStream(FileOutputStream(apkFile)).use { zos ->
            writeZipEntry(zos, "AndroidManifest.xml", byteArrayOf(1, 2, 3, 4))
            writeZipEntry(zos, "classes.dex", byteArrayOf(0x64, 0x65, 0x78, 0x0A))
            writeZipEntry(zos, "resources.arsc", byteArrayOf(2, 0, 12, 0))
            writeZipEntry(zos, "assets/GameConfig.xml", "<GameConfig />".toByteArray())
            // Provide 32-bit ARM ELF under arm64-v8a directory -> must fail ABI check
            writeZipEntry(zos, "lib/arm64-v8a/libPlay.so", createMinimalElfHeader(is64Bit = false))
            writeZipEntry(zos, "META-INF/MANIFEST.MF", "Manifest-Version: 1.0\n".toByteArray())
            writeZipEntry(zos, "META-INF/CERT.SF", "Signature-Version: 1.0\n".toByteArray())
            writeZipEntry(zos, "META-INF/CERT.RSA", byteArrayOf(0x30, 0x82.toByte(), 0x01, 0x00))
        }

        val result = ApkArchiveVerifier.verify(apkFile, setOf(EmulatorAbi.ARM64_V8A))
        assertFalse(result.isValidSignedApk)
        assertTrue(result.verifiedAbis.isEmpty())
    }

    @Test
    fun verify_acceptsValidSignedArchiveWithMatchingElf() {
        val apkFile = tempFolder.newFile("valid-signed.apk")
        ZipOutputStream(FileOutputStream(apkFile)).use { zos ->
            writeZipEntry(zos, "AndroidManifest.xml", byteArrayOf(1, 2, 3, 4))
            writeZipEntry(zos, "classes.dex", byteArrayOf(0x64, 0x65, 0x78, 0x0A))
            writeZipEntry(zos, "resources.arsc", byteArrayOf(2, 0, 12, 0))
            writeZipEntry(zos, "assets/GameConfig.xml", "<GameConfig />".toByteArray())
            writeZipEntry(zos, "lib/arm64-v8a/libPlay.so", createMinimalElfHeader(is64Bit = true))
            writeZipEntry(zos, "META-INF/MANIFEST.MF", "Manifest-Version: 1.0\n".toByteArray())
            writeZipEntry(zos, "META-INF/CERT.SF", "Signature-Version: 1.0\n".toByteArray())
            writeZipEntry(zos, "META-INF/CERT.RSA", byteArrayOf(0x30, 0x82.toByte(), 0x01, 0x00))
        }

        val result = ApkArchiveVerifier.verify(apkFile, setOf(EmulatorAbi.ARM64_V8A))
        assertTrue(result.isValidSignedApk)
        assertTrue(result.hasV1Signature)
        assertEquals(listOf(EmulatorAbi.ARM64_V8A), result.verifiedAbis)
    }

    private fun writeZipEntry(zos: ZipOutputStream, name: String, bytes: ByteArray) {
        zos.putNextEntry(ZipEntry(name))
        zos.write(bytes)
        zos.closeEntry()
    }

    private fun createMinimalElfHeader(is64Bit: Boolean): ByteArray {
        val header = ByteArray(24)
        header[0] = 0x7F
        header[1] = 'E'.code.toByte()
        header[2] = 'L'.code.toByte()
        header[3] = 'F'.code.toByte()
        header[4] = if (is64Bit) 2 else 1 // ELF64 vs ELF32
        header[5] = 1 // Little endian
        header[6] = 1 // EV_CURRENT
        val machine = if (is64Bit) 183 else 40 // EM_AARCH64 vs EM_ARM
        ByteBuffer.wrap(header, 18, 2)
            .order(ByteOrder.LITTLE_ENDIAN)
            .putShort(machine.toShort())
        return header
    }
}
