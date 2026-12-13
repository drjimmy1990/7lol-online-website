package online.hlol.calls.call

import android.Manifest
import android.app.Notification
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.telecom.DisconnectCause
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.core.telecom.CallAttributesCompat
import androidx.core.telecom.CallEndpointCompat
import androidx.core.telecom.CallsManager
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import online.hlol.calls.BuildConfig
import online.hlol.calls.app
import online.hlol.calls.data.LiveStream

/**
 * Owns one call from the FCM ring to the hang-up: a [CallMachine] whose effects run here (the
 * ringer, the admin stream, Telecom, the site's routes; WebRTC comes in with Task 10).
 * Everything that touches the machine runs on the main thread.
 */
class RingService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var machine = newMachine()
    private lateinit var ringer: Ringer
    private var stream: LiveStream? = null
    private var telecom = Channel<TelecomCmd>(Channel.UNLIMITED)
    private var callJob: Job? = null
    private var finishJob: Job? = null
    private var tickJob: Job? = null

    private sealed interface TelecomCmd {
        data object Answer : TelecomCmd
        data class End(val code: Int) : TelecomCmd
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
        ringer = Ringer(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_RING -> newRing(intent.getStringExtra(EXTRA_CALL), intent.getLongExtra(EXTRA_UNTIL, 0L))
            ACTION_DECLINE -> feed(Input.Decline)
            ACTION_HANGUP -> feed(Input.HangUp)
            ACTION_ANSWER -> feed(Input.Answer)
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        ringer.stop()
        stream?.close()
        callJob?.cancel()
        scope.cancel()
        if (instance === this) instance = null
        super.onDestroy()
    }

    private fun newMachine() = CallMachine(now = System::currentTimeMillis, busyInAnotherCall = ::busyInAnotherCall)

    /** On a call already (the phone's own, WhatsApp, a meeting): then the site call doesn't ring here. */
    private fun busyInAnotherCall(): Boolean {
        val mode = getSystemService(AudioManager::class.java).mode
        return mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION ||
            (Build.VERSION.SDK_INT >= 30 && mode == AudioManager.MODE_CALL_SCREENING)
    }

    private fun goForeground(id: Int, n: Notification, type: Int = phoneCallType()): Boolean = try {
        ServiceCompat.startForeground(this, id, n, type)
        true
    } catch (e: Exception) {
        false // Android refused (a background start it didn't allow, a missing permission)
    }

    private fun phoneCallType() = if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_PHONE_CALL else 0

    private fun newRing(callId: String?, untilMs: Long) {
        // startForegroundService needs a startForeground within seconds, whatever happens next
        if (isActive(machine.state)) {
            goForeground(IncomingNotification.ID, currentNotification())
            return // one call at a time
        }
        if (callId == null) {
            quietForeground(null)
            return
        }
        finishJob?.cancel()
        machine = newMachine()
        telecom = Channel(Channel.UNLIMITED)
        val effects = machine.on(Input.Push(PushMsg.Ring(callId, untilMs)))
        publish()
        if (Effect.StartRinging !in effects) {
            quietForeground(effects.filterIsInstance<Effect.QuietNote>().firstOrNull()?.text)
            return
        }
        if (!goForeground(IncomingNotification.ID, IncomingNotification.build(this, callId, null))) {
            couldNotRing()
            return
        }
        addTelecomCall(callId)
        run(effects)
        startTicking()
    }

    /** A ring that won't ring (stale, or he's on another call): the foreground ends at once, a note may stay. */
    private fun quietForeground(note: String?) {
        val n = IncomingNotification.quiet(this, note ?: "A call came in after it had ended.")
        if (goForeground(IncomingNotification.QUIET_ID, n)) {
            ServiceCompat.stopForeground(this, if (note != null) ServiceCompat.STOP_FOREGROUND_DETACH else ServiceCompat.STOP_FOREGROUND_REMOVE)
        }
        stopSelf()
    }

    /** Android or Telecom didn't let the ring start: leave a trace, never a silent miss. */
    private fun couldNotRing() {
        ringer.stop()
        stream?.close()
        stream = null
        notifyQuiet(this, NO_RING)
        machine = newMachine()
        publish()
        finish()
    }

    private fun currentNotification(): Notification = when (val s = machine.state) {
        is CallState.Ringing -> IncomingNotification.build(this, s.callId, s.caller)
        is CallState.Connecting -> IncomingNotification.ongoing(this, s.caller)
        is CallState.Talking -> IncomingNotification.ongoing(this, s.caller)
        else -> IncomingNotification.quiet(this, "Call ended.")
    }

    private fun addTelecomCall(callId: String) {
        val commands = telecom
        callJob = scope.launch {
            try {
                CallsManager(this@RingService).addCall(
                    CallAttributesCompat(
                        displayName = "Call from the site",
                        address = Uri.fromParts("hlol", callId, null),
                        direction = CallAttributesCompat.DIRECTION_INCOMING,
                        callType = CallAttributesCompat.CALL_TYPE_AUDIO_CALL,
                    ),
                    onAnswer = { feed(Input.Answer) },
                    onDisconnect = { feed(if (ringingNotAnswered()) Input.Decline else Input.HangUp) },
                    onSetActive = {},
                    onSetInactive = {},
                ) {
                    val control = this
                    launch {
                        for (cmd in commands) {
                            when (cmd) {
                                TelecomCmd.Answer -> answer(CallAttributesCompat.CALL_TYPE_AUDIO_CALL)
                                is TelecomCmd.End -> {
                                    disconnect(DisconnectCause(cmd.code))
                                    control.cancel() // the call is over: end addCall's scope
                                }
                            }
                        }
                    }
                    launch { availableEndpoints.collect { endpoints.value = it } }
                    launch { currentCallEndpoint.collect { endpoint.value = it } }
                    onCallControl(this)
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                // Telecom refused the call (too many calls, an old build): don't ring without it
                if (isActive(machine.state)) couldNotRing()
            }
        }
    }

    private fun ringingNotAnswered(): Boolean = (machine.state as? CallState.Ringing)?.let { it.answerAt == null } == true

    private fun startTicking() {
        tickJob?.cancel()
        tickJob = scope.launch {
            while (isActive) {
                delay(1_000)
                if (machine.state is CallState.Ringing) handle(Input.Tick)
            }
        }
    }

    /** From any thread: Telecom, the stream, the notification, the call screen. */
    fun feed(input: Input) {
        scope.launch { handle(input) }
    }

    private fun handle(input: Input) {
        onInput(input)
        run(machine.on(input))
        publish()
    }

    private fun publish() {
        _state.value = machine.state
    }

    private fun run(effects: List<Effect>) {
        for (e in effects) when (e) {
            Effect.StartRinging -> ringer.start()
            Effect.StopRinging -> ringer.stop()
            is Effect.ShowCaller ->
                if (canNotify()) NotificationManagerCompat.from(this).notify(IncomingNotification.ID, currentNotification())
            Effect.OpenStream -> openStream()
            Effect.CloseStream -> {
                stream?.close()
                stream = null
            }
            is Effect.PostAnswer -> scope.launch {
                val (status, body) = app.api.live(
                    buildJsonObject { put("action", "answer"); put("callId", e.callId); put("streamId", e.streamId) },
                )
                handle(Input.AnswerReply(status, parseIceServers(body?.toString() ?: "")))
            }
            is Effect.PostDecline -> scope.launch {
                app.api.live(buildJsonObject { put("action", "decline"); put("callId", e.callId) })
            }
            is Effect.PostHangup -> scope.launch {
                app.api.live(
                    buildJsonObject {
                        put("action", "hangup"); put("callId", e.callId); put("streamId", e.streamId); put("failed", e.failed)
                    },
                )
            }
            is Effect.StartPeer -> startPeer(e.iceServers)
            Effect.EndPeer -> endPeer()
            Effect.TelecomAnswer -> {
                telecom.trySend(TelecomCmd.Answer)
                onAnswered()
            }
            is Effect.TelecomEnd -> {
                telecom.trySend(TelecomCmd.End(disconnectCode(e.cause)))
                finish()
            }
            is Effect.Note -> Unit // the call screen reads the note from the Ended state
            is Effect.QuietNote -> notifyQuiet(this, e.text)
        }
    }

    private fun openStream() {
        if (stream != null) return
        val auth = app.auth
        val tab = auth.deviceId() ?: return
        stream = LiveStream(BuildConfig.BASE_URL, auth, app.http, tab) { feed(Input.Stream(it)) }.also { it.open() }
    }

    /** Telecom has the disconnect; the foreground and the notification go a moment later. */
    private fun finish() {
        tickJob?.cancel()
        finishJob?.cancel()
        finishJob = scope.launch {
            delay(1_000)
            callJob?.cancel()
            callJob = null
            ServiceCompat.stopForeground(this@RingService, ServiceCompat.STOP_FOREGROUND_REMOVE)
            stopSelf()
        }
    }

    private fun canNotify() = Build.VERSION.SDK_INT < 33 ||
        ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    // ---- the call's audio (Task 10) ----

    /** Inputs the machine doesn't take itself: the WebRTC answer and ICE from the stream. */
    private fun onInput(@Suppress("UNUSED_PARAMETER") input: Input) = Unit

    private fun onCallControl(@Suppress("UNUSED_PARAMETER") control: androidx.core.telecom.CallControlScope) = Unit

    private fun onAnswered() = Unit

    private fun startPeer(@Suppress("UNUSED_PARAMETER") servers: List<IceServerJson>) = Unit

    private fun endPeer() = Unit

    companion object {
        const val ACTION_RING = "online.hlol.calls.RING"
        const val ACTION_DECLINE = "online.hlol.calls.DECLINE"
        const val ACTION_HANGUP = "online.hlol.calls.HANGUP"
        const val ACTION_ANSWER = "online.hlol.calls.ANSWER"
        private const val EXTRA_CALL = "call"
        private const val EXTRA_UNTIL = "until"
        private const val NO_RING = "A call came in but Android didn't let the app ring. Open the app: Ready to ring."

        private val _state = MutableStateFlow<CallState>(CallState.Idle)

        /** The call as the screens see it. */
        val state: StateFlow<CallState> = _state.asStateFlow()

        /** The endpoints Telecom offers (earpiece, speaker, Bluetooth) and the one in use. */
        val endpoints = MutableStateFlow<List<CallEndpointCompat>>(emptyList())
        val endpoint = MutableStateFlow<CallEndpointCompat?>(null)

        @Volatile private var instance: RingService? = null

        private fun isActive(s: CallState) = s is CallState.Ringing || s is CallState.Connecting || s is CallState.Talking

        /** From FCM: a ring starts the service; a cancel only reaches one that's running. */
        fun start(context: Context, msg: PushMsg?) {
            when (msg) {
                null -> return
                is PushMsg.Cancel -> instance?.feed(Input.Push(msg))
                is PushMsg.Ring -> {
                    val running = instance
                    if (running != null && isActive(_state.value)) {
                        running.feed(Input.Push(msg))
                        return
                    }
                    try {
                        ContextCompat.startForegroundService(
                            context,
                            Intent(context, RingService::class.java).setAction(ACTION_RING)
                                .putExtra(EXTRA_CALL, msg.callId).putExtra(EXTRA_UNTIL, msg.untilMs),
                        )
                    } catch (e: Exception) {
                        notifyQuiet(context, NO_RING) // Android 12+ refused a background start
                    }
                }
            }
        }

        /** From the call screen and the notification. */
        fun send(input: Input) {
            instance?.feed(input)
        }

        fun notifyQuiet(context: Context, text: String) {
            if (Build.VERSION.SDK_INT >= 33 &&
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) return
            NotificationManagerCompat.from(context).notify(IncomingNotification.QUIET_ID, IncomingNotification.quiet(context, text))
        }

        /**
         * Telecom takes only LOCAL, REMOTE, REJECTED and MISSED (CallControlScope.disconnect's docs),
         * so "answered elsewhere" goes as REMOTE and an error as LOCAL.
         */
        fun disconnectCode(cause: EndCause): Int = when (cause) {
            EndCause.MISSED -> DisconnectCause.MISSED
            EndCause.REJECTED -> DisconnectCause.REJECTED
            EndCause.ANSWERED_ELSEWHERE, EndCause.REMOTE -> DisconnectCause.REMOTE
            EndCause.LOCAL, EndCause.ERROR -> DisconnectCause.LOCAL
        }
    }
}
