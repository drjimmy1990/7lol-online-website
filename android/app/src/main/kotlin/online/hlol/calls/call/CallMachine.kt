package online.hlol.calls.call

/**
 * One call on the phone, from the FCM ring to the hang-up, as plain Kotlin: inputs in, effects out.
 * `RingService` runs the effects (the ringer, the stream, Telecom, the site's routes, WebRTC).
 */
sealed interface CallState {
    data object Idle : CallState

    /** `answerAt`: he answered before the stream said hello; the answer goes when it does. */
    data class Ringing(val callId: String, val untilMs: Long, val caller: Caller?, val streamId: String?, val answerAt: Long?) : CallState

    /** `claimed`: the site said yes to the answer, so the call is his and WebRTC is starting. */
    data class Connecting(val callId: String, val caller: Caller?, val streamId: String, val claimed: Boolean) : CallState
    data class Talking(val callId: String, val caller: Caller?, val streamId: String, val sinceMs: Long) : CallState
    data class Ended(val callId: String, val note: String?) : CallState
}

sealed interface Input {
    data class Push(val msg: PushMsg) : Input
    data class Stream(val e: StreamEvent) : Input
    data object Answer : Input
    data object Decline : Input
    data object HangUp : Input
    data class AnswerReply(val status: Int, val iceServers: List<IceServerJson>) : Input
    data object OfferGone : Input
    data object PeerConnected : Input
    data object PeerFailed : Input
    data object Tick : Input
}

sealed interface Effect {
    data object StartRinging : Effect
    data object StopRinging : Effect
    data class ShowCaller(val caller: Caller) : Effect
    data object OpenStream : Effect
    data object CloseStream : Effect
    data class PostAnswer(val callId: String, val streamId: String) : Effect
    data class PostDecline(val callId: String) : Effect
    data class PostHangup(val callId: String, val streamId: String, val failed: Boolean) : Effect
    data class StartPeer(val iceServers: List<IceServerJson>) : Effect
    data object EndPeer : Effect

    /** CallControlScope.answer(CALL_TYPE_AUDIO_CALL): Telecom learns he answered. */
    data object TelecomAnswer : Effect

    /** CallControlScope.disconnect(...), then the service stops. */
    data class TelecomEnd(val cause: EndCause) : Effect

    /** Shown on the call screen. */
    data class Note(val text: String) : Effect

    /** A silent local notification: why a call didn't ring. */
    data class QuietNote(val text: String) : Effect
}

enum class EndCause { MISSED, REJECTED, ANSWERED_ELSEWHERE, LOCAL, REMOTE, ERROR }

class CallMachine(private val now: () -> Long, private val busyInAnotherCall: () -> Boolean) {
    var state: CallState = CallState.Idle
        private set

    fun on(input: Input): List<Effect> = when (val s = state) {
        CallState.Idle -> idle(input)
        is CallState.Ringing -> if (s.answerAt == null) ringing(s, input) else waitingForStream(s, input)
        is CallState.Connecting -> inCall(s.callId, s.caller, s.streamId, s, input)
        is CallState.Talking -> inCall(s.callId, s.caller, s.streamId, s, input)
        is CallState.Ended -> emptyList()
    }

    private fun idle(input: Input): List<Effect> {
        val ring = (input as? Input.Push)?.msg as? PushMsg.Ring ?: return emptyList()
        // FCM's TTL is the real gate; a phone clock that's off by a bit must not swallow a call
        if (ring.untilMs < now() - CLOCK_SKEW_MS) return emptyList()
        if (busyInAnotherCall()) return listOf(Effect.QuietNote(BUSY))
        state = CallState.Ringing(ring.callId, ring.untilMs, null, null, null)
        return listOf(Effect.StartRinging, Effect.OpenStream)
    }

    private fun endRing(cause: EndCause): List<Effect> {
        state = CallState.Idle
        return listOf(Effect.StopRinging, Effect.CloseStream, Effect.TelecomEnd(cause))
    }

