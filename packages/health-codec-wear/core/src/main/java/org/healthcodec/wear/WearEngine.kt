package org.healthcodec.wear

import org.json.JSONArray
import org.json.JSONObject
import java.util.ArrayDeque

data class Channel(val key: String, val unit: String)
data class Capability(val id: String, val provider: String, val mode: String, val permission: Boolean, val rate: Double?, val channels: List<Channel>) {
    fun json() = JSONObject().put("id",id).put("provider",provider).put("mode",mode).put("permission",if(permission) "granted" else "required").put("nominalRateHz",rate ?: JSONObject.NULL).put("channels",JSONArray(channels.map { JSONObject().put("key",it.key).put("unit",it.unit) }))
}
data class Sample(val timestamp: Long, val values: List<Double?>, val extras: JSONObject = JSONObject())
interface WearProvider {
    val samsungState: String
    fun capabilities(): List<Capability>
    /** stop must release a partially started subscription too. */
    fun start(id: String, periodUs: Int, sample: (String, Sample) -> Unit, failure: (String) -> Unit)
    /** Explicit per-session measurement inputs;default providers reject rather than ignore them. */
    fun configure(input: JSONObject?) { require(input == null) { "unsupported-measurement-input" } }
    fun exercise(input:JSONObject):JSONObject { error("exercise-unsupported") }
    fun stop()
}

