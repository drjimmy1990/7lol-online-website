package online.hlol.calls

import android.app.Application
import android.content.Context
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import okhttp3.OkHttpClient
import androidx.core.telecom.CallsManager
import online.hlol.calls.call.IncomingNotification
import online.hlol.calls.data.Api
import online.hlol.calls.data.TokenStore
import java.util.concurrent.TimeUnit

/** The app's one of each: the token store, the HTTP client and the site's API. */
class App : Application() {
    lateinit var auth: TokenStore
        private set
    lateinit var http: OkHttpClient
        private set
    lateinit var api: Api
        private set

    /** For work that must outlive a screen, like sending a new FCM token. */
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    override fun onCreate() {
        super.onCreate()
        auth = TokenStore(this)
        http = OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .writeTimeout(15, TimeUnit.SECONDS)
            .build()
        api = Api(BuildConfig.BASE_URL, auth, http)
        IncomingNotification.channels(this)
        try {
            // Telecom must know the app before RingService adds a call
            CallsManager(this).registerAppWithTelecom(CallsManager.CAPABILITY_BASELINE)
        } catch (e: Exception) {
            // an old build without it: RingService's addCall fails and leaves a note
        }
    }
}

val Context.app: App get() = applicationContext as App
