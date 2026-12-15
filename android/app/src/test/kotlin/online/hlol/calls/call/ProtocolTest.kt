package online.hlol.calls.call

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.int
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Test

class ProtocolTest {
    private val id = "6f1c2b9e-1111-4a2b-9c3d-123456789abc"

    @Test
    fun parsePush_ring() {
        assertEquals(PushMsg.Ring(id, 1_700_000_000_000), parsePush(mapOf("t" to "ring", "call" to id, "until" to "1700000000000")))
    }

    @Test
    fun parsePush_cancel_ignores_extra_keys() {
        assertEquals(PushMsg.Cancel(id), parsePush(mapOf("t" to "cancel", "call" to id, "extra" to "x")))
    }

    @Test
    fun parsePush_rejects_bad_input() {
        assertNull("until not a number", parsePush(mapOf("t" to "ring", "call" to id, "until" to "soon")))
        assertNull("unknown t", parsePush(mapOf("t" to "dance", "call" to id)))
        assertNull("call not a uuid", parsePush(mapOf("t" to "cancel", "call" to "x")))
        assertNull("no call", parsePush(mapOf("t" to "cancel")))
    }

    @Test
    fun parseStream_hello() {
        assertEquals(
            StreamEvent.Hello("s1", null, id),
            parseStream("hello", """{"streamId":"s1","live":null,"ringing":"$id"}"""),
        )
        assertEquals(StreamEvent.Hello("s1", id, null), parseStream("hello", """{"streamId":"s1","live":"$id"}"""))
    }

    @Test
    fun parseStream_ring_fills_the_caller() {
        val e = parseStream("ring", """{"id":"$id","name":"منى","contact":"+201012345678","email":"","context":"عايز سيستم","ms":34000}""")
        assertEquals(StreamEvent.Ring(id, Caller("منى", "+201012345678", "", "عايز سيستم"), 34_000), e)
    }

    @Test
    fun parseStream_the_other_events() {
        assertEquals(StreamEvent.Cancel(id, "timeout"), parseStream("cancel", """{"callId":"$id","reason":"timeout"}"""))
        assertEquals(StreamEvent.Taken(id), parseStream("taken", """{"callId":"$id"}"""))
        assertEquals(StreamEvent.Answer(id, "v=0"), parseStream("answer", """{"callId":"$id","sdp":"v=0"}"""))
        assertEquals(
            StreamEvent.Ice(id, IceCandidateJson("candidate:1 1 udp 1 1.2.3.4 5 typ host", "0", 0)),
            parseStream("ice", """{"callId":"$id","candidate":{"candidate":"candidate:1 1 udp 1 1.2.3.4 5 typ host","sdpMid":"0","sdpMLineIndex":0}}"""),
        )
        assertEquals(StreamEvent.Hangup(id, "cap"), parseStream("hangup", """{"callId":"$id","reason":"cap"}"""))
    }

    @Test
    fun parseStream_rejects_unknown_and_bad_json() {
        assertNull(parseStream("dance", """{"callId":"$id"}"""))
        assertNull(parseStream("hello", "not json"))
        assertNull(parseStream("ring", """{"name":"no id"}"""))
    }

    @Test
    fun candidateToJson_matches_the_server_schema() {
        val o = Json.parseToJsonElement(candidateToJson(IceCandidateJson("candidate:x", "0", 0))).jsonObject
        assertEquals("candidate:x", o["candidate"]!!.jsonPrimitive.content)
        assertEquals("0", o["sdpMid"]!!.jsonPrimitive.content)
        assertEquals(0, o["sdpMLineIndex"]!!.jsonPrimitive.int)
        val bare = Json.parseToJsonElement(candidateToJson(IceCandidateJson("candidate:y", null, null))).jsonObject
        assertFalse("no null keys: the server's schema takes them as optional, not null", bare.containsKey("sdpMid") || bare.containsKey("sdpMLineIndex"))
    }

    @Test
    fun parseIceServers_takes_a_string_or_a_list() {
        val servers = parseIceServers(
            """[{"urls":"stun:stun.example:3478"},{"urls":["turn:turn.example:3478?transport=udp","turns:turn.example:5349"],"username":"u","credential":"c"}]""",
        )
        assertEquals(
            listOf(
                IceServerJson(listOf("stun:stun.example:3478"), null, null),
                IceServerJson(listOf("turn:turn.example:3478?transport=udp", "turns:turn.example:5349"), "u", "c"),
            ),
            servers,
        )
        assertEquals(servers, parseIceServers("""{"iceServers":[{"urls":"stun:stun.example:3478"},{"urls":["turn:turn.example:3478?transport=udp","turns:turn.example:5349"],"username":"u","credential":"c"}]}"""))
        assertEquals(emptyList<IceServerJson>(), parseIceServers("nope"))
    }
}
