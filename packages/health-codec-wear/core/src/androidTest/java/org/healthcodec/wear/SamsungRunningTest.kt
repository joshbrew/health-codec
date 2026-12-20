package org.healthcodec.wear

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import androidx.test.ext.junit.runners.AndroidJUnit4

@RunWith(AndroidJUnit4::class)
class SamsungRunningTest {
    private class Source:WearProvider {
        val tracker=TestTracker();val running=SamsungRunning({name->when(name){"data.ExerciseState"->TestExerciseState::class.java;"data.DataType"->TestDataType::class.java;else->error(name)}}){1000L}
        var sample:((String,Sample)->Unit)?=null
        override val samsungState="synthetic"
        override fun capabilities()=listOf(Capability("samsung.sweat-loss","samsung","exercise",true,null,listOf(Channel("sweatLoss","mL"))))
        override fun configure(input:JSONObject?){require(input!=null)}
        override fun start(id:String,periodUs:Int,sample:(String,Sample)->Unit,failure:(String)->Unit){this.sample=sample;running.attach(tracker)}
        override fun exercise(input:JSONObject)=running.command(input)
        override fun stop(){running.abort();tracker.unsetEventListener();running.clear()}
    }
    private var elapsed=0L
    private fun request(op:String)=JSONObject().put("version",1).put("op",op).put("sessionId","running")
    private fun start(s:Source):WearEngine=WearEngine(s){elapsed}.also{it.arm(true);assertTrue(it.handle("phone",request("start").put("streams",JSONArray(listOf("samsung.sweat-loss"))).put("samsungUserProfile",JSONObject())).getBoolean("ok"))}
    private fun input(action:String)=JSONObject().put("action",action)
    private fun command(engine:WearEngine,index:Int,input:JSONObject,peer:String="phone")=engine.handle(peer,request("exercise").put("commandIndex",index).put("command",input))
    private fun cadence(times:List<String>,values:List<Any> = times.map{120.25})=input("cadence").put("clock","watch-system-epoch-ms").put("values",JSONArray(values)).put("timestampsEpochMs",JSONArray(times))
    @Test fun preparedSessionRequiresExplicitBeginAndDoesNotStartHealthServices(){
        val s=Source();val e=start(s);assertTrue(s.tracker.states.isEmpty());assertFalse(command(e,0,cadence(listOf("1000"))).getBoolean("ok"));val response=command(e,0,input("begin"));assertTrue(response.getBoolean("ok"));assertEquals("1000",response.getJSONObject("exercise").getString("watchEpochMs"));e.stop()
    }
    @Test fun cadenceKeepsZerosDuplicatesAndUpToTwoHundredOrderedSamples(){
        val s=Source();val e=start(s);command(e,0,input("begin"));val times=List(200){"1000"};val values=List<Any>(200){if(it==0)0 else 120.25};assertTrue(command(e,1,cadence(times,values)).getBoolean("ok"));assertEquals(200,s.tracker.cadence.single().first.size);assertEquals(0f,s.tracker.cadence.single().first[0]);assertEquals(120.25f,s.tracker.cadence.single().first[199]);e.stop()
    }
    @Test fun invalidCadenceNeverReachesSdkAndCanBeCorrectedAtTheSameIndex(){
        val s=Source();val e=start(s);command(e,0,input("begin"));val bad=listOf(cadence(listOf("999")),cadence(listOf("1001","1000")),cadence(listOf("01")),cadence(listOf("9223372036854775808")),cadence(listOf("1000"),listOf(-1)),cadence(List(201){"1000"}),cadence(listOf("1000")).put("clock","phone-epoch-ms"))
        for(b in bad)assertFalse(command(e,1,b).getBoolean("ok"));assertTrue(s.tracker.cadence.isEmpty());assertTrue(command(e,1,cadence(listOf("1000"))).getBoolean("ok"));e.stop()
    }
    @Test fun retryReplaysReceiptWithoutRepeatingStartCadenceOrFinish(){
        val s=Source();val e=start(s);val begin=input("begin");val a=command(e,0,begin);assertEquals(a.toString(),command(e,0,begin).toString());assertEquals(1,s.tracker.states.size)
        val feed=cadence(listOf("1000"));val b=command(e,1,feed);assertEquals(b.toString(),command(e,1,feed).toString());assertEquals(1,s.tracker.cadence.size);assertFalse(command(e,1,cadence(listOf("1001"))).getBoolean("ok"));assertFalse(command(e,3,input("finish")).getBoolean("ok"))
        val finish=input("finish");val c=command(e,2,finish);assertEquals(c.toString(),command(e,2,finish).toString());e.stop();assertEquals(listOf(TestExerciseState.START,TestExerciseState.STOP),s.tracker.states)
    }
    @Test fun exerciseCommandsRemainOwnedByTheOriginalPhoneAndSession(){
        val s=Source();val e=start(s);assertFalse(command(e,0,input("begin"),"other-phone").getBoolean("ok"));assertFalse(e.handle("phone",request("exercise").put("sessionId","other").put("commandIndex",0).put("command",input("begin"))).getBoolean("ok"));assertTrue(s.tracker.states.isEmpty());e.stop()
    }
    @Test fun finishingKeepsFinalNativeStatusAndDoesNotUnsetUntilExplicitClose(){
        val s=Source();val e=start(s);command(e,0,input("begin"));command(e,1,input("finish"));assertEquals(0,s.tracker.unsets);s.running.observedResult();s.sample!!("samsung.sweat-loss",Sample(1001,listOf(0.0),JSONObject().put("STATUS",65)));val read=e.handle("phone",request("read").put("readIndex",0));assertEquals(65,read.getJSONObject("batch").getJSONArray("extras").getJSONObject(0).getInt("STATUS"));assertFalse(command(e,2,cadence(listOf("1002"))).getBoolean("ok"));e.stop()
    }
    @Test fun finalResultWaitHasHardThirtySecondCeilingEvenWithLeaseRenewals(){
        val s=Source();val e=start(s);command(e,0,input("begin"));command(e,1,input("finish"));var index=0
        for(t in 4000..28000 step 4000){elapsed=t.toLong();assertTrue(e.handle("phone",request("read").put("readIndex",index++)).getBoolean("ok"))};elapsed=30000;e.tick();assertFalse(e.handle("phone",request("read").put("readIndex",index)).getBoolean("ok"));assertEquals(listOf(TestExerciseState.START,TestExerciseState.STOP),s.tracker.states)
    }
    @Test fun ambiguousSdkStopIsNotRepeatedAndCleanupBlocksRestart(){
        val s=Source();val e=start(s);command(e,0,input("begin"));s.tracker.rejectState=TestExerciseState.STOP;assertFalse(command(e,1,input("finish")).getBoolean("ok"));assertFalse(e.handle("phone",request("stop")).getBoolean("ok"));assertEquals(listOf(TestExerciseState.START,TestExerciseState.STOP),s.tracker.states);assertFalse(e.handle("phone",request("start").put("streams",JSONArray(listOf("samsung.sweat-loss"))).put("samsungUserProfile",JSONObject())).getBoolean("ok"))
    }
}
