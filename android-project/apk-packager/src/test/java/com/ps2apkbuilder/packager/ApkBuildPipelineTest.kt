package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.AbiSupportReport
import com.ps2apkbuilder.emulator.api.AbiVerificationState
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.EmulatorCapabilities
import com.ps2apkbuilder.emulator.api.EngineLicenseInfo
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import com.ps2apkbuilder.emulator.api.RuntimeConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ApkBuildPipelineTest {

    private val testLicenseInfo = EngineLicenseInfo(
        engineName = "Play! (jpd002/Play-)",
        repositoryUrl = "https://github.com/jpd002/Play-",
        licenseName = "2-Clause BSD License",
        usesHleBios = true
    )

    private val testAbiReports = listOf(
        AbiSupportReport(
            abi = EmulatorAbi.ARM64_V8A,
            state = AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD,
            notes = "ARM64 test fixture"
        ),
        AbiSupportReport(
            abi = EmulatorAbi.ARMEABI_V7A,
            state = AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD,
            notes = "ARM32 test fixture"
        )
    )

    private val testCapabilities = EmulatorCapabilities(
        engineId = "play-ps2-emulator",
        engineName = "Play! PS2 Emulator",
        engineVersion = "jpd002/Play-",
        licenseInfo = testLicenseInfo,
        abiReports = testAbiReports,
        isCoreBundled = false,
        notes = "Pure JVM test fixture capabilities"
    )

    private val fakeEngine = object : Ps2EmulatorEngine {
        override suspend fun inspectCapabilities(): EngineStatus = EngineStatus.MissingNativeCore(
            reason = "Pure JVM test environment does not bundle native libPlay.so.",
            expectedSharedLibraries = listOf("libPlay.so"),
            abiReports = testCapabilities.abiReports,
            licenseInfo = testCapabilities.licenseInfo
        )

        override suspend fun verifyNativeLibrariesForAbis(
            abis: Set<EmulatorAbi>
        ): Result<List<String>> = Result.failure(
            IllegalStateException("Native libraries require Android NDK compilation.")
        )

        override suspend fun prepareRuntimeManifest(
            config: RuntimeConfig
        ): Result<Map<String, String>> = Result.success(
            mapOf(
                "ps2.engine" to "play-bsd2",
                "ps2.package_name" to config.packageName,
                "ps2.game_title" to config.gameTitle,
                "ps2.target_abis" to config.targetAbis.joinToString(",") { it.abiName }
            )
        )

        override suspend fun bootIsoUri(isoUriString: String): Result<Unit> = Result.success(Unit)
    }

    private val validMetadata = IsoMetadata(
        displayName = "ArmyMenRTS.iso",
        filePath = "/storage/emulated/0/ArmyMenRTS.iso",
        sizeBytes = 700_000_000L,
        hasIso9660Signature = true,
        isPlayStation2Disc = true,
        volumeIdentifier = "SLUS_20461",
        systemIdentifier = "PLAYSTATION",
        bootExecutable = "cdrom0:\\SLUS_204.61;1",
        videoMode = "NTSC",
        logicalBlockSize = 2048,
        volumeSpaceBlocks = 341_796L,
        validationDetail = "Verified ISO-9660 CD001 & PLAYSTATION BOOT2"
    )

    private fun sampleRequest() = ApkBuildRequest(
        isoUri = "content://com.android.externalstorage.documents/document/primary%3AArmyMenRTS.iso",
        isoMetadata = validMetadata,
        gameName = "Army Men RTS",
        packageName = "com.ps2game.armymenrts",
        targetAbis = setOf(EmulatorAbi.ARM64_V8A)
    )

    @Test
    fun initialStages_containsAllTenExplicitBuildStages() {
        val pipeline = ApkBuildPipeline(fakeEngine, { Result.success(validMetadata) })
        val stages = pipeline.initialStages()
        assertEquals(10, stages.size)
        assertEquals(BuildStageId.PREPARING_ISO, stages.first().id)
        assertEquals(BuildStageId.VERIFYING_APK, stages.last().id)
    }

    @Test
    fun execute_withUnconfiguredBackend_neverFakesSuccess() = runBlocking {
        val pipeline = ApkBuildPipeline(
            emulatorEngine = fakeEngine,
            verifyIsoReadable = { Result.success(validMetadata) },
            buildBackend = UnconfiguredBuildBackend()
        )
        val snapshots = pipeline.execute(sampleRequest()).toList()
        val terminal = snapshots.last()
        assertTrue(terminal.outcome is ApkBuildOutcome.Failed)
        val failed = terminal.outcome as ApkBuildOutcome.Failed
        assertEquals(BuildErrorCode.MISSING_ANDROID_SDK, failed.errorCode)
        assertEquals(BuildStageId.COMPILING_RESOURCES, failed.failedStage)
        assertEquals(StepStatus.PASSED, terminal.stages[0].status)
        assertEquals(StepStatus.PASSED, terminal.stages[1].status)
        assertEquals(StepStatus.FAILED, terminal.stages[2].status)
        assertTrue(terminal.stages.drop(3).all { it.status == StepStatus.BLOCKED })
    }

    @Test
    fun execute_rejectsUnverifiedZeroByteBackendCompletion() = runBlocking {
        val dishonestBackend = object : ApkBuildBackend {
            override val isRemoteBackend: Boolean = true
            override val backendDisplayName: String = "Test Backend"
            override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> = flow {
                emit(
                    BackendEvent.Completed(
                        VerifiedApkReport(
                            outputApkPath = "/tmp/fake.apk",
                            apkSizeBytes = 0L,
                            verifiedAbis = emptyList(),
                            packageName = request.packageName,
                            isRemoteBuild = true,
                            signatureVerified = false,
                            alignmentVerified = false,
                            signingMode = ApkSigningMode.EPHEMERAL_RELEASE,
                            engineIntegrationSummary = "none",
                            standaloneIsoLimitation = "none"
                        )
                    )
                )
            }
        }
        val pipeline = ApkBuildPipeline(fakeEngine, { Result.success(validMetadata) }, dishonestBackend)
        val snapshots = pipeline.execute(sampleRequest()).toList()
        val failed = snapshots.last().outcome as ApkBuildOutcome.Failed
        assertEquals(BuildErrorCode.APK_VERIFICATION_FAILURE, failed.errorCode)
        assertEquals(BuildStageId.VERIFYING_APK, failed.failedStage)
    }

    @Test
    fun execute_succeedsOnlyAfterVerifiedSignedNonzeroReport() = runBlocking {
        val verifiedBackend = object : ApkBuildBackend {
            override val isRemoteBackend: Boolean = true
            override val backendDisplayName: String = "GitHub Actions Gradle Runner"
            override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> = flow {
                emit(
                    BackendEvent.StageUpdate(
                        stage = BuildStageId.ASSEMBLING_APK,
                        status = StepStatus.RUNNING,
                        detail = "Running :app:assembleArm64Release",
                        overallProgress = 0.70f
                    )
                )
                emit(
                    BackendEvent.Completed(
                        VerifiedApkReport(
                            outputApkPath = "/storage/emulated/0/Download/ps2-arm64-v8a.apk",
                            apkSizeBytes = 98_500_000L,
                            verifiedAbis = listOf(EmulatorAbi.ARM64_V8A),
                            packageName = request.packageName,
                            isRemoteBuild = true,
                            remoteRunUrl = "https://github.com/mohamedtaher7019-crypto/ps2-to-apk/actions/runs/17",
                            signatureVerified = true,
                            alignmentVerified = true,
                            signingMode = ApkSigningMode.EPHEMERAL_RELEASE,
                            certificateSha256 = "AA:BB:CC",
                            engineIntegrationSummary = "libPlay.so compiled for arm64-v8a",
                            standaloneIsoLimitation = "Booted via SAF"
                        )
                    )
                )
            }
        }
        val pipeline = ApkBuildPipeline(fakeEngine, { Result.success(validMetadata) }, verifiedBackend)
        val snapshots = pipeline.execute(sampleRequest()).toList()
        val terminal = snapshots.last()
        assertTrue(terminal.outcome is ApkBuildOutcome.Succeeded)
        assertTrue(terminal.stages.all { it.status == StepStatus.PASSED })
    }
}
