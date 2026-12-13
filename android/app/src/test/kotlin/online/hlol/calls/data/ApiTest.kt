package online.hlol.calls.data

import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.OkHttpClient
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.SocketPolicy
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.util.concurrent.TimeUnit

private class FakeAuth(var t: String? = null, var id: String? = null) : DeviceAuth {
    var cleared = 0
    override fun token() = t
    override fun deviceId() = id
    override fun save(deviceId: String, token: String) {
        id = deviceId; t = token
    }
    override fun clear() {
        cleared++; id = null; t = null
    }
}

class ApiTest {
    private val server = MockWebServer()
    private val token = "a".repeat(64)
    private val deviceId = "6f1c2b9e-1111-4a2b-9c3d-123456789abc"
    private lateinit var auth: FakeAuth
    private lateinit var api: Api

    @Before
    fun start() {
        server.start()
        auth = FakeAuth()
        val http = OkHttpClient.Builder().connectTimeout(2, TimeUnit.SECONDS).readTimeout(2, TimeUnit.SECONDS).build()
        api = Api(server.url("/").toString().trimEnd('/'), auth, http)
    }

    @After
    fun stop() {
        runCatching { server.shutdown() }
    }

    @Test
    fun pair_saves_the_token_on_201() = runBlocking {
        server.enqueue(MockResponse().setResponseCode(201).setBody("""{"deviceId":"$deviceId","token":"$token"}"""))
        assertEquals(PairResult.Ok(deviceId), api.pair("ABCD-EFGH", "Xiaomi 13", "f".repeat(40)))
        val req = server.takeRequest()
        assertEquals("POST", req.method)
        assertEquals("/api/app/pair", req.path)
        val body = Json.parseToJsonElement(req.body.readUtf8()).jsonObject
        assertEquals("ABCD-EFGH", body["code"]!!.jsonPrimitive.content)
        assertEquals("Xiaomi 13", body["name"]!!.jsonPrimitive.content)
        assertEquals("f".repeat(40), body["fcmToken"]!!.jsonPrimitive.content)
        assertEquals(token, auth.token())
        assertEquals(deviceId, auth.deviceId())
    }

    @Test
    fun pair_maps_the_errors() = runBlocking {
        for ((code, want) in listOf(401 to PairResult.BadCode, 409 to PairResult.TooMany, 429 to PairResult.Limited)) {
            server.enqueue(MockResponse().setResponseCode(code).setBody("""{"error":"x"}"""))
            assertEquals("HTTP $code", want, api.pair("ABCD-EFGH", "Xiaomi 13", "f".repeat(40)))
        }
        assertNull("no token saved on a failure", auth.token())
    }

    @Test
    fun pair_offline() = runBlocking {
        server.enqueue(MockResponse().setSocketPolicy(SocketPolicy.DISCONNECT_AT_START))
        assertEquals(PairResult.Offline, api.pair("ABCD-EFGH", "Xiaomi 13", "f".repeat(40)))
        server.shutdown()
        assertEquals(PairResult.Offline, api.pair("ABCD-EFGH", "Xiaomi 13", "f".repeat(40)))
    }

    @Test
    fun settings_sends_the_device_header_and_parses() = runBlocking {
        auth.save(deviceId, token)
        server.enqueue(MockResponse().setBody("""{"aiEnabled":true,"ownerAvailable":false,"aiConfigured":true,"relay":false}"""))
        assertEquals(Settings(aiEnabled = true, ownerAvailable = false, aiConfigured = true, relay = false), api.settings())
        val req = server.takeRequest()
        assertEquals("GET", req.method)
        assertEquals("/api/admin/calls/settings", req.path)
        assertEquals(token, req.getHeader("x-device-token"))
        assertFalse(api.unpaired.value)
    }

    @Test
    fun setSettings_posts_only_what_changes() = runBlocking {
        auth.save(deviceId, token)
        server.enqueue(MockResponse().setBody("""{"aiEnabled":true,"ownerAvailable":true,"aiConfigured":true,"relay":true}"""))
        assertEquals(Settings(true, true, true, true), api.setSettings(ownerAvailable = true))
        val req = server.takeRequest()
        assertEquals("POST", req.method)
        assertEquals(token, req.getHeader("x-device-token"))
        assertEquals(buildJsonObject { put("ownerAvailable", true) }, Json.parseToJsonElement(req.body.readUtf8()))
    }

    @Test
    fun a_401_with_a_token_unpairs() = runBlocking {
        auth.save(deviceId, token)
        server.enqueue(MockResponse().setResponseCode(401).setBody("""{"error":"Unauthorized"}"""))
        assertNull(api.settings())
        assertEquals(1, auth.cleared)
        assertNull(auth.token())
        assertTrue(api.unpaired.value)
    }

    @Test
    fun a_503_keeps_the_token() = runBlocking {
        auth.save(deviceId, token)
        server.enqueue(MockResponse().setResponseCode(503).setBody("""{"error":"server"}"""))
        assertNull(api.settings())
        assertEquals(0, auth.cleared)
        assertFalse(api.unpaired.value)
    }

    @Test
    fun live_sends_the_body_unchanged() = runBlocking {
        auth.save(deviceId, token)
        server.enqueue(MockResponse().setResponseCode(409).setBody("""{"error":"taken"}"""))
        val body = buildJsonObject {
            put("action", "answer"); put("callId", deviceId); put("streamId", "s1")
        }
        val (status, reply) = api.live(body)
        assertEquals(409, status)
        assertEquals(JsonPrimitive("taken"), reply!!["error"])
        val req = server.takeRequest()
        assertEquals("/api/admin/calls/live", req.path)
        assertEquals(token, req.getHeader("x-device-token"))
        assertEquals(body, Json.parseToJsonElement(req.body.readUtf8()))
    }

    @Test
    fun updateDevice_and_unpair() = runBlocking {
        auth.save(deviceId, token)
        server.enqueue(MockResponse().setBody("""{"ok":true,"deviceId":"$deviceId"}"""))
        assertTrue(api.updateDevice(fcmToken = "g".repeat(40)))
        val up = server.takeRequest()
        assertEquals("/api/app/device", up.path)
        assertEquals("POST", up.method)
        assertEquals(buildJsonObject { put("fcmToken", "g".repeat(40)) }, Json.parseToJsonElement(up.body.readUtf8()))
        server.enqueue(MockResponse().setBody("""{"ok":true}"""))
        assertTrue(api.unpair())
        assertEquals("DELETE", server.takeRequest().method)
        assertNull("unpair forgets the token", auth.token())
    }
}
