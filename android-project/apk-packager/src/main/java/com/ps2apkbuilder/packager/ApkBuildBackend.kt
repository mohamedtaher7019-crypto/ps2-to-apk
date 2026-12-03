package com.ps2apkbuilder.packager

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

sealed class BackendEvent {
    data class StageUpdate(
        val stage: BuildStageId,
        val status: StepStatus,
        val detail: String,
        val overallProgress: Float,
        val statusNote: String? = null
    ) : BackendEvent()

    data class Completed(val report: VerifiedApkReport) : BackendEvent()

    data class Failed(
        val failedStage: BuildStageId,
        val errorCode: BuildErrorCode,
        val reason: String,
        val remediation: String
    ) : BackendEvent()
}

interface ApkBuildBackend {
    val isRemoteBackend: Boolean
    val backendDisplayName: String

    fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent>
}

class UnconfiguredBuildBackend : ApkBuildBackend {
    override val isRemoteBackend: Boolean = false
    override val backendDisplayName: String = "No Android SDK / Remote Runner Configured"

    override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> = flow {
        emit(
            BackendEvent.Failed(
                failedStage = BuildStageId.COMPILING_RESOURCES,
                errorCode = BuildErrorCode.MISSING_ANDROID_SDK,
                reason = "On-device AAPT2 / D8 / zipalign / apksigner toolchain is not bundled inside the Android app, and no remote Gradle build backend token is configured.",
                remediation = "Open Settings -> Remote Gradle Build Backend and configure a GitHub Actions token for mohamedtaher7019-crypto/ps2-to-apk."
            )
        )
    }
}
