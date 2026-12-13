package online.hlol.calls.push

import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import online.hlol.calls.app
import kotlin.coroutines.resume

/** FCM: a new token goes to the site when the phone is paired. (Rings arrive here in Task 9.) */
class FcmService : FirebaseMessagingService() {
    override fun onNewToken(token: String) {
        val app = applicationContext.app
        if (app.auth.token() != null) app.scope.launch { app.api.updateDevice(fcmToken = token) }
    }

    companion object {
        /** This phone's FCM token, or null when Firebase isn't set up in this build or can't be reached. */
        suspend fun currentToken(): String? = try {
            suspendCancellableCoroutine { cont ->
                FirebaseMessaging.getInstance().token.addOnCompleteListener { t ->
                    cont.resume(if (t.isSuccessful) t.result else null)
                }
            }
        } catch (e: IllegalStateException) {
            null // no google-services.json in this build: FirebaseApp never started
        }
    }
}
