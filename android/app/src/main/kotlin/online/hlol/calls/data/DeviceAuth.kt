package online.hlol.calls.data

/** The phone's pairing: the device id and the 64-hex device token the site gave it. */
interface DeviceAuth {
    fun token(): String?
    fun deviceId(): String?
    fun save(deviceId: String, token: String)
    fun clear()
}
