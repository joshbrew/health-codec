package org.healthcodec.haptics;
/** Exercises the real dependency-free preflight on the host JVM;does not invoke Android/JSONObject APIs. */
public final class PortJsonChecks {
    public static void main(String[] args){
        String[] valid={"{}","{\"zero\":0,\"negative\":-1,\"exponent\":1e3,\"flag\":false}","{\"text\":\"\\uD83D\\uDE00\\n\",\"a\":[null,true,0.5]}","{\"x\":{\"x\":1}}"};
        String[] invalid={"[]","{x:1}","{'x':1}","{\"x\":1,\"x\":2}","{\"x\":1,\"\\u0078\":2}","{\"x\":NaN}","{\"x\":1e309}","{\"x\":9007199254740993}","{\"x\":01}","{\"x\":1.}","{\"x\":.1}","{\"x\":1e}","{\"x\":true,}","{\"x\":[1,]}","{\"x\":\"\\uD800\"}","{\"x\":\"\\uＦＦＦＦ\"}","{}garbage","{\"x\":{\"a\":{\"b\":{\"c\":{\"d\":{\"e\":{\"f\":{\"g\":{\"h\":1}}}}}}}}}",new String(new char[8193]).replace('\0',' ')};
        for(String s:valid)HapticsPortJson.validate(s);
        for(String s:invalid){boolean failed=false;try{HapticsPortJson.validate(s);}catch(RuntimeException expected){failed=true;}if(!failed)throw new AssertionError("Accepted invalid vector:"+s);}
        String[][] origins={{"https://Example.COM","https://example.com:443"},{"https://example.com:443/","https://example.com:443"},{"http://localhost:4174","http://localhost:4174"},{"https://example.com:8443","https://example.com:8443"}};
        String[] badOrigins={"*","null","file:///android_asset/index.html","data:text/html,x","https://user@example.com","https://example.com/path","https://example.com?q=1","https://example.com#fragment","https://example.com:0","https://example.com:65536"};
        for(String[] pair:origins)if(!pair[1].equals(AndroidViewFeedbackWebView.origin(pair[0],true)))throw new AssertionError("Origin:"+pair[0]);
        for(String s:badOrigins)if(AndroidViewFeedbackWebView.origin(s,true)!=null)throw new AssertionError("Accepted origin:"+s);
        System.out.println("{\"jvmJsonVectors\":"+(valid.length+invalid.length)+",\"jvmOriginVectors\":"+(origins.length+badOrigins.length)+",\"androidRuntimeExecuted\":false}");
    }
}
