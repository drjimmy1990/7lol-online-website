package online.hlol.calls.call

import android.content.Context
import kotlinx.coroutines.suspendCancellableCoroutine
import org.webrtc.AudioSource
import org.webrtc.AudioTrack
import org.webrtc.DataChannel
import org.webrtc.IceCandidate
import org.webrtc.MediaConstraints
import org.webrtc.MediaStream
import org.webrtc.PeerConnection
import org.webrtc.PeerConnectionFactory
import org.webrtc.RtpReceiver
import org.webrtc.SdpObserver
import org.webrtc.SessionDescription
import org.webrtc.audio.JavaAudioDeviceModule
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/**
 * The call's audio: one WebRTC peer connection, audio only, Unified Plan. The phone makes the offer,
 * as the admin page does; the caller's browser answers. Hardware echo cancelling and noise
 * suppression are on. Made only after the mic foreground is up (see RingService).
 */
class PeerSession(context: Context, iceServers: List<IceServerJson>, private val listener: Listener) {
    interface Listener {
        fun onLocalCandidate(c: IceCandidateJson)
        fun onConnected()
        fun onFailed()
    }

    private val buffer = CandidateBuffer()
    private val adm: JavaAudioDeviceModule
    private val factory: PeerConnectionFactory
    private val source: AudioSource
    private val track: AudioTrack
    private val pc: PeerConnection
    @Volatile private var closed = false
    @Volatile private var connected = false

    private val observer = object : PeerConnection.Observer {
        override fun onIceCandidate(c: IceCandidate) {
            if (!closed) listener.onLocalCandidate(IceCandidateJson(c.sdp, c.sdpMid, c.sdpMLineIndex))
        }

        override fun onConnectionChange(state: PeerConnection.PeerConnectionState) {
            if (closed) return
            when (state) {
                PeerConnection.PeerConnectionState.CONNECTED -> if (!connected) {
                    connected = true
                    listener.onConnected()
                }
                PeerConnection.PeerConnectionState.FAILED -> listener.onFailed()
                else -> Unit // DISCONNECTED often recovers on its own; FAILED is the end
            }
        }

        override fun onSignalingChange(state: PeerConnection.SignalingState) = Unit
        override fun onIceConnectionChange(state: PeerConnection.IceConnectionState) = Unit
        override fun onIceConnectionReceivingChange(receiving: Boolean) = Unit
        override fun onIceGatheringChange(state: PeerConnection.IceGatheringState) = Unit
        override fun onIceCandidatesRemoved(candidates: Array<out IceCandidate>) = Unit
        override fun onAddStream(stream: MediaStream) = Unit
        override fun onRemoveStream(stream: MediaStream) = Unit
        override fun onDataChannel(channel: DataChannel) = Unit
        override fun onRenegotiationNeeded() = Unit
        override fun onAddTrack(receiver: RtpReceiver, streams: Array<out MediaStream>) = Unit
    }

    init {
        ensureInitialized(context.applicationContext)
        adm = JavaAudioDeviceModule.builder(context.applicationContext)
            .setUseHardwareAcousticEchoCanceler(true)
            .setUseHardwareNoiseSuppressor(true)
            .createAudioDeviceModule()
        factory = PeerConnectionFactory.builder().setAudioDeviceModule(adm).createPeerConnectionFactory()
        val servers = iceServers.map { s ->
            PeerConnection.IceServer.builder(s.urls)
                .apply {
                    s.username?.let { setUsername(it) }
                    s.credential?.let { setPassword(it) }
                }
                .createIceServer()
        }
        val config = PeerConnection.RTCConfiguration(servers).apply {
            sdpSemantics = PeerConnection.SdpSemantics.UNIFIED_PLAN
            continualGatheringPolicy = PeerConnection.ContinualGatheringPolicy.GATHER_CONTINUALLY
        }
        pc = factory.createPeerConnection(config, observer) ?: error("WebRTC refused the peer connection")
        source = factory.createAudioSource(MediaConstraints())
        track = factory.createAudioTrack("audio0", source)
        pc.addTrack(track, listOf("call"))
    }

    /** The local SDP, already set as the local description. */
    suspend fun createOffer(): String {
        val constraints = MediaConstraints().apply {
            mandatory.add(MediaConstraints.KeyValuePair("OfferToReceiveAudio", "true"))
        }
        val offer = suspendCancellableCoroutine { cont ->
            pc.createOffer(object : SdpAdapter() {
                override fun onCreateSuccess(sdp: SessionDescription) = cont.resume(sdp)
                override fun onCreateFailure(error: String?) = cont.resumeWithException(IllegalStateException(error))
            }, constraints)
        }
        suspendCancellableCoroutine { cont ->
            pc.setLocalDescription(object : SdpAdapter() {
                override fun onSetSuccess() = cont.resume(Unit)
                override fun onSetFailure(error: String?) = cont.resumeWithException(IllegalStateException(error))
            }, offer)
        }
        return offer.description
    }

    fun setRemoteAnswer(sdp: String) {
        if (closed) return
        pc.setRemoteDescription(object : SdpAdapter() {
            override fun onSetSuccess() {
                if (closed) return
                for (c in buffer.remoteSet()) apply(c)
            }

            override fun onSetFailure(error: String?) {
                if (!closed) listener.onFailed()
            }
        }, SessionDescription(SessionDescription.Type.ANSWER, sdp))
    }

    fun addRemote(c: IceCandidateJson) {
        if (closed) return
        if (buffer.add(c)) apply(c)
    }

    private fun apply(c: IceCandidateJson) {
        pc.addIceCandidate(IceCandidate(c.sdpMid ?: "0", c.sdpMLineIndex ?: 0, c.candidate))
    }

    fun setMuted(muted: Boolean) {
        if (!closed) track.setEnabled(!muted)
    }

    fun close() {
        if (closed) return
        closed = true
        buffer.clear()
        runCatching { pc.dispose() } // disposes the track with its transceiver
        runCatching { source.dispose() }
        runCatching { factory.dispose() }
        runCatching { adm.release() }
    }

    private open class SdpAdapter : SdpObserver {
        override fun onCreateSuccess(sdp: SessionDescription) = Unit
        override fun onSetSuccess() = Unit
        override fun onCreateFailure(error: String?) = Unit
        override fun onSetFailure(error: String?) = Unit
    }

    private companion object {
        @Volatile var initialized = false

        @Synchronized
        fun ensureInitialized(context: Context) {
            if (initialized) return
            PeerConnectionFactory.initialize(PeerConnectionFactory.InitializationOptions.builder(context).createInitializationOptions())
            initialized = true
        }
    }
}
