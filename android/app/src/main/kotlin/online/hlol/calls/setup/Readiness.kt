package online.hlol.calls.setup

/** What stands between this phone and a ring, in the order «Ready to ring» lists it. */
enum class Gap { NotPaired, Mic, Notifications, CallChannel, FullScreen, Battery, XiaomiAutostart, XiaomiLockScreen, XiaomiPopups, XiaomiLockInRecents }

val XIAOMI_STEPS: Set<Gap> = setOf(Gap.XiaomiAutostart, Gap.XiaomiLockScreen, Gap.XiaomiPopups, Gap.XiaomiLockInRecents)

/**
 * `callChannel`: the «Incoming calls» channel still floats and shows on the lock screen (a fresh
 * install on Xiaomi can start with it turned down). `xiaomiDone`: the Xiaomi steps Mohamed ticked;
 * on other makers, pass all of [XIAOMI_STEPS].
 */
data class ReadinessInputs(
    val paired: Boolean,
    val mic: Boolean,
    val notifications: Boolean,
    val callChannel: Boolean,
    val fullScreen: Boolean,
    val batteryUnrestricted: Boolean,
    val xiaomiDone: Set<Gap>,
)

/** The gaps in the enum's order; empty means «Ready to ring ✓». */
fun gaps(i: ReadinessInputs): List<Gap> = Gap.entries.filter { g ->
    when (g) {
        Gap.NotPaired -> !i.paired
        Gap.Mic -> !i.mic
        Gap.Notifications -> !i.notifications
        Gap.CallChannel -> !i.callChannel
        Gap.FullScreen -> !i.fullScreen
        Gap.Battery -> !i.batteryUnrestricted
        else -> g !in i.xiaomiDone
    }
}