    private fun ringing(s: CallState.Ringing, input: Input): List<Effect> {
        val c = s.callId
        return when (input) {
            is Input.Stream -> when (val e = input.e) {
                is StreamEvent.Hello ->
                    if (e.ringing == c) {
                        state = s.copy(streamId = e.streamId); emptyList()
                    } else endRing(EndCause.MISSED) // the site isn't ringing this call any more
                is StreamEvent.Ring ->
                    if (e.callId == c) {
                        state = s.copy(caller = e.caller); listOf(Effect.ShowCaller(e.caller))
                    } else emptyList()
                is StreamEvent.Cancel -> if (e.callId == c) endRing(EndCause.MISSED) else emptyList()
                is StreamEvent.Taken -> if (e.callId == c) endRing(EndCause.ANSWERED_ELSEWHERE) else emptyList()
                else -> emptyList()
            }
            is Input.Push -> when (val m = input.msg) {
                is PushMsg.Cancel -> if (m.callId == c) endRing(EndCause.MISSED) else emptyList()
                is PushMsg.Ring -> emptyList() // one call at a time
            }
            Input.Tick -> if (now() > s.untilMs + RING_MARGIN_MS) endRing(EndCause.MISSED) else emptyList()
            Input.Decline, Input.HangUp -> {
                state = CallState.Idle
                listOf(Effect.StopRinging, Effect.PostDecline(c), Effect.CloseStream, Effect.TelecomEnd(EndCause.REJECTED))
            }
            Input.Answer -> {
                val stream = s.streamId
                if (stream != null) {
                    state = CallState.Connecting(c, s.caller, stream, claimed = false)
                    listOf(Effect.StopRinging, Effect.TelecomAnswer, Effect.PostAnswer(c, stream))
                } else {
                    state = s.copy(answerAt = now())
                    listOf(Effect.StopRinging, Effect.TelecomAnswer)
                }
            }
            else -> emptyList()
        }
    }

    /** He answered; the ringer is off; the answer goes out as soon as the stream says hello. */
    private fun waitingForStream(s: CallState.Ringing, input: Input): List<Effect> {
        val c = s.callId
        fun end(note: String, cause: EndCause, vararg first: Effect): List<Effect> {
            state = CallState.Ended(c, note)
            return first.toList() + listOf(Effect.CloseStream, Effect.TelecomEnd(cause))
        }
        return when (input) {
            is Input.Stream -> when (val e = input.e) {
                is StreamEvent.Hello -> when {
                    e.ringing == c -> {
                        state = CallState.Connecting(c, s.caller, e.streamId, claimed = false)
                        listOf(Effect.PostAnswer(c, e.streamId))
                    }
                    e.live == c -> end(TAKEN, EndCause.ANSWERED_ELSEWHERE)
                    else -> end(GONE, EndCause.REMOTE)
                }
                is StreamEvent.Ring -> if (e.callId == c) {
                    state = s.copy(caller = e.caller); listOf(Effect.ShowCaller(e.caller))
                } else emptyList()
                is StreamEvent.Taken -> if (e.callId == c) end(TAKEN, EndCause.ANSWERED_ELSEWHERE) else emptyList()
                is StreamEvent.Cancel -> if (e.callId == c) end(GONE, EndCause.REMOTE) else emptyList()
                else -> emptyList()
            }
            is Input.Push -> {
                val m = input.msg
                if (m is PushMsg.Cancel && m.callId == c) end(GONE, EndCause.REMOTE) else emptyList()
            }
            Input.Tick ->
                if (now() - s.answerAt!! > STREAM_WAIT_MS) end(NO_SITE, EndCause.ERROR, Effect.PostDecline(c)) else emptyList()
            Input.HangUp, Input.Decline -> {
                state = CallState.Ended(c, null)
                listOf(Effect.PostDecline(c), Effect.CloseStream, Effect.TelecomEnd(EndCause.LOCAL))
            }
            else -> emptyList()
        }
    }

