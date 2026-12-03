package com.ps2apkbuilder.app

import android.graphics.Color as AndroidColor
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.lifecycle.viewmodel.compose.viewModel
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.i18n.appStringsFor
import com.ps2apkbuilder.app.settings.AppLanguage
import com.ps2apkbuilder.app.ui.screens.BuildPipelineScreen
import com.ps2apkbuilder.app.ui.screens.EngineArchitectureScreen
import com.ps2apkbuilder.app.ui.screens.ProjectConfigScreen
import com.ps2apkbuilder.app.ui.screens.SettingsScreen
import com.ps2apkbuilder.app.ui.theme.Ps2ApkBuilderTheme
import com.ps2apkbuilder.app.ui.theme.resolveDarkTheme
import com.ps2apkbuilder.app.ui.viewmodel.BuilderViewModel

enum class BuilderTab {
    CONFIGURE,
    BUILD,
    ENGINE,
    SETTINGS
}

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            val viewModel: BuilderViewModel = viewModel()
            val uiState by viewModel.uiState.collectAsState()
            val userSettings by viewModel.userSettings.collectAsState()

            val isDarkTheme = resolveDarkTheme(userSettings.themeMode)
            val strings = appStringsFor(userSettings.language)
            val layoutDirection = if (userSettings.language == AppLanguage.ARABIC) {
                LayoutDirection.Rtl
            } else {
                LayoutDirection.Ltr
            }

            DisposableEffect(isDarkTheme) {
                val barStyle = if (isDarkTheme) {
                    SystemBarStyle.dark(AndroidColor.TRANSPARENT)
                } else {
                    SystemBarStyle.light(AndroidColor.TRANSPARENT, AndroidColor.TRANSPARENT)
                }
                enableEdgeToEdge(
                    statusBarStyle = barStyle,
                    navigationBarStyle = barStyle
                )
                onDispose {}
            }

            Ps2ApkBuilderTheme(themeMode = userSettings.themeMode) {
                CompositionLocalProvider(
                    LocalAppStrings provides strings,
                    LocalLayoutDirection provides layoutDirection
                ) {
                    var activeTab by rememberSaveable { mutableStateOf(BuilderTab.CONFIGURE) }

                    val isoPickerLauncher = rememberLauncherForActivityResult(
                        contract = ActivityResultContracts.OpenDocument()
                    ) { uri ->
                        if (uri != null) {
                            viewModel.onIsoSelected(uri)
                        }
                    }

                    val iconPickerLauncher = rememberLauncherForActivityResult(
                        contract = ActivityResultContracts.GetContent()
                    ) { uri ->
                        if (uri != null) {
                            viewModel.onCustomIconSelected(uri)
                        }
                    }

                    Scaffold(
                        containerColor = MaterialTheme.colorScheme.background,
                        topBar = {
                            TopAppBar(
                                title = {
                                    Text(
                                        text = strings.appTitle,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                },
                                actions = {
                                    IconButton(onClick = { activeTab = BuilderTab.SETTINGS }) {
                                        Icon(
                                            imageVector = Icons.Outlined.Settings,
                                            contentDescription = strings.openSettingsDesc,
                                            tint = if (activeTab == BuilderTab.SETTINGS) {
                                                MaterialTheme.colorScheme.primary
                                            } else {
                                                MaterialTheme.colorScheme.onSurfaceVariant
                                            }
                                        )
                                    }
                                },
                                colors = TopAppBarDefaults.topAppBarColors(
                                    containerColor = MaterialTheme.colorScheme.background,
                                    titleContentColor = MaterialTheme.colorScheme.onBackground
                                )
                            )
                        },
                        bottomBar = {
                            NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                                NavigationBarItem(
                                    selected = activeTab == BuilderTab.CONFIGURE,
                                    onClick = { activeTab = BuilderTab.CONFIGURE },
                                    icon = { Icon(Icons.Outlined.Tune, contentDescription = null) },
                                    label = {
                                        Text(
                                            text = strings.tabConfigure,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                                NavigationBarItem(
                                    selected = activeTab == BuilderTab.BUILD,
                                    onClick = { activeTab = BuilderTab.BUILD },
                                    icon = { Icon(Icons.Outlined.Build, contentDescription = null) },
                                    label = {
                                        Text(
                                            text = strings.tabBuild,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                                NavigationBarItem(
                                    selected = activeTab == BuilderTab.ENGINE,
                                    onClick = { activeTab = BuilderTab.ENGINE },
                                    icon = { Icon(Icons.Outlined.Memory, contentDescription = null) },
                                    label = {
                                        Text(
                                            text = strings.tabEngine,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                                NavigationBarItem(
                                    selected = activeTab == BuilderTab.SETTINGS,
                                    onClick = { activeTab = BuilderTab.SETTINGS },
                                    icon = { Icon(Icons.Outlined.Settings, contentDescription = null) },
                                    label = {
                                        Text(
                                            text = strings.tabSettings,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )
                                    }
                                )
                            }
                        }
                    ) { innerPadding ->
                        when (activeTab) {
                            BuilderTab.CONFIGURE -> ProjectConfigScreen(
                                uiState = uiState,
                                onPickIsoClick = {
                                    // Android SAF MIME types for .iso files across OEM file managers
                                    isoPickerLauncher.launch(
                                        arrayOf(
                                            "application/x-iso9660-image",
                                            "application/octet-stream",
                                            "*/*"
                                        )
                                    )
                                },
                                onPickIconClick = {
                                    iconPickerLauncher.launch("image/*")
                                },
                                onClearIconClick = { viewModel.onCustomIconSelected(null) },
                                onGameNameChanged = viewModel::onGameNameChanged,
                                onPackageNameChanged = viewModel::onPackageNameChanged,
                                onAbiToggled = viewModel::onAbiToggled,
                                onNavigateToBuild = { activeTab = BuilderTab.BUILD },
                                modifier = Modifier.padding(innerPadding)
                            )
                            BuilderTab.BUILD -> BuildPipelineScreen(
                                uiState = uiState,
                                hasRemoteToken = userSettings.githubToken.isNotBlank(),
                                signingMode = userSettings.signingMode,
                                onRunBuildClick = viewModel::startBuild,
                                onResetBuildClick = viewModel::resetBuildStatus,
                                onOpenBackendSettings = { activeTab = BuilderTab.SETTINGS },
                                modifier = Modifier.padding(innerPadding)
                            )
                            BuilderTab.ENGINE -> EngineArchitectureScreen(
                                uiState = uiState,
                                onRefreshClick = viewModel::refreshEngineCapabilities,
                                modifier = Modifier.padding(innerPadding)
                            )
                            BuilderTab.SETTINGS -> SettingsScreen(
                                userSettings = userSettings,
                                uiState = uiState,
                                engineStatus = uiState.engineStatus,
                                compiledTargetAbi = viewModel.compiledTargetAbi,
                                onLanguageSelected = viewModel::setLanguage,
                                onThemeModeSelected = viewModel::setThemeMode,
                                onSaveRemoteBackend = viewModel::saveRemoteBackendSettings,
                                onClearGithubToken = viewModel::clearGithubToken,
                                onSigningModeSelected = viewModel::setSigningMode,
                                onTestConnection = viewModel::testRemoteBackendConnection,
                                modifier = Modifier.padding(innerPadding)
                            )
                        }
                    }
                }
            }
        }
    }
}
