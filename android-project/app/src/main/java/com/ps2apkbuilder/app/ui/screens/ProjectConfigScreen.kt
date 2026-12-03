package com.ps2apkbuilder.app.ui.screens

import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.material.icons.outlined.Album
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import java.text.NumberFormat
import java.util.Locale

@Composable
fun ProjectConfigScreen(
    uiState: BuilderUiState,
    onPickIsoClick: () -> Unit,
    onPickIconClick: () -> Unit,
    onClearIconClick: () -> Unit,
    onGameNameChanged: (String) -> Unit,
    onPackageNameChanged: (String) -> Unit,
    onAbiToggled: (EmulatorAbi) -> Unit,
    onNavigateToBuild: () -> Unit,
    modifier: Modifier = Modifier
) {
    val strings = LocalAppStrings.current

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
        Text(
            text = strings.configHeadline,
            style = MaterialTheme.typography.headlineSmall,
            color = MaterialTheme.colorScheme.onBackground
        )

        // 1. ISO File Picker & Metadata
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = strings.isoSourceTitle,
                    style = MaterialTheme.typography.titleMedium
                )
                Text(
                    text = strings.isoSourceSubtitle,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )

                val metadata = uiState.selectedIsoMetadata
                if (metadata != null) {
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                            Text(
                                text = metadata.displayName,
                                style = MaterialTheme.typography.titleMedium,
                                fontFamily = FontFamily.Monospace
                            )
                            Text(
                                text = "${formatFileSize(metadata.sizeBytes)} · ${NumberFormat.getNumberInstance(Locale.US).format(metadata.sizeBytes)} ${strings.bytesUnit}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                text = "${strings.pathPrefix}: ${metadata.filePath}",
                                style = MaterialTheme.typography.labelMedium,
                                fontFamily = FontFamily.Monospace,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        Text(
                            text = metadata.validationDetail,
                            style = MaterialTheme.typography.labelMedium,
                            color = if (metadata.hasIso9660Signature && metadata.isPlayStation2Disc) {
                                MaterialTheme.colorScheme.primary
                            } else {
                                MaterialTheme.colorScheme.error
                            }
                        )
                    }
                }

                uiState.isoError?.let { errorMsg ->
                    Text(
                        text = errorMsg,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.error
                    )
                }

                OutlinedButton(
                    onClick = onPickIsoClick,
                    enabled = !uiState.isInspectingIso,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Outlined.Album, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = when {
                            uiState.isInspectingIso -> strings.inspectingIsoBtn
                            uiState.selectedIsoMetadata == null -> strings.selectIsoBtn
                            else -> strings.changeIsoBtn
                        }
                    )
                }
            }
        }

        // 2. Game Name, Package Name & Custom App Icon
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text(
                    text = strings.appIdentityTitle,
                    style = MaterialTheme.typography.titleMedium
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(72.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(MaterialTheme.colorScheme.surfaceVariant)
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(16.dp))
                            .clickable(onClick = onPickIconClick),
                        contentAlignment = Alignment.Center
                    ) {
                        val iconUri: Uri? = uiState.customIconUri
                        if (iconUri != null) {
                            AsyncImage(
                                model = iconUri,
                                contentDescription = strings.customIconDesc,
                                modifier = Modifier.fillMaxSize(),
                                contentScale = ContentScale.Crop
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Outlined.Image,
                                contentDescription = strings.customIconDesc,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(28.dp)
                            )
                        }
                    }

                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Text(
                            text = strings.launcherIconTitle,
                            style = MaterialTheme.typography.titleMedium
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = onPickIconClick) {
                                Text(if (uiState.customIconUri == null) strings.chooseIconBtn else strings.replaceIconBtn)
                            }
                            if (uiState.customIconUri != null) {
                                OutlinedButton(onClick = onClearIconClick) {
                                    Text(strings.clearBtn)
                                }
                            }
                        }
                    }
                }

                OutlinedTextField(
                    value = uiState.gameName,
                    onValueChange = onGameNameChanged,
                    label = { Text(strings.gameNameLabel) },
                    placeholder = { Text(strings.gameNamePlaceholder) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                    OutlinedTextField(
                        value = uiState.packageName,
                        onValueChange = onPackageNameChanged,
                        label = { Text(strings.packageNameLabel) },
                        placeholder = { Text(strings.packageNamePlaceholder) },
                        isError = uiState.packageNameError != null,
                        supportingText = {
                            uiState.packageNameError?.let { Text(it) }
                        },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        // 3. Target NDK ABIs (ARM64 & ARM32)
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
                    text = strings.targetAbisTitle,
                    style = MaterialTheme.typography.titleMedium
                )
                EmulatorAbi.entries.forEach { abi ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onAbiToggled(abi) }
                            .padding(vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Checkbox(
                            checked = uiState.targetAbis.contains(abi),
                            onCheckedChange = { onAbiToggled(abi) }
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Column {
                            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                                Text(text = abi.displayName, style = MaterialTheme.typography.bodyMedium)
                            }
                            Text(
                                text = String.format(Locale.US, strings.abiBitnessTemplate, abi.bitness),
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }

        Button(
            onClick = onNavigateToBuild,
            enabled = uiState.canStartBuild,
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp),
            shape = RoundedCornerShape(12.dp)
        ) {
            Icon(Icons.Outlined.Build, contentDescription = null)
            Spacer(modifier = Modifier.width(8.dp))
            Text(strings.continueToBuildBtn)
        }
    }
}

private fun formatFileSize(bytes: Long): String {
    if (bytes < 1024L) return "$bytes B"
    val kb = bytes / 1024.0
    if (kb < 1024.0) return String.format(Locale.US, "%.2f KB", kb)
    val mb = kb / 1024.0
    if (mb < 1024.0) return String.format(Locale.US, "%.2f MB", mb)
    val gb = mb / 1024.0
    return String.format(Locale.US, "%.2f GB", gb)
}
