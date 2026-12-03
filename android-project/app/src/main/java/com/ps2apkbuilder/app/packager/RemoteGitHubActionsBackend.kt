package com.ps2apkbuilder.app.packager

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Environment
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.packager.ApkArchiveVerifier
import com.ps2apkbuilder.packager.ApkBuildBackend
import com.ps2apkbuilder.packager.ApkBuildRequest
import com.ps2apkbuilder.packager.BackendEvent
import com.ps2apkbuilder.packager.BuildErrorCode
import com.ps2apkbuilder.packager.BuildStageId
import com.ps2apkbuilder.packager.RemoteBuildConfig
import com.ps2apkbuilder.packager.StepStatus
import com.ps2apkbuilder.packager.VerifiedApkReport
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.time.Instant
import java.util.zip.ZipInputStream

/**
 * Real remote Gradle + Android SDK/NDK APK build backend powered by GitHub Actions
 * (`workflow_dispatch` on `.github/workflows/build-android.yml`).
 *
 * Security & verification guarantees:
 * - Validates repository identifiers before constructing API URLs.
 * - Drops `Authorization` headers whenever redirected off `api.github.com` (e.g. Azure Blob artifact URLs).
 * - Confines extracted ZIP entries with Zip-Slip canonical path checking.
 * - Verifies every downloaded APK via [ApkArchiveVerifier] and Android [PackageManager] certificates.
 */
