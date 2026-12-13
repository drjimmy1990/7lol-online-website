package online.hlol.calls.data

import android.os.Handler
import android.os.Looper
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.sse.EventSource
import okhttp3.sse.EventSourceListener
import okhttp3.sse.EventSources
import online.hlol.calls.call.StreamEvent
import online.hlol.calls.call.parseStream
import java.util.concurrent.TimeUnit

/**
 * The admin calls stream, opened only while a ring or a call is on. The server sends `:hb` every
 * 20 s, so 60 s of silence means the line is dead; it reconnects after 3 s with the same `tab`,
 * which lets a call this phone answered survive a drop.
 */
class LiveStream(
    private val baseUrl: String,
    private val auth: DeviceAuth,
    http: OkHttpClient,
    private val tab: String,
    private val onEvent: (StreamEvent) -> Unit,
) {
    private val client = http.newBuilder().readTimeout(60, TimeUnit.SECONDS).build()
    private val main = Handler(Looper.getMainLooper())
    @Volatile private var closed = true
    private var source: EventSource? = null
    private val reconnect = Runnable { connect() }

    fun open() {
        if (!closed) return
        closed = false
        connect()
    }

    fun close() {
        closed = true
        main.removeCallbacks(reconnect)
        source?.cancel()
        source = null
    }

    private fun connect() {
        if (closed) return
        val token = auth.token() ?: return
        val req = Request.Builder()
            .url("$baseUrl/api/admin/calls/live?tab=$tab")
            .header(Api.DEVICE_HEADER, token)
            .header("Accept", "text/event-stream")
            .build()
        source = EventSources.createFactory(client).newEventSource(req, object : EventSourceListener() {
            override fun onEvent(eventSource: EventSource, id: String?, type: String?, data: String) {
                if (closed) return
                parseStream(type ?: "message", data)?.let(onEvent)
            }

            override fun onClosed(eventSource: EventSource) = retry()

            override fun onFailure(eventSource: EventSource, t: Throwable?, response: Response?) {
                // the site forgot this phone: no point retrying; the ring times out on its own
                if (response?.code == 401) {
                    auth.clear()
                    return
                }
                retry()
            }
        })
    }

    private fun retry() {
        if (closed) return
        main.removeCallbacks(reconnect)
        main.postDelayed(reconnect, 3_000)
    }
}
