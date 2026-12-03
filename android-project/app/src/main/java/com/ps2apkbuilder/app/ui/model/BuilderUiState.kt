package com.ps2apkbuilder.app.ui.model

import android.net.Uri
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.EngineStatus
import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.packager.ApkBuildOutcome
import com.ps2apkbuilder.packager.BuildStageProgress

data class BuilderUiState(
    val selectedIsoUri: Uri? = null,
    val selectedIsoMetadata: IsoMetadata? = null,
    val hasPersistableIsoPermission: Boolean = false,
    val isInspectingIso: Boolean = false,
    val isoError: String? = null,
    val gameName: String = "",
    val packageName: String = "com.ps2game.",
    val packageNameError: String? = null,
    val customIconUri: Uri? = null,
    val targetAbis: Set<EmulatorAbi> = setOf(EmulatorAbi.ARM64_V8A, EmulatorAbi.ARMEABI_V7A),
    val engineStatus: EngineStatus? = null,
    val buildStages: List<BuildStageProgress> = emptyList(),
    val buildOutcome: ApkBuildOutcome = ApkBuildOutcome.Idle,
    val isTestingBackend: Boolean = false,
    val backendConnectionMessage: String? = null,
    val backendConnectionIsError: Boolean = false
) {
    val canStartBuild: Boolean
        get() = selectedIsoUri != null &&
            selectedIsoMetadata != null &&
            selectedIsoMetadata.hasIso9660Signature &&
            selectedIsoMetadata.isPlayStation2Disc &&
            isoError == null &&
            gameName.isNotBlank() &&
            packageNameError == null &&
            targetAbis.isNotEmpty()
}
