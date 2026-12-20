package org.healthcodec.haptics;
/** Small canonical envelope header,read before admitting a bounded worker request.
 * Payload/duplicate keys/numeric fields are still validated in full before native dispatch. */
final class HapticsWireHeader {
    final long id;final String method;
    private HapticsWireHeader(long id,String method){this.id=id;this.method=method;}
    static String prefix(String channel,String token){return "{\"channel\":\""+channel+"\",\"token\":\""+token+"\",";}
    static String control(String channel,String token,String type){return new StringBuilder(prefix(channel,token)).append('"').append("type").append('"').append(':').append('"').append(type).append('"').append('}').toString();}
    static HapticsWireHeader read(String data,String channel,String token,int maxUnits){
        String prefix=prefix(channel,token)+"\"id\":";
        if(data==null||data.length()>maxUnits||!data.startsWith(prefix))throw new IllegalArgumentException("Canonical request envelope required");
        int at=prefix.length(),start=at;long id=0;
        while(at<data.length()&&data.charAt(at)>='0'&&data.charAt(at)<='9'){
            if(at-start>=10)throw new IllegalArgumentException("Request ID size");id=id*10+data.charAt(at++)-'0';
        }
        if(at==start||data.charAt(start)=='0'||id>2147483647)throw new IllegalArgumentException("Request ID range");
        String marker=",\"method\":\"";if(!data.startsWith(marker,at))throw new IllegalArgumentException("Method header required");at+=marker.length();start=at;
        while(at<data.length()&&((data.charAt(at)>='a'&&data.charAt(at)<='z')||(data.charAt(at)>='A'&&data.charAt(at)<='Z')))at++;
        if(at==start||at-start>32||!data.startsWith("\",\"request\":",at))throw new IllegalArgumentException("Method/request header");
        return new HapticsWireHeader(id,data.substring(start,at));
    }
}
