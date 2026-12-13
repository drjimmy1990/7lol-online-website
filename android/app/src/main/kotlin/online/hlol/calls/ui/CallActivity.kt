package online.hlol.calls.ui

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import online.hlol.calls.call.Caller
import online.hlol.calls.call.CallState
import online.hlol.calls.call.Input
import online.hlol.calls.call.RingService

/**
 * What the full-screen intent opens on a locked phone (Android shows no call screen of its own for
 * this app), and where the notification's Answer lands so the app is in front when the mic starts.
 */
class CallActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        showOverLockScreen()
        handle(intent)
        setContent {
            CallsTheme {
                Surface(color = MaterialTheme.colorScheme.background) {
                    val state by RingService.state.collectAsState()
                    CallScreen(state, onAnswer = { RingService.send(Input.Answer) }, onDecline = { RingService.send(Input.Decline) })
                    LaunchedEffect(state) {
                        when (state) {
                            CallState.Idle -> finish()
                            is CallState.Ended -> {
                                delay(3_000)
                                finish()
                            }
                            else -> Unit
                        }
                    }
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    private fun handle(intent: Intent?) {
        if (intent?.action == ANSWER) RingService.send(Input.Answer)
    }

    @Suppress("DEPRECATION")
    private fun showOverLockScreen() {
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }

    companion object {
        const val ANSWER = "online.hlol.calls.ui.ANSWER"
    }
}

@Composable
fun CallScreen(state: CallState, onAnswer: () -> Unit, onDecline: () -> Unit) {
    when (state) {
        is CallState.Ringing ->
            if (state.answerAt == null) Incoming(state.caller, onAnswer, onDecline) else Status(state.caller, "Connecting…")
        is CallState.Connecting -> Status(state.caller, "Connecting…")
        is CallState.Talking -> Status(state.caller, "On the call")
        is CallState.Ended -> Status(null, state.note ?: "Call ended.")
        CallState.Idle -> Unit
    }
}

@Composable
private fun Who(caller: Caller?) {
    Text(
        caller?.name?.takeIf { it.isNotBlank() } ?: "Call from the site",
        style = MaterialTheme.typography.headlineMedium,
        textAlign = TextAlign.Center,
    )
    caller?.contact?.takeIf { it.isNotBlank() }?.let {
        Text(it, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun Incoming(caller: Caller?, onAnswer: () -> Unit, onDecline: () -> Unit) {
    Column(
        Modifier.fillMaxSize().padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Spacer(Modifier.height(48.dp))
            Text("7lol.online", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Who(caller)
        }
        Row(Modifier.fillMaxWidth().padding(bottom = 48.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
            Button(
                onClick = onDecline,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626)),
                modifier = Modifier.size(width = 128.dp, height = 64.dp),
            ) { Text("Decline") }
            Button(
                onClick = onAnswer,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF16A34A)),
                modifier = Modifier.size(width = 128.dp, height = 64.dp),
            ) { Text("Answer") }
        }
    }
}

@Composable
private fun Status(caller: Caller?, text: String) {
    Column(
        Modifier.fillMaxSize().padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        if (caller != null) Who(caller)
        Spacer(Modifier.height(16.dp))
        Text(text, style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center)
    }
}
