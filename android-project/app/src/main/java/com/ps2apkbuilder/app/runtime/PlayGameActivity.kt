package com.ps2apkbuilder.app.runtime

import android.os.Bundle
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.Surface
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.ps2apkbuilder.app.i18n.LocalAppStrings
import com.ps2apkbuilder.app.i18n.appStringsFor
import com.ps2apkbuilder.app.settings.AppLanguage
import com.ps2apkbuilder.app.settings.SettingsRepository
import com.ps2apkbuilder.app.settings.UserSettings
import com.ps2apkbuilder.app.ui.theme.Ps2ApkBuilderTheme
import com.ps2apkbuilder.emulator.ndk.NativePs2EngineAdapter
import com.ps2apkbuilder.emulator.ndk.PlayCoreLoader
import com.virtualapplications.play.InputManager
import com.virtualapplications.play.InputManagerConstants
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Standalone game launcher Activity for booting a selected PlayStation 2 ISO
 * via the official Play! emulator engine (`libPlay.so`) with touchscreen and
 * physical gamepad controller support.
 */
class PlayGameActivity : ComponentActivity() {

    companion object {
        const val EXTRA_ISO_URI = "extra_iso_uri"
        const val EXTRA_GAME_TITLE = "extra_game_title"
    }

    private lateinit var engineAdapter: NativePs2EngineAdapter
    private var surfaceCreated = false
    private var activeSurface: Surface? = null
    private var vmBooted = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        configureImmersiveGameplayWindow()

        engineAdapter = NativePs2EngineAdapter(applicationContext)
        val settingsRepo = SettingsRepository(applicationContext)
        val isoUri = intent.getStringExtra(EXTRA_ISO_URI).orEmpty()
        val rawGameTitle = intent.getStringExtra(EXTRA_GAME_TITLE)

