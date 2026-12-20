package org.healthcodec.wear

import android.content.Context
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONObject
import org.json.JSONArray
import java.io.File
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

// Independent structural doubles for reflection/ownership tests,not Samsung SDK binaries or sensor data.
enum class TestTrackerType { ACCELEROMETER_CONTINUOUS,HEART_RATE_CONTINUOUS,PPG_CONTINUOUS,PPG_ON_DEMAND,ECG_ON_DEMAND,EDA_CONTINUOUS,SKIN_TEMPERATURE_CONTINUOUS,SKIN_TEMPERATURE_ON_DEMAND,SPO2_ON_DEMAND,BIA_ON_DEMAND,MF_BIA_ON_DEMAND,SWEAT_LOSS }
enum class TestExerciseType { RUNNING }
enum class TestExerciseState { START,STOP }
enum class TestDataType { STEP_PER_MINUTE }
interface TestConnection { fun onConnectionSuccess();fun onConnectionEnded() }
interface TestEvents { fun onDataReceived(points:List<TestPoint>);fun onError(code:Int) }
data class TestKey(val name:String)
class TestKeys {
    companion object {
        @JvmField val OBJECT_TEMPERATURE=TestKey("OBJECT_TEMPERATURE");@JvmField val AMBIENT_TEMPERATURE=TestKey("AMBIENT_TEMPERATURE")
        @JvmField val SPO2=TestKey("SPO2");@JvmField val HEART_RATE=TestKey("HEART_RATE");@JvmField val STATUS=TestKey("STATUS")
        @JvmField val SWEAT_LOSS=TestKey("SWEAT_LOSS")
        @JvmField val BODY_FAT_MASS=TestKey("BODY_FAT_MASS");@JvmField val BODY_FAT_RATIO=TestKey("BODY_FAT_RATIO")
        @JvmField val FAT_FREE_MASS=TestKey("FAT_FREE_MASS");@JvmField val FAT_FREE_RATIO=TestKey("FAT_FREE_RATIO")
        @JvmField val SKELETAL_MUSCLE_MASS=TestKey("SKELETAL_MUSCLE_MASS");@JvmField val SKELETAL_MUSCLE_RATIO=TestKey("SKELETAL_MUSCLE_RATIO")
        @JvmField val TOTAL_BODY_WATER=TestKey("TOTAL_BODY_WATER");@JvmField val BASAL_METABOLIC_RATE=TestKey("BASAL_METABOLIC_RATE")
        @JvmField val BODY_IMPEDANCE_DEGREE=TestKey("BODY_IMPEDANCE_DEGREE");@JvmField val BODY_IMPEDANCE_MAGNITUDE=TestKey("BODY_IMPEDANCE_MAGNITUDE")
        @JvmField val PROGRESS=TestKey("PROGRESS")
        @JvmField val BODY_IMPEDANCE_MAGNITUDE_5K=TestKey("BODY_IMPEDANCE_MAGNITUDE_5K");@JvmField val BODY_IMPEDANCE_MAGNITUDE_10K=TestKey("BODY_IMPEDANCE_MAGNITUDE_10K")
        @JvmField val BODY_IMPEDANCE_MAGNITUDE_50K=TestKey("BODY_IMPEDANCE_MAGNITUDE_50K");@JvmField val BODY_IMPEDANCE_MAGNITUDE_250K=TestKey("BODY_IMPEDANCE_MAGNITUDE_250K")
        @JvmField val BODY_IMPEDANCE_PHASE_5K=TestKey("BODY_IMPEDANCE_PHASE_5K");@JvmField val BODY_IMPEDANCE_PHASE_10K=TestKey("BODY_IMPEDANCE_PHASE_10K")
        @JvmField val BODY_IMPEDANCE_PHASE_50K=TestKey("BODY_IMPEDANCE_PHASE_50K");@JvmField val BODY_IMPEDANCE_PHASE_250K=TestKey("BODY_IMPEDANCE_PHASE_250K")
    }
}
class TestPoint(private val values:Map<String,Number?>,private val timestamp:Long=9223372036854775000L) {
    fun getTimestamp()=timestamp
    fun getValue(key:TestKey):Number?=values[key.name]
}
class TestProfile(val height:Float,val weight:Float,val age:Int,val gender:Int)
class TestProfileBuilder {
    private var height=0f;private var weight=0f;private var age=0;private var gender=0
    fun setHeight(v:Float)=apply{height=v};fun setWeight(v:Float)=apply{weight=v};fun setAge(v:Int)=apply{age=v};fun setGender(v:Int)=apply{gender=v}
    fun build()=TestProfile(height,weight,age,gender)
}
class TestCapability { fun getSupportHealthTrackerTypes()=TestTrackerType.entries.toList() }
class TestTracker {
    var listener:TestEvents?=null;var unsets=0;var rejectUnset=false
    val states=mutableListOf<TestExerciseState>();val cadence=mutableListOf<Pair<FloatArray,LongArray>>()
    var rejectState:TestExerciseState?=null
    var onState:((TestExerciseState)->Unit)?=null
    fun setExerciseState(state:TestExerciseState){states.add(state);if(rejectState==state)error("synthetic-state-failure");onState?.invoke(state)}
    fun setExerciseData(type:TestDataType,data:FloatArray,timestamps:LongArray){cadence.add(data.clone() to timestamps.clone())}
    fun setEventListener(value:TestEvents){listener=value}
    fun unsetEventListener(){unsets++;if(rejectUnset)error("synthetic-unset-failed");listener=null}
}
class TestTrackingService(private val listener:TestConnection,context:Context) {
    companion object { lateinit var current:TestTrackingService }
    var disconnected=false;var rejectDisconnect=false;var disconnectCalls=0;var lastProfile:TestProfile?=null;val tracker=TestTracker()
    init{current=this}
    fun connectService(){listener.onConnectionSuccess()}
    fun disconnectService(){disconnectCalls++;if(rejectDisconnect)error("synthetic-disconnect-failed");disconnected=true}
    fun getTrackingCapability()=TestCapability()
    fun getHealthTracker(type:TestTrackerType)=tracker
    fun getHealthTracker(type:TestTrackerType,profile:TestProfile):TestTracker {lastProfile=profile;return tracker}
    fun getHealthTracker(type:TestTrackerType,profile:TestProfile,exercise:TestExerciseType):TestTracker {check(type==TestTrackerType.SWEAT_LOSS);check(exercise==TestExerciseType.RUNNING);lastProfile=profile;return tracker}
}
@RunWith(AndroidJUnit4::class)
class SamsungSensorsTest {
    private val instrumentation get()=InstrumentationRegistry.getInstrumentation()
    private fun profile()=JSONObject().put("heightCm",172.5).put("weightKg",65.25).put("age",30).put("gender",0)
    private fun provider():SamsungSensors {
        val resolve: (String) -> Class<*> = { name -> when(name.substringAfter("tracking.")) {
            "ConnectionListener"->TestConnection::class.java;"HealthTrackingService"->TestTrackingService::class.java
            "data.HealthTrackerType"->TestTrackerType::class.java;"data.DataPoint"->TestPoint::class.java;"data.ValueKey"->TestKey::class.java
            "HealthTracker\$TrackerEventListener"->TestEvents::class.java;"data.TrackerUserProfile"->TestProfile::class.java;"data.TrackerUserProfile\$Builder"->TestProfileBuilder::class.java
            "data.ExerciseType"->TestExerciseType::class.java;"data.ExerciseState"->TestExerciseState::class.java;"data.DataType"->TestDataType::class.java
            "data.ValueKey\$SkinTemperatureSet","data.ValueKey\$SpO2Set","data.ValueKey\$BiaSet","data.ValueKey\$MfBiaSet","data.ValueKey\$SweatLossSet"->TestKeys::class.java
            else->throw ClassNotFoundException(name)
        }}
        val p=SamsungSensors(instrumentation.targetContext,resolve);instrumentation.runOnMainSync{p.connect()};instrumentation.waitForIdleSync();assertEquals("available",p.samsungState);return p
    }
    @Test fun capabilityDiscoveryIncludesExplicitExerciseModeAndTwelveConfiguredProfiles(){
        val p=provider();try{val caps=p.capabilities();assertEquals(12,caps.size);assertEquals("exercise",caps.single{it.id=="samsung.sweat-loss"}.mode);for(c in caps)assertTrue(c.channels.size in 1..8);assertEquals("on-demand",caps.single{it.id=="samsung.mf-bia"}.mode)}finally{p.disconnect()}
    }
    @Test fun onDemandOxygenPreservesSparseHeartRateAndOriginalStatus(){
        val p=provider();try{var result:Sample?=null;p.start("samsung.spo2",20000,{_,s->result=s},{error(it)});TestTrackingService.current.tracker.listener!!.onDataReceived(listOf(TestPoint(mapOf("SPO2" to 97,"STATUS" to 2))));assertEquals(listOf(97.0,null),result!!.values);assertEquals(2,result!!.extras.getInt("STATUS"));assertEquals(9223372036854775000L,result!!.timestamp)}finally{p.disconnect()}
    }
    @Test fun onDemandTemperatureUsesCelsiusAndKeepsFailureStatus(){
        val p=provider();try{var result:Sample?=null;p.start("samsung.skin-temperature-on-demand",20000,{_,s->result=s},{error(it)});TestTrackingService.current.tracker.listener!!.onDataReceived(listOf(TestPoint(mapOf("OBJECT_TEMPERATURE" to 31.25f,"AMBIENT_TEMPERATURE" to 22.5f,"STATUS" to -1))));assertEquals(listOf(31.25,22.5),result!!.values);assertEquals(-1,result!!.extras.getInt("STATUS"))}finally{p.disconnect()}
    }
    @Test fun biaRequiresProfileAndRetainsAllTwelveFieldsWithoutChangingBmrUnits(){
        val p=provider();try{
            try{p.start("samsung.bia",20000,{_,_->},{error(it)});fail("missing profile")}catch(_:IllegalArgumentException){}
            p.configure(profile());var result:Sample?=null;p.start("samsung.bia",20000,{_,s->result=s},{error(it)})
            val keys=listOf("BODY_FAT_MASS","BODY_FAT_RATIO","FAT_FREE_MASS","FAT_FREE_RATIO","SKELETAL_MUSCLE_MASS","SKELETAL_MUSCLE_RATIO","TOTAL_BODY_WATER","BASAL_METABOLIC_RATE","BODY_IMPEDANCE_DEGREE","BODY_IMPEDANCE_MAGNITUDE","PROGRESS","STATUS")
            TestTrackingService.current.tracker.listener!!.onDataReceived(listOf(TestPoint(keys.mapIndexed{i,k->k to (i+.25f)}.toMap())))
            assertEquals((0..7).map{it+.25},result!!.values);for(i in 8..11)assertEquals(i+.25,result!!.extras.getDouble(keys[i]),0.0)
            val native=TestTrackingService.current.lastProfile!!;assertEquals(172.5f,native.height);assertEquals(65.25f,native.weight);assertEquals(30,native.age);assertEquals(0,native.gender)
            assertEquals("kcal",p.capabilities().single{it.id=="samsung.bia"}.channels.last().unit)
        }finally{p.disconnect()}
    }
    @Test fun mfBiaRetainsFourMagnitudesFourPhasesAndNativeProgress(){
        val p=provider();try{p.configure(profile());var result:Sample?=null;p.start("samsung.mf-bia",20000,{_,s->result=s},{error(it)})
            val names=listOf("BODY_IMPEDANCE_MAGNITUDE_5K","BODY_IMPEDANCE_MAGNITUDE_10K","BODY_IMPEDANCE_MAGNITUDE_50K","BODY_IMPEDANCE_MAGNITUDE_250K","BODY_IMPEDANCE_PHASE_5K","BODY_IMPEDANCE_PHASE_10K","BODY_IMPEDANCE_PHASE_50K","BODY_IMPEDANCE_PHASE_250K")
            TestTrackingService.current.tracker.listener!!.onDataReceived(listOf(TestPoint(names.mapIndexed{i,k->k to (i-3.5f)}.toMap()+mapOf("PROGRESS" to .5f,"STATUS" to -1))));assertEquals((0..7).map{it-3.5},result!!.values);assertEquals(.5,result!!.extras.getDouble("PROGRESS"),0.0);assertEquals(-1,result!!.extras.getInt("STATUS"))
        }finally{p.disconnect()}
    }
    @Test fun stopFencesLateCallbacksAndClearsPersonalProfile(){
        val p=provider();try{p.configure(profile());var points=0;p.start("samsung.bia",20000,{_,_->points++},{error(it)});val callback=TestTrackingService.current.tracker.listener!!;p.stop();callback.onDataReceived(listOf(TestPoint(emptyMap())));assertEquals(0,points);try{p.start("samsung.bia",20000,{_,_->},{error(it)});fail("profile retained")}catch(_:IllegalArgumentException){}
        }finally{p.disconnect()}
    }
    @Test fun failedUnsetIsVisibleAndCannotRestartUntilAnActualRetrySucceeds(){
        val p=provider();p.start("samsung.spo2",20000,{_,_->},{error(it)});val tracker=TestTrackingService.current.tracker;tracker.rejectUnset=true
        try{p.stop();fail("unset failure hidden")}catch(_:IllegalStateException){};assertEquals("sdk-cleanup-pending",p.samsungState)
        try{p.start("samsung.spo2",20000,{_,_->},{error(it)});fail("restart after failed unset")}catch(_:IllegalStateException){}
        tracker.rejectUnset=false;p.stop();assertEquals(2,tracker.unsets);assertEquals("available",p.samsungState);p.disconnect();assertTrue(TestTrackingService.current.disconnected)
    }
    @Test fun invalidProfilesRejectUnknownFieldsFractionalEnumsAndOutOfRangeInputs(){
        val p=provider();try{for(input in listOf(profile().put("age",1.5),profile().put("gender",2),profile().put("heightCm",301),profile().put("weightKg",1),profile().put("extra",0))){try{p.configure(input);fail("accepted bad profile")}catch(_:IllegalArgumentException){}}}finally{p.disconnect()}
    }
    @Test fun callbackErrorIsPostedOnlyOnceAndNoFurtherPointsAreDecoded(){
        val p=provider();try{var errors=0;var points=0;p.start("samsung.spo2",20000,{_,_->points++},{errors++});val listener=TestTrackingService.current.tracker.listener!!;listener.onError(9);listener.onError(10);listener.onDataReceived(listOf(TestPoint(mapOf("SPO2" to 99))));instrumentation.waitForIdleSync();assertEquals(1,errors);assertEquals(0,points)}finally{p.disconnect()}
    }
    @Test fun realAdapterAndEngineExportAllFourNewSyntheticPagesForJavascript(){
        val p=provider();val pages=JSONArray()
        try {
            val wrapper=object:WearProvider {
                override val samsungState get()=p.samsungState
                override fun capabilities()=p.capabilities().map{it.copy(permission=true)}
                override fun configure(input:JSONObject?){p.configure(input)}
                override fun start(id:String,periodUs:Int,sample:(String,Sample)->Unit,failure:(String)->Unit){p.start(id,periodUs,sample,failure)}
                override fun stop(){p.stop()}
            }
            for(id in listOf("samsung.spo2","samsung.skin-temperature-on-demand","samsung.bia","samsung.mf-bia")) {
                val engine=WearEngine(wrapper){0L};engine.arm(true)
                val start=JSONObject().put("version",1).put("op","start").put("sessionId","samsung-synthetic").put("streams",JSONArray(listOf(id)))
                if(id=="samsung.bia"||id=="samsung.mf-bia")start.put("samsungUserProfile",profile())
                assertTrue(engine.handle("phone",start).getBoolean("ok"))
                val fields=TestKeys::class.java.fields.filter{it.type==TestKey::class.java}.map{(it.get(null) as TestKey).name}.sorted()
                val values=fields.mapIndexed{i,k->val value:Number=when(k){"STATUS"->0;"SPO2"->97;"HEART_RATE"->65;else->i+.125f};k to value}.toMap()
                TestTrackingService.current.tracker.listener!!.onDataReceived(listOf(TestPoint(values)))
                val response=engine.handle("phone",JSONObject().put("version",1).put("op","read").put("sessionId","samsung-synthetic").put("readIndex",0))
                assertTrue(response.getBoolean("ok"));pages.put(response.getJSONObject("batch"));engine.stop()
            }
            File(instrumentation.targetContext.getExternalFilesDir(null),"wear-samsung-native.json").writeText(JSONObject().put("synthetic",true).put("pages",pages).toString(2))
        }finally{p.disconnect()}
    }
    @Test fun actualReflectionExerciseRouteKeepsFinalNativePredictionAndStatusUntilRead(){
        val p=provider()
        try{
            val wrapper=object:WearProvider {
                override val samsungState get()=p.samsungState
                override fun capabilities()=p.capabilities().map{it.copy(permission=true)}
                override fun configure(input:JSONObject?){p.configure(input)}
                override fun start(id:String,periodUs:Int,sample:(String,Sample)->Unit,failure:(String)->Unit){p.start(id,periodUs,sample,failure)}
                override fun exercise(input:JSONObject)=p.exercise(input)
                override fun stop(){p.stop()}
            }
            val engine=WearEngine(wrapper){0L};engine.arm(true)
            fun request(op:String)=JSONObject().put("version",1).put("op",op).put("sessionId","sweat-synthetic")
            val start=request("start").put("streams",JSONArray(listOf("samsung.sweat-loss"))).put("samsungUserProfile",profile())
            assertTrue(engine.handle("phone",start).getBoolean("ok"));val tracker=TestTrackingService.current.tracker;assertTrue(tracker.states.isEmpty())
            fun command(index:Int,input:JSONObject)=engine.handle("phone",request("exercise").put("commandIndex",index).put("command",input))
            val begun=command(0,JSONObject().put("action","begin"));assertTrue(begun.getBoolean("ok"));val epoch=begun.getJSONObject("exercise").getString("watchEpochMs")
            assertTrue(command(1,JSONObject().put("action","cadence").put("clock","watch-system-epoch-ms").put("values",JSONArray(listOf(120.25,140.5))).put("timestampsEpochMs",JSONArray(listOf(epoch,epoch)))).getBoolean("ok"))
            tracker.onState={if(it==TestExerciseState.STOP)tracker.listener!!.onDataReceived(listOf(TestPoint(mapOf("SWEAT_LOSS" to 450.5f,"STATUS" to 0))))}
            val finish=command(2,JSONObject().put("action","finish"));assertTrue(finish.getBoolean("ok"));assertEquals("result-ready",finish.getJSONObject("exercise").getString("phase"));assertEquals(0,tracker.unsets)
            val page=engine.handle("phone",request("read").put("readIndex",0)).getJSONObject("batch");assertEquals("samsung.sweat-loss",page.getString("stream"));assertEquals(450.5,page.getJSONArray("channels").getJSONObject(0).getJSONArray("values").getDouble(0),0.0);assertEquals(0,page.getJSONArray("extras").getJSONObject(0).getInt("STATUS"))
            File(instrumentation.targetContext.getExternalFilesDir(null),"wear-samsung-running.json").writeText(JSONObject().put("synthetic",true).put("page",page).toString(2))
            engine.stop();assertEquals(listOf(TestExerciseState.START,TestExerciseState.STOP),tracker.states);assertEquals(1,tracker.unsets)
        }finally{p.disconnect()}
    }
    @Test fun failedServiceDisconnectRetainsOriginalHandleAndPreventsReplacementUntilActualRetry(){
        val p=provider();val old=TestTrackingService.current;old.rejectDisconnect=true;p.disconnect();assertEquals("sdk-disconnect-pending",p.samsungState);p.connect();assertSame(old,TestTrackingService.current);assertFalse(old.disconnected)
        old.rejectDisconnect=false;p.disconnect();assertTrue(old.disconnected);assertEquals(2,old.disconnectCalls);instrumentation.runOnMainSync{p.connect()};instrumentation.waitForIdleSync();assertNotSame(old,TestTrackingService.current);p.disconnect()
    }
}
