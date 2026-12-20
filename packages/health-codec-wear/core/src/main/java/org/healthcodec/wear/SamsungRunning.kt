package org.healthcodec.wear

import org.json.JSONObject
class WearExerciseSdkError(cause:Throwable):RuntimeException(cause.message,cause)

/** Optional host-fed RUNNING workflow. No Health Services dependency,timer or cadence synthesis.
 * The engine serializes commands/cleanup;SDK callbacks only set a volatile terminal flag.
 */
class SamsungRunning(private val cls:(String)->Class<*>,private val epochMs:()->Long={System.currentTimeMillis()}) {
    private var tracker:Any?=null
    private var stateMethod:java.lang.reflect.Method?=null
    private var dataMethod:java.lang.reflect.Method?=null
    private var startState:Any?=null;private var stopState:Any?=null;private var cadenceType:Any?=null
    private var phase="prepared";private var lowerBound=0L;private var lastTimestamp=0L
    @Volatile private var terminal=false
    private var abortFailure:String?=null
    private val exactEpoch=Regex("^(0|[1-9][0-9]{0,18})$")
    private fun enum(name:String,key:String)=cls("data.$name").getMethod("valueOf",String::class.java).invoke(null,key)
    private fun invoke(method:java.lang.reflect.Method,vararg args:Any?) {
        try{method.invoke(tracker,*args)}catch(error:Exception){throw WearExerciseSdkError(error.cause?:error)}
    }
    fun attach(value:Any) {
        check(tracker==null)
        stateMethod=value.javaClass.getMethod("setExerciseState",cls("data.ExerciseState"))
        dataMethod=value.javaClass.getMethod("setExerciseData",cls("data.DataType"),FloatArray::class.java,LongArray::class.java)
        startState=enum("ExerciseState","START");stopState=enum("ExerciseState","STOP");cadenceType=enum("DataType","STEP_PER_MINUTE")
        tracker=value;phase="prepared";terminal=false;lastTimestamp=0L;abortFailure=null
    }
    fun observedResult(){terminal=true}
    fun command(input:JSONObject):JSONObject {
        val value=checkNotNull(tracker){"sweat-loss-not-attached"}
        val op=input.getString("action")
        val expected=if(op=="cadence")setOf("action","clock","values","timestampsEpochMs")else setOf("action")
        require(input.keys().asSequence().toSet()==expected){"invalid-exercise-fields"}
        check(!terminal){"sweat-loss-result-already-received"}
        when(op) {
            "begin"->{
                check(phase=="prepared"){"running-already-started"};phase="start-issued";lowerBound=epochMs()
                invoke(stateMethod!!,startState);phase="running"
            }
            "cadence"->{
                check(phase=="running"){"cadence-requires-running"};require(input.getString("clock")=="watch-system-epoch-ms"){"explicit-watch-epoch-required"}
                val values=input.getJSONArray("values");val times=input.getJSONArray("timestampsEpochMs")
                require(values.length() in 1..200 && values.length()==times.length()){ "cadence-array-budget" }
                val data=FloatArray(values.length());val timestamps=LongArray(times.length());var previous=maxOf(lowerBound,lastTimestamp)
                for(i in data.indices){
                    val n=values.get(i);require(n is Number && n.toDouble().isFinite() && n.toDouble()>=0 && n.toDouble()<=Float.MAX_VALUE.toDouble()){ "invalid-cadence" };data[i]=n.toFloat()
                    val raw=times.get(i);require(raw is String && raw.matches(exactEpoch)){ "exact-epoch-string-required" }
                    val timestamp=raw.toLong();require(timestamp>=previous){"cadence-clock-moved-backwards"};timestamps[i]=timestamp;previous=timestamp
                }
                invoke(dataMethod!!,cadenceType,data,timestamps);lastTimestamp=timestamps.last()
            }
            "finish"->{check(phase=="running"){"finish-requires-running"};phase="finishing";try{invoke(stateMethod!!,stopState)}catch(error:WearExerciseSdkError){abortFailure="sweat-finish-unconfirmed";throw error}}
            else->error("unsupported-exercise-action")
        }
        return JSONObject().put("phase",if(terminal)"result-ready" else phase).put("watchEpochMs",epochMs().toString())
    }
    /** Abort differs from finish:request native STOP where necessary,then caller releases listener.
     * An ambiguous STOP is never automatically repeated and remains visible until service disconnect.
     */
    fun abort() {
        if(phase=="running"||phase=="start-issued"){
            phase="abort-issued"
            try{stateMethod!!.invoke(tracker,stopState)}catch(error:Exception){abortFailure=error.cause?.message?:error.message?:"sweat-stop-unconfirmed"}
        }
        abortFailure?.let{error(it)}
    }
    fun clear(){tracker=null;stateMethod=null;dataMethod=null;startState=null;stopState=null;cadenceType=null;terminal=false;phase="prepared";abortFailure=null}
}
