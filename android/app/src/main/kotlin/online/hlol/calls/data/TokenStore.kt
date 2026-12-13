package online.hlol.calls.data

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * The device token, encrypted with AES-256-GCM under an Android Keystore key that never leaves the
 * phone. The IV and the ciphertext live in SharedPreferences "auth"; the device id isn't secret.
 */
class TokenStore(context: Context) : DeviceAuth {
    private val prefs = context.getSharedPreferences("auth", Context.MODE_PRIVATE)
    @Volatile private var cached: String? = null
    private val _paired = MutableStateFlow(false)

    /** Whether a token is stored; the app shows the pair screen when it isn't. */
    val paired: StateFlow<Boolean> = _paired.asStateFlow()

    init {
        _paired.value = token() != null
    }

    private fun key(): SecretKey {
        val ks = KeyStore.getInstance(KEYSTORE).apply { load(null) }
        (ks.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE)
        gen.init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build(),
        )
        return gen.generateKey()
    }

    @Synchronized
    override fun token(): String? {
        cached?.let { return it }
        val iv = prefs.getString("iv", null) ?: return null
        val ct = prefs.getString("ct", null) ?: return null
        return try {
            val c = Cipher.getInstance(TRANSFORM)
            c.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)))
            String(c.doFinal(Base64.decode(ct, Base64.NO_WRAP)), Charsets.UTF_8).also { cached = it }
        } catch (e: Exception) {
            // the key is gone (a restore to a new phone, a wiped keystore): pair again
            clear()
            null
        }
    }

    override fun deviceId(): String? = prefs.getString("id", null)

    @Synchronized
    override fun save(deviceId: String, token: String) {
        val c = Cipher.getInstance(TRANSFORM)
        c.init(Cipher.ENCRYPT_MODE, key())
        prefs.edit()
            .putString("id", deviceId)
            .putString("iv", Base64.encodeToString(c.iv, Base64.NO_WRAP))
            .putString("ct", Base64.encodeToString(c.doFinal(token.toByteArray(Charsets.UTF_8)), Base64.NO_WRAP))
            .commit()
        cached = token
        _paired.value = true
    }

    @Synchronized
    override fun clear() {
        cached = null
        prefs.edit().clear().commit()
        _paired.value = false
    }

    private companion object {
        const val KEYSTORE = "AndroidKeyStore"
        const val ALIAS = "hlol-device-token"
        const val TRANSFORM = "AES/GCM/NoPadding"
    }
}
