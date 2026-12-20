package org.healthcodec.wear.watch

import android.app.Activity
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.TaskCompletionSource
import com.google.android.gms.wearable.MessageClient
import com.google.android.gms.wearable.Wearable
import org.healthcodec.wear.*
import org.json.JSONObject

/** Explicit foreground companion: opening/arming alone never enables any sensor. */
class WatchActivity : Activity(), MessageClient.RpcService {
    private val main = Handler(Looper.getMainLooper())
    private lateinit var samsung: SamsungSensors
    private lateinit var engine: WearEngine
    private lateinit var status: TextView
    private var foreground = false
    private val tick = object: Runnable { override fun run() { if (!foreground) return; engine.tick(); status.text = if(engine.armed) "Ready for phone session\n${samsung.samsungState}" else "Stopped\n${samsung.samsungState}"; main.postDelayed(this,1000) } }
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        samsung = SamsungSensors(this)
        engine = WearEngine(WatchProviders(AndroidSensors(this),samsung),SystemClock::elapsedRealtime)
        val column = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(28,32,28,32); setBackgroundColor(Color.rgb(13,22,29)) }
        status = TextView(this).apply { text = "Stopped"; setTextColor(Color.WHITE); textSize = 16f }; column.addView(status)
        fun button(label: String, action: () -> Unit) { column.addView(Button(this).apply { text = label; setOnClickListener { action() } }) }
        button("Allow phone session") { engine.arm(true) }
        button("Health permissions") {
            val permissions = listOf("samsung.heart-rate","samsung.ecg","samsung.accelerometer","samsung.skin-temperature","samsung.spo2").map { samsungPermission(this,it) }.distinct()
            val missing = permissions.filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED && runCatching { packageManager.getPermissionInfo(it,0) }.isSuccess }
            if(missing.isNotEmpty()) requestPermissions(missing.toTypedArray(),1)
        }
        button("Stop") { engine.arm(false) }
        column.addView(TextView(this).apply { text = "Keep this app open. Sessions stop when you leave or the phone stops reading. On-demand measurements last at most 30 seconds."; setTextColor(Color.LTGRAY); textSize=12f })
        setContentView(ScrollView(this).apply { addView(column) })
    }
    override fun onResume() {
        super.onResume(); foreground = true; samsung.connect()
        Wearable.getMessageClient(this).addRpcService(this,"/health-codec/v1/").addOnFailureListener { status.text = "Watch link unavailable: ${it.message}" }
        main.post(tick)
    }
    override fun onPause() {
        foreground = false; main.removeCallbacks(tick); engine.arm(false)
        Wearable.getMessageClient(this).removeRpcService(this); samsung.disconnect(); super.onPause()
    }
    override fun onRequest(nodeId: String, path: String, request: ByteArray): Task<ByteArray>? {
        if(path != "/health-codec/v1/rpc") return null
        val result = TaskCompletionSource<ByteArray>()
        main.post {
            val response = try {
                check(foreground) { "watch-not-foreground" };require(request.size<=16000) { "request-too-large" }
                engine.handle(nodeId,JSONObject(String(request,Charsets.UTF_8)))
            } catch (error: Exception) { JSONObject().put("version",1).put("ok",false).put("error",error.message ?: "invalid-request") }
            result.setResult(response.toString().toByteArray(Charsets.UTF_8))
        }
        return result.task
    }
}
