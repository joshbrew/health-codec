package org.healthcodec.wear.phone

import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.gms.tasks.Tasks
import com.google.android.gms.wearable.Wearable
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

@CapacitorPlugin(name = "HealthCodecWear")
class HealthCodecWearPlugin : Plugin() {
    private val executor = Executors.newSingleThreadExecutor()
    private var pending: PluginCall? = null
    private var destroyed = false
    private fun run(call: PluginCall, action: () -> JSObject) {
        synchronized(this) {
            if (destroyed || pending != null) { call.reject("Wear bridge closed or busy","WEAR_BUSY"); return }
            pending = call
        }
        executor.execute {
            try { val result = action(); synchronized(this) { if (pending === call) { pending = null; call.resolve(result) } } }
            catch (error: Exception) { synchronized(this) { if (pending === call) { pending = null; call.reject(error.message ?: "Wear operation failed","WEAR_ERROR") } } }
        }
    }
    private fun nodesNow() = Tasks.await(Wearable.getNodeClient(context).connectedNodes,3,TimeUnit.SECONDS)
    @PluginMethod fun nodes(call: PluginCall) = run(call) {
        val nodes = nodesNow(); check(nodes.size <= 64)
        JSObject().put("nodes",JSArray(nodes.map { JSObject().put("id",it.id).put("name",it.displayName).put("nearby",it.isNearby) }))
    }
    @PluginMethod fun exchange(call: PluginCall) = run(call) {
        val node = call.getString("nodeId") ?: error("nodeId required")
        check(nodesNow().any { it.id == node && it.isNearby }) { "Selected watch is not nearby/connected" }
        val request = call.getObject("request") ?: error("request required")
        val bytes = request.toString().toByteArray(Charsets.UTF_8); require(bytes.size <= 16000)
        val response = Tasks.await(Wearable.getMessageClient(context).sendRequest(node,"/health-codec/v1/rpc",bytes),3,TimeUnit.SECONDS)
        check(response.size <= 60000) { "Wear response budget exceeded" }
        JSObject(String(response,Charsets.UTF_8))
    }
    override fun handleOnDestroy() {
        synchronized(this) { destroyed = true; pending?.reject("Wear host destroyed","WEAR_CLOSED"); pending = null }
        executor.shutdownNow(); super.handleOnDestroy()
    }
}
