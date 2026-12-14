package online.hlol.calls.setup

import android.Manifest
import android.app.Notification
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import online.hlol.calls.call.IncomingNotification

/** Reads what «Ready to ring» needs from the phone, and opens the screen that fixes each gap. */
class PhoneChecks(private val context: Context) {
    private val prefs = context.getSharedPreferences("setup", Context.MODE_PRIVATE)

    val isXiaomi: Boolean
        get() = listOf(Build.MANUFACTURER, Build.BRAND).any {
            it.equals("xiaomi", true) || it.equals("redmi", true) || it.equals("poco", true)
        }

    private fun granted(permission: String) =
        ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED

    fun inputs(paired: Boolean): ReadinessInputs {
        val nm = context.getSystemService(NotificationManager::class.java)
        val pm = context.getSystemService(PowerManager::class.java)
        val notifications = NotificationManagerCompat.from(context).areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < 33 || granted(Manifest.permission.POST_NOTIFICATIONS))
        return ReadinessInputs(
            paired = paired,
            mic = granted(Manifest.permission.RECORD_AUDIO),
            notifications = notifications,
            callChannel = callChannelUp(nm),
            // Android 13 grants full-screen intents at install; 14 lets the user take it away
            fullScreen = Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent(),
            batteryUnrestricted = pm.isIgnoringBatteryOptimizations(context.packageName),
            xiaomiDone = if (isXiaomi) ticked() else XIAOMI_STEPS,
        )
    }

    /** The ring's channel floats (HIGH, which the full-screen call also needs) and isn't hidden on the lock screen. */
    private fun callChannelUp(nm: NotificationManager): Boolean {
        val ch = nm.getNotificationChannel(IncomingNotification.CHANNEL) ?: return true // made at startup, HIGH
        return ch.importance >= NotificationManager.IMPORTANCE_HIGH && ch.lockscreenVisibility != Notification.VISIBILITY_SECRET
    }

    private fun ticked(): Set<Gap> =
        prefs.getStringSet("xiaomi", emptySet()).orEmpty().mapNotNull { n -> Gap.entries.find { it.name == n } }.toSet()

    /** How many Xiaomi steps he has ticked (0 on other makers): «Show the Xiaomi steps I ticked» brings them back. */
    fun tickedCount(): Int = if (isXiaomi) ticked().size else 0

    /** Clears his ticks, so every Xiaomi step is listed again to check. */
    fun untickAll() {
        prefs.edit().remove("xiaomi").apply()
    }

    /** Mohamed confirms a Xiaomi step himself: there's no API that says it's on. */
    fun tick(gap: Gap, done: Boolean) {
        val now = ticked().map { it.name }.toMutableSet()
        if (done) now += gap.name else now -= gap.name
        prefs.edit().putStringSet("xiaomi", now).apply()
    }

    private fun appDetails() =
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))

    private fun miuiOtherPermissions() = Intent("miui.intent.action.APP_PERM_EDITOR")
        .setClassName("com.miui.securitycenter", "com.miui.permcenter.permissions.PermissionsEditorActivity")
        .putExtra("extra_pkgname", context.packageName)

    /** The settings screen for a gap, or null when the fix is a runtime permission or a tick. */
    fun fixIntent(gap: Gap): List<Intent> = when (gap) {
        Gap.Notifications -> listOf(
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName),
            appDetails(),
        )
        Gap.CallChannel -> listOf(
            Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                .putExtra(Settings.EXTRA_CHANNEL_ID, IncomingNotification.CHANNEL),
            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName),
            appDetails(),
        )
        Gap.FullScreen -> listOf(
            Intent("android.settings.MANAGE_APP_USE_FULL_SCREEN_INTENT", Uri.fromParts("package", context.packageName, null)),
            appDetails(),
        )
        Gap.Battery -> listOf(
            Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.fromParts("package", context.packageName, null)),
            appDetails(),
        )
        Gap.XiaomiAutostart -> listOf(
            Intent().setComponent(ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")),
            appDetails(),
        )
        Gap.XiaomiLockScreen, Gap.XiaomiPopups -> listOf(miuiOtherPermissions(), appDetails())
        Gap.Mic -> listOf(appDetails())
        Gap.NotPaired, Gap.XiaomiLockInRecents -> emptyList()
    }

    /** Opens the first of [fixIntent]'s screens that this phone has. */
    fun openFix(gap: Gap): Boolean {
        for (i in fixIntent(gap)) {
            try {
                context.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                return true
            } catch (e: Exception) {
                // not on this phone (or MIUI refused it): try the next
            }
        }
        return false
    }
}

/** What each gap says on «Ready to ring». Xiaomi's steps are written as the phone shows them (spec §6). */
fun Gap.label(): String = when (this) {
    Gap.NotPaired -> "Pair this phone"
    Gap.Mic -> "Microphone permission"
    Gap.Notifications -> "Notifications are off"
    Gap.CallChannel -> "Incoming calls notifications: Floating and Lock screen ON"
    Gap.FullScreen -> "Full-screen calls aren't allowed"
    Gap.Battery -> "Battery saver can stop the app"
    Gap.XiaomiAutostart -> "Autostart: ON"
    Gap.XiaomiLockScreen -> "Other permissions → Show on Lock screen: Always allow"
    Gap.XiaomiPopups -> "Other permissions → Display pop-up windows while running in the background: Always allow"
    Gap.XiaomiLockInRecents -> "Recent apps: long-press 7lol calls → Lock (the padlock)"
}
