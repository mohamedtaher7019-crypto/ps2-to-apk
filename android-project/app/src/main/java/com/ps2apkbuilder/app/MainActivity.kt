package com.ps2apkbuilder.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.lifecycle.viewmodel.compose.viewModel
import com.ps2apkbuilder.app.ui.screens.BuildPipelineScreen
import com.ps2apkbuilder.app.ui.screens.EngineArchitectureScreen
import com.ps2apkbuilder.app.ui.screens.ProjectConfigScreen
import com.ps2apkbuilder.app.ui.theme.Ps2ApkBuilderTheme
import com.ps2apkbuilder.app.ui.viewmodel.BuilderViewModel

enum class BuilderTab(val label: String) {
    CONFIGURE("Configure"),
    BUILD("Build"),
    ENGINE("Engine")
}

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            Ps2ApkBuilderTheme {
                val viewModel: BuilderViewModel = viewModel()
                val uiState by viewModel.uiState.collectAsState()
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
                    containerColor = Color(0xFF0B0F17),
                    topBar = {
                        TopAppBar(
                            title = { Text("PS2 APK Builder") },
                            colors = TopAppBarDefaults.topAppBarColors(
                                containerColor = Color(0xFF0B0F17),
                                titleContentColor = Color(0xFFF8FAFC)
                            )
                        )
                    },
                    bottomBar = {
                        NavigationBar(containerColor = Color(0xFF111827)) {
                            NavigationBarItem(
                                selected = activeTab == BuilderTab.CONFIGURE,
                                onClick = { activeTab = BuilderTab.CONFIGURE },
                                icon = { Icon(Icons.Outlined.Tune, contentDescription = null) },
                                label = { Text(BuilderTab.CONFIGURE.label) }
                            )
                            NavigationBarItem(
                                selected = activeTab == BuilderTab.BUILD,
                                onClick = { activeTab = BuilderTab.BUILD },
                                icon = { Icon(Icons.Outlined.Build, contentDescription = null) },
                                label = { Text(BuilderTab.BUILD.label) }
                            )
                            NavigationBarItem(
                                selected = activeTab == BuilderTab.ENGINE,
                                onClick = { activeTab = BuilderTab.ENGINE },
                                icon = { Icon(Icons.Outlined.Memory, contentDescription = null) },
                                label = { Text(BuilderTab.ENGINE.label) }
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
                            onRunBuildClick = viewModel::startBuild,
                            onResetBuildClick = viewModel::resetBuildStatus,
                            modifier = Modifier.padding(innerPadding)
                        )
                        BuilderTab.ENGINE -> EngineArchitectureScreen(
                            uiState = uiState,
                            onRefreshClick = viewModel::refreshEngineCapabilities,
                            modifier = Modifier.padding(innerPadding)
                        )
                    }
                }
            }
        }
    }
}
