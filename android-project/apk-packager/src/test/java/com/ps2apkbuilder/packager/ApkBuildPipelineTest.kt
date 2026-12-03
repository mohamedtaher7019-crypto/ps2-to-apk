package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.AbiVerificationReport
import com.ps2apkbuilder.emulator.api.EmulatorAbi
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

    private val fakeEngine = object : Ps2EmulatorEngine {
        override val engineName: String = "Play!"
        override val licenseName: String = "2-Clause BSD"
        override val sourceRepositoryUrl: String = "https://github.com/jpd002/Play-"
        override suspend fun inspectCapabilities(): EngineStatus = EngineStatus.MissingNativeCore(emptyList())
        override suspend fun verifyAbi(abi: EmulatorAbi) = AbiVerificationReport(abi, false, false, false, "test")
        override suspend fun prepareRuntimeManifest(config: RuntimeConfig): Result<Map<String, String>> =
            Result.success(mapOf("packageName" to config.packageName))
        override suspend fun bootIso(isoUri: String, config: RuntimeConfig): Result<Unit> = Result.success(Unit)
        override suspend fun pauseEmulation() {}
        override suspend fun resumeEmulation() {}
        override suspend fun stopEmulation() {}
        override fun sendControllerInput(buttonMask: Int, leftX: Float, leftY: Float, rightX: Float, rightY: Float) {}
    }

    private val validMetadata = IsoMetadata(
        displayName = "ArmyMenRTS.iso",
        filePath = "/storage/emulated/0/ArmyMenRTS.iso",
        sizeBytes = 700_000_000L,
        volumeIdentifier = "SLUS_20461",
        bootExecutable = "cdrom0:\\SLUS_204.61;1",
        hasIso9660Signature = true,
        isPlayStation2Disc = true,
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
        val finalOutcome = snapshots.last().outcome
        assertTrue(finalOutcome is ApkBuildOutcome.Failed)
        val failed = finalOutcome as ApkBuildOutcome.Failed
        assertEquals(BuildErrorCode.MISSING_ANDROID_SDK, failed.errorCode)
        assertEquals(BuildStageId.COMPILING_RESOURCES, failed.failedStage)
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
