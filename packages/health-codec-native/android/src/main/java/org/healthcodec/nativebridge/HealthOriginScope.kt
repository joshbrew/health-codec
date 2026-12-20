package org.healthcodec.nativebridge

import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject

/** Opaque SDK checkpoint bound to its exact logical predicate. This is scope validation,not authentication/encryption. */
internal object HealthOriginScope {
    fun appIds(values: JSONArray?): List<String> {
        if (values == null) return emptyList()
        require(values.length() <= 32) { "Origin app ID budget exceeded" }
        return (0 until values.length()).map { i ->
            val id=values.get(i);require(id is String && id.length in 1..1024 && id.matches(Regex("[A-Za-z0-9][A-Za-z0-9._-]*"))) { "Invalid origin app ID" };id
        }.distinct().sorted()
    }
    fun scope(kind:String,metric:String,origins:List<String>,from:Long?=null,to:Long?=null)=json("kind" to kind,"metric" to metric,"originAppIds" to array(origins),"fromTimeMs" to from,"toTimeMs" to to)
    fun encode(token:String,scope:JSONObject):String {
        require(token.isNotEmpty() && token.length<=131072)
        val value="hc-health1:"+Base64.encodeToString(json("version" to 1,"scope" to scope,"nativeToken" to token).toString().toByteArray(Charsets.UTF_8),Base64.NO_WRAP)
        require(value.length<=131072) { "Native checkpoint budget exceeded" };return value
    }
    fun decode(value:String,scope:JSONObject):String {
        require(value.length<=131072 && value.startsWith("hc-health1:")) { "Checkpoint scope missing; explicitly reconcile history" }
        val decoded=JSONObject(String(Base64.decode(value.removePrefix("hc-health1:"),Base64.NO_WRAP),Charsets.UTF_8))
        require(decoded.getInt("version")==1) { "Checkpoint version mismatch" }
        val actual=decoded.getJSONObject("scope")
        require(actual.getString("kind")==scope.getString("kind") && actual.getString("metric")==scope.getString("metric") && actual.getJSONArray("originAppIds").toString()==scope.getJSONArray("originAppIds").toString() && actual.opt("fromTimeMs")?.toString()==scope.opt("fromTimeMs")?.toString() && actual.opt("toTimeMs")?.toString()==scope.opt("toTimeMs")?.toString()) { "Checkpoint predicate/origin scope mismatch" }
        val token=decoded.getString("nativeToken");require(token.isNotEmpty()&&token.length<=131072);return token
    }
}

