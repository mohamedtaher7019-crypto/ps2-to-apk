package com.ps2apkbuilder.app.settings

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.ps2apkbuilder.packager.ApkSigningMode
import com.ps2apkbuilder.packager.RemoteBuildConfig
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import java.io.IOException

val Context.settingsDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "ps2_apk_builder_settings"
)

enum class AppLanguage(val code: String) {
    ENGLISH("en"),
    ARABIC("ar");

    companion object {
        fun fromCode(code: String?): AppLanguage =
            entries.firstOrNull { it.code == code } ?: ENGLISH
    }
}

enum class AppThemeMode(val storageKey: String) {
    DARK("dark"),
    LIGHT("light"),
    SYSTEM("system");

    companion object {
        fun fromKey(key: String?): AppThemeMode =
            entries.firstOrNull { it.storageKey == key } ?: DARK
    }
}

data class UserSettings(
    val language: AppLanguage = AppLanguage.ENGLISH,
    val themeMode: AppThemeMode = AppThemeMode.DARK,
    val remoteOwner: String = RemoteBuildConfig.DEFAULT_OWNER,
    val remoteRepo: String = RemoteBuildConfig.DEFAULT_REPO,
    val remoteBranch: String = RemoteBuildConfig.DEFAULT_BRANCH,
    val githubToken: String = "",
    val signingMode: ApkSigningMode = ApkSigningMode.EPHEMERAL_RELEASE
) {
    fun toRemoteBuildConfig(): RemoteBuildConfig = RemoteBuildConfig(
        owner = remoteOwner.trim().ifEmpty { RemoteBuildConfig.DEFAULT_OWNER },
        repo = remoteRepo.trim().ifEmpty { RemoteBuildConfig.DEFAULT_REPO },
        branch = remoteBranch.trim().ifEmpty { RemoteBuildConfig.DEFAULT_BRANCH },
        workflowFile = RemoteBuildConfig.DEFAULT_WORKFLOW,
        githubToken = githubToken.trim()
    )
}

class SettingsRepository(private val context: Context) {

    private object Keys {
        val LANGUAGE = stringPreferencesKey("app_language")
        val THEME_MODE = stringPreferencesKey("app_theme_mode")
        val REMOTE_OWNER = stringPreferencesKey("remote_owner")
        val REMOTE_REPO = stringPreferencesKey("remote_repo")
        val REMOTE_BRANCH = stringPreferencesKey("remote_branch")
        val GITHUB_TOKEN = stringPreferencesKey("remote_github_token")
        val SIGNING_MODE = stringPreferencesKey("apk_signing_mode")
    }

    val settingsFlow: Flow<UserSettings> = context.settingsDataStore.data
        .catch { exception ->
            if (exception is IOException) {
                emit(androidx.datastore.preferences.core.emptyPreferences())
            } else {
                throw exception
            }
        }
        .map { prefs ->
            UserSettings(
                language = AppLanguage.fromCode(prefs[Keys.LANGUAGE]),
                themeMode = AppThemeMode.fromKey(prefs[Keys.THEME_MODE]),
                remoteOwner = prefs[Keys.REMOTE_OWNER]?.ifBlank { null } ?: RemoteBuildConfig.DEFAULT_OWNER,
                remoteRepo = prefs[Keys.REMOTE_REPO]?.ifBlank { null } ?: RemoteBuildConfig.DEFAULT_REPO,
                remoteBranch = prefs[Keys.REMOTE_BRANCH]?.ifBlank { null } ?: RemoteBuildConfig.DEFAULT_BRANCH,
                githubToken = prefs[Keys.GITHUB_TOKEN] ?: "",
                signingMode = ApkSigningMode.fromWorkflowValue(prefs[Keys.SIGNING_MODE])
            )
        }

    suspend fun setLanguage(language: AppLanguage) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.LANGUAGE] = language.code
        }
    }

    suspend fun setThemeMode(mode: AppThemeMode) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.THEME_MODE] = mode.storageKey
        }
    }

    suspend fun setRemoteRepository(owner: String, repo: String, branch: String) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.REMOTE_OWNER] = owner.trim()
            prefs[Keys.REMOTE_REPO] = repo.trim()
            prefs[Keys.REMOTE_BRANCH] = branch.trim()
        }
    }

    suspend fun setGithubToken(token: String) {
        context.settingsDataStore.edit { prefs ->
            val trimmed = token.trim()
            if (trimmed.isEmpty()) {
                prefs.remove(Keys.GITHUB_TOKEN)
            } else {
                prefs[Keys.GITHUB_TOKEN] = trimmed
            }
        }
    }

    suspend fun setSigningMode(mode: ApkSigningMode) {
        context.settingsDataStore.edit { prefs ->
            prefs[Keys.SIGNING_MODE] = mode.workflowValue
        }
    }
}
