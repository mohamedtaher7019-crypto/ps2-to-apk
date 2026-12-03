package com.ps2apkbuilder.packager

import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.IsoMetadata

enum class ApkSigningMode(val workflowValue: String) {
    EPHEMERAL_RELEASE("ephemeral-release"),
    DEBUG("debug");

    companion object {
        fun fromWorkflowValue(value: String?): ApkSigningMode =
            entries.firstOrNull { it.workflowValue == value } ?: EPHEMERAL_RELEASE
    }
}

data class RemoteBuildConfig(
    val owner: String = DEFAULT_OWNER,
    val repo: String = DEFAULT_REPO,
    val branch: String = DEFAULT_BRANCH,
    val workflowFile: String = DEFAULT_WORKFLOW,
    val githubToken: String = ""
) {
    companion object {
        const val DEFAULT_OWNER = "mohamedtaher7019-crypto"
        const val DEFAULT_REPO = "ps2-to-apk"
        const val DEFAULT_BRANCH = "main"
        const val DEFAULT_WORKFLOW = "build-android.yml"
        private val IDENTIFIER_REGEX = Regex("^[A-Za-z0-9_.-]+$")
    }

    fun isRepositoryValid(): Boolean =
        IDENTIFIER_REGEX.matches(owner.trim()) &&
            IDENTIFIER_REGEX.matches(repo.trim()) &&
            IDENTIFIER_REGEX.matches(branch.trim()) &&
            IDENTIFIER_REGEX.matches(workflowFile.trim())

    fun hasToken(): Boolean = githubToken.isNotBlank()
}

data class ApkBuildRequest(
    val isoUri: String,
    val isoMetadata: IsoMetadata,
    val gameName: String,
    val packageName: String,
    val customIconUri: String? = null,
    val targetAbis: Set<EmulatorAbi>,
    val signingMode: ApkSigningMode = ApkSigningMode.EPHEMERAL_RELEASE,
    val remoteConfig: RemoteBuildConfig = RemoteBuildConfig()
)

enum class BuildStageId {
    PREPARING_ISO,
    PREPARING_BUILD_INPUTS,
    COMPILING_RESOURCES,
    COMPILING_DEX,
    INTEGRATING_NATIVE_LIBRARIES,
    ASSEMBLING_APK,
    ALIGNING_APK,
    SIGNING_APK,
    DOWNLOADING_APK,
    VERIFYING_APK
}

enum class BuildErrorCode {
    INVALID_ISO,
    MISSING_ANDROID_SDK,
    MISSING_AAPT2,
    MISSING_D8,
    MISSING_ZIPALIGN,
    MISSING_APKSIGNER,
    GRADLE_EXECUTION_FAILURE,
    MISSING_NATIVE_LIBRARIES,
    SIGNING_FAILURE,
    ARTIFACT_DOWNLOAD_FAILURE,
    APK_VERIFICATION_FAILURE,
    BACKEND_NOT_CONFIGURED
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

data class VerifiedApkReport(
    val outputApkPath: String,
    val additionalApkPaths: List<String> = emptyList(),
    val apkSizeBytes: Long,
    val verifiedAbis: List<EmulatorAbi>,
    val packageName: String,
    val isRemoteBuild: Boolean,
    val remoteRunUrl: String? = null,
    val signatureVerified: Boolean,
    val alignmentVerified: Boolean,
    val signingMode: ApkSigningMode,
    val certificateSha256: String? = null,
    val engineIntegrationSummary: String,
    val standaloneIsoLimitation: String
)

sealed class ApkBuildOutcome {
    data object Idle : ApkBuildOutcome()
    data class InProgress(
        val overallProgress: Float,
        val activeStage: BuildStageId,
        val statusNote: String? = null
    ) : ApkBuildOutcome()

    data class Failed(
        val failedStage: BuildStageId,
        val errorCode: BuildErrorCode,
        val reason: String,
        val remediation: String
    ) : ApkBuildOutcome()

    data class Succeeded(
        val report: VerifiedApkReport
    ) : ApkBuildOutcome()
}
