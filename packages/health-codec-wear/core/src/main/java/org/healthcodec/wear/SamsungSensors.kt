package org.healthcodec.wear

import android.content.Context
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject
import java.lang.reflect.Proxy

/** Optional vendor SDK adapter. Public API symbols are cached outside the per-point path.
 * No vendor binary/source is bundled. Missing SDK/service/keys are explicit availability states.
 * Runtime SDK and physical-watch validation remain required; Android emulators cannot provide it.
 */
class SamsungSensors(private val context: Context, private val resolveClass: (String) -> Class<*> = { Class.forName(it) }) : WearProvider {
    private val base = "com.samsung.android.service.health.tracking."
    private val handler = Handler(Looper.getMainLooper())
    private var service: Any? = null
    @Volatile private var connected = false
    @Volatile private var active = false
    @Volatile private var generation = 0
    private val subscription = java.util.concurrent.atomic.AtomicInteger()
    @Volatile private var state = "sdk-not-installed"
    override val samsungState get() = state
    @Volatile private var failureListener: ((String) -> Unit)? = null
    @Volatile private var cleanupPending = false
    private var disconnectPending=false
    private var userProfile: JSONObject? = null
    private val trackers = java.util.concurrent.CopyOnWriteArrayList<Any>()
    private val available = java.util.concurrent.CopyOnWriteArraySet<String>()
    private val running=SamsungRunning(::cls)
    private data class Field(val set: String, val key: String, val channel: Channel?, val list: Boolean = false)
    private data class Profile(val tracker: String, val mode: String, val rate: Double?, val fields: List<Field>)
    private fun f(set: String, key: String, name: String, unit: String) = Field(set,key,Channel(name,unit))
    private fun extra(set: String, key: String, list: Boolean = false) = Field(set,key,null,list)
    private val profiles = linkedMapOf(
        "samsung.accelerometer" to Profile("ACCELEROMETER_CONTINUOUS","continuous",25.0,listOf(f("AccelerometerSet","ACCELEROMETER_X","x","count"),f("AccelerometerSet","ACCELEROMETER_Y","y","count"),f("AccelerometerSet","ACCELEROMETER_Z","z","count"))),
        "samsung.heart-rate" to Profile("HEART_RATE_CONTINUOUS","continuous",1.0,listOf(f("HeartRateSet","HEART_RATE","heartRate","bpm"),extra("HeartRateSet","HEART_RATE_STATUS"),extra("HeartRateSet","IBI_LIST",true),extra("HeartRateSet","IBI_STATUS_LIST",true))),
        "samsung.ppg" to Profile("PPG_CONTINUOUS","continuous",25.0,listOf(f("PpgSet","PPG_GREEN","green","count"),f("PpgSet","PPG_IR","ir","count"),f("PpgSet","PPG_RED","red","count"),extra("PpgSet","GREEN_STATUS"),extra("PpgSet","IR_STATUS"),extra("PpgSet","RED_STATUS"))),
        "samsung.ppg-on-demand" to Profile("PPG_ON_DEMAND","on-demand",100.0,listOf(f("PpgSet","PPG_GREEN","green","count"),f("PpgSet","PPG_IR","ir","count"),f("PpgSet","PPG_RED","red","count"),extra("PpgSet","GREEN_STATUS"),extra("PpgSet","IR_STATUS"),extra("PpgSet","RED_STATUS"))),
        "samsung.ecg" to Profile("ECG_ON_DEMAND","on-demand",500.0,listOf(f("EcgSet","ECG_MV","ecg","mV"),f("EcgSet","PPG_GREEN","green","count"),extra("EcgSet","LEAD_OFF"),extra("EcgSet","SEQUENCE"),extra("EcgSet","MAX_THRESHOLD_MV"),extra("EcgSet","MIN_THRESHOLD_MV"))),
        "samsung.eda" to Profile("EDA_CONTINUOUS","continuous",1.0,listOf(f("EdaSet","SKIN_CONDUCTANCE","conductance","uS"),extra("EdaSet","STATUS"))),
        "samsung.skin-temperature" to Profile("SKIN_TEMPERATURE_CONTINUOUS","continuous",null,listOf(f("SkinTemperatureSet","OBJECT_TEMPERATURE","skin","degC"),f("SkinTemperatureSet","AMBIENT_TEMPERATURE","ambient","degC"),extra("SkinTemperatureSet","STATUS"))),
        "samsung.skin-temperature-on-demand" to Profile("SKIN_TEMPERATURE_ON_DEMAND","on-demand",null,listOf(f("SkinTemperatureSet","OBJECT_TEMPERATURE","skin","degC"),f("SkinTemperatureSet","AMBIENT_TEMPERATURE","ambient","degC"),extra("SkinTemperatureSet","STATUS"))),
        "samsung.spo2" to Profile("SPO2_ON_DEMAND","on-demand",null,listOf(f("SpO2Set","SPO2","spo2","%"),f("SpO2Set","HEART_RATE","heartRate","bpm"),extra("SpO2Set","STATUS"))),
        "samsung.bia" to Profile("BIA_ON_DEMAND","on-demand",null,listOf(
            f("BiaSet","BODY_FAT_MASS","bodyFatMass","kg"),f("BiaSet","BODY_FAT_RATIO","bodyFatRatio","%"),
            f("BiaSet","FAT_FREE_MASS","fatFreeMass","kg"),f("BiaSet","FAT_FREE_RATIO","fatFreeRatio","%"),
            f("BiaSet","SKELETAL_MUSCLE_MASS","skeletalMuscleMass","kg"),f("BiaSet","SKELETAL_MUSCLE_RATIO","skeletalMuscleRatio","%"),
            f("BiaSet","TOTAL_BODY_WATER","totalBodyWater","L"),f("BiaSet","BASAL_METABOLIC_RATE","basalMetabolicRate","kcal"),
            extra("BiaSet","BODY_IMPEDANCE_DEGREE"),extra("BiaSet","BODY_IMPEDANCE_MAGNITUDE"),extra("BiaSet","PROGRESS"),extra("BiaSet","STATUS"))),
        "samsung.mf-bia" to Profile("MF_BIA_ON_DEMAND","on-demand",null,listOf(
            f("MfBiaSet","BODY_IMPEDANCE_MAGNITUDE_5K","magnitude5kHz","native"),f("MfBiaSet","BODY_IMPEDANCE_MAGNITUDE_10K","magnitude10kHz","native"),
            f("MfBiaSet","BODY_IMPEDANCE_MAGNITUDE_50K","magnitude50kHz","native"),f("MfBiaSet","BODY_IMPEDANCE_MAGNITUDE_250K","magnitude250kHz","native"),
            f("MfBiaSet","BODY_IMPEDANCE_PHASE_5K","phase5kHz","native"),f("MfBiaSet","BODY_IMPEDANCE_PHASE_10K","phase10kHz","native"),
            f("MfBiaSet","BODY_IMPEDANCE_PHASE_50K","phase50kHz","native"),f("MfBiaSet","BODY_IMPEDANCE_PHASE_250K","phase250kHz","native"),extra("MfBiaSet","PROGRESS"),extra("MfBiaSet","STATUS"))),
        "samsung.sweat-loss" to Profile("SWEAT_LOSS","exercise",null,listOf(f("SweatLossSet","SWEAT_LOSS","sweatLoss","mL"),extra("SweatLossSet","STATUS")))
    )
    private fun cls(name: String) = resolveClass(base+name)
    private fun enumValue(name: String, value: String): Any = requireNotNull(cls("data.$name").getMethod("valueOf",String::class.java).invoke(null,value))
    private fun method(instance: Any, name: String) = instance.javaClass.methods.first { it.name == name && it.parameterCount == 0 }
    override fun configure(input: JSONObject?) {
        userProfile = null
        if(input == null) return
        require(input.keys().asSequence().toSet() == setOf("heightCm","weightKg","age","gender")) { "invalid-samsung-user-profile-fields" }
        fun number(key: String, low: Double, high: Double): Double {
            val v=input.get(key);require(v is Number && v.toDouble().isFinite() && v.toDouble() in low..high) { "invalid-samsung-profile:$key" };return v.toDouble()
        }
        number("heightCm",20.0,300.0);number("weightKg",2.0,500.0)
        val age=number("age",0.0,200.0);require(age % 1.0 == 0.0)
        val gender=number("gender",0.0,1.0);require(gender % 1.0 == 0.0)
        userProfile=JSONObject(input.toString())
    }
    private fun nativeProfile(): Any {
        val input=requireNotNull(userProfile) { "samsung-user-profile-required" }
        val builder=cls("data.TrackerUserProfile\$Builder").getConstructor().newInstance()
        builder.javaClass.getMethod("setHeight",Float::class.javaPrimitiveType).invoke(builder,input.getDouble("heightCm").toFloat())
        builder.javaClass.getMethod("setWeight",Float::class.javaPrimitiveType).invoke(builder,input.getDouble("weightKg").toFloat())
        builder.javaClass.getMethod("setAge",Int::class.javaPrimitiveType).invoke(builder,input.getInt("age"))
        builder.javaClass.getMethod("setGender",Int::class.javaPrimitiveType).invoke(builder,input.getInt("gender"))
        return method(builder,"build").invoke(builder)
    }
    fun connect() {
        if (active) return
        if(cleanupPending || service!=null){state="sdk-cleanup-pending";return}
        val listenerClass = try { cls("ConnectionListener") } catch (_: ClassNotFoundException) { state = "sdk-not-installed"; return }
        active = true; val token = ++generation; state = "connecting"
        val listener = Proxy.newProxyInstance(listenerClass.classLoader,arrayOf(listenerClass)) { proxy, method, args ->
            when(method.name) {
                "hashCode" -> System.identityHashCode(proxy)
                "equals" -> proxy === args?.getOrNull(0)
                "toString" -> "HealthCodecSamsungConnection"
                else -> {
                    handler.post {
                        if (!active || token != generation) return@post
                        when(method.name) {
                            "onConnectionSuccess" -> try {
                                val capability = service!!.javaClass.getMethod("getTrackingCapability").invoke(service)
                                val types = capability.javaClass.getMethod("getSupportHealthTrackerTypes").invoke(capability) as List<*>
                                available.clear(); available.addAll(types.map { (it as Enum<*>).name }); connected = true; state = "available"
                            } catch (_: Exception) { connected=false;state = "sdk-contract-error";failureListener?.invoke(state);disconnect() }
                            "onConnectionEnded" -> { connected = false; state = "service-disconnected"; failureListener?.invoke(state) }
                            "onConnectionFailed" -> {
                                connected = false
                                val code = runCatching {
                                    val error = requireNotNull(args?.getOrNull(0))
                                    this@SamsungSensors.method(error,"getErrorCode").invoke(error)?.toString() ?: "unknown"
                                }.getOrDefault("unknown")
                                state = "sdk-connection-error:$code"; failureListener?.invoke(state)
                            }
                        }
                    }; null
                }
            }
        }
        try {
            service = cls("HealthTrackingService").getConstructor(listenerClass,Context::class.java).newInstance(listener,context)
            method(service!!,"connectService").invoke(service)
            handler.postDelayed({ if (active && token == generation && !connected && state == "connecting") { state = "sdk-connection-timeout"; disconnect() } },10000)
        } catch (_: Exception) { state = "sdk-contract-error"; disconnect() }
    }
    override fun capabilities(): List<Capability> {
        if (!connected) return emptyList()
        return profiles.mapNotNull { (id,p) ->
            if (!available.contains(p.tracker)) null else {
                Capability(id,"samsung",p.mode,samsungPermissions(context,id).all{context.checkSelfPermission(it)==PackageManager.PERMISSION_GRANTED},p.rate,p.fields.mapNotNull { it.channel })
            }
        }
    }
    override fun start(id: String, periodUs: Int, sample: (String,Sample) -> Unit, failure: (String) -> Unit) {
        check(connected && !cleanupPending) { "samsung-service-or-cleanup-unavailable" };val profile = profiles[id] ?: error("Unsupported Samsung tracker");check(available.contains(profile.tracker));failureListener = failure
        val trackerType = enumValue("HealthTrackerType",profile.tracker)
        val tracker = if (profile.tracker.startsWith("PPG_")) {
            val types = setOf(enumValue("PpgType","GREEN"),enumValue("PpgType","IR"),enumValue("PpgType","RED"))
            service!!.javaClass.getMethod("getHealthTracker",cls("data.HealthTrackerType"),Set::class.java).invoke(service,trackerType,types)
        } else if(id == "samsung.bia" || id == "samsung.mf-bia") {
            service!!.javaClass.getMethod("getHealthTracker",cls("data.HealthTrackerType"),cls("data.TrackerUserProfile")).invoke(service,trackerType,nativeProfile())
        } else if(id=="samsung.sweat-loss") {
            service!!.javaClass.getMethod("getHealthTracker",cls("data.HealthTrackerType"),cls("data.TrackerUserProfile"),cls("data.ExerciseType")).invoke(service,trackerType,nativeProfile(),enumValue("ExerciseType","RUNNING"))
        } else service!!.javaClass.getMethod("getHealthTracker",cls("data.HealthTrackerType")).invoke(service,trackerType)
        trackers.add(tracker)
        if(id=="samsung.sweat-loss")running.attach(tracker)
        val dataPoint = cls("data.DataPoint")
        val timestamp = dataPoint.getMethod("getTimestamp")
        val getValue = dataPoint.getMethod("getValue",cls("data.ValueKey"))
        val keys = profile.fields.map { cls("data.ValueKey\$"+it.set).getField(it.key).get(null) }
        val eventClass = cls("HealthTracker\$TrackerEventListener")
        val token = generation; val sensorToken = subscription.get()
        val failed = java.util.concurrent.atomic.AtomicBoolean()
        fun report(message: String) { if(failed.compareAndSet(false,true)) handler.post { if(active && generation == token && subscription.get() == sensorToken) failure(message) } }
        val event = Proxy.newProxyInstance(eventClass.classLoader,arrayOf(eventClass)) { proxy, method, args ->
            when(method.name) {
                "hashCode" -> System.identityHashCode(proxy)
                "equals" -> proxy === args?.getOrNull(0)
                "toString" -> "HealthCodecSamsungTracker"
                "onDataReceived" -> {
                    if (!failed.get() && active && generation == token && subscription.get() == sensorToken && trackers.contains(tracker)) try {
                        val points = args!![0] as List<*>; check(points.size <= 4096) { "samsung-callback-budget-exceeded" }
                        for (point in points) {
                            if(failed.get() || !active || generation != token || subscription.get() != sensorToken) break
                            val values = mutableListOf<Double?>(); val extras = JSONObject()
                            profile.fields.forEachIndexed { i, field ->
                                val value = getValue.invoke(point,keys[i])
                                if(field.channel != null) values.add((value as Number?)?.toDouble())
                                else if (field.list) {
                                    if(value != null) { val list = value as List<*>; check(list.size <= 4096); extras.put(field.key,JSONArray(list)) }
                                } else if(value != null) extras.put(field.key,value)
                            }
                            if(id=="samsung.sweat-loss")running.observedResult()
                            sample(id,Sample(timestamp.invoke(point) as Long,values,extras))
                        }
                    } catch (error: Exception) { report(error.cause?.message ?: error.message ?: "samsung-decode-error") }
                    null
                }
                "onError" -> { report("samsung-tracker-error:"+args?.getOrNull(0)); null }
                else -> null
            }
        }
        tracker.javaClass.getMethod("setEventListener",eventClass).invoke(tracker,event)
    }
    override fun exercise(input:JSONObject)=running.command(input)
    override fun stop() {
        subscription.incrementAndGet();userProfile=null
        // Invalidates callbacks even if an SDK teardown call fails. Retry pending unsets on disconnect.
        val errors = mutableListOf<Any>()
        val exerciseError=runCatching{running.abort()}.exceptionOrNull()
        trackers.toList().forEach { try { method(it,"unsetEventListener").invoke(it) } catch (_: Exception) { errors.add(it) } }
        trackers.clear();trackers.addAll(errors);failureListener=null;cleanupPending=errors.isNotEmpty()||exerciseError!=null||disconnectPending
        if(!cleanupPending)running.clear()
        if(cleanupPending) { state=if(disconnectPending)"sdk-disconnect-pending" else "sdk-cleanup-pending";error("samsung-cleanup-unconfirmed:${errors.size}") }
        if(connected && state == "sdk-cleanup-pending")state="available"
    }
    fun disconnect() {
        active = false; generation++; connected = false; available.clear()
        runCatching { stop() }
        service?.let { old->runCatching { method(old,"disconnectService").invoke(old) }
            .onSuccess{running.clear();trackers.clear();cleanupPending=false;disconnectPending=false;service=null}
            .onFailure{disconnectPending=true;cleanupPending=true;state="sdk-disconnect-pending"} }
    }
}
