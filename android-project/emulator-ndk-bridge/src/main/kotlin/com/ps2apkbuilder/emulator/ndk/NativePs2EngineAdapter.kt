package com.ps2apkbuilder.emulator.ndk

import android.content.Context
import android.view.Surface
import com.ps2apkbuilder.emulator.api.AbiSupportReport
import com.ps2apkbuilder.emulator.api.AbiVerificationState
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.EmulatorCapabilities
import com.ps2apkbuilder.emulator.api.EngineLicenseInfo
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import com.ps2apkbuilder.emulator.api.RuntimeConfig
import com.virtualapplications.play.Bootable
import com.virtualapplications.play.BootablesInterop
import com.virtualapplications.play.Constants
import com.virtualapplications.play.NativeInterop
import com.virtualapplications.play.SettingsManager
import com.virtualapplications.play.StatsManager

data class PlayStatsSnapshot(
    val frames: Int,
    val drawCalls: Int,
    val isProfiling: Boolean,
    val profilingInfo: String
)

/**
 * Modular adapter connecting `:emulator-api` to the official Play! PS2 emulator
 * (`third_party/Play-`) through the official `com.virtualapplications.play.*` Java/JNI classes.
 *
 * Strictly honest: if `libPlay.so` has not been compiled via Android NDK from `third_party/Play-`,
 * every check reports `MissingNativeCore` and never simulates booting or emulation.
 */
