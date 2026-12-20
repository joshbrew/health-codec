package org.healthcodec.wear

import android.os.SystemClock
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

@RunWith(AndroidJUnit4::class)
class WearEngineTest {
    private class Fake : WearProvider {
        override val samsungState = "synthetic-provider"
        var allowed = true; var failStart = false; var stops = 0;var failStop=false
        val callbacks = mutableListOf<(String,Sample) -> Unit>()
        val failures = mutableListOf<(String) -> Unit>()
        override fun capabilities() = listOf(
            Capability("samsung.ppg","samsung","continuous",allowed,25.0,listOf(Channel("green","count"))),
            Capability("samsung.ecg","samsung","on-demand",allowed,500.0,listOf(Channel("ecg","mV"),Channel("green","count")))
        )
        override fun start(id: String, periodUs: Int, sample: (String,Sample) -> Unit, failure: (String) -> Unit) { callbacks.add(sample); failures.add(failure); if(failStart) error("synthetic-start-error") }
        override fun stop() { stops++;if(failStop)error("synthetic-unset-failed") }
        fun emit(timestamp: Long = 1000, values: List<Double?> = listOf(1.0)) { callbacks.last()("samsung.ppg",Sample(timestamp,values)) }
    }
    private var time = 0L
    private fun request(op: String) = JSONObject().put("version",1).put("op",op).put("sessionId","test-session")
    private fun start(engine: WearEngine, vararg streams: String) = engine.handle("phone",request("start").put("streams",JSONArray(streams.toList())))
    private fun read(engine: WearEngine, index: Long = 0) = engine.handle("phone",request("read").put("readIndex",index))
    private fun engine(fake: Fake): WearEngine = WearEngine(fake) { time }.also { it.arm(true) }
    @Test fun requiresExplicitArmingAndPermissions() {
        val fake = Fake(); val engine = WearEngine(fake) { time }
        assertFalse(start(engine,"samsung.ppg").getBoolean("ok")); engine.arm(true); fake.allowed = false
        assertFalse(start(engine,"samsung.ppg").getBoolean("ok")); assertTrue(fake.callbacks.isEmpty())
    }
    @Test fun personalProfileIsNotSilentlyAcceptedForUnrelatedSensors() {
        val fake=Fake();val engine=engine(fake)
        val response=engine.handle("phone",request("start").put("streams",JSONArray(listOf("samsung.ppg"))).put("samsungUserProfile",JSONObject()))
        assertFalse(response.getBoolean("ok"));assertTrue(fake.callbacks.isEmpty())
    }
    @Test fun failedStopRemainsVisibleBlocksRestartAndCanBeRetriedWithoutLosingCounters() {
        val fake=Fake();val engine=engine(fake);start(engine,"samsung.ppg");fake.emit();fake.emit();read(engine);fake.emit();fake.failStop=true
        assertFalse(engine.handle("phone",request("stop")).getBoolean("ok"));assertFalse(start(engine,"samsung.ppg").getBoolean("ok"))
        assertFalse(engine.handle("other-phone",request("stop")).getBoolean("ok"))
        fake.failStop=false;val response=engine.handle("phone",request("stop"));assertTrue(response.getBoolean("ok"));assertEquals(1,response.getInt("discardedQueuedSamples"));assertEquals(2,response.getInt("unacknowledgedSamples"));assertTrue(start(engine,"samsung.ppg").getBoolean("ok"));engine.stop()
    }
    @Test fun newGranularOxygenAndBothTemperatureModesUseTheirOwnPermissions() {
        val context=InstrumentationRegistry.getInstrumentation().targetContext;val previous=context.applicationInfo.targetSdkVersion
        try{context.applicationInfo.targetSdkVersion=36;assertEquals("android.permission.health.READ_OXYGEN_SATURATION",samsungPermission(context,"samsung.spo2"));assertEquals("android.permission.health.READ_SKIN_TEMPERATURE",samsungPermission(context,"samsung.skin-temperature-on-demand"));context.applicationInfo.targetSdkVersion=35;assertEquals("android.permission.BODY_SENSORS",samsungPermission(context,"samsung.spo2"))}finally{context.applicationInfo.targetSdkVersion=previous}
    }
    @Test fun rejectsMixedOnDemandAndDuplicateStreams() {
        val fake = Fake(); val engine = engine(fake)
        assertFalse(start(engine,"samsung.ppg","samsung.ecg").getBoolean("ok"))
        assertFalse(start(engine,"samsung.ppg","samsung.ppg").getBoolean("ok")); assertTrue(fake.callbacks.isEmpty())
    }
    @Test fun ownsSessionAndRejectsWrongReadIndices() {
        val fake = Fake(); val engine = engine(fake); assertTrue(start(engine,"samsung.ppg").getBoolean("ok"))
        assertFalse(engine.handle("other-phone",request("read").put("readIndex",0)).getBoolean("ok"))
        assertFalse(engine.handle("other-phone",request("stop")).getBoolean("ok"))
        assertFalse(read(engine,2).getBoolean("ok")); assertTrue(read(engine).getBoolean("ok"))
    }
    @Test fun retriesReplayExactlyAndDoesNotConsumeNextSamples() {
        val fake = Fake(); val engine = engine(fake); start(engine,"samsung.ppg"); fake.emit()
        val first = read(engine); fake.emit(1040)
        assertEquals(first.toString(),read(engine).toString())
        val next = read(engine,1).getJSONObject("batch"); assertEquals(1,next.getLong("sampleSequence")); assertEquals("1040",next.getJSONArray("timestamps").getString(0))
    }
    @Test fun overflowIsBoundedAndVisible() {
        val fake = Fake(); val engine = engine(fake); start(engine,"samsung.ppg"); repeat(300) { fake.emit(it.toLong()) }
        val batch = read(engine).getJSONObject("batch"); assertEquals(44,batch.getInt("droppedSamples")); assertEquals(44,batch.getInt("sampleSequence")); assertEquals(64,batch.getJSONArray("timestamps").length())
    }
    @Test fun leaseExpiresAndStopsSensors() {
        val fake = Fake(); val engine = engine(fake); start(engine,"samsung.ppg"); time=5000; engine.tick()
        assertEquals(1,fake.stops); assertFalse(read(engine).getBoolean("ok"))
    }
    @Test fun onDemandHasHardThirtySecondLimitDespiteReads() {
        val fake = Fake(); val engine = engine(fake); start(engine,"samsung.ecg")
        repeat(7) { time = (it+1)*4000L; assertTrue(read(engine,it.toLong()).getBoolean("ok")) }
        time=30000; engine.tick(); assertFalse(read(engine,7).getBoolean("ok")); assertEquals(1,fake.stops)
    }
    @Test fun staleCallbacksAndErrorsCannotEnterReusedSessionId() {
        val fake = Fake(); val engine = engine(fake); start(engine,"samsung.ppg"); val stale = fake.callbacks.last(); val staleError = fake.failures.last()
        engine.arm(false); engine.arm(true); start(engine,"samsung.ppg"); stale("samsung.ppg",Sample(1,listOf(77.0))); staleError("old-error")
        assertTrue(read(engine).isNull("batch")); fake.emit(); assertFalse(read(engine,1).isNull("batch"))
    }
    @Test fun partialStartupAndBadSamplesFailClosed() {
        val fake = Fake(); val engine = engine(fake); fake.failStart = true
        assertFalse(start(engine,"samsung.ppg").getBoolean("ok")); assertEquals(1,fake.stops)
        fake.failStart = false; start(engine,"samsung.ppg"); fake.emit(values=listOf(Double.NaN))
        assertFalse(read(engine).getBoolean("ok")); assertEquals(2,fake.stops)
    }
    @Test fun disarmingReleasesSensorsAndClearsUnsentSamples() {
        val fake = Fake(); val engine = engine(fake); start(engine,"samsung.ppg"); fake.emit(); engine.arm(false)
        assertEquals(1,fake.stops); assertFalse(read(engine).getBoolean("ok")); assertFalse(start(engine,"samsung.ppg").getBoolean("ok"))
    }
    @Test fun sparseValuesAndMetadataSerializeWithExactTimestamp() {
        val fake = Fake(); val engine = engine(fake); start(engine,"samsung.ecg")
        val extras = JSONObject().put("LEAD_OFF",0).put("SEQUENCE",255).put("IBI_LIST",JSONArray(listOf(803,817)))
        fake.callbacks.last()("samsung.ecg",Sample(9223372036854775800L,listOf(0.125,null),extras))
        val batch = read(engine).getJSONObject("batch")
        assertEquals("9223372036854775800",batch.getJSONArray("timestamps").getString(0)); assertTrue(batch.getJSONArray("channels").getJSONObject(1).getJSONArray("values").isNull(0))
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        File(context.getExternalFilesDir(null),"wear-native.json").writeText(batch.toString(2))
    }
    @Test fun actualAndroidSensorUsesExactMonotonicClockAndCopiesValues() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext; val provider = AndroidSensors(context)
        assertTrue(provider.capabilities().any { it.id == "android.accelerometer" })
        val received = CountDownLatch(1); var sample: Sample? = null
        try {
            provider.start("android.accelerometer",20000,{ _, value -> sample=value; received.countDown() },{ error(it) })
            assertTrue("Emulated accelerometer callback",received.await(5,TimeUnit.SECONDS))
            assertTrue(sample!!.timestamp > 0); assertTrue(sample!!.timestamp <= SystemClock.elapsedRealtimeNanos()); assertEquals(3,sample!!.values.size)
        } finally { provider.stop() }
    }
    @Test fun missingSamsungLibraryIsExplicitAndNeverInventsCapabilities() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext; val provider = SamsungSensors(context)
        provider.connect(); assertEquals("sdk-not-installed",provider.samsungState); assertTrue(provider.capabilities().isEmpty()); provider.disconnect()
    }
    @Test fun permissionsFollowTargetAndPlatformVersionsAndDistinctSamsungMotionAccess() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        assertEquals("android.permission.ACTIVITY_RECOGNITION",samsungPermission(context,"samsung.accelerometer"))
        val previous = context.applicationInfo.targetSdkVersion
        try {
            context.applicationInfo.targetSdkVersion = 35
            assertEquals("android.permission.BODY_SENSORS",samsungPermission(context,"samsung.ppg"))
            assertEquals("android.permission.BODY_SENSORS",heartPermission(context))
            context.applicationInfo.targetSdkVersion = 36
            assertEquals("com.samsung.android.hardware.sensormanager.permission.READ_ADDITIONAL_HEALTH_DATA",samsungPermission(context,"samsung.ppg"))
            assertEquals("android.permission.health.READ_HEART_RATE",heartPermission(context))
            assertEquals("android.permission.health.READ_SKIN_TEMPERATURE",samsungPermission(context,"samsung.skin-temperature"))
        } finally { context.applicationInfo.targetSdkVersion = previous }
    }
}
