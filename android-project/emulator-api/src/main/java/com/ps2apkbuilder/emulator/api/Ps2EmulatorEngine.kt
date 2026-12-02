package com.ps2apkbuilder.emulator.api

/**
 * Supported Android native ABIs for PlayStation 2 emulation cores.
 * Each ABI must be built and verified independently with Android NDK.
 */
enum class EmulatorAbi(
    val abiName: String,
    val displayName: String,
    val bitness: Int
) {
    ARM64_V8A("arm64-v8a", "ARM64 (arm64-v8a)", 64),
    ARMEABI_V7A("armeabi-v7a", "ARM32 (armeabi-v7a)", 32)
}

enum class AbiVerificationState {
    VERIFIED_NATIVE_BUILD,
    UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD,
    UNSUPPORTED
}

data class AbiSupportReport(
    val abi: EmulatorAbi,
    val state: AbiVerificationState,
    val notes: String
)

data class EngineLicenseInfo(
    val engineName: String,
    val repositoryUrl: String,
    val licenseName: String,
    val usesHleBios: Boolean
)

/**
 * Parsed metadata from an ISO-9660 disc image header and PlayStation 2 SYSTEM.CNF.
 */
data class IsoMetadata(
    val displayName: String,
    val filePath: String,
    val sizeBytes: Long,
    val hasIso9660Signature: Boolean,
    val isPlayStation2Disc: Boolean,
    val volumeIdentifier: String?,
    val systemIdentifier: String?,
    val bootExecutable: String?,
    val videoMode: String?,
    val logicalBlockSize: Int,
    val volumeSpaceBlocks: Long,
    val validationDetail: String
)

/**
 * Describes what native capabilities an attached PS2 emulator backend provides.
 */
data class EmulatorCapabilities(
    val engineId: String,
    val engineName: String,
    val engineVersion: String,
    val licenseInfo: EngineLicenseInfo,
    val abiReports: List<AbiSupportReport>,
    val isCoreBundled: Boolean,
    val notes: String
)

/**
 * Configuration passed from the packager or launcher to initialize the PS2 core.
 */
data class RuntimeConfig(
    val packageName: String,
    val gameTitle: String,
    val targetAbis: Set<EmulatorAbi>,
    val enableHardwareRenderer: Boolean = true
)

sealed class EngineStatus {
    data class Ready(val capabilities: EmulatorCapabilities) : EngineStatus()
    data class MissingNativeCore(
        val reason: String,
        val expectedSharedLibraries: List<String>,
        val abiReports: List<AbiSupportReport>,
        val licenseInfo: EngineLicenseInfo
    ) : EngineStatus()
    data class Error(val message: String, val cause: Throwable? = null) : EngineStatus()
}

/**
 * Pure boundary contract separating the Jetpack Compose UI & APK packager
 * from any concrete PlayStation 2 emulator engine (e.g., Play! JNI/NDK C++ core).
 */
interface Ps2EmulatorEngine {
    suspend fun inspectCapabilities(): EngineStatus

    suspend fun verifyNativeLibrariesForAbis(abis: Set<EmulatorAbi>): Result<List<String>>

    suspend fun prepareRuntimeManifest(config: RuntimeConfig): Result<Map<String, String>>

    suspend fun bootIsoUri(isoUriString: String): Result<Unit>
}
