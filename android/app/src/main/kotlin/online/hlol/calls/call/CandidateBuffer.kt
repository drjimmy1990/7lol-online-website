package online.hlol.calls.call

/**
 * The caller's ICE candidates can arrive before their answer does; WebRTC refuses a candidate
 * until the remote description is set, so they wait here and go in, in order, once it is.
 */
class CandidateBuffer {
    private val held = mutableListOf<IceCandidateJson>()
    private var remote = false

    /** True: apply it now. False: held until [remoteSet]. */
    @Synchronized
    fun add(c: IceCandidateJson): Boolean {
        if (remote) return true
        held += c
        return false
    }

    /** The remote description is in: returns the held candidates, in order; later ones apply at once. */
    @Synchronized
    fun remoteSet(): List<IceCandidateJson> {
        remote = true
        return held.toList().also { held.clear() }
    }

    @Synchronized
    fun clear() {
        held.clear()
        remote = false
    }
}
