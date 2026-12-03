package com.ps2apkbuilder.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.AbiVerificationState
import com.ps2apkbuilder.emulator.api.EngineStatus

@Composable
fun EngineArchitectureScreen(
    uiState: BuilderUiState,
    onRefreshClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val strings = LocalAppStrings.current

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = strings.engineHeadline,
            style = MaterialTheme.typography.headlineSmall
        )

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
                Text(
                    text = strings.nativeCoreStatusTitle,
                    style = MaterialTheme.typography.titleMedium
                )
                when (val status = uiState.engineStatus) {
                    null -> Text(strings.inspectingBridgeText, style = MaterialTheme.typography.bodyMedium)
                    is EngineStatus.Ready -> {
                        Text(
                            text = "${status.capabilities.engineName} (${status.capabilities.engineVersion})",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = String.format(strings.licenseHleTemplate, status.capabilities.licenseInfo.licenseName),
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(status.capabilities.notes, style = MaterialTheme.typography.bodyMedium)
                    }
                    is EngineStatus.MissingNativeCore -> {
                        Text(
                            text = status.reason,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.error
                        )
                        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                            Text(
                                text = "${strings.licenseRepoPrefix}: ${status.licenseInfo.licenseName} · ${status.licenseInfo.repositoryUrl}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            status.abiReports.forEach { report ->
                                val stateLabel = when (report.state) {
                                    AbiVerificationState.VERIFIED_NATIVE_BUILD -> strings.abiVerifiedLabel
                                    AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD -> strings.abiUnverifiedLabel
                                    AbiVerificationState.UNSUPPORTED -> strings.abiUnsupportedLabel
                                }
                                Text(
                                    text = "${report.abi.abiName}: $stateLabel — ${report.notes}",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontFamily = FontFamily.Monospace,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                    is EngineStatus.Error -> {
                        Text(status.message, color = MaterialTheme.colorScheme.error)
                    }
                }

                OutlinedButton(onClick = onRefreshClick) {
                    Text(strings.rescanLibBtn)
                }
            }
        }

        val moduleOrder = listOf(":app", ":emulator-api", ":emulator-ndk-bridge", ":apk-packager")
        moduleOrder.forEach { name ->
            val desc = strings.moduleDescriptions[name].orEmpty()
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                        Text(
                            text = name,
                            style = MaterialTheme.typography.titleMedium,
                            fontFamily = FontFamily.Monospace
                        )
                    }
                    Text(
                        text = desc,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
    }
}
