package org.json;
import java.util.LinkedHashMap;import java.util.Iterator;
/** Minimal handwritten object ABI for owner scheduling tests only. No text parser or SDK implementation. */
public class JSONObject {
    private final LinkedHashMap<String,Object> data=new LinkedHashMap<>();
    public JSONObject put(String key,Object value){data.put(key,value);return this;}
    public Object opt(String key){return data.get(key);}
    public boolean has(String key){return data.containsKey(key);}
    public Iterator<String> keys(){return data.keySet().iterator();}
    public String optString(String key){Object v=opt(key);return v instanceof String?(String)v:"";}
    public JSONObject optJSONObject(String key){Object v=opt(key);return v instanceof JSONObject?(JSONObject)v:null;}
    public long optLong(String key,long fallback){Object v=opt(key);return v instanceof Number?((Number)v).longValue():fallback;}
}
