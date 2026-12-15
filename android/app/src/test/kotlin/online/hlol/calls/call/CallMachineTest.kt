package online.hlol.calls.call

import online.hlol.calls.call.CallMachine.Companion.CLOCK_SKEW_MS
import online.hlol.calls.call.CallMachine.Companion.RING_MARGIN_MS
import online.hlol.calls.call.CallMachine.Companion.STREAM_WAIT_MS
import org.junit.Assert.assertEquals
import org.junit.Test

class CallMachineTest {
    private var t = 1_700_000_000_000L
    private var busy = false
    private val c = "6f1c2b9e-1111-4a2b-9c3d-123456789abc"
    private val c2 = "7a2d3c0f-2222-4b3c-8d4e-23456789abcd"
    private val s = "stream-1"
    private val caller = Caller("منى", "+201000000000", "", "عايز سيستم")
    private val ice = listOf(IceServerJson(listOf("stun:stun.example:3478"), null, null))

    private fun machine() = CallMachine(now = { t }, busyInAnotherCall = { busy })

    private fun ringing(m: CallMachine = machine()): CallMachine = m.also { it.on(Input.Push(PushMsg.Ring(c, t + 30_000))) }
    private fun withStream(m: CallMachine = ringing()): CallMachine = m.also { it.on(Input.Stream(StreamEvent.Hello(s, null, c))) }
    private fun connecting(): CallMachine = withStream().also { it.on(Input.Answer) }
    private fun claimed(): CallMachine = connecting().also { it.on(Input.AnswerReply(200, ice)) }
    private fun talking(): CallMachine = claimed().also { it.on(Input.PeerConnected) }

    private val endRing = { cause: EndCause -> listOf(Effect.StopRinging, Effect.CloseStream, Effect.TelecomEnd(cause)) }

    @Test
    fun c01_a_ring_while_idle_rings_and_opens_the_stream() {
        val m = machine()
        assertEquals(listOf(Effect.StartRinging, Effect.OpenStream), m.on(Input.Push(PushMsg.Ring(c, t + 30_000))))
        assertEquals(CallState.Ringing(c, t + 30_000, null, null, null), m.state)
    }

    @Test
    fun c02_busy_in_another_call_leaves_a_quiet_note() {
        busy = true
        val m = machine()
        assertEquals(
            listOf(Effect.QuietNote("A site call came in while you were on another call. It's in Calls.")),
            m.on(Input.Push(PushMsg.Ring(c, t + 30_000))),
        )
        assertEquals(CallState.Idle, m.state)
    }

    @Test
    fun c03_a_wrong_clock_still_rings_but_a_stale_ring_does_not() {
        val m = machine()
        assertEquals(listOf(Effect.StartRinging, Effect.OpenStream), m.on(Input.Push(PushMsg.Ring(c, t - 30_000))))
        val old = machine()
        assertEquals(emptyList<Effect>(), old.on(Input.Push(PushMsg.Ring(c, t - CLOCK_SKEW_MS - 1_000))))
        assertEquals(CallState.Idle, old.state)
    }

    @Test
    fun c04_hello_then_ring_fill_the_stream_and_the_caller() {
        val m = ringing()
        assertEquals(emptyList<Effect>(), m.on(Input.Stream(StreamEvent.Hello(s, null, c))))
        assertEquals(listOf(Effect.ShowCaller(caller)), m.on(Input.Stream(StreamEvent.Ring(c, caller, 30_000))))
        assertEquals(CallState.Ringing(c, t + 30_000, caller, s, null), m.state)
    }

    @Test
    fun c05_a_hello_not_ringing_this_call_stops_the_ring() {
        for (other in listOf(null, c2)) {
            val m = ringing()
            assertEquals("ringing=$other", endRing(EndCause.MISSED), m.on(Input.Stream(StreamEvent.Hello(s, null, other))))
            assertEquals(CallState.Idle, m.state)
        }
    }