    private fun inCall(c: String, caller: Caller?, stream: String, s: CallState, input: Input): List<Effect> {
        val claimed = s is CallState.Talking || (s is CallState.Connecting && s.claimed)
        fun end(note: String?, cause: EndCause, vararg first: Effect): List<Effect> {
            state = CallState.Ended(c, note)
            return first.toList() + listOf(Effect.EndPeer, Effect.CloseStream, Effect.TelecomEnd(cause))
        }
        return when (input) {
            is Input.AnswerReply -> {
                if (s !is CallState.Connecting || s.claimed) return emptyList()
                when (input.status) {
                    200 -> {
                        state = s.copy(claimed = true); listOf(Effect.StartPeer(input.iceServers))
                    }
                    409 -> {
                        state = CallState.Ended(c, TAKEN)
                        listOf(Effect.CloseStream, Effect.TelecomEnd(EndCause.ANSWERED_ELSEWHERE))
                    }
                    404 -> {
                        state = CallState.Ended(c, GONE)
                        listOf(Effect.CloseStream, Effect.TelecomEnd(EndCause.REMOTE))
                    }
                    // no answer from the site: the ring times out there and they leave a voice message
                    else -> {
                        state = CallState.Ended(c, NO_SITE)
                        listOf(Effect.PostDecline(c), Effect.CloseStream, Effect.TelecomEnd(EndCause.ERROR))
                    }
                }
            }
            Input.PeerConnected -> {
                if (s is CallState.Connecting && s.claimed) state = CallState.Talking(c, caller, stream, now())
                emptyList()
            }
            Input.PeerFailed -> when {
                s is CallState.Talking -> end(DROPPED, EndCause.ERROR, Effect.PostHangup(c, stream, failed = false))
                claimed -> end(NO_SOUND, EndCause.ERROR, Effect.PostHangup(c, stream, failed = true))
                else -> emptyList()
            }
            Input.HangUp, Input.Decline -> when {
                s is CallState.Talking -> end(null, EndCause.LOCAL, Effect.PostHangup(c, stream, failed = false))
                claimed -> end(null, EndCause.LOCAL, Effect.PostHangup(c, stream, failed = true))
                else -> end(null, EndCause.LOCAL, Effect.PostDecline(c))
            }
            Input.OfferGone -> end(GONE, EndCause.REMOTE)
            is Input.Stream -> when (val e = input.e) {
                is StreamEvent.Hangup -> if (e.callId == c) {
                    val note = when (e.reason) {
                        "cap" -> "The call reached 30 minutes and ended."
                        "failed" -> NO_SOUND
                        else -> "${caller?.name?.takeIf { it.isNotBlank() } ?: "They"} hung up."
                    }
                    end(note, EndCause.REMOTE)
                } else emptyList()
                is StreamEvent.Hello ->
                    if (e.live == c || e.ringing == c) {
                        // the stream came back: the same call, a new stream id
                        state = when (s) {
                            is CallState.Talking -> s.copy(streamId = e.streamId)
                            is CallState.Connecting -> s.copy(streamId = e.streamId)
                            else -> s
                        }
                        emptyList()
                    } else end("The call ended while the phone was reconnecting.", EndCause.REMOTE)
                is StreamEvent.Ring -> {
                    if (e.callId == c) state = when (s) {
                        is CallState.Talking -> s.copy(caller = e.caller)
                        is CallState.Connecting -> s.copy(caller = e.caller)
                        else -> s
                    }
                    if (e.callId == c) listOf(Effect.ShowCaller(e.caller)) else emptyList()
                }
                else -> emptyList() // its own cancel and taken, and the WebRTC answer and ice (the service routes those)
            }
            else -> emptyList() // a push (its own cancel, another ring), a tick, Answer again
        }
    }

    companion object {
        const val RING_MARGIN_MS = 5_000L
        const val STREAM_WAIT_MS = 5_000L
        const val CLOCK_SKEW_MS = 60_000L

        private const val BUSY = "A site call came in while you were on another call. It's in Calls."
        private const val TAKEN = "Answered on another device."
        private const val GONE = "They're not on the line any more."
        private const val NO_SITE = "Couldn't reach the site, so they're leaving a voice message."
        private const val NO_SOUND = "No sound got through, so they're leaving a voice message."
        private const val DROPPED = "The connection dropped."
    }
}
