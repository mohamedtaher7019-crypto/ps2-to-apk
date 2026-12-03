package com.ps2apkbuilder.app.ui.viewmodel

import android.app.Application
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import androidx.documentfile.provider.DocumentFile
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.viewModelScope
import com.ps2apkbuilder.app.i18n.appStringsFor
import com.ps2apkbuilder.app.settings.AppLanguage
import com.ps2apkbuilder.app.settings.AppThemeMode
import com.ps2apkbuilder.app.settings.SettingsRepository
import com.ps2apkbuilder.app.settings.UserSettings
import com.ps2apkbuilder.app.ui.model.BuilderUiState
import com.ps2apkbuilder.emulator.api.EmulatorAbi
import com.ps2apkbuilder.emulator.api.IsoHeaderInspector
import com.ps2apkbuilder.emulator.api.IsoMetadata
import com.ps2apkbuilder.emulator.api.Ps2EmulatorEngine
import com.ps2apkbuilder.emulator.ndk.NativePs2EngineAdapter
import com.ps2apkbuilder.packager.ApkBuildOutcome
import com.ps2apkbuilder.packager.ApkBuildPipeline
import com.ps2apkbuilder.packager.ApkBuildRequest
import com.ps2apkbuilder.packager.ManifestTemplateGenerator
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.FileInputStream
import java.io.FileNotFoundException
import java.io.IOException

