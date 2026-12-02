package com.ps2apkbuilder.packager

import android.net.Uri
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.IsoMetadata

data class ApkBuildRequest(
    val isoUri: Uri,
    val isoMetadata: IsoMetadata,
    val gameName: String,
    val packageName: String,
    val customIconUri: Uri?,
    val targetAbis: Set<EmulatorAbi>
)

enum class BuildStageId {
    VALIDATE_ISO_HEADER,
    VALIDATE_PACKAGE_CONFIG,
    GENERATE_MANIFEST_AND_RESOURCES,
    VERIFY_NATIVE_ENGINE_LIBS,
    ASSEMBLE_AND_SIGN_APK
}

enum class StepStatus {
    PENDING,
    RUNNING,
    PASSED,
    FAILED,
    BLOCKED
}

data class BuildStageProgress(
    val id: BuildStageId,
    val title: String,
    val description: String,
    val status: StepStatus = StepStatus.PENDING,
    val detailMessage: String? = null
)

sealed class ApkBuildOutcome {
    data object Idle : ApkBuildOutcome()
    data class InProgress(val overallProgress: Float) : ApkBuildOutcome()
    data class Failed(
        val failedStage: BuildStageId,
        val reason: String,
        val remediation: String
    ) : ApkBuildOutcome()
    data class Succeeded(
        val outputApkPath: String,
        val apkSizeBytes: Long
    ) : ApkBuildOutcome()
}
