using System;using System.Collections.Generic;using System.Globalization;using System.Text;
namespace HealthCodec.WindowsHaptics {
    /** Independent bounded strict JSON decoder. No permissive duplicate-key or lossy integer conversion. */
    internal sealed class WireJson {
        private readonly string text;private readonly int maxValues,maxDepth;private int at,count;
        private WireJson(string text,int values,int depth){this.text=text;maxValues=values;maxDepth=depth;}
        /** Fixed public DTO encoding,portable across Framework/modern .NET. No serializer package or reflection. */
        internal static string EncodeReply(InputReply reply){
            var encoder=new Encoder();encoder.Value(reply,0);return encoder.Output.ToString();
        }
        private sealed class Encoder {
            internal readonly StringBuilder Output=new StringBuilder();private int count;
            private void Bound(){if(Output.Length>1048576)throw new ArgumentException("Reply capacity");}
            private void Text(string value){
                Output.Append('"');foreach(char c in value){
                    if(c=='"'||c=='\\'){Output.Append('\\');Output.Append(c);}
                    else if(c<32){Output.Append("\\u");Output.Append(((int)c).ToString("x4",CultureInfo.InvariantCulture));}
                    else Output.Append(c);
                    Bound();
                }Output.Append('"');
            }
            private void Object(int depth,params object[] pairs){
                Output.Append('{');for(int i=0;i<pairs.Length;i+=2){if(i>0)Output.Append(',');if(++count>131072)throw new ArgumentException("Reply values");Text((string)pairs[i]);Output.Append(':');Value(pairs[i+1],depth+1);}Output.Append('}');
            }
            internal void Value(object value,int depth){
                if(++count>131072||depth>16)throw new ArgumentException("Reply complexity");
                if(value==null)Output.Append("null");
                else if(value is string)Text((string)value);
                else if(value is bool)Output.Append((bool)value?"true":"false");
                else if(value is int||value is uint||value is long||value is short||value is ushort||value is byte){
                    long number=Convert.ToInt64(value,CultureInfo.InvariantCulture);if(number>NativeNumbers.Safe||number< -NativeNumbers.Safe)throw new ArgumentException("Unsafe reply integer");Output.Append(number.ToString(CultureInfo.InvariantCulture));
                }else if(value is InputReply){var v=(InputReply)value;Object(depth,"ok",v.ok,"value",v.value,"error",v.error);}
                else if(value is NativeError){var v=(NativeError)value;Object(depth,"domain",v.domain,"hresult",v.hresult,"className",v.className,"description",v.description);}
                else if(value is Opened){var v=(Opened)value;Object(depth,"session",v.session,"state",v.state,"nativeTimeMs",v.nativeTimeMs);}
                else if(value is InputState){var v=(InputState)value;Object(depth,"platform",v.platform,"routing",v.routing,"threadId",v.threadId,"apiPresent",v.apiPresent,"supported",v.supported,"hostActive",v.hostActive,"devicePresent",v.devicePresent,"methods",v.methods,"currentDeviceType",v.currentDeviceType,"controller",v.controller,"knownWaveforms",v.knownWaveforms);}
                else if(value is Controller){var v=(Controller)value;Object(depth,"id",v.id,"isIntensitySupported",v.isIntensitySupported,"isPlayCountSupported",v.isPlayCountSupported,"isPlayDurationSupported",v.isPlayDurationSupported,"isReplayPauseIntervalSupported",v.isReplayPauseIntervalSupported,"supportedFeedback",v.supportedFeedback);}
                else if(value is Feedback){var v=(Feedback)value;Object(depth,"waveform",v.waveform,"durationTicks",v.durationTicks);}
                else if(value is OutputReceipt){var v=(OutputReceipt)value;Object(depth,"session",v.session,"method",v.method,"result",v.result,"nativeTimeMs",v.nativeTimeMs);}
                else if(value is Closed){var v=(Closed)value;Object(depth,"session",v.session,"released",v.released,"possibleOutput",v.possibleOutput,"stopResult",v.stopResult);}
                else if(value is Dictionary<string,int>){
                    Output.Append('{');bool first=true;foreach(var pair in (Dictionary<string,int>)value){if(!first)Output.Append(',');first=false;if(++count>131072)throw new ArgumentException("Reply values");Text(pair.Key);Output.Append(':');Value(pair.Value,depth+1);}Output.Append('}');
                }else if(value is Array){
                    Output.Append('[');int i=0;foreach(var row in (Array)value){if(i++>0)Output.Append(',');Value(row,depth+1);}Output.Append(']');
                }else throw new ArgumentException("Unrecognized wire DTO;use full native SDK access");
                Bound();
            }
        }
        internal static Dictionary<string,object> Parse(string text,int maxUnits=1048576,int values=131072,int depth=16){
            if(text==null||text.Length>maxUnits)throw new ArgumentException("Message size");
            var p=new WireJson(text,values,depth);var result=p.Value(0) as Dictionary<string,object>;p.Space();
            if(result==null||p.at!=text.Length)throw new ArgumentException("Object envelope required");return result;
        }
        private void Fail(){throw new ArgumentException("Invalid bounded JSON");}
        private void Charge(){if(++count>maxValues)Fail();}
        private void Space(){while(at<text.Length&&" \r\n\t".IndexOf(text[at])>=0)at++;}
        private bool Take(char c){Space();if(at<text.Length&&text[at]==c){at++;return true;}return false;}
        private static bool Digit(char c){return c>='0'&&c<='9';}
        private string ReadString(){
            Space();if(at>=text.Length||text[at++]!='"')Fail();var s=new StringBuilder();bool ended=false;
            while(at<text.Length){char c=text[at++];if(c=='"'){ended=true;break;}if(c<32)Fail();
                if(c=='\\'){if(at>=text.Length)Fail();char e=text[at++];switch(e){
                    case '"':case '\\':case '/':s.Append(e);break;case 'b':s.Append('\b');break;case 'f':s.Append('\f');break;case 'n':s.Append('\n');break;case 'r':s.Append('\r');break;case 't':s.Append('\t');break;
                    case 'u':int code=0;for(int i=0;i<4;i++){if(at>=text.Length)Fail();char h=text[at++];int v=h>='0'&&h<='9'?h-'0':h>='a'&&h<='f'?h-'a'+10:h>='A'&&h<='F'?h-'A'+10:-1;if(v<0)Fail();code=code*16+v;}s.Append((char)code);break;
                    default:Fail();break;
                }}else s.Append(c);
            }
            if(!ended)Fail();for(int i=0;i<s.Length;i++){char c=s[i];if(Char.IsHighSurrogate(c)){if(++i>=s.Length||!Char.IsLowSurrogate(s[i]))Fail();}else if(Char.IsLowSurrogate(c))Fail();}return s.ToString();
        }
        private object Value(int depth){
            Charge();Space();if(depth>maxDepth||at>=text.Length)Fail();char c=text[at];
            if(c=='{'){at++;var d=new Dictionary<string,object>(StringComparer.Ordinal);if(Take('}'))return d;
                do{Charge();string key=ReadString();if(d.ContainsKey(key)||!Take(':'))Fail();d.Add(key,Value(depth+1));if(Take('}'))return d;}while(Take(','));Fail();}
            if(c=='['){at++;var a=new List<object>();if(Take(']'))return a;do{a.Add(Value(depth+1));if(Take(']'))return a;}while(Take(','));Fail();}
            if(c=='"')return ReadString();
            foreach(var word in new[]{"true","false","null"})if(text.Length-at>=word.Length&&String.CompareOrdinal(text,at,word,0,word.Length)==0){at+=word.Length;return word=="null"?null:(object)(word=="true");}
            int start=at;if(c=='-')at++;if(at>=text.Length)Fail();
            if(text[at]=='0')at++;else{if(text[at]<'1'||text[at]>'9')Fail();while(at<text.Length&&Digit(text[at]))at++;}
            if(at<text.Length&&text[at]=='.'){at++;int before=at;while(at<text.Length&&Digit(text[at]))at++;if(before==at)Fail();}
            if(at<text.Length&&(text[at]=='e'||text[at]=='E')){at++;if(at<text.Length&&(text[at]=='+'||text[at]=='-'))at++;int before=at;while(at<text.Length&&Digit(text[at]))at++;if(before==at)Fail();}
            if(at-start>64)Fail();string token=text.Substring(start,at-start);double number;
            if(!Double.TryParse(token,NumberStyles.Float,CultureInfo.InvariantCulture,out number)||Double.IsNaN(number)||Double.IsInfinity(number)||Math.Abs(number)>NativeNumbers.Safe)Fail();
            if(Math.Truncate(number)==number){
                string[] exp=token.ToLowerInvariant().Split('e');int power=0;if(exp.Length>1&&!Int32.TryParse(exp[1],NumberStyles.AllowLeadingSign,CultureInfo.InvariantCulture,out power))Fail();
                int point=exp[0].IndexOf('.');string digits=exp[0].Replace("-","").Replace(".","");long scale=(long)power-(point<0?0:exp[0].Length-point-1);
                if(scale<0){long zeros=-scale;int from=zeros>digits.Length?0:digits.Length-(int)zeros;for(int i=from;i<digits.Length;i++)if(digits[i]!='0')Fail();}
            }
            return number;
        }
        internal static void Fields(Dictionary<string,object> d,params string[] names){foreach(var key in d.Keys)if(Array.IndexOf(names,key)<0)throw new ArgumentException("Unexpected protocol field");}
        internal static object Get(Dictionary<string,object> d,string key){object value;if(!d.TryGetValue(key,out value))throw new ArgumentException("Missing "+key);return value;}
        internal static long Int(Dictionary<string,object> d,string key,long min,long max){object value=Get(d,key);if(!(value is double))throw new ArgumentException("Integer required");double n=(double)value;if(Math.Truncate(n)!=n||n<min||n>max)throw new ArgumentException("Integer range");return (long)n;}
        internal static string Text(Dictionary<string,object> d,string key){string s=Get(d,key) as string;if(String.IsNullOrEmpty(s)||s.Length>256)throw new ArgumentException("Text required");return s;}
        internal static InputRequest Request(string data,string channel,string token,long id,string method){
            var e=Parse(data);Fields(e,"channel","token","id","method","request");
            if(Text(e,"channel")!=channel||Text(e,"token")!=token||Int(e,"id",1,2147483647)!=id||Text(e,"method")!=method)throw new ArgumentException("Envelope binding mismatch");
            var r=Get(e,"request") as Dictionary<string,object>;if(r==null)throw new ArgumentException("Request object required");
            if(method=="open"){Fields(r);return new InputRequest();}
            if(method!="play"){if(method!="close"&&method!="stop"&&method!="snapshot")throw new ArgumentException("Method");Fields(r,"session");return new InputRequest{session=Text(r,"session")};}
            Fields(r,"session","cue","expiresAtMs");var q=Get(r,"cue") as Dictionary<string,object>;if(q==null)throw new ArgumentException("Cue object required");
            string kind=Text(q,"kind");
            if(kind=="waveform")Fields(q,"kind","waveform","waveformFallback","intensity");
            else if(kind=="duration")Fields(q,"kind","waveform","waveformFallback","intensity","playDurationTicks");
            else if(kind=="play-count")Fields(q,"kind","waveform","waveformFallback","intensity","playCount","replayPauseIntervalTicks");
            else throw new ArgumentException("Play kind");
            var cue=new InputCue{kind=kind,waveform=(int)Int(q,"waveform",0,65535),waveformFallback=(int)Int(q,"waveformFallback",0,65535)};
            if(q.ContainsKey("intensity")){object intensity=Get(q,"intensity");if(!(intensity is double)||(double)intensity<0||(double)intensity>1)throw new ArgumentException("Intensity");cue.intensity=(double)intensity;}
            if(kind!="waveform"&&!cue.intensity.HasValue)throw new ArgumentException("Intensity required");
            if(kind=="duration")cue.playDurationTicks=NativeNumbers.Ticks(NativeNumbers.ReadTicks(Get(q,"playDurationTicks"),1));
            if(kind=="play-count"){cue.playCount=(int)Int(q,"playCount",1,2147483647);cue.replayPauseIntervalTicks=NativeNumbers.Ticks(NativeNumbers.ReadTicks(Get(q,"replayPauseIntervalTicks"),0));}
            if(cue.waveform==0&&cue.waveformFallback!=0)throw new ArgumentException("Default waveform requires default fallback");
            return new InputRequest{session=Text(r,"session"),cue=cue,expiresAtMs=Int(r,"expiresAtMs",0,NativeNumbers.Safe)};
        }
    }
    internal sealed class WireHeader {
        internal long Id;internal string Method;
        internal static string Prefix(string channel,string token){return "{\"channel\":\""+channel+"\",\"token\":\""+token+"\",";}
        internal static string Control(string channel,string token,string type){return Prefix(channel,token)+"\"type\":\""+type+"\"}";}
        internal static WireHeader Read(string data,string channel,string token){
            string prefix=Prefix(channel,token)+"\"id\":";if(data==null||data.Length>1048576||!data.StartsWith(prefix,StringComparison.Ordinal))throw new ArgumentException("Canonical header required");
            int at=prefix.Length,start=at;long id=0;
            while(at<data.Length&&data[at]>='0'&&data[at]<='9'){if(at-start>=10)throw new ArgumentException("ID size");id=id*10+data[at++]-'0';}
            if(at==start||data[start]=='0'||id>2147483647)throw new ArgumentException("ID range");
            string mark=",\"method\":\"";if(data.Length-at<mark.Length||String.CompareOrdinal(data,at,mark,0,mark.Length)!=0)throw new ArgumentException("Method header");at+=mark.Length;start=at;
            while(at<data.Length&&data[at]>='a'&&data[at]<='z')at++;
            string body="\",\"request\":";if(at==start||at-start>16||data.Length-at<body.Length||String.CompareOrdinal(data,at,body,0,body.Length)!=0)throw new ArgumentException("Request header");
            return new WireHeader{Id=id,Method=data.Substring(start,at-start)};
        }
    }
}