    @Test
    fun c06_cancel_timeout_and_taken_end_the_ring() {
        val ends = listOf(
            Input.Stream(StreamEvent.Cancel(c, "timeout")) to EndCause.MISSED,
            Input.Push(PushMsg.Cancel(c)) to EndCause.MISSED,
            Input.Stream(StreamEvent.Taken(c)) to EndCause.ANSWERED_ELSEWHERE,
        )
        for ((input, cause) in ends) {
            val m = withStream()
            assertEquals(input.toString(), endRing(cause), m.on(input))
            assertEquals(CallState.Idle, m.state)
        }
        val m = ringing()
        t += 30_000 + RING_MARGIN_MS
        assertEquals("not yet past the margin", emptyList<Effect>(), m.on(Input.Tick))
        t += 1_000
        assertEquals(endRing(EndCause.MISSED), m.on(Input.Tick))
        assertEquals(CallState.Idle, m.state)

        val other = withStream()
        assertEquals(emptyList<Effect>(), other.on(Input.Push(PushMsg.Cancel(c2))))
        assertEquals(emptyList<Effect>(), other.on(Input.Stream(StreamEvent.Cancel(c2, "timeout"))))
        assertEquals(c, (other.state as CallState.Ringing).callId)
    }

    @Test
    fun c07_decline() {
        val m = withStream()
        assertEquals(
            listOf(Effect.StopRinging, Effect.PostDecline(c), Effect.CloseStream, Effect.TelecomEnd(EndCause.REJECTED)),
            m.on(Input.Decline),
        )
        assertEquals(CallState.Idle, m.state)
    }

    @Test
    fun c08_answer_with_and_without_the_stream() {
        val m = withStream()
        m.on(Input.Stream(StreamEvent.Ring(c, caller, 30_000)))
        assertEquals(listOf(Effect.StopRinging, Effect.TelecomAnswer, Effect.PostAnswer(c, s)), m.on(Input.Answer))
        assertEquals(CallState.Connecting(c, caller, s, false), m.state)

        val early = ringing()
        assertEquals(listOf(Effect.StopRinging, Effect.TelecomAnswer), early.on(Input.Answer))
        assertEquals(CallState.Ringing(c, t + 30_000, null, null, t), early.state)
        assertEquals(listOf(Effect.PostAnswer(c, s)), early.on(Input.Stream(StreamEvent.Hello(s, null, c))))
        assertEquals(CallState.Connecting(c, null, s, false), early.state)

        val lost = ringing()
        lost.on(Input.Answer)
        t += STREAM_WAIT_MS
        assertEquals("not yet", emptyList<Effect>(), lost.on(Input.Tick))
        t += 1
        assertEquals(
            listOf(Effect.PostDecline(c), Effect.CloseStream, Effect.TelecomEnd(EndCause.ERROR)),
            lost.on(Input.Tick),
        )
        assertEquals(CallState.Ended(c, "Couldn't reach the site, so they're leaving a voice message."), lost.state)
    }

    @Test
    fun c09_the_answer_reply() {
        val m = connecting()
        assertEquals(listOf(Effect.StartPeer(ice)), m.on(Input.AnswerReply(200, ice)))
        assertEquals(CallState.Connecting(c, null, s, true), m.state)

        val taken = connecting()
        assertEquals(listOf(Effect.CloseStream, Effect.TelecomEnd(EndCause.ANSWERED_ELSEWHERE)), taken.on(Input.AnswerReply(409, emptyList())))
        assertEquals(CallState.Ended(c, "Answered on another device."), taken.state)

        val gone = connecting()
        assertEquals(listOf(Effect.CloseStream, Effect.TelecomEnd(EndCause.REMOTE)), gone.on(Input.AnswerReply(404, emptyList())))
        assertEquals(CallState.Ended(c, "They're not on the line any more."), gone.state)
    }

    @Test
    fun c10_peer_connected_starts_the_talk() {
        val m = claimed()
        t += 2_000
        assertEquals(emptyList<Effect>(), m.on(Input.PeerConnected))
        assertEquals(CallState.Talking(c, null, s, t), m.state)
    }