        setContent {
            val userSettings by settingsRepo.settingsFlow.collectAsState(initial = UserSettings())
            val strings = appStringsFor(userSettings.language)
            val layoutDirection = if (userSettings.language == AppLanguage.ARABIC) {
                LayoutDirection.Rtl
            } else {
                LayoutDirection.Ltr
            }
            val gameTitle = rawGameTitle?.takeIf { it.isNotBlank() } ?: strings.defaultGameTitle

            Ps2ApkBuilderTheme(themeMode = userSettings.themeMode) {
                CompositionLocalProvider(
                    LocalAppStrings provides strings,
                    LocalLayoutDirection provides layoutDirection
                ) {
                    var bootError by remember { mutableStateOf<String?>(null) }

                    LaunchedEffect(isoUri) {
                        if (isoUri.isBlank()) {
                            bootError = strings.missingIsoUriError
                        } else {
                            val bootResult = withContext(Dispatchers.IO) {
                                engineAdapter.bootIsoUri(isoUri)
                            }
                            bootResult.onSuccess {
                                vmBooted = true
                                activeSurface?.let { surface ->
                                    engineAdapter.attachRenderSurface(surface)
                                    engineAdapter.resume()
                                }
                            }.onFailure { err ->
                                bootError = err.message ?: strings.bootIsoFailedError
                            }
                        }
                    }

                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(Color.Black)
                    ) {
                        if (bootError == null) {
                            AndroidView(
                                modifier = Modifier.fillMaxSize(),
                                factory = { ctx ->
                                    SurfaceView(ctx).apply {
                                        holder.addCallback(object : SurfaceHolder.Callback {
                                            override fun surfaceCreated(holder: SurfaceHolder) {
                                                surfaceCreated = true
                                                activeSurface = holder.surface
                                                if (vmBooted) {
                                                    engineAdapter.attachRenderSurface(holder.surface)
                                                    engineAdapter.resume()
                                                }
                                            }

                                            override fun surfaceChanged(
                                                holder: SurfaceHolder,
                                                format: Int,
                                                width: Int,
                                                height: Int
                                            ) {
                                                surfaceCreated = true
                                                activeSurface = holder.surface
                                                if (vmBooted) {
                                                    engineAdapter.attachRenderSurface(holder.surface)
                                                    engineAdapter.resume()
                                                }
                                            }

                                            override fun surfaceDestroyed(holder: SurfaceHolder) {
                                                surfaceCreated = false
                                                activeSurface = null
                                                if (vmBooted) {
                                                    engineAdapter.pause()
                                                }
                                            }
                                        })
                                    }
                                }
                            )

                            PlayTouchControllerOverlay(modifier = Modifier.fillMaxSize())
                        } else {
                            Column(
                                modifier = Modifier
                                    .align(Alignment.Center)
                                    .padding(24.dp),
                                verticalArrangement = Arrangement.spacedBy(12.dp),
                                horizontalAlignment = Alignment.CenterHorizontally
                            ) {
                                Text(
                                    text = gameTitle,
                                    color = Color.White,
                                    fontFamily = FontFamily.SansSerif
                                )
                                Text(
                                    text = bootError.orEmpty(),
                                    color = Color(0xFFF87171),
                                    fontFamily = FontFamily.Monospace
                                )
                                OutlinedButton(onClick = { finish() }) {
                                    Text(strings.backBtn)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private fun configureImmersiveGameplayWindow() {
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            configureImmersiveGameplayWindow()
        }
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (!PlayCoreLoader.ensureLoaded()) {
            return super.dispatchKeyEvent(event)
        }
        val action = event.action
        if (action == KeyEvent.ACTION_DOWN || action == KeyEvent.ACTION_UP) {
            val pressed = action == KeyEvent.ACTION_DOWN
            val buttonCode = when (event.keyCode) {
                KeyEvent.KEYCODE_DPAD_UP -> InputManagerConstants.BUTTON_UP
                KeyEvent.KEYCODE_DPAD_DOWN -> InputManagerConstants.BUTTON_DOWN
                KeyEvent.KEYCODE_DPAD_LEFT -> InputManagerConstants.BUTTON_LEFT
                KeyEvent.KEYCODE_DPAD_RIGHT -> InputManagerConstants.BUTTON_RIGHT
                KeyEvent.KEYCODE_BUTTON_A -> InputManagerConstants.BUTTON_CROSS
                KeyEvent.KEYCODE_BUTTON_B -> InputManagerConstants.BUTTON_CIRCLE
                KeyEvent.KEYCODE_BUTTON_X -> InputManagerConstants.BUTTON_SQUARE
                KeyEvent.KEYCODE_BUTTON_Y -> InputManagerConstants.BUTTON_TRIANGLE
                KeyEvent.KEYCODE_BUTTON_L1 -> InputManagerConstants.BUTTON_L1
                KeyEvent.KEYCODE_BUTTON_L2 -> InputManagerConstants.BUTTON_L2
                KeyEvent.KEYCODE_BUTTON_R1 -> InputManagerConstants.BUTTON_R1
                KeyEvent.KEYCODE_BUTTON_R2 -> InputManagerConstants.BUTTON_R2
                KeyEvent.KEYCODE_BUTTON_START -> InputManagerConstants.BUTTON_START
                KeyEvent.KEYCODE_BUTTON_SELECT -> InputManagerConstants.BUTTON_SELECT
                else -> null
            }
            if (buttonCode != null) {
                InputManager.setButtonState(buttonCode, pressed)
                return true
            }
        }
        return super.dispatchKeyEvent(event)
    }

    override fun dispatchGenericMotionEvent(event: MotionEvent): Boolean {
        if (PlayCoreLoader.ensureLoaded() && event.actionMasked == MotionEvent.ACTION_MOVE) {
            InputManager.setAxisState(
                InputManagerConstants.ANALOG_LEFT_X,
                event.getAxisValue(MotionEvent.AXIS_X)
            )
            InputManager.setAxisState(
                InputManagerConstants.ANALOG_LEFT_Y,
                event.getAxisValue(MotionEvent.AXIS_Y)
            )
            InputManager.setAxisState(
                InputManagerConstants.ANALOG_RIGHT_X,
                event.getAxisValue(MotionEvent.AXIS_Z)
            )
            InputManager.setAxisState(
                InputManagerConstants.ANALOG_RIGHT_Y,
                event.getAxisValue(MotionEvent.AXIS_RZ)
            )
        }
        return super.dispatchGenericMotionEvent(event)
    }

    override fun onResume() {
        super.onResume()
        if (surfaceCreated && vmBooted) {
            engineAdapter.resume()
        }
    }

    override fun onPause() {
        if (surfaceCreated && vmBooted) {
            engineAdapter.pause()
        }
        super.onPause()
    }
}
