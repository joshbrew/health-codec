using System;using System.Collections.Generic;using System.Threading;using System.Threading.Tasks;using HealthCodec.WindowsHaptics;
internal static class FrameChecks {
    private static int vectors;
    private static void Check(bool ok){if(!ok)throw new Exception("Frame vector "+(vectors+1));vectors++;}
    private sealed class Dispatcher:IInputDispatcher {
        internal readonly int Thread=System.Threading.Thread.CurrentThread.ManagedThreadId;private readonly Queue<Action> queue=new Queue<Action>();
        public bool CheckAccess(){return System.Threading.Thread.CurrentThread.ManagedThreadId==Thread;}
        public bool TryPost(Action a){lock(queue)queue.Enqueue(a);return true;}
        internal void Drain(){for(;;){Action a;lock(queue){if(queue.Count==0)return;a=queue.Dequeue();}a();}}
    }
    private sealed class Backend:IInputBackend {
        private readonly Dispatcher dispatcher;internal int sends,stops;internal bool stop=true;
        internal Backend(Dispatcher d){dispatcher=d;}
        public uint ThreadId{get{return 72;}}
        public InputState Describe(){if(!dispatcher.CheckAccess())throw new Exception("SDK on worker");return new InputState{threadId=72,apiPresent=true,supported=true,methods=new[]{"waveform","waveform-intensity","duration","play-count","stop"},knownWaveforms=new Dictionary<string,int>()};}
        public void ValidatePlay(InputCue c){if(!dispatcher.CheckAccess())throw new Exception("Validation on worker");}
        public bool Send(InputCue c){if(!dispatcher.CheckAccess())throw new Exception("Output on worker");sends++;return true;}
        public bool Stop(){if(!dispatcher.CheckAccess())throw new Exception("Stop on worker");stops++;return stop;}
    }
    private sealed class View:IInputFrameView {
        private readonly Dispatcher d;internal View(Dispatcher d){this.d=d;}internal string token;internal readonly List<string> sent=new List<string>();
        public string Source{get;set;}public bool IsInteractive{get;set;}
        public Task<bool> ArmAsync(string token){if(!d.CheckAccess())throw new Exception("Arm on worker");this.token=token;return Task.FromResult(true);}
        public void Send(string s){if(!d.CheckAccess())throw new Exception("Delivery on worker");sent.Add(s);}
    }
    private static void Until(Dispatcher d,Func<bool> done){for(int i=0;i<3000;i++){d.Drain();if(done())return;Thread.Sleep(1);}throw new Exception("Frame check timeout");}
    private static string Envelope(string token,int id,string method,string request){return WireHeader.Prefix(InputFrameChannel.Channel,token)+"\"id\":"+id+",\"method\":\""+method+"\",\"request\":"+request+"}";}
    private static Dictionary<string,object> Response(View v,int id){foreach(string s in v.sent){var r=WireJson.Parse(s);object value;if(r.TryGetValue("id",out value)&&(double)value==id)return r;}return null;}
    private static bool Offered(InputFrameChannel c,Dispatcher d){var task=c.OfferAsync();Until(d,()=>task.IsCompleted);return task.Result;}
    private static void Offer(InputFrameChannel c,View v,Dispatcher d){c.OnNavigationCompleted(true);c.SetActive(true);if(!Offered(c,d))throw new Exception("Offer rejected");c.Receive(v.Source,WireHeader.Control(InputFrameChannel.Channel,v.token,"ready"),false);}
    public static void Main(){
        var d=new Dispatcher();var b=new Backend(d);var s=new InputSession(b,d,cue=>true,e=>{});
        var v=new View(d){Source="https://app.example/index.html",IsInteractive=true};int errors=0;
        var c=new InputFrameChannel(s,v,d,new[]{"https://app.example"},e=>errors++);
        Offer(c,v,d);Check(b.sends==0&&b.stops==0);
        c.Receive(v.Source,Envelope(v.token,1,"open","{}"),false);Until(d,()=>Response(v,1)!=null);
        var open=Response(v,1);var reply=(Dictionary<string,object>)open["reply"];var value=(Dictionary<string,object>)reply["value"];string id=(string)value["session"];Check((bool)reply["ok"]);
        string play="{\"session\":\""+id+"\",\"expiresAtMs\":"+(InputSession.UnixMs()+60000)+",\"cue\":{\"kind\":\"waveform\",\"waveform\":0,\"waveformFallback\":0}}";
        string beforeSpa=v.Source;v.Source="https://app.example/new-route";
        c.Receive(beforeSpa,Envelope(v.token,2,"play",play),false);Until(d,()=>Response(v,2)!=null);Check(b.sends==1);
        Check((bool)((Dictionary<string,object>)Response(v,2)["reply"])["ok"]);
        c.OnNavigationStarting();d.Drain();Check(b.stops==1);
        string old=v.token;v.sent.Clear();Offer(c,v,d);Check(old!=v.token);
        c.Receive(v.Source,WireHeader.Control(InputFrameChannel.Channel,old,"detach"),false);
        c.Receive(v.Source,Envelope(v.token,1,"open","{}"),false);Until(d,()=>Response(v,1)!=null);Check((bool)((Dictionary<string,object>)Response(v,1)["reply"])["ok"]);
        // Bad current input is decoded by the actual bounded worker and revokes the scope before SDK admission.
        int before=v.sent.Count;c.Receive(v.Source,Envelope(v.token,2,"open","{\"x\":1,\"x\":2}"),false);
        Until(d,()=>errors>0);Check(b.sends==1&&v.sent.Count>before);
        v.sent.Clear();Offer(c,v,d);c.Receive(v.Source,WireHeader.Control(InputFrameChannel.Channel,v.token,"ready"),false);d.Drain();
        Check(v.sent.Exists(x=>x.Contains("\"type\":\"closed\"")));
        v.sent.Clear();Offer(c,v,d);c.Receive(v.Source,Envelope(v.token,1,"open","{}"),false);Until(d,()=>Response(v,1)!=null);
        c.Receive(v.Source,Envelope(v.token,1,"snapshot","{\"session\":\"stale\"}"),false);d.Drain();
        Check(v.sent.Exists(x=>x.Contains("\"type\":\"closed\"")));
        v.sent.Clear();Offer(c,v,d);c.Receive(v.Source,Envelope(v.token,1,"open","{}"),false);Until(d,()=>Response(v,1)!=null);
        string reservedId=(string)((Dictionary<string,object>)((Dictionary<string,object>)Response(v,1)["reply"])["value"])["session"];
        for(int i=2;i<=16;i++)c.Receive(v.Source,Envelope(v.token,i,"snapshot","{\"session\":\""+reservedId+"\"}"),false);
        c.Receive(v.Source,Envelope(v.token,17,"close","{\"session\":\""+reservedId+"\"}"),false);Until(d,()=>Response(v,17)!=null);
        Check((bool)((Dictionary<string,object>)Response(v,17)["reply"])["ok"]);
        c.Invalidate();d.Drain();v.sent.Clear();c.OnNavigationCompleted(true);c.SetActive(true);Check(Offered(c,d));
        c.Receive(v.Source,Envelope(v.token,1,"open","{}"),false);d.Drain();
        Check(v.sent.Exists(x=>x.Contains("\"type\":\"closed\"")));
        c.Detach();d.Drain();var replacement=new InputFrameChannel(s,v,d,new[]{"https://app.example"},e=>errors++);
        c.Invalidate();Offer(replacement,v,d);Check(Offered(replacement,d)==false);
        v.sent.Clear();replacement.Receive("https://other.example",Envelope(v.token,1,"open","{}"),false);d.Drain();
        Check(v.sent.Exists(x=>x.Contains("\"type\":\"closed\"")));
        v.sent.Clear();Offer(replacement,v,d);replacement.Receive(v.Source,Envelope(v.token,1,"open","{}"),true);d.Drain();
        Check(v.sent.Exists(x=>x.Contains("\"type\":\"closed\"")));
        v.sent.Clear();Offer(replacement,v,d);v.IsInteractive=false;replacement.Receive(v.Source,Envelope(v.token,1,"open","{}"),false);d.Drain();
        Check(v.sent.Exists(x=>x.Contains("\"type\":\"closed\"")));
        replacement.Detach();d.Drain();var closed=s.CloseAsync();d.Drain();Check(closed.Result.released);s.Dispose();
        Console.WriteLine("{\"frameVectors\":"+vectors+",\"realThreadPool\":true,\"sdkAndDeliveryOnInputThread\":true,\"windowsSdkRuntimeExecuted\":false,\"physicalOutput\":false,\"injectedFrameAndBackend\":true}");
    }
}

