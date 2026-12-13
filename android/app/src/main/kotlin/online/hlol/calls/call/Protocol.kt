package online.hlol.calls.call

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.longOrNull
import kotlinx.serialization.json.put

/**
 * What the site sends the calls app: FCM data (`ring`, `cancel`; never a name or a number) and the
 * admin calls stream's events, the same ones the admin page gets. Plain Kotlin, no Android.
 */

private val UUID_RE = Regex("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")
private val json = Json { ignoreUnknownKeys = true }

sealed interface PushMsg {
    data class Ring(val callId: String, val untilMs: Long) : PushMsg
    data class Cancel(val callId: String) : PushMsg
}

fun parsePush(data: Map<String, String>): PushMsg? {
    val call = data["call"]?.takeIf { UUID_RE.matches(it) } ?: return null
    return when (data["t"]) {
        "ring" -> data["until"]?.toLongOrNull()?.let { PushMsg.Ring(call, it) }
        "cancel" -> PushMsg.Cancel(call)
        else -> null
    }
}

data class Caller(val name: String, val contact: String, val email: String, val context: String)
data class IceCandidateJson(val candidate: String, val sdpMid: String?, val sdpMLineIndex: Int?)
data class IceServerJson(val urls: List<String>, val username: String?, val credential: String?)

sealed interface StreamEvent {
    data class Hello(val streamId: String, val live: String?, val ringing: String?) : StreamEvent
    data class Ring(val callId: String, val caller: Caller, val ms: Long) : StreamEvent
    data class Taken(val callId: String) : StreamEvent
    data class Cancel(val callId: String, val reason: String) : StreamEvent
    data class Answer(val callId: String, val sdp: String) : StreamEvent
    data class Ice(val callId: String, val candidate: IceCandidateJson) : StreamEvent
    data class Hangup(val callId: String, val reason: String) : StreamEvent
}

private fun JsonObject.str(key: String): String? = (this[key] as? JsonPrimitive)?.takeIf { it.isString }?.content

private fun parseObject(text: String): JsonObject? = try {
    json.parseToJsonElement(text) as? JsonObject
} catch (e: Exception) {
    null
}

private fun candidateOf(e: JsonElement?): IceCandidateJson? {
    val o = e as? JsonObject ?: return null
    return IceCandidateJson(o.str("candidate") ?: return null, o.str("sdpMid"), (o["sdpMLineIndex"] as? JsonPrimitive)?.intOrNull)
}

fun parseStream(event: String, json: String): StreamEvent? {
    val o = parseObject(json) ?: return null
    return when (event) {
        "hello" -> StreamEvent.Hello(o.str("streamId") ?: return null, o.str("live"), o.str("ringing"))
        "ring" -> StreamEvent.Ring(
            o.str("id") ?: return null,
            Caller(o.str("name") ?: "", o.str("contact") ?: "", o.str("email") ?: "", o.str("context") ?: ""),
            (o["ms"] as? JsonPrimitive)?.longOrNull ?: 0L,
        )
        "taken" -> StreamEvent.Taken(o.str("callId") ?: return null)
        "cancel" -> StreamEvent.Cancel(o.str("callId") ?: return null, o.str("reason") ?: "")
        "answer" -> StreamEvent.Answer(o.str("callId") ?: return null, o.str("sdp") ?: return null)
        "ice" -> StreamEvent.Ice(o.str("callId") ?: return null, candidateOf(o["candidate"]) ?: return null)
        "hangup" -> StreamEvent.Hangup(o.str("callId") ?: return null, o.str("reason") ?: "")
        else -> null
    }
}

/** The shape `signalSchema.candidate` takes: optional keys are left out, never null. */
fun candidateToJson(c: IceCandidateJson): String = buildJsonObject {
    put("candidate", c.candidate)
    c.sdpMid?.let { put("sdpMid", it) }
    c.sdpMLineIndex?.let { put("sdpMLineIndex", it) }
}.toString()

/** The `iceServers` of the answer reply (a list, or an object holding one); `urls` is a string or a list. */
fun parseIceServers(json: String): List<IceServerJson> {
    val root = try {
        Json.parseToJsonElement(json)
    } catch (e: Exception) {
        return emptyList()
    }
    val list = when (root) {
        is JsonArray -> root
        is JsonObject -> root["iceServers"] as? JsonArray ?: return emptyList()
        else -> return emptyList()
    }
    return list.mapNotNull { e ->
        val o = e as? JsonObject ?: return@mapNotNull null
        val urls = when (val u = o["urls"]) {
            is JsonPrimitive -> if (u.isString) listOf(u.content) else emptyList()
            is JsonArray -> u.mapNotNull { (it as? JsonPrimitive)?.takeIf { p -> p.isString }?.content }
            JsonNull, null -> emptyList()
            else -> emptyList()
        }
        if (urls.isEmpty()) null else IceServerJson(urls, o.str("username"), o.str("credential"))
    }
}
