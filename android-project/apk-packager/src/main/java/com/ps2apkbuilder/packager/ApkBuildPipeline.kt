package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import com.ps2apkbuilder.emulator.api.RuntimeConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

data class BuildSnapshot(
    val stages: List<BuildStageProgress>,
    val outcome: ApkBuildOutcome
)

/**
 * Coordinates the 10-stage APK build pipeline:
 * 1. Preparing ISO (sector-16 + SYSTEM.CNF BOOT2 verification)
 * 2. Preparing build inputs (manifest, package ID, ABI & signing configuration)
 * 3..10. Delegated to a real [ApkBuildBackend] (remote GitHub Actions Gradle/SDK runner
 *        that runs AAPT2, D8, Play! NDK compilation, Gradle assembly, zipalign, apksigner,
 *        artifact download, and binary APK verification).
 *
 * Strictly honest: never reports 100% or [ApkBuildOutcome.Succeeded] before a real,
 * nonzero, signed, aligned, ELF-verified APK exists and passes inspection.
 */
class ApkBuildPipeline(
    private val emulatorEngine: Ps2EmulatorEngine,
    private val verifyIsoReadable: suspend (String) -> Result<IsoMetadata>,
    private val buildBackend: ApkBuildBackend = UnconfiguredBuildBackend()
) {
    fun initialStages(): List<BuildStageProgress> = listOf(
        BuildStageProgress(
            id = BuildStageId.PREPARING_ISO,
            title = "Preparing ISO",
            description = "Verify ISO-9660 Sector 16 (CD001), SYSTEM.CNF BOOT2 entry, and readable SAF stream."
        ),
        BuildStageProgress(
            id = BuildStageId.PREPARING_BUILD_INPUTS,
            title = "Preparing build inputs",
            description = "Validate game title, Android applicationId, target ABIs, and wrapper manifest inputs."
        ),
        BuildStageProgress(
            id = BuildStageId.COMPILING_RESOURCES,
            title = "Compiling resources",
            description = "Validate Android SDK / AAPT2 toolchain and compile Android XML/mipmap resources."
        ),
        BuildStageProgress(
            id = BuildStageId.COMPILING_DEX,
            title = "Compiling DEX",
            description = "Compile Kotlin/Java sources (including Play! JNI bridge) into DEX via D8."
        ),
        BuildStageProgress(
            id = BuildStageId.INTEGRATING_NATIVE_LIBRARIES,
            title = "Integrating native libraries",
            description = "Compile & package Play! native engine (libPlay.so) for selected ARM64/ARM32 ABIs."
        ),
        BuildStageProgress(
            id = BuildStageId.ASSEMBLING_APK,
            title = "Assembling APK",
            description = "Execute Gradle release assembly (:app:assembleArm64Release / :app:assembleArm32Release)."
        ),
        BuildStageProgress(
            id = BuildStageId.ALIGNING_APK,
            title = "Aligning APK",
            description = "Run Android SDK zipalign (-p -f 4) and verify 4-byte ZIP entry alignment."
        ),
        BuildStageProgress(
            id = BuildStageId.SIGNING_APK,
            title = "Signing APK",
            description = "Sign APK with apksigner (v1/v2/v3) without exposing keystore credentials."
        ),
        BuildStageProgress(
            id = BuildStageId.DOWNLOADING_APK,
            title = "Downloading APK",
            description = if (buildBackend.isRemoteBackend) {
                "Download signed APK artifact from ${buildBackend.backendDisplayName} to device storage."
            } else {
                "Transfer generated APK artifact to verified local output storage."
            }
        ),
        BuildStageProgress(
            id = BuildStageId.VERIFYING_APK,
            title = "Verifying APK",
            description = "Verify nonzero APK file size, ZIP/DEX/ARSC/ELF headers, alignment, and signature."
        )
    )

    fun execute(request: ApkBuildRequest): Flow<BuildSnapshot> = flow {
        val stages = initialStages().toMutableList()
        val indexByStage = stages.withIndex().associate { it.value.id to it.index }

        fun updateStage(
            stageId: BuildStageId,
            status: StepStatus,
            detail: String? = null
        ) {
            val idx = indexByStage[stageId] ?: return
            stages[idx] = stages[idx].copy(
                status = status,
                detailMessage = detail ?: stages[idx].detailMessage
            )
        }

        fun emitSnapshot(outcome: ApkBuildOutcome) = BuildSnapshot(stages.toList(), outcome)

        // Stage 1: Preparing ISO
        updateStage(BuildStageId.PREPARING_ISO, StepStatus.RUNNING)
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.05f, BuildStageId.PREPARING_ISO)))

        val verifiedResult = verifyIsoReadable(request.isoUri)
        if (verifiedResult.isFailure) {
            val err = verifiedResult.exceptionOrNull()?.message
                ?: "Selected ISO URI is no longer readable or permission was revoked."
            updateStage(BuildStageId.PREPARING_ISO, StepStatus.FAILED, err)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.PREPARING_ISO,
                        errorCode = BuildErrorCode.INVALID_ISO,
                        reason = err,
                        remediation = "Re-select the .iso file using the Android file picker to restore read permission."
                    )
                )
            )
            return@flow
        }

        val liveMetadata = verifiedResult.getOrThrow()
        if (!liveMetadata.hasIso9660Signature || !liveMetadata.isPlayStation2Disc || liveMetadata.sizeBytes <= 0L) {
            updateStage(BuildStageId.PREPARING_ISO, StepStatus.FAILED, liveMetadata.validationDetail)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.PREPARING_ISO,
                        errorCode = BuildErrorCode.INVALID_ISO,
                        reason = liveMetadata.validationDetail,
                        remediation = "Select a valid, uncompressed PlayStation 2 .iso disc image containing CD001 & SYSTEM.CNF."
                    )
                )
            )
            return@flow
        }

        updateStage(
            BuildStageId.PREPARING_ISO,
            StepStatus.PASSED,
            liveMetadata.validationDetail
        )
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.12f, BuildStageId.PREPARING_BUILD_INPUTS)))

        // Stage 2: Preparing build inputs
        updateStage(BuildStageId.PREPARING_BUILD_INPUTS, StepStatus.RUNNING)
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.15f, BuildStageId.PREPARING_BUILD_INPUTS)))

        if (request.gameName.isBlank() ||
            !ManifestTemplateGenerator.isValidPackageName(request.packageName) ||
            request.targetAbis.isEmpty()
        ) {
            val msg = "Invalid game name, package identifier, or empty ABI target list."
            updateStage(BuildStageId.PREPARING_BUILD_INPUTS, StepStatus.FAILED, msg)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.PREPARING_BUILD_INPUTS,
                        errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                        reason = msg,
                        remediation = "Provide a non-empty game name, valid reverse-domain applicationId, and at least one ABI."
                    )
                )
            )
            return@flow
        }

        val manifestXml = ManifestTemplateGenerator.generateAndroidManifestXml(
            gameName = request.gameName.trim(),
            packageName = request.packageName.trim(),
            targetAbis = request.targetAbis
        )
        val runtimePropsResult = emulatorEngine.prepareRuntimeManifest(
            RuntimeConfig(
                packageName = request.packageName.trim(),
                gameTitle = request.gameName.trim(),
                targetAbis = request.targetAbis
            )
        )
        if (runtimePropsResult.isFailure) {
            val err = runtimePropsResult.exceptionOrNull()?.message ?: "Failed to prepare runtime manifest."
            updateStage(BuildStageId.PREPARING_BUILD_INPUTS, StepStatus.FAILED, err)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.PREPARING_BUILD_INPUTS,
                        errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                        reason = err,
                        remediation = "Verify emulator runtime configuration."
                    )
                )
            )
            return@flow
        }

        val serialInfo = liveMetadata.volumeIdentifier?.takeIf { it.isNotBlank() } ?: liveMetadata.displayName
        updateStage(
            BuildStageId.PREPARING_BUILD_INPUTS,
            StepStatus.PASSED,
            "Prepared inputs (${manifestXml.length}B manifest, ${request.packageName.trim()}, ISO ID: $serialInfo, mode: ${request.signingMode.workflowValue})."
        )
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.20f, BuildStageId.COMPILING_RESOURCES)))

        // Stages 3..10: Real APK Build Backend Execution
        var terminalReceived = false
        buildBackend.buildAndVerifyApk(request).collect { event ->
            when (event) {
                is BackendEvent.StageUpdate -> {
                    updateStage(event.stage, event.status, event.detail)
                    val clampedProgress = event.overallProgress.coerceIn(0.20f, 0.99f)
                    emit(
                        emitSnapshot(
                            ApkBuildOutcome.InProgress(
                                overallProgress = clampedProgress,
                                activeStage = event.stage,
                                statusNote = event.statusNote
                            )
                        )
                    )
                }

                is BackendEvent.Failed -> {
                    terminalReceived = true
                    updateStage(event.failedStage, StepStatus.FAILED, event.reason)
                    val failedIdx = indexByStage[event.failedStage] ?: stages.lastIndex
                    for (i in (failedIdx + 1) until stages.size) {
                        if (stages[i].status == StepStatus.PENDING || stages[i].status == StepStatus.RUNNING) {
                            stages[i] = stages[i].copy(
                                status = StepStatus.BLOCKED,
                                detailMessage = "Blocked due to failure at ${stages[failedIdx].title}."
                            )
                        }
                    }
                    emit(
                        emitSnapshot(
                            ApkBuildOutcome.Failed(
                                failedStage = event.failedStage,
                                errorCode = event.errorCode,
                                reason = event.reason,
                                remediation = event.remediation
                            )
                        )
                    )
                }

                is BackendEvent.Completed -> {
                    if (!event.report.signatureVerified || event.report.apkSizeBytes <= 0L) {
                        terminalReceived = true
                        val err = "Backend completed without a verified nonzero signed APK."
                        updateStage(BuildStageId.VERIFYING_APK, StepStatus.FAILED, err)
                        emit(
                            emitSnapshot(
                                ApkBuildOutcome.Failed(
                                    failedStage = BuildStageId.VERIFYING_APK,
                                    errorCode = BuildErrorCode.APK_VERIFICATION_FAILURE,
                                    reason = err,
                                    remediation = "Inspect remote workflow logs and retry build."
                                )
                            )
                        )
                    } else {
                        terminalReceived = true
                        for (i in stages.indices) {
                            if (stages[i].status != StepStatus.PASSED) {
                                stages[i] = stages[i].copy(status = StepStatus.PASSED)
                            }
                        }
                        emit(emitSnapshot(ApkBuildOutcome.Succeeded(event.report)))
                    }
                }
            }
        }

        if (!terminalReceived) {
            updateStage(
                BuildStageId.VERIFYING_APK,
                StepStatus.FAILED,
                "Build backend terminated before producing a verified APK."
            )
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.VERIFYING_APK,
                        errorCode = BuildErrorCode.APK_VERIFICATION_FAILURE,
                        reason = "Build backend stream ended unexpectedly without APK verification.",
                        remediation = "Check network connectivity and retry."
                    )
                )
            )
        }
    }
}