class RemoteGitHubActionsBackend(
    private val context: Context
) : ApkBuildBackend {

    override val isRemoteBackend: Boolean = true
    override val backendDisplayName: String = "Remote Gradle Runner · GitHub Actions"

    companion object {
        private const val API_BASE = "https://api.github.com"
        private const val CONNECT_TIMEOUT_MS = 20_000
        private const val READ_TIMEOUT_MS = 30_000
        private const val DOWNLOAD_TIMEOUT_MS = 180_000
        private const val POLL_INTERVAL_MS = 4_000L
        private const val MAX_RUN_DISCOVERY_ATTEMPTS = 12
        private const val MAX_POLL_ITERATIONS = 675 // ~45 minutes
    }

    suspend fun testConnection(config: RemoteBuildConfig): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            if (!config.isRepositoryValid()) {
                throw IllegalArgumentException("Repository owner, name, branch, or workflow filename contains invalid characters.")
            }
            if (!config.hasToken()) {
                throw IllegalStateException("GitHub Personal Access Token is required to dispatch workflows and download artifacts.")
            }
            val owner = config.owner.trim()
            val repo = config.repo.trim()
            val workflow = config.workflowFile.trim()
            val url = "$API_BASE/repos/$owner/$repo/actions/workflows/$workflow"
            val resp = httpGetJson(url, config.githubToken.trim())
            if (resp.statusCode == 401 || resp.statusCode == 403) {
                throw SecurityException("GitHub rejected token (HTTP ${resp.statusCode}). Ensure workflow / Actions read-write permissions are granted.")
            }
            if (resp.statusCode !in 200..299) {
                throw IllegalStateException("Workflow lookup failed (HTTP ${resp.statusCode}): $owner/$repo/$workflow.")
            }
            val json = JSONObject(resp.body)
            val name = json.optString("name", workflow)
            val state = json.optString("state", "active")
            "Connected to $owner/$repo ($name · $state)"
        }
    }

    override fun buildAndVerifyApk(request: ApkBuildRequest): Flow<BackendEvent> = flow {
        val config = request.remoteConfig
        if (!config.isRepositoryValid()) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.BACKEND_NOT_CONFIGURED,
                    reason = "Invalid remote repository settings (${config.owner}/${config.repo}).",
                    remediation = "Open Settings -> Remote Gradle Build Backend and enter valid GitHub owner, repository, and branch identifiers."
                )
            )
            return@flow
        }

        if (!config.hasToken()) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.MISSING_ANDROID_SDK,
                    reason = "No local Android SDK/AAPT2/D8 toolchain exists on-device and no GitHub Actions token is configured.",
                    remediation = "Open Settings -> Remote Gradle Build Backend and add a GitHub token with Actions/Workflow access."
                )
            )
            return@flow
        }

        val owner = config.owner.trim()
        val repo = config.repo.trim()
        val branch = config.branch.trim()
        val workflowFile = config.workflowFile.trim()
        val token = config.githubToken.trim()

        val targetAbiInput = when {
            request.targetAbis.contains(EmulatorAbi.ARM64_V8A) &&
                request.targetAbis.contains(EmulatorAbi.ARMEABI_V7A) -> "both"
            request.targetAbis.contains(EmulatorAbi.ARM64_V8A) -> "arm64-v8a"
            else -> "armeabi-v7a"
        }

        val sanitizedGameName = sanitizeInput(request.gameName, 80).ifEmpty { "PS2 Game" }
        val sanitizedIsoTarget = sanitizeInput(
            request.isoMetadata.bootExecutable ?: request.isoMetadata.volumeIdentifier ?: "",
            80
        )

        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.COMPILING_RESOURCES,
                status = StepStatus.RUNNING,
                detail = "Dispatching $workflowFile on $owner/$repo ($branch) for $targetAbiInput...",
                overallProgress = 0.22f,
                statusNote = "Dispatching GitHub Actions workflow..."
            )
        )

        val dispatchEpochMs = System.currentTimeMillis()
        val dispatchPayload = JSONObject().apply {
            put("ref", branch)
            put(
                "inputs",
                JSONObject().apply {
                    put("game_name", sanitizedGameName)
                    put("application_id", request.packageName.trim())
                    put("target_abi", targetAbiInput)
                    put("iso_boot_target", sanitizedIsoTarget)
                    put("signing_mode", request.signingMode.workflowValue)
                }
            )
        }

        val dispatchUrl = "$API_BASE/repos/$owner/$repo/actions/workflows/$workflowFile/dispatches"
        val dispatchResponse = try {
            httpPostJson(dispatchUrl, token, dispatchPayload.toString())
        } catch (err: Exception) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                    reason = "Network error dispatching remote Gradle build: ${err.message}",
                    remediation = "Check internet connectivity and retry."
                )
            )
            return@flow
        }

        if (dispatchResponse.statusCode == 401 || dispatchResponse.statusCode == 403) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.BACKEND_NOT_CONFIGURED,
                    reason = "GitHub Actions authorization failed (HTTP ${dispatchResponse.statusCode}).",
                    remediation = "Update your GitHub token in Settings with Actions (read & write) and workflow dispatch scope."
                )
            )
            return@flow
        }

        if (dispatchResponse.statusCode !in listOf(200, 201, 204)) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.BACKEND_NOT_CONFIGURED,
                    reason = "GitHub Actions refused workflow_dispatch (HTTP ${dispatchResponse.statusCode}).",
                    remediation = "Verify branch '$branch' has '.github/workflows/$workflowFile' with workflow_dispatch enabled."
                )
            )
            return@flow
        }

        // Discover the created workflow run
        var runId: Long? = null
        var runUrl: String? = null
        for (attempt in 0 until MAX_RUN_DISCOVERY_ATTEMPTS) {
            delay(2_500L)
            val runsUrl = "$API_BASE/repos/$owner/$repo/actions/runs?event=workflow_dispatch&branch=$branch&per_page=10"
            val runsResp = runCatching { httpGetJson(runsUrl, token) }.getOrNull()
            if (runsResp != null && runsResp.statusCode in 200..299) {
                val runs = JSONObject(runsResp.body).optJSONArray("workflow_runs")
                if (runs != null) {
                    for (i in 0 until runs.length()) {
                        val r = runs.getJSONObject(i)
                        val createdStr = r.optString("created_at", "")
                        val createdMs = runCatching { Instant.parse(createdStr).toEpochMilli() }.getOrDefault(0L)
                        if (createdMs >= dispatchEpochMs - 20_000L) {
                            runId = r.getLong("id")
                            runUrl = r.optString("html_url", "").ifBlank { null }
                            break
                        }
                    }
                }
            }
            if (runId != null) break
        }

        if (runId == null) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.COMPILING_RESOURCES,
                    errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                    reason = "Workflow dispatch succeeded, but the GitHub Actions run ID could not be located within timeout.",
                    remediation = "Inspect https://github.com/$owner/$repo/actions and check whether Actions are enabled."
                )
            )
            return@flow
        }

        var highestStage = BuildStageId.COMPILING_RESOURCES
        val emittedPassed = mutableSetOf<BuildStageId>()
        var runConclusion: String? = null

        suspend fun markStagesBeforeAsPassed(upToInclusive: BuildStageId) {
            val order = listOf(
                BuildStageId.COMPILING_RESOURCES,
                BuildStageId.COMPILING_DEX,
                BuildStageId.INTEGRATING_NATIVE_LIBRARIES,
                BuildStageId.ASSEMBLING_APK,
                BuildStageId.ALIGNING_APK,
                BuildStageId.SIGNING_APK
            )
            val targetIdx = order.indexOf(upToInclusive)
            if (targetIdx < 0) return
            for (idx in 0 until targetIdx) {
                val st = order[idx]
                if (emittedPassed.add(st)) {
                    emit(
                        BackendEvent.StageUpdate(
                            stage = st,
                            status = StepStatus.PASSED,
                            detail = "Completed on remote GitHub Actions runner (Run #$runId).",
                            overallProgress = progressForStage(st),
                            statusNote = "Run #$runId · ${st.name}"
                        )
                    )
                }
            }
        }

        // Poll jobs and steps until completion
        for (iteration in 0 until MAX_POLL_ITERATIONS) {
            val runResp = runCatching {
                httpGetJson("$API_BASE/repos/$owner/$repo/actions/runs/$runId", token)
            }.getOrNull()

            if (runResp != null && runResp.statusCode in 200..299) {
                val runJson = JSONObject(runResp.body)
                val status = runJson.optString("status", "queued")
                val conclusion = runJson.optString("conclusion", "")
                if (runUrl.isNullOrBlank()) {
                    runUrl = runJson.optString("html_url", "").ifBlank { null }
                }

                val jobsResp = runCatching {
                    httpGetJson("$API_BASE/repos/$owner/$repo/actions/runs/$runId/jobs?per_page=20", token)
                }.getOrNull()

                var activeStage = highestStage
                var activeDetail = "Remote Gradle runner status: $status"
                var failedStepName: String? = null
                var failedJobName: String? = null

                if (jobsResp != null && jobsResp.statusCode in 200..299) {
                    val jobs = JSONObject(jobsResp.body).optJSONArray("jobs") ?: JSONArray()
                    for (j in 0 until jobs.length()) {
                        val job = jobs.getJSONObject(j)
                        val jobName = job.optString("name", "")
                        val jobConclusion = job.optString("conclusion", "")
                        val steps = job.optJSONArray("steps") ?: JSONArray()
                        for (s in 0 until steps.length()) {
                            val step = steps.getJSONObject(s)
                            val stepName = step.optString("name", "")
                            val stepStatus = step.optString("status", "")
                            val stepConclusion = step.optString("conclusion", "")
                            val mapped = mapStepToStage(stepName)

                            if (stepStatus == "in_progress" || stepConclusion == "success") {
                                if (mapped.ordinal >= activeStage.ordinal && mapped.ordinal <= BuildStageId.SIGNING_APK.ordinal) {
                                    activeStage = mapped
                                    activeDetail = "$jobName · $stepName ($stepStatus)"
                                }
                            }
                            if (stepConclusion == "failure") {
                                failedStepName = stepName
                                failedJobName = jobName
                                activeStage = mapped
                                break
                            }
                        }
                        if (failedStepName == null && jobConclusion == "failure") {
                            failedJobName = jobName
                        }
                    }
                }

                if (activeStage.ordinal > highestStage.ordinal) {
                    highestStage = activeStage
                }
                markStagesBeforeAsPassed(highestStage)

                emit(
                    BackendEvent.StageUpdate(
                        stage = highestStage,
                        status = StepStatus.RUNNING,
                        detail = activeDetail,
                        overallProgress = progressForStage(highestStage),
                        statusNote = "GitHub Run #$runId · $activeDetail"
                    )
                )

                if (status == "completed") {
                    runConclusion = conclusion
                    if (conclusion != "success") {
                        val (errStage, errCode, remediation) = mapFailure(
                            failedJobName,
                            failedStepName,
                            highestStage,
                            runUrl
                        )
                        emit(
                            BackendEvent.Failed(
                                failedStage = errStage,
                                errorCode = errCode,
                                reason = "Remote build failed (${conclusion.ifBlank { "error" }})${
                                    if (!failedStepName.isNullOrBlank()) " at step '$failedStepName'" else ""
                                }.",
                                remediation = remediation
                            )
                        )
                        return@flow
                    }
                    break
                }
            }
            delay(POLL_INTERVAL_MS)
        }

        if (runConclusion != "success") {
            emit(
                BackendEvent.Failed(
                    failedStage = highestStage,
                    errorCode = BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                    reason = "Remote Gradle workflow did not finish successfully within the polling window.",
                    remediation = "Open ${runUrl ?: "https://github.com/$owner/$repo/actions"} to check run status."
                )
            )
            return@flow
        }

        // All remote compile/assemble/align/sign stages succeeded
        markStagesBeforeAsPassed(BuildStageId.DOWNLOADING_APK)
        if (emittedPassed.add(BuildStageId.SIGNING_APK)) {
            emit(
                BackendEvent.StageUpdate(
                    stage = BuildStageId.SIGNING_APK,
                    status = StepStatus.PASSED,
                    detail = "Remote apksigner (v1/v2/v3) & badging checks passed.",
                    overallProgress = 0.85f,
                    statusNote = "Fetching signed APK artifact..."
                )
            )
        }

        // Stage 9: Downloading APK artifact(s)
        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.DOWNLOADING_APK,
                status = StepStatus.RUNNING,
                detail = "Querying GitHub Actions artifacts for Run #$runId...",
                overallProgress = 0.88f,
                statusNote = "Downloading APK artifact ZIP..."
            )
        )

        val artifactsResp = runCatching {
            httpGetJson("$API_BASE/repos/$owner/$repo/actions/runs/$runId/artifacts", token)
        }.getOrNull()

        if (artifactsResp == null || artifactsResp.statusCode !in 200..299) {
            emit(
                BackendEvent.Failed(
                    failedStage = BuildStageId.DOWNLOADING_APK,
                    errorCode = BuildErrorCode.ARTIFACT_DOWNLOAD_FAILURE,
                    reason = "Failed to list workflow artifacts for Run #$runId (HTTP ${artifactsResp?.statusCode ?: 0}).",
                    remediation = "Inspect $runUrl and confirm APK upload steps completed."
                )
            )
            return@flow
        }

        val artifactsJson = JSONObject(artifactsResp.body).optJSONArray("artifacts") ?: JSONArray()
        val expectedArtifacts = mutableListOf<Pair<EmulatorAbi, String>>()
        if (request.targetAbis.contains(EmulatorAbi.ARM64_V8A)) {
            expectedArtifacts += EmulatorAbi.ARM64_V8A to "ps2-apk-builder-arm64"
        }
        if (request.targetAbis.contains(EmulatorAbi.ARMEABI_V7A)) {
            expectedArtifacts += EmulatorAbi.ARMEABI_V7A to "ps2-apk-builder-arm32"
        }

        val outputRoot = File(
            context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: context.filesDir,
            "ps2-apk-builder/${request.packageName.trim()}"
        ).apply { mkdirs() }

        val downloadedApks = mutableListOf<Pair<EmulatorAbi, File>>()

        for ((abi, artifactName) in expectedArtifacts) {
            var archiveUrl: String? = null
            for (i in 0 until artifactsJson.length()) {
                val art = artifactsJson.getJSONObject(i)
                if (art.optString("name") == artifactName && !art.optBoolean("expired", false)) {
                    archiveUrl = art.optString("archive_download_url", "")
                    break
                }
            }
            if (archiveUrl.isNullOrBlank()) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.DOWNLOADING_APK,
                        errorCode = BuildErrorCode.ARTIFACT_DOWNLOAD_FAILURE,
                        reason = "Artifact '$artifactName' was not found on Run #$runId.",
                        remediation = "Check workflow artifact logs at ${runUrl ?: "GitHub Actions"}."
                    )
                )
                return@flow
            }

            val destZip = File(outputRoot, "$artifactName.zip")
            val dlResult = runCatching {
                downloadArtifactZipSecure(archiveUrl, token, destZip)
            }
            if (dlResult.isFailure || !destZip.isFile || destZip.length() <= 0L) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.DOWNLOADING_APK,
                        errorCode = BuildErrorCode.ARTIFACT_DOWNLOAD_FAILURE,
                        reason = "Failed downloading '$artifactName': ${dlResult.exceptionOrNull()?.message ?: "empty response"}",
                        remediation = "Check network stability and token permissions (Actions read) then retry."
                    )
                )
                return@flow
            }

            val extractedApk = runCatching {
                extractFirstApkSafely(destZip, outputRoot, "ps2-${abi.abiName}.apk")
            }.getOrNull()
            destZip.delete()

            if (extractedApk == null || !extractedApk.isFile || extractedApk.length() <= 0L) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.DOWNLOADING_APK,
                        errorCode = BuildErrorCode.ARTIFACT_DOWNLOAD_FAILURE,
                        reason = "Downloaded artifact '$artifactName' did not contain a valid non-empty .apk file.",
                        remediation = "Verify workflow dist/ output in ${runUrl ?: "GitHub Actions"}."
                    )
                )
                return@flow
            }

            downloadedApks += abi to extractedApk
        }

        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.DOWNLOADING_APK,
                status = StepStatus.PASSED,
                detail = "Downloaded ${downloadedApks.size} signed APK file(s) to ${outputRoot.absolutePath}.",
                overallProgress = 0.93f,
                statusNote = "Verifying APK integrity and certificates..."
            )
        )

        // Stage 10: Local binary + PackageManager APK verification
        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.VERIFYING_APK,
                status = StepStatus.RUNNING,
                detail = "Inspecting ZIP entries, classes.dex, resources.arsc, libPlay.so ELF headers, alignment & signatures...",
                overallProgress = 0.96f,
                statusNote = "Verifying downloaded APK binary..."
            )
        )

        val verifiedAbis = mutableListOf<EmulatorAbi>()
        var totalSize = 0L
        var certFingerprintSha256: String? = null
        var allAligned = true

        for ((abi, apkFile) in downloadedApks) {
            val inspection = ApkArchiveVerifier.verify(apkFile, setOf(abi))
            if (!inspection.isValidSignedApk) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.VERIFYING_APK,
                        errorCode = BuildErrorCode.APK_VERIFICATION_FAILURE,
                        reason = inspection.failureReason ?: "Binary APK verification failed for ${apkFile.name}.",
                        remediation = "Inspect the downloaded artifact or re-run the workflow at ${runUrl ?: "GitHub Actions"}."
                    )
                )
                return@flow
            }

            val pmSha256 = verifyWithAndroidPackageManager(apkFile)
            if (pmSha256 == null) {
                emit(
                    BackendEvent.Failed(
                        failedStage = BuildStageId.VERIFYING_APK,
                        errorCode = BuildErrorCode.APK_VERIFICATION_FAILURE,
                        reason = "Android PackageManager could not parse or extract signing certificate from ${apkFile.name}.",
                        remediation = "Verify apksigner v1/v2/v3 output in workflow run ${runUrl ?: "GitHub Actions"}."
                    )
                )
                return@flow
            }
            if (certFingerprintSha256 == null) {
                certFingerprintSha256 = pmSha256
            }
            allAligned = allAligned && inspection.isZipAligned4Bytes
            totalSize += inspection.fileSizeBytes
            verifiedAbis += inspection.verifiedAbis
        }

        val primaryApk = downloadedApks.first().second
        val extraApks = downloadedApks.drop(1).map { it.second.absolutePath }

        emit(
            BackendEvent.StageUpdate(
                stage = BuildStageId.VERIFYING_APK,
                status = StepStatus.PASSED,
                detail = "Verified ${downloadedApks.size} APK(s), ${verifiedAbis.joinToString { it.abiName }}, SHA-256 ${certFingerprintSha256.orEmpty().take(16)}...",
                overallProgress = 0.99f
            )
        )

        emit(
            BackendEvent.Completed(
                VerifiedApkReport(
                    outputApkPath = primaryApk.absolutePath,
                    additionalApkPaths = extraApks,
                    apkSizeBytes = if (downloadedApks.size == 1) primaryApk.length() else totalSize,
                    verifiedAbis = verifiedAbis,
                    packageName = request.packageName.trim(),
                    isRemoteBuild = true,
                    remoteRunUrl = runUrl,
                    signatureVerified = true,
                    alignmentVerified = allAligned,
                    signingMode = request.signingMode,
                    certificateSha256 = certFingerprintSha256,
                    engineIntegrationSummary = "Compiled genuine Play! engine (libPlay.so) + Kotlin/Compose runtime via GitHub Actions Gradle/NDK runner.",
                    standaloneIsoLimitation = "The generated APK embeds the compiled Play! engine and game metadata; the full multi-GB PS2 ISO remains on device storage and is opened via SAF on launch rather than bundled inside the APK."
                )
            )
        )
    }.flowOn(Dispatchers.IO)

    private fun progressForStage(stage: BuildStageId): Float = when (stage) {
        BuildStageId.PREPARING_ISO -> 0.10f
        BuildStageId.PREPARING_BUILD_INPUTS -> 0.18f
        BuildStageId.COMPILING_RESOURCES -> 0.30f
        BuildStageId.COMPILING_DEX -> 0.44f
        BuildStageId.INTEGRATING_NATIVE_LIBRARIES -> 0.58f
        BuildStageId.ASSEMBLING_APK -> 0.70f
        BuildStageId.ALIGNING_APK -> 0.78f
        BuildStageId.SIGNING_APK -> 0.84f
        BuildStageId.DOWNLOADING_APK -> 0.91f
        BuildStageId.VERIFYING_APK -> 0.97f
    }

    private fun mapStepToStage(stepName: String): BuildStageId {
        val lower = stepName.lowercase()
        return when {
            "sign" in lower || "badging" in lower || "elf/jni" in lower -> BuildStageId.SIGNING_APK
            "align" in lower -> BuildStageId.ALIGNING_APK
            "assemble" in lower || "release apk" in lower -> BuildStageId.ASSEMBLING_APK
            "submodule" in lower || "play!" in lower || "ndk" in lower -> BuildStageId.INTEGRATING_NATIVE_LIBRARIES
            "kotlin" in lower || "unit test" in lower || "gradle" in lower -> BuildStageId.COMPILING_DEX
            else -> BuildStageId.COMPILING_RESOURCES
        }
    }

    private fun mapFailure(
        jobName: String?,
        stepName: String?,
        fallbackStage: BuildStageId,
        runUrl: String?
    ): Triple<BuildStageId, BuildErrorCode, String> {
        val step = (stepName ?: "").lowercase()
        val job = (jobName ?: "").lowercase()
        val urlHint = runUrl ?: "GitHub Actions logs"

        return when {
            "license" in step || "sdk" in step -> Triple(
                BuildStageId.COMPILING_RESOURCES,
                BuildErrorCode.MISSING_ANDROID_SDK,
                "Android SDK installation or license step failed in '$job'. Check $urlHint."
            )
            "aapt2" in step -> Triple(
                BuildStageId.COMPILING_RESOURCES,
                BuildErrorCode.MISSING_AAPT2,
                "AAPT2 resource compilation check failed. Check $urlHint."
            )
            "d8" in step || "kotlin" in step || "unit test" in step -> Triple(
                BuildStageId.COMPILING_DEX,
                BuildErrorCode.MISSING_D8,
                "Kotlin/DEX compilation or unit test step failed at '$stepName'. Check $urlHint."
            )
            "submodule" in step || "play!" in step || "elf" in step || "jni" in step -> Triple(
                BuildStageId.INTEGRATING_NATIVE_LIBRARIES,
                BuildErrorCode.MISSING_NATIVE_LIBRARIES,
                "Play! native C++/JNI build or ELF verification failed at '$stepName'. Check $urlHint."
            )
            "zipalign" in step -> Triple(
                BuildStageId.ALIGNING_APK,
                BuildErrorCode.MISSING_ZIPALIGN,
                "APK zipalign failed. Check $urlHint."
            )
            "sign" in step || "apksigner" in step -> Triple(
                BuildStageId.SIGNING_APK,
                BuildErrorCode.SIGNING_FAILURE,
                "apksigner or keystore step failed. Check $urlHint."
            )
            else -> Triple(
                fallbackStage,
                BuildErrorCode.GRADLE_EXECUTION_FAILURE,
                "Gradle execution failed during '$job' (${stepName ?: "build step"}). Inspect full logs at $urlHint."
            )
        }
    }

    @Suppress("DEPRECATION")
    private fun verifyWithAndroidPackageManager(apkFile: File): String? {
        return try {
            val pm = context.packageManager
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageManager.GET_SIGNING_CERTIFICATES
            } else {
                PackageManager.GET_SIGNATURES
            }
            val pkgInfo = pm.getPackageArchiveInfo(apkFile.absolutePath, flags) ?: return null
            val sigBytes: ByteArray? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                val signingInfo = pkgInfo.signingInfo
                val signers = if (signingInfo?.hasMultipleSigners() == true) {
                    signingInfo.apkContentsSigners
                } else {
                    signingInfo?.signingCertificateHistory
                }
                signers?.firstOrNull()?.toByteArray()
            } else {
                pkgInfo.signatures?.firstOrNull()?.toByteArray()
            }
            if (sigBytes == null || sigBytes.isEmpty()) return null
            val digest = MessageDigest.getInstance("SHA-256").digest(sigBytes)
            digest.joinToString(":") { "%02X".format(it) }
        } catch (_: Exception) {
            null
        }
    }

    private data class HttpResponse(val statusCode: Int, val body: String)

    private fun httpGetJson(urlString: String, token: String): HttpResponse {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            connectTimeout = CONNECT_TIMEOUT_MS
            readTimeout = READ_TIMEOUT_MS
            setRequestProperty("Accept", "application/vnd.github+json")
            setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("User-Agent", "PS2-APK-Builder-Android")
        }
        return try {
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else (conn.errorStream ?: conn.inputStream)
            val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            HttpResponse(code, body)
        } finally {
            conn.disconnect()
        }
    }

    private fun httpPostJson(urlString: String, token: String, payload: String): HttpResponse {
        val conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            connectTimeout = CONNECT_TIMEOUT_MS
            readTimeout = READ_TIMEOUT_MS
            setRequestProperty("Accept", "application/vnd.github+json")
            setRequestProperty("Content-Type", "application/json; charset=UTF-8")
            setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("User-Agent", "PS2-APK-Builder-Android")
        }
        return try {
            conn.outputStream.use { it.write(payload.toByteArray(Charsets.UTF_8)) }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else (conn.errorStream ?: conn.inputStream)
            val body = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            HttpResponse(code, body)
        } finally {
            conn.disconnect()
        }
    }

    /**
     * GitHub's artifact download endpoint responds with a 302 redirect to a presigned storage URL.
     * Strip `Authorization` on cross-origin redirects so cloud storage rejects aren't triggered and credentials don't leak.
     */
    private fun downloadArtifactZipSecure(initialUrl: String, token: String, destFile: File) {
        var currentUrl = URL(initialUrl)
        var hops = 0
        while (hops < 5) {
            val isGitHubApi = currentUrl.host.equals("api.github.com", ignoreCase = true)
            val conn = (currentUrl.openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"
                instanceFollowRedirects = false
                connectTimeout = CONNECT_TIMEOUT_MS
                readTimeout = DOWNLOAD_TIMEOUT_MS
                if (isGitHubApi) {
                    setRequestProperty("Authorization", "Bearer $token")
                    setRequestProperty("Accept", "application/vnd.github+json")
                    setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
                }
                setRequestProperty("User-Agent", "PS2-APK-Builder-Android")
            }
            try {
                val code = conn.responseCode
                if (code in listOf(301, 302, 303, 307, 308)) {
                    val location = conn.getHeaderField("Location")
                        ?: throw IllegalStateException("Redirect missing Location header.")
                    currentUrl = URL(currentUrl, location)
                    hops++
                    continue
                }
                if (code !in 200..299) {
                    throw IllegalStateException("HTTP $code downloading artifact ZIP.")
                }
                BufferedInputStream(conn.inputStream).use { input ->
                    FileOutputStream(destFile).use { output ->
                        input.copyTo(output, bufferSize = 32 * 1024)
                    }
                }
                return
            } finally {
                conn.disconnect()
            }
        }
        throw IllegalStateException("Too many HTTP redirects downloading artifact ZIP.")
    }

    /**
     * Extracts the first `.apk` entry from a downloaded artifact archive while enforcing
     * canonical Zip-Slip path containment.
     */
    private fun extractFirstApkSafely(zipFile: File, destDir: File, targetFileName: String): File? {
        val canonicalDir = destDir.canonicalFile
        val canonicalDirPrefix = canonicalDir.path + File.separator
        val outFile = File(canonicalDir, targetFileName).canonicalFile
        if (!outFile.path.startsWith(canonicalDirPrefix)) {
            throw SecurityException("Invalid target path for APK extraction.")
        }

        ZipInputStream(zipFile.inputStream().buffered()).use { zis ->
            while (true) {
                val entry = zis.nextEntry ?: break
                if (!entry.isDirectory && entry.name.endsWith(".apk", ignoreCase = true)) {
                    // Validate entry name wouldn't escape destDir if unpacked directly
                    val entryDest = File(canonicalDir, entry.name).canonicalFile
                    if (!entryDest.path.startsWith(canonicalDirPrefix)) {
                        throw SecurityException("Blocked Zip-Slip entry: ${entry.name}")
                    }
                    FileOutputStream(outFile).use { fos ->
                        zis.copyTo(fos, bufferSize = 32 * 1024)
                    }
                    zis.closeEntry()
                    return outFile
                }
                zis.closeEntry()
            }
        }
        return null
    }

    private fun sanitizeInput(raw: String, maxLen: Int): String =
        raw.replace(Regex("[\\r\\n\\u0000-\\u001F]"), " ").trim().take(maxLen)
}
