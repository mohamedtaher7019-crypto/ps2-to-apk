package com.ps2apkbuilder.app.runtime

import android.view.MotionEvent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInteropFilter
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ps2apkbuilder.emulator.ndk.PlayCoreLoader
import com.virtualapplications.play.InputManager
import com.virtualapplications.play.InputManagerConstants
import kotlin.math.hypot
import kotlin.math.roundToInt

/**
 * Android Jetpack Compose multi-touch PlayStation 2 controller overlay wired directly
 * to Play!'s `InputManager.setButtonState` and `InputManager.setAxisState` JNI methods.
 */
@Composable
fun PlayTouchControllerOverlay(
    modifier: Modifier = Modifier
) {
    val isNativeReady = remember { PlayCoreLoader.ensureLoaded() }

    fun sendButton(code: Int, pressed: Boolean) {
        if (isNativeReady) {
            InputManager.setButtonState(code, pressed)
        }
    }

    fun sendAxis(xCode: Int, yCode: Int, xVal: Float, yVal: Float) {
        if (isNativeReady) {
            InputManager.setAxisState(xCode, xVal.coerceIn(-1f, 1f))
            InputManager.setAxisState(yCode, yVal.coerceIn(-1f, 1f))
        }
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 18.dp, vertical = 16.dp)
    ) {
        // Top Shoulder Triggers (L1/L2, Select/Start, R1/R2)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                PadTouchButton("L2", 52.dp, 36.dp) { sendButton(InputManagerConstants.BUTTON_L2, it) }
                PadTouchButton("L1", 52.dp, 36.dp) { sendButton(InputManagerConstants.BUTTON_L1, it) }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                PadTouchButton("SEL", 54.dp, 30.dp) { sendButton(InputManagerConstants.BUTTON_SELECT, it) }
                PadTouchButton("START", 60.dp, 30.dp) { sendButton(InputManagerConstants.BUTTON_START, it) }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                PadTouchButton("R1", 52.dp, 36.dp) { sendButton(InputManagerConstants.BUTTON_R1, it) }
                PadTouchButton("R2", 52.dp, 36.dp) { sendButton(InputManagerConstants.BUTTON_R2, it) }
            }
        }

        // Left Cluster: D-Pad + Left Analog Stick
        Row(
            modifier = Modifier.align(Alignment.BottomStart),
            horizontalArrangement = Arrangement.spacedBy(18.dp),
            verticalAlignment = Alignment.Bottom
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                PadTouchButton("▲", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_UP, it) }
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    PadTouchButton("◀", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_LEFT, it) }
                    Box(modifier = Modifier.size(46.dp))
                    PadTouchButton("▶", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_RIGHT, it) }
                }
                PadTouchButton("▼", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_DOWN, it) }
            }

            AnalogTouchStick(
                label = "L3",
                onAxisChanged = { x, y ->
                    sendAxis(
                        InputManagerConstants.ANALOG_LEFT_X,
                        InputManagerConstants.ANALOG_LEFT_Y,
                        x,
                        y
                    )
                }
            )
        }

        // Right Cluster: Right Analog Stick + Face Buttons
        Row(
            modifier = Modifier.align(Alignment.BottomEnd),
            horizontalArrangement = Arrangement.spacedBy(18.dp),
            verticalAlignment = Alignment.Bottom
        ) {
            AnalogTouchStick(
                label = "R3",
                onAxisChanged = { x, y ->
                    sendAxis(
                        InputManagerConstants.ANALOG_RIGHT_X,
                        InputManagerConstants.ANALOG_RIGHT_Y,
                        x,
                        y
                    )
                }
            )

            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                PadTouchButton("△", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_TRIANGLE, it) }
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    PadTouchButton("□", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_SQUARE, it) }
                    Box(modifier = Modifier.size(46.dp))
                    PadTouchButton("○", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_CIRCLE, it) }
                }
                PadTouchButton("✕", 46.dp, 46.dp) { sendButton(InputManagerConstants.BUTTON_CROSS, it) }
            }
        }
    }
}

@OptIn(ExperimentalComposeUiApi::class)
@Composable
private fun PadTouchButton(
    label: String,
    width: androidx.compose.ui.unit.Dp,
    height: androidx.compose.ui.unit.Dp,
    onPressedChange: (Boolean) -> Unit
) {
    var pressed by remember { mutableStateOf(false) }

    Surface(
        modifier = Modifier
            .size(width, height)
            .pointerInteropFilter { event ->
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> {
                        if (!pressed) {
                            pressed = true
                            onPressedChange(true)
                        }
                        true
                    }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_POINTER_UP, MotionEvent.ACTION_CANCEL -> {
                        if (pressed) {
                            pressed = false
                            onPressedChange(false)
                        }
                        true
                    }
                    else -> true
                }
            },
        shape = RoundedCornerShape(12.dp),
        color = if (pressed) Color(0xCC2563EB) else Color(0x88111827),
        border = BorderStroke(1.dp, if (pressed) Color(0xFF60A5FA) else Color(0x88334155))
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text(
                text = label,
                color = Color.White,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold
            )
        }
    }
}

@OptIn(ExperimentalComposeUiApi::class)
@Composable
private fun AnalogTouchStick(
    label: String,
    onAxisChanged: (Float, Float) -> Unit
) {
    var sizePx by remember { mutableStateOf(0) }
    var thumbX by remember { mutableStateOf(0f) }
    var thumbY by remember { mutableStateOf(0f) }

    Box(
        modifier = Modifier
            .size(96.dp)
            .clip(CircleShape)
            .background(Color(0x66111827))
            .border(1.dp, Color(0x88334155), CircleShape)
            .onSizeChanged { sizePx = it.width }
            .pointerInteropFilter { event ->
                val radius = (sizePx / 2f).coerceAtLeast(1f)
                val maxTravel = radius * 0.6f
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> {
                        val dx = event.x - radius
                        val dy = event.y - radius
                        val dist = hypot(dx, dy)
                        val scale = if (dist > maxTravel && dist > 0f) maxTravel / dist else 1f
                        thumbX = dx * scale
                        thumbY = dy * scale
                        onAxisChanged(thumbX / maxTravel, thumbY / maxTravel)
                        true
                    }
                    MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                        thumbX = 0f
                        thumbY = 0f
                        onAxisChanged(0f, 0f)
                        true
                    }
                    else -> true
                }
            },
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .offset { IntOffset(thumbX.roundToInt(), thumbY.roundToInt()) }
                .size(40.dp)
                .clip(CircleShape)
                .background(Color(0xAA2563EB))
                .border(1.dp, Color(0xFF93C5FD), CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Text(text = label, color = Color.White, fontSize = 10.sp, fontWeight = FontWeight.Medium)
        }
    }
}
