package org.healthcodec.nativebridge

import android.os.Build
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import com.getcapacitor.Plugin
import com.getcapacitor.JSArray
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.*
import java.time.Instant
import java.util.concurrent.ConcurrentHashMap

@CapacitorPlugin(name = "HealthCodecHealth")
class HealthCodecHealthPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private class Operation(val call: PluginCall) { var job: Job? = null }
    private val pending = ConcurrentHashMap<String, Operation>()
    private val permissionContract = PermissionController.createRequestPermissionResultContract()
    @Volatile private var permissionRequest: String? = null
    private fun requestId(call: PluginCall) = call.getString("requestId")?.takeIf { it.isNotBlank() } ?: error("requestId required")
    private fun provider(call: PluginCall) {
        require(call.getString("provider") == "health-connect") { "Provider is not available on Android" }
        check(Build.VERSION.SDK_INT >= 28 && HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE) { "Health Connect is unavailable or requires installation/update" }
    }
    private fun metrics(call: PluginCall): List<String> {
        val values = call.getArray("metrics") ?: error("metrics required")
        require(values.length() in 1..64) { "Invalid metric count" }
        return (0 until values.length()).map { values.getString(it).also(HealthConnectRecords::type) }.distinct()
    }
    private fun metric(call: PluginCall) = (call.getString("metric") ?: error("metric required")).also(HealthConnectRecords::type)
    private fun origins(call:PluginCall)=HealthOriginScope.appIds(call.getArray("originAppIds"))
    private fun limits(call: PluginCall) = HealthPageLimits(call.getInt("pageSize", 100)!!, call.getInt("maxRecords", 1000)!!, call.getInt("maxPoints", 50000)!!)
    private fun instant(call: PluginCall, field: String): Instant {
        val value = call.getDouble(field) ?: error("$field required")
        require(value.isFinite() && kotlin.math.abs(value) <= 8.64e15) { "Invalid $field" }; return Instant.ofEpochMilli(value.toLong())
    }
    private fun begin(call: PluginCall): Operation {
        provider(call); val id = requestId(call)
        synchronized(pending) {
            check(pending.size < 4 && !pending.containsKey(id)) { "Native request capacity reached" }
            return Operation(call).also { pending[id] = it }
        }
    }
    private fun complete(op: Operation, value: com.getcapacitor.JSObject) {
        if (pending.remove(requestId(op.call), op)) op.call.resolve(value)
    }
    private fun failed(op: Operation, error: Throwable) {
        if (pending.remove(requestId(op.call), op)) op.call.reject(error.message ?: "Native health operation failed", if (error is CancellationException) "CANCELLED" else "NATIVE_HEALTH_ERROR")
    }
    private fun launch(op: Operation, block: suspend (HealthConnectRecords) -> Unit) {
        val id = requestId(op.call)
        val job = scope.launch(start = CoroutineStart.LAZY) {
            try { if (pending[id] === op) block(HealthConnectRecords(HealthConnectClient.getOrCreate(context))) }
            catch (error: Throwable) { failed(op, error) }
        }
        op.job = job; if (pending[id] === op) job.start() else job.cancel()
    }
    private fun perform(call: PluginCall, block: suspend (HealthConnectRecords) -> com.getcapacitor.JSObject) {
        try { val op = begin(call); launch(op) { complete(op, block(it)) } }
        catch (error: Throwable) { call.reject(error.message ?: "Invalid native health request", "NATIVE_HEALTH_ERROR") }
    }
    @PluginMethod fun availability(call: PluginCall) {
        val requested = call.getString("provider") ?: "health-connect"
        val status = if (Build.VERSION.SDK_INT >= 28) HealthConnectClient.getSdkStatus(context) else HealthConnectClient.SDK_UNAVAILABLE
        val state = when { requested != "health-connect" || status == HealthConnectClient.SDK_UNAVAILABLE -> "unsupported"; status == HealthConnectClient.SDK_AVAILABLE -> "available"; else -> "install-or-update-required" }
        if(state=="available")perform(call) { records -> json("provider" to requested,"platform" to "android","availability" to state,"metrics" to array(records.availableMetrics()),"originFiltering" to json("version" to 1,"appIds" to true,"history" to true,"changes" to true)) }
        else call.resolve(json("provider" to requested,"platform" to "android","availability" to state,"metrics" to JSArray()))
    }
    @PluginMethod fun readAccess(call: PluginCall) = perform(call) { it.access(metrics(call)) }
    @PluginMethod fun requestReadAccess(call: PluginCall) {
        try {
            check(permissionRequest == null) { "A Health Connect permission request is already pending" }
            val selected = metrics(call); val op = begin(call); val id = requestId(call)
            launch(op) { records ->
                val current = records.access(selected).getJSObject("readAccess") ?: error("Read access result missing")
                if (selected.all { current.getString(it) == "granted" }) complete(op, records.access(selected, false))
                else activity.runOnUiThread {
                    if (pending[id] !== op) return@runOnUiThread
                    if (permissionRequest != null) { failed(op, IllegalStateException("Permission request already pending")); return@runOnUiThread }
                    permissionRequest = id
                    try { startActivityForResult(call, permissionContract.createIntent(context, selected.map(HealthConnectRecords::permission).toSet()), "permissionResult") }
                    catch (error: Throwable) { permissionRequest = null; failed(op, error) }
                }
            }
        } catch (error: Throwable) { call.reject(error.message ?: "Invalid permission request", "NATIVE_HEALTH_ERROR") }
    }
    @ActivityCallback private fun permissionResult(call: PluginCall?, result: ActivityResult) {
        permissionRequest = null
        if (call == null) return
        val op = pending[requestId(call)] ?: return
        launch(op) { complete(op, it.access(metrics(call), true)) }
    }
    @PluginMethod fun readHistory(call: PluginCall) = perform(call) { records -> records.history(metric(call), instant(call, "fromTimeMs"), instant(call, "toTimeMs"), call.getString("token"), limits(call),origins(call)) }
    @PluginMethod fun beginChanges(call: PluginCall) = perform(call) { it.beginChanges(metric(call),origins(call)) }
    @PluginMethod fun readChanges(call: PluginCall) = perform(call) { records ->
        require(call.getDouble("fromTimeMs") == null) { "Health Connect changes use a token, not a time predicate" }
        val token = call.getString("token") ?: error("Change token required")
        require(token.isNotBlank() && token.length <= 131072) { "Invalid change token" }
        records.changes(metric(call), token, limits(call),origins(call))
    }
    @PluginMethod fun cancel(call: PluginCall) {
        call.getString("requestId")?.let { id -> pending.remove(id)?.let { op -> op.job?.cancel(); op.call.reject("Native health operation cancelled", "CANCELLED") } }
        call.resolve()
    }
    override fun handleOnDestroy() {
        for (op in pending.values) op.call.reject("Native health host destroyed", "CANCELLED")
        pending.clear(); scope.cancel(); super.handleOnDestroy()
    }
}
