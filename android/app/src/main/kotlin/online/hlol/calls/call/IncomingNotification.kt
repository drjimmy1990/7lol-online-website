package online.hlol.calls.call

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.Person
import online.hlol.calls.R
import online.hlol.calls.ui.CallActivity
import online.hlol.calls.ui.MainActivity

/** The call's notifications: the incoming ring (CallStyle, full-screen when locked) and the quiet notes. */
object IncomingNotification {
    const val CHANNEL = "incoming_calls"
    const val NOTES = "call_notes"
    const val ID = 7001
    private const val NOTE_ID = 7002

    /** Made at startup. The ring's channel has no sound of its own: the [Ringer] plays it. */
    fun channels(context: Context) {
        val nm = context.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL, "Incoming calls", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "A visitor picked «كلّم محمد» on the site."
                setSound(null, null)
                enableVibration(false)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            },
        )
        nm.createNotificationChannel(
            NotificationChannel(NOTES, "Call notes", NotificationManager.IMPORTANCE_LOW).apply {
                description = "Why a call didn't ring."
                setSound(null, null)
                enableVibration(false)
            },
        )
    }

    private fun name(caller: Caller?) = caller?.name?.takeIf { it.isNotBlank() } ?: "Call from the site"

    fun callScreen(context: Context, action: String? = null): PendingIntent = PendingIntent.getActivity(
        context,
        if (action == null) 0 else 1,
        Intent(context, CallActivity::class.java).setAction(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    fun toService(context: Context, action: String): PendingIntent = PendingIntent.getService(
        context,
        action.hashCode(),
        Intent(context, RingService::class.java).setAction(action),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    /** `callId` keeps one notification per call; Answer opens [CallActivity] so the app is in front when the mic starts. */
    @Suppress("UNUSED_PARAMETER")
    fun build(context: Context, callId: String, caller: Caller?): Notification {
        val person = Person.Builder().setName(name(caller)).setImportant(true).build()
        return NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_call)
            .setContentTitle(name(caller))
            .setContentText(caller?.contact?.takeIf { it.isNotBlank() } ?: "7lol.online")
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setFullScreenIntent(callScreen(context), true)
            .setContentIntent(callScreen(context))
            .setStyle(
                NotificationCompat.CallStyle.forIncomingCall(
                    person,
                    toService(context, RingService.ACTION_DECLINE),
                    callScreen(context, CallActivity.ANSWER),
                ),
            )
            .build()
    }

    /** The call after Answer: who it is, and Hang up. */
    fun ongoing(context: Context, caller: Caller?): Notification {
        val person = Person.Builder().setName(name(caller)).setImportant(true).build()
        return NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_call)
            .setContentTitle(name(caller))
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setSilent(true)
            .setContentIntent(callScreen(context))
            .setStyle(NotificationCompat.CallStyle.forOngoingCall(person, toService(context, RingService.ACTION_HANGUP)))
            .build()
    }

    /** A silent note in the shade; tapping it opens the app. */
    fun quiet(context: Context, text: String): Notification = NotificationCompat.Builder(context, NOTES)
        .setSmallIcon(R.drawable.ic_call)
        .setContentTitle("7lol calls")
        .setContentText(text)
        .setStyle(NotificationCompat.BigTextStyle().bigText(text))
        .setAutoCancel(true)
        .setContentIntent(
            PendingIntent.getActivity(
                context, 2, Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                PendingIntent.FLAG_IMMUTABLE,
            ),
        )
        .build()

    const val QUIET_ID = NOTE_ID
}
