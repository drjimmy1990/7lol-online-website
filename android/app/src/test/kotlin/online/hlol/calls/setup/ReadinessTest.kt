package online.hlol.calls.setup

import org.junit.Assert.assertEquals
import org.junit.Test

class ReadinessTest {
    private val xiaomi = setOf(Gap.XiaomiAutostart, Gap.XiaomiLockScreen, Gap.XiaomiPopups, Gap.XiaomiLockInRecents)
    private val all = ReadinessInputs(
        paired = true, mic = true, notifications = true, callChannel = true, fullScreen = true, batteryUnrestricted = true,
        xiaomiDone = xiaomi,
    )

    @Test
    fun everything_done_is_ready() = assertEquals(emptyList<Gap>(), gaps(all))

    @Test
    fun the_mic_missing() = assertEquals(listOf(Gap.Mic), gaps(all.copy(mic = false)))

    @Test
    fun not_paired_and_no_mic() = assertEquals(listOf(Gap.NotPaired, Gap.Mic), gaps(all.copy(paired = false, mic = false)))

    @Test
    fun every_gap_in_order() = assertEquals(
        Gap.entries.toList(),
        gaps(ReadinessInputs(false, false, false, false, false, false, emptySet())),
    )

    /** App notifications on, but the «Incoming calls» channel turned down (no floating, hidden on the lock screen). */
    @Test
    fun the_incoming_calls_channel_turned_down() = assertEquals(listOf(Gap.CallChannel), gaps(all.copy(callChannel = false)))

    @Test
    fun xiaomi_steps_not_done_in_the_enum_order() = assertEquals(
        listOf(Gap.Battery, Gap.XiaomiAutostart, Gap.XiaomiLockInRecents),
        gaps(all.copy(batteryUnrestricted = false, xiaomiDone = setOf(Gap.XiaomiPopups, Gap.XiaomiLockScreen))),
    )
}
