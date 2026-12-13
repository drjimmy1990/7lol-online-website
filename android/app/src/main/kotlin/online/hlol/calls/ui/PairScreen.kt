package online.hlol.calls.ui

import android.os.Build
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import online.hlol.calls.app
import online.hlol.calls.data.PairResult
import online.hlol.calls.push.FcmService

/** `ABCD-EFGH` as he types it: letters and digits only, upper case, a dash after four. */
internal fun formatCode(raw: String): String {
    val s = raw.uppercase().filter { it in 'A'..'Z' || it in '0'..'9' }.take(8)
    return if (s.length > 4) s.substring(0, 4) + "-" + s.substring(4) else s
}

@Composable
fun PairScreen() {
    val context = LocalContext.current
    val app = context.app
    val scope = rememberCoroutineScope()
    var code by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val name = remember { "${Build.MANUFACTURER} ${Build.MODEL}".trim().take(60) }

    Column(
        Modifier.fillMaxSize().padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text("7lol calls", style = MaterialTheme.typography.headlineSmall)
        Text("Pair this phone", style = MaterialTheme.typography.titleMedium)
        Text("Code from Admin → Calls:", style = MaterialTheme.typography.bodyMedium)
        OutlinedTextField(
            value = code,
            onValueChange = { code = formatCode(it); error = null },
            singleLine = true,
            placeholder = { Text("XXXX-XXXX", fontFamily = FontFamily.Monospace) },
            textStyle = MaterialTheme.typography.headlineSmall.copy(
                fontFamily = FontFamily.Monospace, letterSpacing = 4.sp, textAlign = TextAlign.Center,
            ),
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters, autoCorrectEnabled = false),
            modifier = Modifier.fillMaxWidth(),
        )
        error?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium) }
        Button(
            enabled = !busy && code.length == 9,
            onClick = {
                busy = true
                scope.launch {
                    val fcm = FcmService.currentToken()
                    error = if (fcm == null) {
                        "This phone has no FCM token, so it can't ring. Is google-services.json in the build, and is the phone online?"
                    } else when (app.api.pair(code, name, fcm)) {
                        is PairResult.Ok -> null
                        PairResult.BadCode -> "That code didn't work. Make a new one in Admin → Calls."
                        PairResult.TooMany -> "5 phones are paired already. Remove one in Admin → Calls."
                        PairResult.Limited -> "Too many tries. Wait 10 minutes, then try again."
                        PairResult.Offline -> "Couldn't reach the site. Check the connection."
                    }
                    busy = false
                }
            },
            modifier = Modifier.fillMaxWidth(),
        ) { Text(if (busy) "Pairing…" else "Pair") }
    }
}
