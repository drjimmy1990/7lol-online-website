package online.hlol.calls.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.core.telecom.CallEndpointCompat
import kotlinx.coroutines.delay
import online.hlol.calls.call.Caller
import online.hlol.calls.call.CallState

private fun clock(ms: Long): String {
    val s = (ms / 1000).coerceAtLeast(0)
    return "%02d:%02d".format(s / 60, s % 60)
}

/** Spec §5.8 sketch 4: who, how long, what they told the assistant, and Mute, Speaker, Hang up. */
@Composable
fun InCallScreen(
    state: CallState,
    muted: Boolean,
    endpoints: List<CallEndpointCompat>,
    endpoint: CallEndpointCompat?,
    onMute: (Boolean) -> Unit,
    onEndpoint: (CallEndpointCompat) -> Unit,
    onHangUp: () -> Unit,
) {
    val caller: Caller? = when (state) {
        is CallState.Connecting -> state.caller
        is CallState.Talking -> state.caller
        is CallState.Ringing -> state.caller
        else -> null
    }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(state is CallState.Talking) {
        while (state is CallState.Talking) {
            now = System.currentTimeMillis()
            delay(500)
        }
    }

    Column(Modifier.fillMaxSize().padding(32.dp), verticalArrangement = Arrangement.SpaceBetween) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Spacer(Modifier.height(32.dp))
            Text(caller?.name?.takeIf { it.isNotBlank() } ?: "Call from the site", style = MaterialTheme.typography.headlineMedium)
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    caller?.contact.orEmpty(),
                    Modifier.weight(1f),
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Text(
                    when (state) {
                        is CallState.Talking -> clock(now - state.sinceMs)
                        is CallState.Ended -> ""
                        else -> "Connecting…"
                    },
                    style = MaterialTheme.typography.titleMedium,
                )
            }
            caller?.context?.takeIf { it.isNotBlank() }?.let {
                Spacer(Modifier.height(12.dp))
                Text("What they told the assistant", style = MaterialTheme.typography.labelLarge)
                Text("«$it»", style = MaterialTheme.typography.bodyLarge)
            }
            if (state is CallState.Ended) {
                Spacer(Modifier.height(12.dp))
                Text(state.note ?: "Call ended.", style = MaterialTheme.typography.bodyLarge)
            }
        }

        if (state !is CallState.Ended) {
            val speaker = endpoints.firstOrNull { it.type == CallEndpointCompat.TYPE_SPEAKER }
            val earpiece = endpoints.firstOrNull { it.type == CallEndpointCompat.TYPE_EARPIECE || it.type == CallEndpointCompat.TYPE_WIRED_HEADSET }
            val bluetooth = endpoints.filter { it.type == CallEndpointCompat.TYPE_BLUETOOTH }
            val onSpeaker = endpoint?.type == CallEndpointCompat.TYPE_SPEAKER
            Column(Modifier.padding(bottom = 32.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                if (bluetooth.isNotEmpty()) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        for (b in bluetooth) {
                            val on = endpoint?.identifier == b.identifier
                            if (on) FilledTonalButton(onClick = {}) { Text(b.name.toString()) }
                            else OutlinedButton(onClick = { onEndpoint(b) }) { Text(b.name.toString()) }
                        }
                    }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    Toggle(if (muted) "Unmute" else "Mute", muted) { onMute(!muted) }
                    Toggle("Speaker", onSpeaker, enabled = speaker != null) {
                        (if (onSpeaker) earpiece else speaker)?.let(onEndpoint)
                    }
                    Button(
                        onClick = onHangUp,
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626)),
                    ) { Text("Hang up") }
                }
            }
        }
    }
}

@Composable
private fun Toggle(label: String, on: Boolean, enabled: Boolean = true, onClick: () -> Unit) {
    if (on) FilledTonalButton(onClick = onClick, enabled = enabled) { Text(label) }
    else OutlinedButton(onClick = onClick, enabled = enabled) { Text(label) }
}
