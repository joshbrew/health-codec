using System;using HealthCodec.WindowsHaptics;
internal static class WireChecks {
    private static int vectors;
    private static void Pass(Action a){a();vectors++;}
    private static void Reject(Action a){try{a();}catch(ArgumentException){vectors++;return;}throw new Exception("Accepted vector "+vectors);}
    public static void Main(){
        foreach(string s in new[]{"{}","{\"x\":[null,true,false,0,1.5,-1]}","{\"x\":\"\\uD83D\\uDE00\\n\"}"})Pass(()=>WireJson.Parse(s));
        foreach(string s in new[]{"[]","{x:1}","{\"x\":1,\"x\":2}","{\"x\":1,\"\\u0078\":2}","{\"x\":NaN}","{\"x\":1e309}","{\"x\":9007199254740993}","{\"x\":1.00000000000000000001}","{\"x\":\"\\uD800\"}","{\"x\":\"\\uDC00\"}","{\"x\":01}","{\"x\":.1}","{\"x\":1.}","{\"x\":true,}","{}garbage"})Reject(()=>WireJson.Parse(s));
        Reject(()=>WireJson.Parse("{\"x\":[0,0]}",1048576,4));Reject(()=>WireJson.Parse("{\"x\":{\"y\":0}}",1048576,131072,1));
        Reject(()=>WireJson.Parse(new string(' ',1048577)));
        string channel="health-codec.windows-input-haptics",token="native-token-000000000001",prefix=WireHeader.Prefix(channel,token);
        Pass(()=>{if(WireHeader.Control(channel,token,"ready")!=prefix+"\"type\":\"ready\"}")throw new Exception("Control encoding");});
        Pass(()=>{var h=WireHeader.Read(prefix+"\"id\":2147483647,\"method\":\"open\",\"request\":{}}",channel,token);if(h.Id!=2147483647)throw new Exception("ID");});
        foreach(string id in new[]{"0","01","-1","1.0","1e0","2147483648","999999999999999999"})Reject(()=>WireHeader.Read(prefix+"\"id\":"+id+",\"method\":\"open\",\"request\":{}}",channel,token));
        string play=prefix+"\"id\":1,\"method\":\"play\",\"request\":{\"session\":\"s\",\"expiresAtMs\":1,\"cue\":{\"kind\":\"duration\",\"waveform\":0,\"waveformFallback\":0,\"intensity\":0,\"playDurationTicks\":\"9223372036854775807\"}}}";
        Pass(()=>{var r=WireJson.Request(play,channel,token,1,"play");if((string)r.cue.playDurationTicks!="9223372036854775807")throw new Exception("Ticks");});
        Reject(()=>WireJson.Request(play.Replace("\"9223372036854775807\"","9007199254740992"),channel,token,1,"play"));
        Reject(()=>WireJson.Request(play.Replace("\"intensity\":0","\"intensity\":null"),channel,token,1,"play"));
        Reject(()=>WireJson.Request(play.Replace("\"kind\":\"duration\"","\"kind\":\"duration\",\"extra\":1"),channel,token,1,"play"));
        Reject(()=>WireJson.Request(play,channel,"wrong-token-00000000001",1,"play"));
        foreach(string s in new[]{"*","null","file:///app/index.html","https://user@example.com","https://example.com/path","https://example.com?x=1","https://*.example.com","https://example.com:0"})Pass(()=>{if(InputFrameChannel.Origin(s,true)!=null)throw new Exception("Origin accepted");});
        Pass(()=>{if(InputFrameChannel.Origin("https://EXAMPLE.com/",true)!="https://example.com:443")throw new Exception("Origin normalization");});
        Pass(()=>{string original="native\"\\\n😀";string encoded=WireJson.EncodeReply(InputReply.Success(new Closed{session=original,released=true,stopResult=null,possibleOutput=false}));var r=WireJson.Parse(encoded);var value=(System.Collections.Generic.Dictionary<string,object>)r["value"];if(!(bool)r["ok"]||(string)value["session"]!=original||value["stopResult"]!=null)throw new Exception("Reply encode");});
        Console.WriteLine("{\"wireVectors\":"+vectors+",\"windowsSdkRuntimeExecuted\":false,\"physicalOutput\":false}");
    }
}