    @Test
    fun c11_peer_failed() {
        val m = claimed()
        assertEquals(
            listOf(Effect.PostHangup(c, s, true), Effect.EndPeer, Effect.CloseStream, Effect.TelecomEnd(EndCause.ERROR)),
            m.on(Input.PeerFailed),
        )
        assertEquals(CallState.Ended(c, "No sound got through, so they're leaving a voice message."), m.state)

        val talk = talking()
        assertEquals(
            listOf(Effect.PostHangup(c, s, false), Effect.EndPeer, Effect.CloseStream, Effect.TelecomEnd(EndCause.ERROR)),
            talk.on(Input.PeerFailed),
        )
        assertEquals(CallState.Ended(c, "The connection dropped."), talk.state)
    }

    @Test
    fun c12_hang_up() {
        val tail = listOf(Effect.EndPeer, Effect.CloseStream, Effect.TelecomEnd(EndCause.LOCAL))
        assertEquals(listOf(Effect.PostDecline(c)) + tail, connecting().on(Input.HangUp))
        assertEquals(listOf(Effect.PostHangup(c, s, true)) + tail, claimed().on(Input.HangUp))
        val talk = talking()
        assertEquals(listOf(Effect.PostHangup(c, s, false)) + tail, talk.on(Input.HangUp))
        assertEquals(CallState.Ended(c, null), talk.state)
    }

    @Test
    fun c13_they_hang_up() {
        val tail = listOf(Effect.EndPeer, Effect.CloseStream, Effect.TelecomEnd(EndCause.REMOTE))
        val notes = mapOf(
            "cap" to "The call reached 30 minutes and ended.",
            "failed" to "No sound got through, so they're leaving a voice message.",
            "caller" to "منى hung up.",
        )
        for ((reason, note) in notes) {
            for (make in listOf(::claimed, ::talking)) {
                val m = make()
                m.on(Input.Stream(StreamEvent.Ring(c, caller, 0)))
                assertEquals(reason, tail, m.on(Input.Stream(StreamEvent.Hangup(c, reason))))
                assertEquals(reason, CallState.Ended(c, note), m.state)
            }
        }
        val nameless = talking()
        nameless.on(Input.Stream(StreamEvent.Hangup(c, "caller")))
        assertEquals(CallState.Ended(c, "They hung up."), nameless.state)
    }

    @Test
    fun c14_the_stream_reconnects_during_the_talk() {
        val gone = talking()
        assertEquals(
            listOf(Effect.EndPeer, Effect.CloseStream, Effect.TelecomEnd(EndCause.REMOTE)),
            gone.on(Input.Stream(StreamEvent.Hello("s2", null, null))),
        )
        assertEquals(CallState.Ended(c, "The call ended while the phone was reconnecting."), gone.state)

        val still = talking()
        val since = (still.state as CallState.Talking).sinceMs
        assertEquals(emptyList<Effect>(), still.on(Input.Stream(StreamEvent.Hello("s2", c, null))))
        assertEquals(CallState.Talking(c, null, "s2", since), still.state)
    }

    @Test
    fun c15_the_phone_that_answered_ignores_its_own_cancel() {
        for (m in listOf(connecting(), claimed(), talking())) {
            val before = m.state
            assertEquals(emptyList<Effect>(), m.on(Input.Push(PushMsg.Cancel(c))))
            assertEquals(before, m.state)
        }
    }

    @Test
    fun c16_offer_gone() {
        val m = claimed()
        assertEquals(listOf(Effect.EndPeer, Effect.CloseStream, Effect.TelecomEnd(EndCause.REMOTE)), m.on(Input.OfferGone))
        assertEquals(CallState.Ended(c, "They're not on the line any more."), m.state)
    }

    @Test
    fun c17_one_call_at_a_time() {
        for (m in listOf(ringing(), withStream(), connecting(), claimed(), talking())) {
            val before = m.state
            assertEquals(emptyList<Effect>(), m.on(Input.Push(PushMsg.Ring(c2, t + 30_000))))
            assertEquals(before, m.state)
        }
    }
}
