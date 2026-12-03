package com.ps2apkbuilder.app.ui.screens

import android.os.Build
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BrightnessAuto
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.DarkMode
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.ps2apkbuilder.app.BuildConfig
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.settings.AppLanguage
import com.ps2apkbuilder.app.settings.AppThemeMode
import com.ps2apkbuilder.app.settings.UserSettings
import com.ps2apkbuilder.emulator.api.EngineStatus

@Composable
fun SettingsScreen(
    userSettings: UserSettings,
    engineStatus: EngineStatus?,
    compiledTargetAbi: String,
    onLanguageSelected: (AppLanguage) -> Unit,
    onThemeModeSelected: (AppThemeMode) -> Unit,
    modifier: Modifier = Modifier
) {
    val strings = LocalAppStrings.current

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                text = strings.settingsHeadline,
                style = MaterialTheme.typography.headlineSmall,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = strings.settingsSubtitle,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }

        // 1. Language Selection
        SettingsSectionCard(
            icon = Icons.Outlined.Language,
            title = strings.languageSectionTitle,
            subtitle = strings.languageSectionDesc
        ) {
            SettingsOptionRow(
                title = strings.languageEnglish,
                subtitle = strings.languageEnglishDesc,
                selected = userSettings.language == AppLanguage.ENGLISH,
                onClick = { onLanguageSelected(AppLanguage.ENGLISH) }
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsOptionRow(
                title = strings.languageArabic,
                subtitle = strings.languageArabicDesc,
                selected = userSettings.language == AppLanguage.ARABIC,
                onClick = { onLanguageSelected(AppLanguage.ARABIC) }
            )
        }

        // 2. Appearance Selection
        SettingsSectionCard(
            icon = Icons.Outlined.Palette,
            title = strings.appearanceSectionTitle,
            subtitle = strings.appearanceSectionDesc
        ) {
            SettingsOptionRow(
                icon = Icons.Outlined.DarkMode,
                title = strings.themeDarkTitle,
                subtitle = strings.themeDarkDesc,
                selected = userSettings.themeMode == AppThemeMode.DARK,
                onClick = { onThemeModeSelected(AppThemeMode.DARK) }
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsOptionRow(
                icon = Icons.Outlined.LightMode,
                title = strings.themeLightTitle,
                subtitle = strings.themeLightDesc,
                selected = userSettings.themeMode == AppThemeMode.LIGHT,
                onClick = { onThemeModeSelected(AppThemeMode.LIGHT) }
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsOptionRow(
                icon = Icons.Outlined.BrightnessAuto,
                title = strings.themeSystemTitle,
                subtitle = strings.themeSystemDesc,
                selected = userSettings.themeMode == AppThemeMode.SYSTEM,
                onClick = { onThemeModeSelected(AppThemeMode.SYSTEM) }
            )
        }

        // 3. About
        SettingsSectionCard(
            icon = Icons.Outlined.Info,
            title = strings.aboutSectionTitle,
            subtitle = strings.aboutAppSummary
        ) {
            SettingsInfoRow(
                label = strings.versionLabel,
                value = "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})",
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.appIdLabel,
                value = BuildConfig.APPLICATION_ID,
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.engineCoreLabel,
                value = strings.engineCoreValue,
                monospace = false
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.licenseLabel,
                value = strings.licenseValue,
                monospace = false
            )
        }

        // 4. System Information
        SettingsSectionCard(
            icon = Icons.Outlined.Memory,
            title = strings.systemInfoSectionTitle,
            subtitle = null
        ) {
            SettingsInfoRow(
                label = strings.androidVersionLabel,
                value = "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})",
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.deviceModelLabel,
                value = "${Build.MANUFACTURER} ${Build.MODEL}",
                monospace = false
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.deviceAbisLabel,
                value = Build.SUPPORTED_ABIS.joinToString(", "),
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            SettingsInfoRow(
                label = strings.buildAbiLabel,
                value = compiledTargetAbi,
                monospace = true
            )
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            val libStateText = when (engineStatus) {
                is EngineStatus.Ready -> strings.nativeLibReadyValue
                is EngineStatus.MissingNativeCore -> strings.nativeLibMissingValue
                is EngineStatus.Error -> engineStatus.message
                null -> strings.nativeLibCheckingValue
            }
            val libStateColor = when (engineStatus) {
                is EngineStatus.Ready -> Color(0xFF22C55E)
                is EngineStatus.MissingNativeCore, is EngineStatus.Error -> MaterialTheme.colorScheme.error
                null -> MaterialTheme.colorScheme.onSurfaceVariant
            }
            SettingsInfoRow(
                label = strings.nativeLibStateLabel,
                value = libStateText,
                valueColor = libStateColor,
                monospace = false
            )
        }
    }
}

@Composable
private fun SettingsSectionCard(
    icon: ImageVector,
    title: String,
    subtitle: String?,
    content: @Composable () -> Unit
) {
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
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp)
                )
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurface
                    )
                    if (!subtitle.isNullOrBlank()) {
                        Text(
                            text = subtitle,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                content()
            }
        }
    }
}

@Composable
private fun SettingsOptionRow(
    title: String,
    subtitle: String,
    selected: Boolean,
    onClick: () -> Unit,
    icon: ImageVector? = null
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (icon != null) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(20.dp)
            )
            Spacer(modifier = Modifier.width(12.dp))
        }
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Text(
                text = subtitle,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        if (selected) {
            Icon(
                imageVector = Icons.Outlined.CheckCircle,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(20.dp)
            )
        } else {
            RadioButton(
                selected = false,
                onClick = onClick
            )
        }
    }
}

@Composable
private fun SettingsInfoRow(
    label: String,
    value: String,
    monospace: Boolean,
    valueColor: Color = MaterialTheme.colorScheme.onSurface
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        if (monospace) {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                Text(
                    text = value,
                    style = MaterialTheme.typography.bodyMedium,
                    fontFamily = FontFamily.Monospace,
                    color = valueColor
                )
            }
        } else {
            Text(
                text = value,
                style = MaterialTheme.typography.bodyMedium,
                color = valueColor
            )
        }
    }
}
