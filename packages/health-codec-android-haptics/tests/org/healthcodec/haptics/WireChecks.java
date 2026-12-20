package org.healthcodec.haptics;
/** Pure JVM checks of production header/JSON preflight;no Android objects/runtime. */
public final class WireChecks {
    private static int vectors;
    private static void pass(Runnable action){action.run();vectors++;}
    private static void reject(Runnable action){try{action.run();}catch(IllegalArgumentException expected){vectors++;return;}throw new AssertionError("Accepted invalid vector "+vectors);}
    public static void main(String[] args){
        String channel="health-codec.android-vibrator",token="native-token-000000000001";
        String prefix=HapticsWireHeader.prefix(channel,token);
        pass(()->{if(!HapticsWireHeader.control(channel,token,"ready").equals(prefix+"\"type\":\"ready\"}"))throw new AssertionError("Control encoding");});
        pass(()->{HapticsWireHeader h=HapticsWireHeader.read(prefix+"\"id\":2147483647,\"method\":\"frequencyProfile\",\"request\":{}}",channel,token,1048576);if(h.id!=2147483647L||!h.method.equals("frequencyProfile"))throw new AssertionError("Header");});
        for(String id:new String[]{"0","01","-1","1.0","1e0","2147483648","111111111111111111111111"}){
            final String input=prefix+"\"id\":"+id+",\"method\":\"open\",\"request\":{}}";reject(()->HapticsWireHeader.read(input,channel,token,1048576));
        }
        reject(()->HapticsWireHeader.read(prefix+"\"id\":1,\"method\":\"open\",\"request\":{}}","wrong",token,1048576));
        reject(()->HapticsWireHeader.read(prefix+"\"id\":1,\"method\":\"open\",\"request\":{}}",channel,"wrong",1048576));
        reject(()->HapticsWireHeader.read(prefix+"\"id\":1,\"method\":\"open2\",\"request\":{}}",channel,token,1048576));
        reject(()->HapticsWireHeader.read(prefix+"\"id\":1,\"method\":\"open\",\"request\":{}}",channel,token,32));
        String large="{\"samples\":["+new String(new char[4095]).replace("\0","0,")+"0]}";
        pass(()->HapticsPortJson.validate(large,1048576,131072,64,true));
        reject(()->HapticsPortJson.validate(large));
        pass(()->HapticsPortJson.validate("{\"float\":3.4028234663852886e38,\"long\":\"9223372036854775807\"}",1048576,131072,64,true));
        reject(()->HapticsPortJson.validate("{\"float\":3.4028234663852886e38}"));
        reject(()->HapticsPortJson.validate("{\"float\":1e309}",1048576,131072,64,true));
        reject(()->HapticsPortJson.validate("{\"float\":1.00000000000000000001}",1048576,131072,64,true));
        reject(()->HapticsPortJson.validate("{\"x\":1,\"\\u0078\":2}",1048576,131072,64,true));
        reject(()->HapticsPortJson.validate("{\"x\":\"\\uD800\"}",1048576,131072,64,true));
        reject(()->HapticsPortJson.validate("{\"x\":[0,0]}",1048576,3,64,true));
        reject(()->HapticsPortJson.validate("{\"x\":{\"y\":0}}",1048576,131072,1,true));
        reject(()->HapticsPortJson.validate(new String(new char[1048577]).replace('\0',' '),1048576,131072,64,true));
        System.out.println("{\"jvmWireVectors\":"+vectors+",\"androidRuntimeExecuted\":false}");
    }
}