/** Pull/ack protocol. No per-sample bridge messages, unbounded tasks, or persistent recording. */
class WearEngine(private val provider: WearProvider, private val now: () -> Long) {
    var armed = false
        private set
    private var owner: String? = null
    private var session: String? = null
    private var deadline = 0L
    private var lease = 0L
    private var expectedRead = 0L
    private var previousRead: Long? = null
    private var previousResponse: JSONObject? = null
    private var failure: String? = null
    private var cursor = 0
    private var generation = 0L
    private var discarded = 0
    private var unacknowledged = 0
    private var cleanupFailure: String? = null
    private var cleanupOwner: String? = null
    private var cleanupSession: String? = null
    private var commandIndex=0L
    private var previousCommand:String?=null
    private var previousCommandResponse:JSONObject?=null
    private data class Stream(val capability: Capability, val queue: ArrayDeque<Pair<Long,Sample>> = ArrayDeque(), var next: Long = 0, var dropped: Long = 0, var batches: Long = 0)
    private val streams = linkedMapOf<String,Stream>()
    @Synchronized fun arm(value: Boolean) { if (!value) stop(); armed = value }
    @Synchronized fun tick() { if (session != null && (now() >= lease || now() >= deadline)) { failure = "session-expired"; stopSensors() } }
    private fun stopSensors() {
        generation++;if(session != null) {
            cleanupOwner=owner;cleanupSession=session
            discarded = streams.values.sumOf { it.queue.size }
            unacknowledged = previousResponse?.optJSONObject("batch")?.optJSONArray("timestamps")?.length() ?: 0
        }
        streams.clear();session=null;owner=null;previousResponse=null;previousRead=null;previousCommand=null;previousCommandResponse=null
        cleanupFailure=try { provider.stop();null } catch(error:Exception) { "native-stop-failed:"+(error.message ?: "unknown").take(160) }
        if(cleanupFailure == null) { cleanupOwner=null;cleanupSession=null }
    }
    @Synchronized fun stop() { stopSensors(); failure = null }
    @Synchronized private fun failed(message: String) { failure = message.take(200); stopSensors() }
    @Synchronized private fun accept(token: Long, id: String, sample: Sample) {
        if (session == null || generation != token) return
        val stream = streams[id] ?: return
        if (sample.timestamp < 0 || sample.values.size != stream.capability.channels.size || sample.values.any { it != null && !it.isFinite() } || sample.extras.toString().toByteArray().size > 12000) { failed("invalid-or-oversized-native-sample"); return }
        if (stream.queue.size == 256) { stream.queue.removeFirst(); stream.dropped++ }
        stream.queue.addLast(stream.next++ to sample)
    }
    private fun identifier(value: String): String { require(value.length in 1..256); return value }
    private fun ok() = JSONObject().put("version",1).put("ok",true)
    @Synchronized fun handle(peer: String, request: JSONObject): JSONObject {
        try {
            require(request.getInt("version") == 1) { "unsupported-version" }; identifier(peer); tick()
            return when (request.getString("op")) {
                "capabilities" -> ok().put("armed",armed).put("samsung",provider.samsungState).put("streams",JSONArray(provider.capabilities().map { it.json() }))
                "start" -> {
                    check(armed) { "watch-not-armed" };check(session == null) { "watch-busy" };check(cleanupFailure == null) { cleanupFailure!! }
                    val id = identifier(request.getString("sessionId")); val selected = request.getJSONArray("streams")
                    require(selected.length() in 1..8) { "invalid-stream-count" }
                    val ids = (0 until selected.length()).map { identifier(selected.getString(it)) }; require(ids.distinct().size == ids.size)
                    val capabilities = provider.capabilities().associateBy { it.id }
                    val chosen = ids.map { capabilities[it] ?: error("unsupported-stream:$it") }
                    val composition = ids.any { it == "samsung.bia" || it == "samsung.mf-bia" || it == "samsung.sweat-loss" }
                    val profile = if(request.has("samsungUserProfile")) request.getJSONObject("samsungUserProfile") else null
                    require(composition == (profile != null)) { "samsung-user-profile-required-only-for-composition-or-exercise" }
                    check(chosen.all { it.permission }) { "watch-permission-required" }
                    // Samsung warns continuous results can be invalid during on-demand tracking.
                    check(chosen.none { it.mode == "on-demand" } || chosen.size == 1) { "on-demand-requires-exclusive-session" }
                    check(chosen.none { it.mode == "exercise" } || chosen.size == 1) { "exercise-requires-exclusive-session" }
                    val period = request.optInt("androidPeriodUs",20000); require(period in 5000..1000000)
                    failure = null;expectedRead=0;previousRead=null;previousResponse=null;cursor=0;commandIndex=0;previousCommand=null;previousCommandResponse=null
                    session = id; owner = peer; lease = now() + 5000; deadline = now() + if(chosen.any { it.mode == "on-demand" }) 30000 else 600000
                    val token = ++generation
                    chosen.forEach { streams[it.id] = Stream(it) }
                    try { provider.configure(profile);chosen.forEach { c -> provider.start(c.id, period, { key, sample -> accept(token,key,sample) }, { synchronized(this) { if(generation == token) failed(it) } }); check(session == id) { failure ?: "native-start-failed" } } }
                    catch (error: Exception) { failed(error.message ?: "native-start-failed"); throw error }
                    ok().put("sessionId",id)
                }
                "exercise"->{
                    check(session==request.getString("sessionId") && owner==peer){"session-owner-mismatch"}
                    check(streams.size==1 && streams.containsKey("samsung.sweat-loss")){"exercise-stream-required"}
                    val index=request.getLong("commandIndex");require(index>=0);val input=request.getJSONObject("command")
                    val encoded=input.toString();require(encoded.toByteArray().size<=14000){"exercise-request-budget"}
                    if(index==commandIndex-1){check(previousCommand==encoded){"exercise-replay-body-mismatch"};return previousCommandResponse!!}
                    check(index==commandIndex){"exercise-command-index-mismatch"}
                    val result=try{provider.exercise(input)}catch(error:WearExerciseSdkError){failed(error.cause?.message?:error.message?:"exercise-command-failed");throw error}
                    lease=now()+5000
                    if(input.optString("action")=="finish")deadline=minOf(deadline,now()+30000)
                    val response=ok().put("sessionId",session).put("commandIndex",index).put("exercise",result)
                    previousCommand=encoded;previousCommandResponse=response;commandIndex++;response
                }
                "read" -> {
                    check(session == request.getString("sessionId") && owner == peer) { failure ?: "session-owner-mismatch" }
                    val index = request.getLong("readIndex"); require(index >= 0)
                    if (previousRead == index) return previousResponse!! // Retry lost response without consuming another batch.
                    check(index == expectedRead) { "read-index-mismatch" }; lease = now() + 5000
                    val response = ok().put("sessionId",session).put("readIndex",index).put("batch",JSONObject.NULL)
                    val entries = streams.entries.toList()
                    for (offset in entries.indices) {
                        val position = (cursor + offset) % entries.size; val (key, stream) = entries[position]
                        if (stream.queue.isEmpty()) continue
                        val samples = stream.queue.take(64)
                        // Binary search bounded payloads rather than repeatedly trimming one rich point.
                        var selectedBatch: JSONObject? = batch(key,stream,samples)
                        var count = if(selectedBatch!!.toString().toByteArray().size <= 56000) samples.size else 0
                        var low = 1; var high = if(count == 0) samples.size-1 else 0
                        while (low <= high) {
                            val mid = (low + high) / 2; val candidate = batch(key,stream,samples.take(mid))
                            if(candidate.toString().toByteArray().size <= 56000) { count=mid; selectedBatch=candidate; low=mid+1 } else high=mid-1
                        }
                        check(count > 0) { "sample-exceeds-wire-budget" }
                        repeat(count) { stream.queue.removeFirst() }; stream.batches++; cursor = (position + 1) % entries.size
                        response.put("batch",selectedBatch); break
                    }
                    previousRead = index; previousResponse = response; expectedRead++; response
                }
                "stop" -> {
                    if (session != null) check(owner == peer && session == request.getString("sessionId")) { "session-owner-mismatch" }
                    if(cleanupFailure != null)check(cleanupOwner == peer && cleanupSession == request.getString("sessionId")) { "cleanup-owner-mismatch" }
                    if(session != null || cleanupFailure != null) stop()
                    check(cleanupFailure == null) { cleanupFailure!! }
                    ok().put("discardedQueuedSamples",discarded).put("unacknowledgedSamples",unacknowledged)
                }
                else -> error("unsupported-operation")
            }
        } catch (error: Exception) { return JSONObject().put("version",1).put("ok",false).put("error",(error.message ?: "native-error").take(240)) }
    }
    private fun batch(key: String, stream: Stream, samples: List<Pair<Long, Sample>>): JSONObject {
        val clock = if(stream.capability.provider == "samsung") "samsung-sdk-ms" else "android-elapsed-realtime-ns"
        return JSONObject().put("sessionId",session).put("stream",key).put("sequence",stream.batches).put("sampleSequence",samples.first().first).put("droppedSamples",stream.dropped).put("clock",clock)
            .put("timestamps",JSONArray(samples.map { it.second.timestamp.toString() }))
            .put("extras",JSONArray(samples.map { it.second.extras }))
            .put("channels",JSONArray(stream.capability.channels.mapIndexed { i, channel -> JSONObject().put("key",channel.key).put("unit",channel.unit).put("values",JSONArray(samples.map { it.second.values[i] ?: JSONObject.NULL })) }))
    }
}
