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
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.AbiVerificationState
import com.ps2apkbuilder.emulator.api.EngineStatus

@Composable
fun EngineArchitectureScreen(
    uiState: BuilderUiState,
    onRefreshClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = "Play! Engine & NDK Bridge",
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
                    text = "Play! Native Core Status (libPlay.so)",
                    style = MaterialTheme.typography.titleMedium
                )
                when (val status = uiState.engineStatus) {
                    null -> Text("Inspecting native JNI bridge...", style = MaterialTheme.typography.bodyMedium)
                    is EngineStatus.Ready -> {
                        Text(
                            text = "${status.capabilities.engineName} (${status.capabilities.engineVersion})",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.primary
                        )
                        Text(
                            text = "${status.capabilities.licenseInfo.licenseName} · HLE BIOS built-in",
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
                        Text(
                            text = "License: ${status.licenseInfo.licenseName} · ${status.licenseInfo.repositoryUrl}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        status.abiReports.forEach { report ->
                            val stateLabel = when (report.state) {
                                AbiVerificationState.VERIFIED_NATIVE_BUILD -> "VERIFIED"
                                AbiVerificationState.UNVERIFIED_REQUIRES_LOCAL_NDK_BUILD -> "UNVERIFIED (NDK build required)"
                                AbiVerificationState.UNSUPPORTED -> "UNSUPPORTED"
                            }
                            Text(
                                text = "${report.abi.abiName}: $stateLabel — ${report.notes}",
                                style = MaterialTheme.typography.labelMedium,
                                fontFamily = FontFamily.Monospace,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                    is EngineStatus.Error -> {
                        Text(status.message, color = MaterialTheme.colorScheme.error)
                    }
                }

                OutlinedButton(onClick = onRefreshClick) {
                    Text("Re-scan libPlay.so")
                }
            }
        }

        val modules = listOf(
            ":app" to "Jetpack Compose UI, SAF ISO/Icon pickers, PlayGameActivity, and PlayTouchControllerOverlay.",
            ":emulator-api" to "Pure Kotlin Ps2EmulatorEngine contract, ABI verification reports, and ISO-9660/SYSTEM.CNF inspector.",
            ":emulator-ndk-bridge" to "Official Play! JNI classes (Bootable, NativeInterop, InputManager, InputManagerConstants, BootablesInterop, SettingsManager, StatsManager), GameConfig.xml asset, and official root CMakeLists.txt building libPlay.so.",
            ":apk-packager" to "Wrapper AndroidManifest.xml generator and honest multi-stage APK verification pipeline."
        )

        modules.forEach { (name, desc) ->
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
                    Text(
                        text = name,
                        style = MaterialTheme.typography.titleMedium,
                        fontFamily = FontFamily.Monospace
                    )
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
