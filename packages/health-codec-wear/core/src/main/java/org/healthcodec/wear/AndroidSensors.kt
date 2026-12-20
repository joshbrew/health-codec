package org.healthcodec.wear

import android.content.Context
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import org.json.JSONObject

fun usesGranularHealthPermissions(context: Context) = Build.VERSION.SDK_INT >= 36 && context.applicationInfo.targetSdkVersion >= 36
fun heartPermission(context: Context) = if (usesGranularHealthPermissions(context)) "android.permission.health.READ_HEART_RATE" else "android.permission.BODY_SENSORS"
fun samsungPermission(context: Context, id: String): String = when {
    id == "samsung.accelerometer" -> "android.permission.ACTIVITY_RECOGNITION"
    !usesGranularHealthPermissions(context) -> "android.permission.BODY_SENSORS"
    id == "samsung.heart-rate" -> "android.permission.health.READ_HEART_RATE"
    id == "samsung.skin-temperature" || id == "samsung.skin-temperature-on-demand" -> "android.permission.health.READ_SKIN_TEMPERATURE"
    id == "samsung.spo2" -> "android.permission.health.READ_OXYGEN_SATURATION"
    else -> "com.samsung.android.hardware.sensormanager.permission.READ_ADDITIONAL_HEALTH_DATA"
}
fun samsungPermissions(context:Context,id:String):List<String> = if(id=="samsung.sweat-loss")listOf("android.permission.ACTIVITY_RECOGNITION",samsungPermission(context,id)) else listOf(samsungPermission(context,id))
class AndroidSensors(private val context: Context) : WearProvider {
    override val samsungState = "not-an-android-provider"
    private val manager = context.getSystemService(SensorManager::class.java)
    private var thread: HandlerThread? = null
    private val listeners = mutableListOf<SensorEventListener>()
    private data class Profile(val type: Int, val channels: List<Channel>)
    private val profiles = linkedMapOf(
        "android.accelerometer" to Profile(Sensor.TYPE_ACCELEROMETER,listOf(Channel("x","m/s2"),Channel("y","m/s2"),Channel("z","m/s2"))),
        "android.linear-acceleration" to Profile(Sensor.TYPE_LINEAR_ACCELERATION,listOf(Channel("x","m/s2"),Channel("y","m/s2"),Channel("z","m/s2"))),
        "android.gyroscope" to Profile(Sensor.TYPE_GYROSCOPE,listOf(Channel("x","rad/s"),Channel("y","rad/s"),Channel("z","rad/s"))),
        "android.magnetometer" to Profile(Sensor.TYPE_MAGNETIC_FIELD,listOf(Channel("x","uT"),Channel("y","uT"),Channel("z","uT"))),
        "android.pressure" to Profile(Sensor.TYPE_PRESSURE,listOf(Channel("pressure","hPa"))),
        "android.heart-rate" to Profile(Sensor.TYPE_HEART_RATE,listOf(Channel("heartRate","bpm")))
    )
    override fun capabilities() = profiles.mapNotNull { (id,p) -> manager.getDefaultSensor(p.type)?.let {
        Capability(id,"android","continuous",p.type != Sensor.TYPE_HEART_RATE || context.checkSelfPermission(heartPermission(context)) == PackageManager.PERMISSION_GRANTED,null,p.channels)
    } }
    override fun start(id: String, periodUs: Int, sample: (String,Sample) -> Unit, failure: (String) -> Unit) {
        val profile = profiles[id] ?: error("Unsupported Android sensor")
        val sensor = manager.getDefaultSensor(profile.type) ?: error("Android sensor unavailable")
        val worker = thread ?: HandlerThread("health-codec-sensors").also { it.start(); thread = it }
        val listener = object: SensorEventListener {
            override fun onSensorChanged(event: SensorEvent) {
                // SensorEvent values are reused by Android. Copy once into our bounded native queue.
                val values = profile.channels.indices.map { i -> event.values.getOrNull(i)?.toDouble() }
                sample(id,Sample(event.timestamp,values,JSONObject().put("accuracy",event.accuracy)))
            }
            override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
        }
        listeners.add(listener)
        check(manager.registerListener(listener,sensor,periodUs,100000,Handler(worker.looper))) { "Android sensor registration failed" }
    }
    override fun stop() {
        listeners.forEach { manager.unregisterListener(it) }; listeners.clear()
        thread?.quitSafely(); thread = null
    }
}

class WatchProviders(private val android: AndroidSensors, private val samsung: SamsungSensors) : WearProvider {
    override fun configure(input: JSONObject?) { samsung.configure(input) }
    override fun exercise(input:JSONObject)=samsung.exercise(input)
    override val samsungState get() = samsung.samsungState
    override fun capabilities() = android.capabilities() + samsung.capabilities()
    override fun start(id: String, periodUs: Int, sample: (String,Sample) -> Unit, failure: (String) -> Unit) {
        if (id.startsWith("samsung.")) samsung.start(id,periodUs,sample,failure) else android.start(id,periodUs,sample,failure)
    }
    override fun stop() { try { android.stop() } finally { samsung.stop() } }
}