class NativePs2EngineAdapter(
    private val context: Context
) : Ps2EmulatorEngine {

    companion object {
        val PLAY_LICENSE_INFO = EngineLicenseInfo(
            engineName = "Play! (jpd002/Play-)",
            repositoryUrl = "https://github.com/jpd002/Play-",
            licenseName = "2-Clause BSD License",
            usesHleBios = true
        )
    }

    fun activeAbi(): EmulatorAbi =
        EmulatorAbi.entries.firstOrNull { it.abiName == BuildConfig.TARGET_ABI }
            ?: EmulatorAbi.ARM64_V8A

    fun compiledAbiName(): String = BuildConfig.TARGET_ABI

    private fun buildAbiReports(): List<AbiSupportReport> {
        val activeTargetAbi = BuildConfig.TARGET_ABI
        val isLoaded = PlayCoreLoader.ensureLoaded()

        return listOf(
            AbiSupportReport(
                abi = EmulatorAbi.ARM64_V8A,
                state = if (isLoaded &&
                    activeTargetAbi == EmulatorAbi.ARM64_V8A.abiName &&
                    PlayCoreLoader.verifyElfForAbi(context, EmulatorAbi.ARM64_V8A.abiName)
                ) {
                    AbiVerificationState.VERIFIED_NATIVE_BUILD
                } else {
                    AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD
                },
                notes = "Upstream Play! uses AArch64 CodeGen JIT and targets arm64-v8a; compiled as libPlay.so via assembleArm64Release."
            ),
            AbiSupportReport(
                abi = EmulatorAbi.ARMEABI_V7A,
                state = if (isLoaded &&
                    activeTargetAbi == EmulatorAbi.ARMEABI_V7A.abiName &&
                    PlayCoreLoader.verifyElfForAbi(context, EmulatorAbi.ARMEABI_V7A.abiName)
                ) {
                    AbiVerificationState.VERIFIED_NATIVE_BUILD
                } else {
                    AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD
                },
                notes = "Upstream build_android lists armeabi-v7a with NEON; must be compiled and verified independently via assembleArm32Release."
            )
        )
    }

    override suspend fun inspectCapabilities(): EngineStatus {
        val reports = buildAbiReports()
        if (!PlayCoreLoader.ensureLoaded() || !PlayCoreLoader.verifyElfForAbi(context, BuildConfig.TARGET_ABI)) {
            return EngineStatus.MissingNativeCore(
                reason = "Official Play! native library (${PlayCoreLoader.SHARED_OBJECT_NAME}) is not compiled/bundled for ${BuildConfig.TARGET_ABI}. Build with Android SDK 35, Android NDK, and CMake 3.31.1.",
                expectedSharedLibraries = listOf(PlayCoreLoader.SHARED_OBJECT_NAME),
                abiReports = reports,
                licenseInfo = PLAY_LICENSE_INFO
            )
        }

        return EngineStatus.Ready(
            EmulatorCapabilities(
                engineId = "play-ps2-emulator",
                engineName = "Play! PS2 Emulator",
                engineVersion = "jpd002/Play-",
                licenseInfo = PLAY_LICENSE_INFO,
                abiReports = reports,
                isCoreBundled = true,
                notes = "Loaded ${PlayCoreLoader.SHARED_OBJECT_NAME} via official Play! JNI on ${BuildConfig.TARGET_ABI} with built-in HLE BIOS and GameConfig.xml."
            )
        )
    }

    override suspend fun verifyNativeLibrariesForAbis(abis: Set<EmulatorAbi>): Result<List<String>> {
        val missing = mutableListOf<String>()
        val isLoaded = PlayCoreLoader.ensureLoaded()
        val compiledAbi = BuildConfig.TARGET_ABI

        abis.forEach { abi ->
            val hasValidBinary = PlayCoreLoader.hasSharedObject(context, abi.abiName) &&
                PlayCoreLoader.verifyElfForAbi(context, abi.abiName)
            val isActiveAbiLoaded = isLoaded && compiledAbi == abi.abiName
            if (!hasValidBinary || !isActiveAbiLoaded) {
                missing += "jniLibs/${abi.abiName}/${PlayCoreLoader.SHARED_OBJECT_NAME}"
            }
        }

        return if (missing.isEmpty()) {
            Result.success(abis.map { "${it.abiName}/${PlayCoreLoader.SHARED_OBJECT_NAME}" })
        } else {
            Result.failure(
                IllegalStateException(
                    "Missing compiled Play! native binaries for requested ABI(s): ${missing.joinToString(", ")}"
                )
            )
        }
    }

    override suspend fun prepareRuntimeManifest(config: RuntimeConfig): Result<Map<String, String>> {
        if (config.targetAbis.isEmpty()) {
            return Result.failure(IllegalArgumentException("At least one target ABI must be selected."))
        }
        return Result.success(
            mapOf(
                "ps2.engine" to "play-bsd2",
                "ps2.native_lib" to PlayCoreLoader.SHARED_OBJECT_NAME,
                "ps2.package_name" to config.packageName,
                "ps2.game_title" to config.gameTitle,
                "ps2.target_abis" to config.targetAbis.joinToString(",") { it.abiName },
                "ps2.hle_bios" to "true"
            )
        )
    }

    override suspend fun bootIsoUri(isoUriString: String): Result<Unit> {
        if (!PlayCoreLoader.ensureLoaded()) {
            return Result.failure(
                IllegalStateException(
                    "Cannot boot ISO: ${PlayCoreLoader.SHARED_OBJECT_NAME} is not compiled/bundled in this APK."
                )
            )
        }

        return runCatching {
            NativeInterop.setFilesDirPath(context.filesDir.absolutePath)
            NativeInterop.setCacheDirPath(context.cacheDir.absolutePath)
            NativeInterop.setAssetManager(context.assets)
            NativeInterop.setContentResolver(context.contentResolver)

            SettingsManager.registerPreferenceBoolean(Constants.PREF_EMU_GENERAL_SHOWFPS, false)
            SettingsManager.registerPreferenceBoolean(Constants.PREF_EMU_GENERAL_SHOWVIRTUALPAD, true)
            SettingsManager.registerPreferenceBoolean("audio.enableoutput", true)

            if (!NativeInterop.isVirtualMachineCreated()) {
                NativeInterop.createVirtualMachine()
            }

            SettingsManager.setPreferenceInteger("video.gshandler", 0)
            SettingsManager.save()

            if (BootablesInterop.IsBootableExecutablePath(isoUriString)) {
                NativeInterop.loadElf(isoUriString)
            } else {
                NativeInterop.bootDiskImage(isoUriString)
            }
        }
    }

    fun attachRenderSurface(surface: Surface) {
        if (PlayCoreLoader.ensureLoaded() && NativeInterop.isVirtualMachineCreated()) {
            NativeInterop.setupGsHandler(surface)
        }
    }

    fun resume() {
        if (PlayCoreLoader.ensureLoaded() && NativeInterop.isVirtualMachineCreated()) {
            NativeInterop.resumeVirtualMachine()
        }
    }

    fun pause() {
        if (PlayCoreLoader.ensureLoaded() && NativeInterop.isVirtualMachineCreated()) {
            NativeInterop.pauseVirtualMachine()
        }
    }

    fun saveState(slot: Int = 0): Result<Unit> {
        if (!PlayCoreLoader.ensureLoaded() || !NativeInterop.isVirtualMachineCreated()) {
            return Result.failure(IllegalStateException("Play! virtual machine is not initialized."))
        }
        return runCatching { NativeInterop.saveState(slot) }
    }

    fun loadState(slot: Int = 0): Result<Unit> {
        if (!PlayCoreLoader.ensureLoaded() || !NativeInterop.isVirtualMachineCreated()) {
            return Result.failure(IllegalStateException("Play! virtual machine is not initialized."))
        }
        return runCatching { NativeInterop.loadState(slot) }
    }

    fun readRegisteredBootables(sortMethod: Int = BootablesInterop.SORT_RECENT): List<Bootable> {
        if (!PlayCoreLoader.ensureLoaded()) return emptyList()
        return BootablesInterop.getBootables(sortMethod)?.toList().orEmpty()
    }

    fun readStatsSnapshot(clearAfterRead: Boolean = true): PlayStatsSnapshot? {
        if (!PlayCoreLoader.ensureLoaded()) return null
        val frames = StatsManager.getFrames()
        val drawCalls = StatsManager.getDrawCalls()
        val profiling = StatsManager.isProfiling()
        val info = if (profiling) StatsManager.getProfilingInfo().orEmpty() else ""
        if (clearAfterRead) {
            StatsManager.clearStats()
        }
        return PlayStatsSnapshot(
            frames = frames,
            drawCalls = drawCalls,
            isProfiling = profiling,
            profilingInfo = info
        )
    }

    fun getPreferenceBoolean(name: String): Boolean =
        if (PlayCoreLoader.ensureLoaded()) SettingsManager.getPreferenceBoolean(name) else false

    fun setPreferenceBoolean(name: String, value: Boolean) {
        if (PlayCoreLoader.ensureLoaded()) {
            SettingsManager.setPreferenceBoolean(name, value)
            SettingsManager.save()
            if (NativeInterop.isVirtualMachineCreated()) {
                NativeInterop.notifyPreferencesChanged()
            }
        }
    }

    fun getPreferenceInteger(name: String): Int =
        if (PlayCoreLoader.ensureLoaded()) SettingsManager.getPreferenceInteger(name) else 0

    fun setPreferenceInteger(name: String, value: Int) {
        if (PlayCoreLoader.ensureLoaded()) {
            SettingsManager.setPreferenceInteger(name, value)
            SettingsManager.save()
            if (NativeInterop.isVirtualMachineCreated()) {
                NativeInterop.notifyPreferencesChanged()
            }
        }
    }
}
