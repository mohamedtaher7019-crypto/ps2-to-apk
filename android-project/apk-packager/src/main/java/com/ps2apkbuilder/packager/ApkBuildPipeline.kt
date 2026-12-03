package com.ps2apkbuilder.packager

import android.net.Uri
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import com.ps2apkbuilder.emulator.api.RuntimeConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

data class BuildSnapshot(
    val stages: List<BuildStageProgress>,
    val outcome: ApkBuildOutcome
)

/**
 * Coordinates APK packaging steps while remaining strictly decoupled from the UI
 * and never fabricating an APK output if native PS2 engine binaries or Android
 * APK assembly tools are absent.
 */
class ApkBuildPipeline(
    private val emulatorEngine: Ps2EmulatorEngine,
    private val verifyIsoReadable: suspend (Uri) -> Result<com.ps2apkbuilder.emulator.api.IsoMetadata>
) {
    fun initialStages(): List<BuildStageProgress> = listOf(
        BuildStageProgress(
            id = BuildStageId.VALIDATE_ISO_HEADER,
            title = "Validate PS2 ISO-9660 Disc Image",
            description = "Verify Sector 16 (CD001), SYSTEM.CNF BOOT2 entry, and persistent read access."
        ),
        BuildStageProgress(
            id = BuildStageId.VALIDATE_PACKAGE_CONFIG,
            title = "Validate Game & Package Metadata",
            description = "Check game title, Android applicationId syntax, and target ABIs."
        ),
        BuildStageProgress(
            id = BuildStageId.GENERATE_MANIFEST_AND_RESOURCES,
            title = "Prepare Wrapper Manifest & Icon Resources",
            description = "Generate standalone AndroidManifest.xml and mipmap icon entries."
        ),
        BuildStageProgress(
            id = BuildStageId.VERIFY_NATIVE_ENGINE_LIBS,
            title = "Verify Native PS2 Emulator Core (.so)",
            description = "Check jniLibs/arm64-v8a and jniLibs/armeabi-v7a shared libraries."
        ),
        BuildStageProgress(
            id = BuildStageId.ASSEMBLE_AND_SIGN_APK,
            title = "Compile Resources, Package & Sign APK",
            description = "Invoke AAPT2, DEX merger, zipalign, and APK v2/v3 signer."
        )
    )

    fun execute(request: ApkBuildRequest): Flow<BuildSnapshot> = flow {
        val stages = initialStages().toMutableList()
        fun emitSnapshot(outcome: ApkBuildOutcome) = BuildSnapshot(stages.toList(), outcome)

        // Stage 1: Re-verify preserved ISO reference readability & PS2 disc validation
        stages[0] = stages[0].copy(status = StepStatus.RUNNING)
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.10f)))

        val verifiedResult = verifyIsoReadable(request.isoUri)
        if (verifiedResult.isFailure) {
            val err = verifiedResult.exceptionOrNull()?.message
                ?: "Selected ISO URI is no longer readable or permission was revoked."
            stages[0] = stages[0].copy(status = StepStatus.FAILED, detailMessage = err)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.VALIDATE_ISO_HEADER,
                        reason = err,
                        remediation = "Re-select the .iso file using the Android file picker to grant read permission."
                    )
                )
            )
            return@flow
        }

        val liveMetadata = verifiedResult.getOrThrow()
        if (!liveMetadata.hasIso9660Signature || !liveMetadata.isPlayStation2Disc || liveMetadata.sizeBytes <= 0L) {
            stages[0] = stages[0].copy(
                status = StepStatus.FAILED,
                detailMessage = liveMetadata.validationDetail
            )
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.VALIDATE_ISO_HEADER,
                        reason = liveMetadata.validationDetail,
                        remediation = "Select a valid, uncompressed PlayStation 2 .iso disc image."
                    )
                )
            )
            return@flow
        }

        stages[0] = stages[0].copy(
            status = StepStatus.PASSED,
            detailMessage = liveMetadata.validationDetail
        )
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.25f)))

        // Stage 2: Validate Package Config
        stages[1] = stages[1].copy(status = StepStatus.RUNNING)
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.35f)))

        if (request.gameName.isBlank() || !ManifestTemplateGenerator.isValidPackageName(request.packageName) || request.targetAbis.isEmpty()) {
            stages[1] = stages[1].copy(
                status = StepStatus.FAILED,
                detailMessage = "Invalid game name, package identifier, or empty ABI target list."
            )
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.VALIDATE_PACKAGE_CONFIG,
                        reason = "Configuration validation failed.",
                        remediation = "Provide a non-empty game name, a valid reverse-domain package name, and at least one ABI."
                    )
                )
            )
            return@flow
        }

        stages[1] = stages[1].copy(
            status = StepStatus.PASSED,
            detailMessage = "${request.packageName} targeting ${request.targetAbis.joinToString(", ") { it.abiName }}."
        )
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.50f)))

        // Stage 3: Generate Manifest & Runtime Properties
        stages[2] = stages[2].copy(status = StepStatus.RUNNING)
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.60f)))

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
            stages[2] = stages[2].copy(status = StepStatus.FAILED, detailMessage = err)
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.GENERATE_MANIFEST_AND_RESOURCES,
                        reason = err,
                        remediation = "Verify emulator runtime configuration."
                    )
                )
            )
            return@flow
        }

        stages[2] = stages[2].copy(
            status = StepStatus.PASSED,
            detailMessage = "Prepared AndroidManifest.xml (${manifestXml.length} chars) and ${if (request.customIconUri != null) "custom icon reference" else "default mipmap fallback"}."
        )
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.75f)))

        // Stage 4: Verify Native PS2 Emulator Core (.so)
        stages[3] = stages[3].copy(status = StepStatus.RUNNING)
        emit(emitSnapshot(ApkBuildOutcome.InProgress(0.82f)))

        val nativeLibCheck = emulatorEngine.verifyNativeLibrariesForAbis(request.targetAbis)
        if (nativeLibCheck.isFailure) {
            val err = nativeLibCheck.exceptionOrNull()?.message ?: "Native PS2 core libraries not found."
            stages[3] = stages[3].copy(status = StepStatus.FAILED, detailMessage = err)
            stages[4] = stages[4].copy(
                status = StepStatus.BLOCKED,
                detailMessage = "Skipped: cannot assemble APK without verified native PS2 emulator core binaries."
            )
            emit(
                emitSnapshot(
                    ApkBuildOutcome.Failed(
                        failedStage = BuildStageId.VERIFY_NATIVE_ENGINE_LIBS,
                        reason = err,
                        remediation = "Compile libPlay.so from third_party/Play- via gradle :app:assembleArm64Release / :app:assembleArm32Release using Android NDK and CMake 3.31.1."
                    )
                )
            )
            return@flow
        }

        stages[3] = stages[3].copy(
            status = StepStatus.PASSED,
            detailMessage = "Verified native libraries: ${nativeLibCheck.getOrNull()?.joinToString(", ")}"
        )

        // Stage 5: Honest APK Assembly Gate
        stages[4] = stages[4].copy(
            status = StepStatus.FAILED,
            detailMessage = "On-device AAPT2 / D8 / apksigner toolchain is not bundled in this template."
        )
        emit(
            emitSnapshot(
                ApkBuildOutcome.Failed(
                    failedStage = BuildStageId.ASSEMBLE_AND_SIGN_APK,
                    reason = "APK binary assembler (AAPT2 + zipalign + apksigner) is not configured.",
                    remediation = "Integrate an Android APK builder backend or Gradle/Android SDK runner to compile and sign the output APK."
                )
            )
        )
    }
}
