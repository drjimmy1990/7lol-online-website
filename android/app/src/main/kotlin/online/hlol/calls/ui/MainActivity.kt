package online.hlol.calls.ui

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import kotlinx.coroutines.flow.MutableStateFlow
import online.hlol.calls.app

class MainActivity : ComponentActivity() {
    /** Bumped on every resume, so the screens re-read permissions after a trip to Settings. */
    private val resumes = MutableStateFlow(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val app = app
        setContent {
            CallsTheme {
                Surface(color = MaterialTheme.colorScheme.background) {
                    val paired by app.auth.paired.collectAsState()
                    val resumed by resumes.collectAsState()
                    if (paired) HomeScreen(resumed) else PairScreen()
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        resumes.value++
    }
}

@Composable
fun CallsTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (isSystemInDarkTheme()) darkColorScheme() else lightColorScheme(), content = content)
}

