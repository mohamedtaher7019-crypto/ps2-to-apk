package com.ps2apkbuilder.app.ui.screens

import android.content.Intent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.CloudDone
import androidx.compose.material.icons.outlined.CloudQueue
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.HourglassEmpty
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.SportsEsports
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.runtime.PlayGameActivity
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.packager.ApkBuildOutcome
import com.ps2apkbuilder.packager.ApkSigningMode
import com.ps2apkbuilder.packager.StepStatus

@Composable
fun BuildPipelineScreen(
    uiState: BuilderUiState,
    hasRemoteToken: Boolean,
    signingMode: ApkSigningMode,
    onRunBuildClick: () -> Unit,
    onResetBuildClick: () -> Unit,
    onOpenBackendSettings: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val strings = LocalAppStrings.current
    val isPlayReady = uiState.engineStatus is EngineStatus.Ready
    val progressValue = when (val outcome = uiState.buildOutcome) {
        is ApkBuildOutcome.Idle -> 0f
        is ApkBuildOutcome.InProgress -> outcome.overallProgress
        is ApkBuildOutcome.Succeeded -> 1f
        is ApkBuildOutcome.Failed -> {
            val passedCount = uiState.buildStages.count { it.status == StepStatus.PASSED }
            passedCount.toFloat() / uiState.buildStages.size.coerceAtLeast(1)
        }
    }
    val progressPercent = (progressValue * 100f).toInt().coerceIn(0, 100)

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = strings.buildHeadline,
            style = MaterialTheme.typography.headlineSmall
        )

        // Remote Gradle Backend Status Banner
        Surface(
            shape = RoundedCornerShape(12.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(
                1.dp,
                if (hasRemoteToken) Color(0xFF1D4ED8) else MaterialTheme.colorScheme.outline
            )
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(
                    imageVector = if (hasRemoteToken) Icons.Outlined.CloudDone else Icons.Outlined.CloudQueue,
                    contentDescription = null,
                    tint = if (hasRemoteToken) Color(0xFF3B82F6) else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(20.dp)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (hasRemoteToken) strings.backendConnectedBadge else strings.backendMissingTokenBadge,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                }
                if (!hasRemoteToken) {
                    OutlinedButton(onClick = onOpenBackendSettings) {
                        Text(strings.openBackendSettingsBtn)
                    }
                }
            }
        }

        // Target Summary Card
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = uiState.gameName.ifBlank { strings.noGameTitle },
                        style = MaterialTheme.typography.titleMedium,
                        modifier = Modifier.weight(1f)
                    )
                    Text(
                        text = "$progressPercent%",
                        style = MaterialTheme.typography.labelLarge,
                        fontFamily = FontFamily.Monospace,
                        color = MaterialTheme.colorScheme.primary
                    )
                }

                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                    Text(
                        text = uiState.packageName,
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        fontFamily = FontFamily.Monospace
                    )
                    Text(
                        text = "${strings.abisPrefix}: ${uiState.targetAbis.joinToString(", ") { it.abiName }} · ${strings.signingModePrefix}: ${signingMode.workflowValue}",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                val activeNote = (uiState.buildOutcome as? ApkBuildOutcome.InProgress)?.statusNote
                if (!activeNote.isNullOrBlank()) {
                    Text(
                        text = activeNote,
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                }

                Spacer(modifier = Modifier.height(4.dp))
                LinearProgressIndicator(
                    progress = { progressValue },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                )
            }
        }

        uiState.buildStages.forEach { stage ->
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    when (stage.status) {
                        StepStatus.PENDING, StepStatus.BLOCKED -> Icon(
                            imageVector = Icons.Outlined.HourglassEmpty,
                            contentDescription = stage.status.name,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(20.dp)
                        )
                        StepStatus.RUNNING -> CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            strokeWidth = 2.dp
                        )
                        StepStatus.PASSED -> Icon(
                            imageVector = Icons.Outlined.CheckCircle,
                            contentDescription = strings.stagePassed,
                            tint = Color(0xFF22C55E),
                            modifier = Modifier.size(20.dp)
                        )
                        StepStatus.FAILED -> Icon(
                            imageVector = Icons.Outlined.ErrorOutline,
                            contentDescription = strings.stageFailed,
                            tint = MaterialTheme.colorScheme.error,
                            modifier = Modifier.size(20.dp)
                        )
                    }

                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = strings.stageTitle(stage.id, stage.title),
                            style = MaterialTheme.typography.titleMedium
                        )
                        Text(
                            text = stage.detailMessage ?: strings.stageDescription(stage.id, stage.description),
                            style = MaterialTheme.typography.bodyMedium,
                            color = if (stage.status == StepStatus.FAILED) {
                                MaterialTheme.colorScheme.error
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            }
                        )
                    }
                }
            }
        }

        if (uiState.buildOutcome is ApkBuildOutcome.Failed) {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.errorContainer,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.error)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = "${strings.buildHaltedPrefix} ${uiState.buildOutcome.failedStage.name}",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.error
                    )
                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                        Text(
                            text = "${strings.errorCodePrefix}: ${uiState.buildOutcome.errorCode.name}",
                            style = MaterialTheme.typography.labelMedium,
                            fontFamily = FontFamily.Monospace,
                            color = MaterialTheme.colorScheme.error
                        )
                    }
                    Text(
                        text = uiState.buildOutcome.reason,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onErrorContainer
                    )
                    Text(
                        text = "${strings.nextStepPrefix}: ${uiState.buildOutcome.remediation}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }

        if (uiState.buildOutcome is ApkBuildOutcome.Succeeded) {
            val report = uiState.buildOutcome.report
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = Color(0xFF0F2419),
                border = BorderStroke(1.dp, Color(0xFF22C55E))
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.VerifiedUser,
                            contentDescription = null,
                            tint = Color(0xFF22C55E),
                            modifier = Modifier.size(20.dp)
                        )
                        Text(
                            text = strings.apkVerifiedTitle,
                            style = MaterialTheme.typography.titleMedium,
                            color = Color(0xFF4ADE80)
                        )
                    }

                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                        Text(
                            text = "${strings.outputApkPathLabel}: ${report.outputApkPath}",
                            style = MaterialTheme.typography.labelMedium,
                            fontFamily = FontFamily.Monospace,
                            color = Color(0xFFE2E8F0)
                        )
                        if (report.additionalApkPaths.isNotEmpty()) {
                            report.additionalApkPaths.forEach { extra ->
                                Text(
                                    text = "+ $extra",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontFamily = FontFamily.Monospace,
                                    color = Color(0xFFCBD5E1)
                                )
                            }
                        }
                        Text(
                            text = "${strings.apkSizeLabel}: ${report.apkSizeBytes} ${strings.bytesUnit} (${String.format("%.2f MB", report.apkSizeBytes / (1024.0 * 1024.0))})",
                            style = MaterialTheme.typography.labelMedium,
                            fontFamily = FontFamily.Monospace,
                            color = Color(0xFFCBD5E1)
                        )
                        Text(
                            text = "${strings.verifiedAbisLabel}: ${report.verifiedAbis.joinToString { it.abiName }}",
                            style = MaterialTheme.typography.labelMedium,
                            fontFamily = FontFamily.Monospace,
                            color = Color(0xFFCBD5E1)
                        )
                        if (!report.certificateSha256.isNullOrBlank()) {
                            Text(
                                text = "${strings.certSha256Label}: ${report.certificateSha256}",
                                style = MaterialTheme.typography.labelMedium,
                                fontFamily = FontFamily.Monospace,
                                color = Color(0xFF94A3B8)
                            )
                        }
                        if (!report.remoteRunUrl.isNullOrBlank()) {
                            Text(
                                text = "${strings.remoteRunUrlLabel}: ${report.remoteRunUrl}",
                                style = MaterialTheme.typography.labelMedium,
                                fontFamily = FontFamily.Monospace,
                                color = Color(0xFF60A5FA)
                            )
                        }
                    }

                    Text(
                        text = "${strings.standaloneLimitationTitle}: ${report.standaloneIsoLimitation}",
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFFFDE68A)
                    )
                }
            }
        }

        val isBuilding = uiState.buildOutcome is ApkBuildOutcome.InProgress
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Button(
                onClick = onRunBuildClick,
                enabled = uiState.canStartBuild && !isBuilding,
                modifier = Modifier
                    .weight(1f)
                    .height(50.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Outlined.PlayArrow, contentDescription = null)
                Spacer(modifier = Modifier.width(6.dp))
                Text(if (isBuilding) strings.buildingBtn else strings.runBuildBtn)
            }

            OutlinedButton(
                onClick = onResetBuildClick,
                enabled = !isBuilding,
                modifier = Modifier.height(50.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(strings.resetBtn)
            }
        }

        // Launch button enabled ONLY when libPlay.so is genuinely compiled and loaded
        OutlinedButton(
            onClick = {
                val isoUri = uiState.selectedIsoUri?.toString() ?: return@OutlinedButton
                val intent = Intent(context, PlayGameActivity::class.java).apply {
                    putExtra(PlayGameActivity.EXTRA_ISO_URI, isoUri)
                    putExtra(PlayGameActivity.EXTRA_GAME_TITLE, uiState.gameName)
                }
                context.startActivity(intent)
            },
            enabled = uiState.canStartBuild && isPlayReady,
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp),
            shape = RoundedCornerShape(12.dp)
        ) {
            Icon(Icons.Outlined.SportsEsports, contentDescription = null)
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                if (isPlayReady) strings.launchIsoReadyBtn
                else strings.launchIsoMissingLibBtn
            )
        }
    }
}