class BuilderViewModel(
    application: Application,
    private val savedStateHandle: SavedStateHandle
) : AndroidViewModel(application) {

    companion object {
        private const val KEY_ISO_URI = "preserved_iso_uri"
    }

    private val settingsRepository = SettingsRepository(application)
    val userSettings: StateFlow<UserSettings> = settingsRepository.settingsFlow
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.Eagerly,
            initialValue = UserSettings()
        )

    private val nativeAdapter = NativePs2EngineAdapter(application)
    private val emulatorEngine: Ps2EmulatorEngine = nativeAdapter
    val compiledTargetAbi: String = nativeAdapter.compiledAbiName()

    private val buildPipeline = ApkBuildPipeline(
        emulatorEngine = emulatorEngine,
        verifyIsoReadable = { uri -> inspectIsoUri(uri) }
    )

    private val _uiState = MutableStateFlow(
        BuilderUiState(
            targetAbis = setOf(nativeAdapter.activeAbi()),
            buildStages = buildPipeline.initialStages()
        )
    )
    val uiState: StateFlow<BuilderUiState> = _uiState.asStateFlow()

    init {
        refreshEngineCapabilities()
        restorePreservedIsoReference()
    }

    fun setLanguage(language: AppLanguage) {
        viewModelScope.launch {
            settingsRepository.setLanguage(language)
            _uiState.update { current ->
                current.copy(
                    packageNameError = if (current.packageNameError != null || current.packageName != "com.ps2game.") {
                        validatePackage(current.packageName, language)
                    } else {
                        null
                    }
                )
            }
        }
    }

    fun setThemeMode(mode: AppThemeMode) {
        viewModelScope.launch {
            settingsRepository.setThemeMode(mode)
        }
    }

    private fun restorePreservedIsoReference() {
        val savedUriString = savedStateHandle.get<String>(KEY_ISO_URI) ?: return
        val restoredUri = runCatching { Uri.parse(savedUriString) }.getOrNull() ?: return
        onIsoSelected(restoredUri)
    }

    fun refreshEngineCapabilities() {
        viewModelScope.launch {
            val status = withContext(Dispatchers.IO) {
                emulatorEngine.inspectCapabilities()
            }
            _uiState.update { it.copy(engineStatus = status) }
        }
    }

    fun onIsoSelected(uri: Uri) {
        _uiState.update {
            it.copy(
                isInspectingIso = true,
                isoError = null,
                buildStages = buildPipeline.initialStages(),
                buildOutcome = ApkBuildOutcome.Idle
            )
        }

        viewModelScope.launch {
            val context = getApplication<Application>()
            val strings = appStringsFor(userSettings.value.language)
            val hasPersistableGrant = try {
                context.contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
                true
            } catch (_: SecurityException) {
                context.contentResolver.persistedUriPermissions.any {
                    it.uri == uri && it.isReadPermission
                }
            }

            val inspectionResult = inspectIsoUri(uri)
            inspectionResult.onSuccess { metadata ->
                savedStateHandle[KEY_ISO_URI] = uri.toString()

                val suggestedTitle = (metadata.volumeIdentifier
                    ?: metadata.displayName.substringBeforeLast("."))
                    .replace('_', ' ')
                    .trim()
                val slug = suggestedTitle
                    .lowercase()
                    .replace(Regex("[^a-z0-9]+"), "")
                    .ifEmpty { "ps2title" }

                val validationError = when {
                    !metadata.displayName.endsWith(".iso", ignoreCase = true) ->
                        String.format(strings.invalidExtensionError, metadata.displayName)
                    !metadata.hasIso9660Signature -> metadata.validationDetail
                    !metadata.isPlayStation2Disc -> metadata.validationDetail
                    else -> null
                }

                _uiState.update { current ->
                    val nextGameName = current.gameName.ifBlank { suggestedTitle }
                    val nextPackage = if (current.packageName == "com.ps2game.") {
                        "com.ps2game.$slug"
                    } else {
                        current.packageName
                    }
                    current.copy(
                        selectedIsoUri = uri,
                        selectedIsoMetadata = metadata,
                        hasPersistableIsoPermission = hasPersistableGrant,
                        isInspectingIso = false,
                        isoError = validationError,
                        gameName = nextGameName,
                        packageName = nextPackage,
                        packageNameError = validatePackage(nextPackage, userSettings.value.language)
                    )
                }
            }.onFailure { throwable ->
                val errorMessage = when (throwable) {
                    is SecurityException -> strings.isoPermissionDeniedError
                    is FileNotFoundException -> strings.isoNotFoundError
                    is IOException ->
                        "${strings.isoIoErrorPrefix}: ${throwable.message ?: "unreadable stream"}."
                    else ->
                        throwable.message ?: strings.isoInspectFailedError
                }
                _uiState.update {
                    it.copy(
                        selectedIsoUri = null,
                        selectedIsoMetadata = null,
                        hasPersistableIsoPermission = false,
                        isInspectingIso = false,
                        isoError = errorMessage
                    )
                }
            }
        }
    }

    private suspend fun inspectIsoUri(uri: Uri): Result<IsoMetadata> = withContext(Dispatchers.IO) {
        runCatching {
            val context = getApplication<Application>()
            val resolver = context.contentResolver

            var displayName: String? = null
            var exactSize = -1L

            resolver.query(
                uri,
                arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE),
                null,
                null,
                null
            )?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                    if (nameIdx >= 0 && !cursor.isNull(nameIdx)) {
                        displayName = cursor.getString(nameIdx)
                    }
                    if (sizeIdx >= 0 && !cursor.isNull(sizeIdx)) {
                        exactSize = cursor.getLong(sizeIdx)
                    }
                }
            }

            val doc = DocumentFile.fromSingleUri(context, uri)
            val resolvedName = displayName ?: doc?.name ?: uri.lastPathSegment ?: "unknown.iso"
            val resolvedPath = resolveDisplayPath(uri, resolvedName)

            // Prefer seekable ParcelFileDescriptor so >1GB / >8.5GB ISOs inspect in O(1) memory
            val pfd = try {
                resolver.openFileDescriptor(uri, "r")
            } catch (_: FileNotFoundException) {
                null
            }

            if (pfd != null) {
                pfd.use { descriptor ->
                    val statSize = descriptor.statSize
                    val finalSize = when {
                        exactSize > 0L -> exactSize
                        statSize > 0L -> statSize
                        else -> doc?.length() ?: 0L
                    }
                    FileInputStream(descriptor.fileDescriptor).use { fis ->
                        return@runCatching IsoHeaderInspector.inspectChannel(
                            channel = fis.channel,
                            displayName = resolvedName,
                            filePath = resolvedPath,
                            sizeBytes = finalSize
                        )
                    }
                }
            } else {
                val finalSize = if (exactSize > 0L) exactSize else (doc?.length() ?: 0L)
                resolver.openInputStream(uri)?.use { stream ->
                    return@runCatching IsoHeaderInspector.inspectStream(
                        inputStream = stream,
                        displayName = resolvedName,
                        filePath = resolvedPath,
                        sizeBytes = finalSize
                    )
                } ?: throw FileNotFoundException("Unable to open readable stream for $uri")
            }
        }
    }

    private fun resolveDisplayPath(uri: Uri, fallbackName: String): String {
        if (uri.scheme == "file") {
            return uri.path ?: fallbackName
        }
        return try {
            if (DocumentsContract.isDocumentUri(getApplication(), uri)) {
                val docId = DocumentsContract.getDocumentId(uri)
                when {
                    docId.startsWith("primary:") ->
                        "/storage/emulated/0/${docId.removePrefix("primary:")}"
                    docId.startsWith("raw:") ->
                        docId.removePrefix("raw:")
                    else -> uri.toString()
                }
            } else {
                uri.toString()
            }
        } catch (_: Exception) {
            uri.toString()
        }
    }

    fun onGameNameChanged(value: String) {
        _uiState.update { it.copy(gameName = value) }
    }

    fun onPackageNameChanged(value: String) {
        _uiState.update {
            it.copy(
                packageName = value,
                packageNameError = validatePackage(value, userSettings.value.language)
            )
        }
    }

    fun onCustomIconSelected(uri: Uri?) {
        _uiState.update { it.copy(customIconUri = uri) }
    }

    fun onAbiToggled(abi: EmulatorAbi) {
        _uiState.update { current ->
            val updated = current.targetAbis.toMutableSet()
            if (updated.contains(abi)) {
                updated.remove(abi)
            } else {
                updated.add(abi)
            }
            current.copy(targetAbis = updated)
        }
    }

    fun startBuild() {
        val state = _uiState.value
        val isoUri = state.selectedIsoUri ?: return
        val metadata = state.selectedIsoMetadata ?: return

        val request = ApkBuildRequest(
            isoUri = isoUri,
            isoMetadata = metadata,
            gameName = state.gameName,
            packageName = state.packageName,
            customIconUri = state.customIconUri,
            targetAbis = state.targetAbis
        )

        viewModelScope.launch {
            buildPipeline.execute(request).collect { snapshot ->
                _uiState.update {
                    it.copy(
                        buildStages = snapshot.stages,
                        buildOutcome = snapshot.outcome
                    )
                }
            }
        }
    }

    fun resetBuildStatus() {
        _uiState.update {
            it.copy(
                buildStages = buildPipeline.initialStages(),
                buildOutcome = ApkBuildOutcome.Idle
            )
        }
    }

    private fun validatePackage(pkg: String, language: AppLanguage): String? {
        val strings = appStringsFor(language)
        if (pkg.isBlank()) return strings.packageRequiredError
        return if (ManifestTemplateGenerator.isValidPackageName(pkg)) {
            null
        } else {
            strings.packageSyntaxError
        }
    }
}
