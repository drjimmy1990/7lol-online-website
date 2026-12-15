package online.hlol.calls.ui

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import online.hlol.calls.BuildConfig
import online.hlol.calls.app
import online.hlol.calls.data.Settings
import online.hlol.calls.push.FcmService
import online.hlol.calls.setup.Gap
import online.hlol.calls.setup.PhoneChecks
import online.hlol.calls.setup.XIAOMI_STEPS
import online.hlol.calls.setup.gaps
import online.hlol.calls.setup.label

@Composable
fun HomeScreen(resumed: Int) {
    val context = LocalContext.current
    val app = context.app
    val checks = remember { PhoneChecks(context) }
    val scope = rememberCoroutineScope()
    var settings by remember { mutableStateOf<Settings?>(null) }
    var offline by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var noFcm by remember { mutableStateOf(false) }
    var recheck by remember { mutableIntStateOf(0) }
    var askUnpair by remember { mutableStateOf(false) }

    // every return to the app: the switches from the site, this phone marked seen with its FCM token
    LaunchedEffect(resumed) {
        val s = app.api.settings()
        offline = s == null
        if (s != null) settings = s
        val fcm = FcmService.currentToken()
        noFcm = fcm == null
        if (fcm != null) app.api.updateDevice(fcmToken = fcm)
    }

    val askMic = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (!ok) checks.openFix(Gap.Mic)
        recheck++
    }
    val askNotifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (!ok) checks.openFix(Gap.Notifications)
        recheck++
    }

    val inputs = remember(resumed, recheck) { checks.inputs(paired = true) }
    val missing = gaps(inputs)
    val ticked = remember(resumed, recheck) { checks.tickedCount() }

    fun save(ai: Boolean? = null, owner: Boolean? = null) {
        saving = true
        scope.launch {
            val s = app.api.setSettings(aiEnabled = ai, ownerAvailable = owner)
            offline = s == null
            if (s != null) settings = s
            saving = false
        }
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("7lol calls", style = MaterialTheme.typography.headlineSmall)

        val warn = MaterialTheme.colorScheme.error
        if (offline) Text("Couldn't reach the site. Check the connection.", color = warn)
        if (noFcm) Text("This phone has no FCM token, so it can't ring. Is google-services.json in the build?", color = warn)
        settings?.let { s ->
            if (!s.relay) Text("No relay is set up on the server, so a call on mobile data may have no sound.", color = warn)
            if (!s.aiConfigured) Text("The assistant isn't set up on the server.", color = warn)
        }

        SwitchRow("Take live calls", settings?.ownerAvailable, enabled = !saving) { save(owner = it) }
        SwitchRow("Assistant answers", settings?.aiEnabled, enabled = !saving) { save(ai = it) }

        HorizontalDivider()

        if (missing.isEmpty()) {
            Text("Ready to ring ✓", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
        } else {
            Text("Not ready to ring yet", style = MaterialTheme.typography.titleMedium, color = warn)
            for (gap in missing) {
                GapRow(
                    gap = gap,
                    onFix = {
                        when (gap) {
                            Gap.Mic -> askMic.launch(Manifest.permission.RECORD_AUDIO)
                            Gap.Notifications ->
                                if (Build.VERSION.SDK_INT >= 33) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
                                else checks.openFix(gap)
                            else -> checks.openFix(gap)
                        }
                    },
                    onTick = if (gap in XIAOMI_STEPS) ({ done -> checks.tick(gap, done); recheck++ }) else null,
                )
            }
            if (missing.any { it in XIAOMI_STEPS }) {
                Text(
                    "Android can't read these Xiaomi settings, so it can't check them: tick each one once you've set it.",
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }
        if (ticked > 0) {
            TextButton(onClick = { checks.untickAll(); recheck++ }) { Text("Show the Xiaomi steps I ticked ($ticked)") }
        }

        HorizontalDivider()

        TextButton(onClick = {
            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("${BuildConfig.BASE_URL}/admin?tab=calls")))
        }) { Text("Open Calls in admin ↗") }
        TextButton(onClick = { askUnpair = true }) { Text("Unpair this phone", color = warn) }
    }

    if (askUnpair) {
        AlertDialog(
            onDismissRequest = { askUnpair = false },
            title = { Text("Unpair this phone?") },
            text = { Text("It stops ringing at once. Pairing again needs a new code from Admin → Calls.") },
            confirmButton = {
                TextButton(onClick = {
                    askUnpair = false
                    scope.launch { app.api.unpair() }
                }) { Text("Unpair") }
            },
            dismissButton = { TextButton(onClick = { askUnpair = false }) { Text("Cancel") } },
        )
    }
}

@Composable
private fun SwitchRow(label: String, value: Boolean?, enabled: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
        Switch(checked = value == true, enabled = enabled && value != null, onCheckedChange = onChange)
    }
}

@Composable
private fun GapRow(gap: Gap, onFix: () -> Unit, onTick: ((Boolean) -> Unit)?) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        if (onTick != null) {
            Checkbox(checked = false, onCheckedChange = { onTick(it) })
        }
        Text(gap.label(), Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
        if (gap != Gap.XiaomiLockInRecents) {
            Spacer(Modifier.width(8.dp))
            OutlinedButton(onClick = onFix) { Text("Fix") }
        }
    }
}
