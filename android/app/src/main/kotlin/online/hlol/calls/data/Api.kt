package online.hlol.calls.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException

sealed interface PairResult {
    data class Ok(val deviceId: String) : PairResult
    data object BadCode : PairResult
    data object TooMany : PairResult
    data object Limited : PairResult
    data object Offline : PairResult
}

data class Settings(val aiEnabled: Boolean, val ownerAvailable: Boolean, val aiConfigured: Boolean, val relay: Boolean)

/** The site's routes a paired phone may call (the plan's API contract). Never throws. */
class Api(private val baseUrl: String, private val auth: DeviceAuth, private val http: OkHttpClient) {
    private val json = Json { ignoreUnknownKeys = true }
    private val jsonType = "application/json".toMediaType()
    private val _unpaired = MutableStateFlow(false)

    /** True after any 401 to a request that carried a token: the site forgot this phone, and so did we. */
    val unpaired: StateFlow<Boolean> = _unpaired.asStateFlow()

    private class Reply(val status: Int, val body: JsonObject?)

    private suspend fun call(method: String, path: String, body: JsonObject? = null, withToken: Boolean = true): Reply? =
        withContext(Dispatchers.IO) {
            val token = if (withToken) auth.token() ?: return@withContext null else null
            val req = Request.Builder().url(baseUrl + path)
                .method(method, body?.toString()?.toRequestBody(jsonType))
                .apply { if (token != null) header(DEVICE_HEADER, token) }
                .build()
            try {
                http.newCall(req).execute().use { res ->
                    val text = res.body?.string().orEmpty()
                    val parsed = runCatching { json.parseToJsonElement(text) as? JsonObject }.getOrNull()
                    if (res.code == 401 && token != null) {
                        auth.clear()
                        _unpaired.value = true
                    }
                    Reply(res.code, parsed)
                }
            } catch (e: IOException) {
                null
            }
        }

    private fun JsonObject.str(key: String) = (this[key] as? JsonPrimitive)?.takeIf { it.isString }?.content
    private fun JsonObject.bool(key: String) = (this[key] as? JsonPrimitive)?.booleanOrNull

    suspend fun pair(code: String, name: String, fcmToken: String): PairResult {
        val body = buildJsonObject {
            put("code", code); put("name", name); put("fcmToken", fcmToken)
        }
        val r = call("POST", "/api/app/pair", body, withToken = false) ?: return PairResult.Offline
        return when (r.status) {
            201 -> {
                val id = r.body?.str("deviceId")
                val token = r.body?.str("token")
                if (id == null || token == null) return PairResult.Offline
                auth.save(id, token)
                _unpaired.value = false
                PairResult.Ok(id)
            }
            401, 400 -> PairResult.BadCode // 400: a code too long to be one
            409 -> PairResult.TooMany
            429 -> PairResult.Limited
            else -> PairResult.Offline
        }
    }

    suspend fun updateDevice(fcmToken: String? = null, name: String? = null): Boolean {
        val body = buildJsonObject {
            fcmToken?.let { put("fcmToken", it) }
            name?.let { put("name", it) }
        }
        return call("POST", "/api/app/device", body)?.status == 200
    }

    /** Tells the site to forget this phone, then forgets the token here whatever the answer. */
    suspend fun unpair(): Boolean {
        val ok = call("DELETE", "/api/app/device")?.status == 200
        auth.clear()
        return ok
    }

    private fun settingsOf(r: Reply?): Settings? {
        val b = r?.takeIf { it.status == 200 }?.body ?: return null
        return Settings(
            aiEnabled = b.bool("aiEnabled") ?: return null,
            ownerAvailable = b.bool("ownerAvailable") ?: return null,
            aiConfigured = b.bool("aiConfigured") ?: false,
            relay = b.bool("relay") ?: false,
        )
    }

    suspend fun settings(): Settings? = settingsOf(call("GET", "/api/admin/calls/settings"))

    suspend fun setSettings(aiEnabled: Boolean? = null, ownerAvailable: Boolean? = null): Settings? {
        val body = buildJsonObject {
            aiEnabled?.let { put("aiEnabled", it) }
            ownerAvailable?.let { put("ownerAvailable", it) }
        }
        return settingsOf(call("POST", "/api/admin/calls/settings", body))
    }

    /** POST /api/admin/calls/live with the body as given. Status 0: no answer from the site. */
    suspend fun live(body: JsonObject): Pair<Int, JsonObject?> {
        val r = call("POST", "/api/admin/calls/live", body) ?: return 0 to null
        return r.status to r.body
    }

    companion object {
        const val DEVICE_HEADER = "x-device-token"
    }
}
