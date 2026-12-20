using System;using System.Collections.Generic;using System.Threading;
using HealthCodec.WindowsHaptics;
public static class OwnerChecks {
    private static int vectors;
    private static void Check(bool value){if(!value)throw new Exception("Vector "+(vectors+1));vectors++;}
    private sealed class Dispatcher:IInputDispatcher {
        private readonly int thread=Thread.CurrentThread.ManagedThreadId;
        public readonly Queue<Action> queue=new Queue<Action>();
        public bool available=true;public int posts;
        public bool CheckAccess(){return thread==Thread.CurrentThread.ManagedThreadId;}
        public bool TryPost(Action a){if(!available)return false;posts++;queue.Enqueue(a);return true;}
        public void Drain(){while(queue.Count>0)queue.Dequeue()();}
    }
    private sealed class Backend:IInputBackend {
        public uint ThreadId{get{return 7;}}
        public int sends,stops;public bool result=true,stop=true,throwSend;
        public Action sending;
        public InputState Describe(){return new InputState{threadId=7,apiPresent=true,supported=true,methods=new[]{"waveform","waveform-intensity","duration","play-count","stop"},knownWaveforms=new Dictionary<string,int>()};}
        public void ValidatePlay(InputCue c){}
        public bool Send(InputCue cue){sends++;if(sending!=null)sending();if(throwSend)throw new InvalidOperationException("Injected SDK exception");return result;}
        public bool Stop(){stops++;return stop;}
    }
    private static InputCue Cue(){return new InputCue{kind="waveform",waveform=0,waveformFallback=0};}
    private static InputRequest Play(string id){return new InputRequest{session=id,cue=Cue(),expiresAtMs=InputSession.UnixMs()+60000};}
    private static InputReply Call(InputSession s,Dispatcher d,string method,InputRequest r){InputReply response=null;s.Request(method,r,v=>response=v);d.Drain();if(response==null)throw new Exception("Missing response");return response;}
    private static string Open(InputSession s,Dispatcher d){return ((Opened)Call(s,d,"open",new InputRequest()).value).session;}
    private static Closed Close(InputSession s,Dispatcher d,string id){return (Closed)Call(s,d,"close",new InputRequest{session=id}).value;}
    public static void Main(){
        var d=new Dispatcher();var b=new Backend();int errors=0;
        var s=new InputSession(b,d,c=>true,e=>errors++);s.SetActive(true);string id=Open(s,d);
        Check(b.sends==0&&b.stops==0);
        var request=Play(id);InputReply copied=null;s.Request("play",request,r=>copied=r);request.cue.waveform=999;d.Drain();
        Check(copied.ok&&b.sends==1);
        InputReply blocked=null;s.Request("play",Play(id),r=>blocked=r);s.Invalidate();d.Drain();
        Check(!blocked.ok&&b.sends==1&&b.stops==1);
        var rawClose=Close(s,d,id);Check(rawClose.released);
        rawClose.session="tampered";rawClose.released=false;Check(Close(s,d,id).released);
        id=Open(s,d);var replies=new List<InputReply>();
        for(int i=0;i<15;i++)s.Request("play",Play(id),r=>replies.Add(r));
        InputReply busy=null;s.Request("play",Play(id),r=>busy=r);Check(busy!=null&&!busy.ok);
        InputReply closed=null;s.Request("close",new InputRequest{session=id},r=>closed=r);d.Drain();
        Check(closed.ok&&((Closed)closed.value).released&&replies.Count==15&&replies.TrueForAll(r=>!r.ok)&&b.sends==1);
        id=Open(s,d);s.SetActive(false);s.SetActive(true);d.Drain();
        Check(!Call(s,d,"play",Play(id)).ok);
        id=Open(s,d);b.result=false;Check(((OutputReceipt)Call(s,d,"play",Play(id)).value).result==false);
        Check(Close(s,d,id).released&&b.stops==1);
        id=Open(s,d);b.result=true;b.stop=false;Call(s,d,"play",Play(id));
        var ambiguous=Close(s,d,id);Check(!ambiguous.released&&ambiguous.stopResult==false&&ambiguous.possibleOutput);
        var other=new InputSession(new Backend(),d,c=>true,e=>{});Check(!Call(other,d,"open",new InputRequest()).ok);
        b.stop=true;Check(Close(s,d,id).released);
        string next=Open(other,d);Check(Close(s,d,id).released);
        other.SetActive(true);Check(Call(other,d,"play",Play(next)).ok);Close(other,d,next);other.Dispose();
        id=Open(s,d);s.SetActive(true);b.throwSend=true;Check(!Call(s,d,"play",Play(id)).ok);
        b.throwSend=false;b.stop=false;Check(!Close(s,d,id).released);b.stop=true;Close(s,d,id);
        id=Open(s,d);b.sending=()=>{
            var thread=new Thread(()=>s.Invalidate());thread.Start();if(!thread.Join(1000))throw new Exception("SDK held lifecycle lock");
        };
        Check(Call(s,d,"play",Play(id)).ok);Check(Close(s,d,id).released);b.sending=null;
        // Policy mutates only its private copy,then revocation is rechecked before SDK entry.
        var policyBackend=new Backend();InputSession policy=null;
        policy=new InputSession(policyBackend,d,c=>{c.waveform=999;policy.Invalidate();return true;},e=>{});
        policy.SetActive(true);string policyId=Open(policy,d);Check(!Call(policy,d,"play",Play(policyId)).ok&&policyBackend.sends==0);Close(policy,d,policyId);policy.Dispose();
        Check(NativeNumbers.ReadTicks("9223372036854775807",1)==Int64.MaxValue);
        Check((string)NativeNumbers.Ticks(Int64.MinValue)=="-9223372036854775808");
        foreach(object value in new object[]{0,-1,1.0000000000000002,Double.NaN,Double.PositiveInfinity,9007199254740992d,"01","+9007199254740992","9007199254740991","9223372036854775808",true}){
            bool rejected=false;try{NativeNumbers.ReadTicks(value,1);}catch{rejected=true;}Check(rejected);
        }
        id=Open(s,d);int remaining=40,beforePosts=d.posts;Action<InputReply> chain=null;
        chain=r=>{if(--remaining>0)s.Request("snapshot",new InputRequest{session=id},chain);};s.Request("snapshot",new InputRequest{session=id},chain);d.Drain();
        Check(remaining==0&&d.posts-beforePosts>=3);Close(s,d,id);
        id=Open(s,d);InputReply wrongThread=null;s.Request("snapshot",new InputRequest{session=id},r=>wrongThread=r);
        var wrongDispatcher=new Thread(()=>d.Drain());wrongDispatcher.Start();wrongDispatcher.Join();
        Check(wrongThread!=null&&!wrongThread.ok);Close(s,d,id);
        id=Open(s,d);d.available=false;InputReply failed=null;s.Request("play",Play(id),r=>failed=r);Check(failed!=null&&!failed.ok&&errors>0);
        d.available=true;Close(s,d,id);s.Dispose();
        var finalBackend=new Backend();var finalOwner=new InputSession(finalBackend,d,c=>true,e=>{});finalOwner.SetActive(true);
        var empty=finalOwner.CloseAsync();d.Drain();Check(empty.Result.released&&finalBackend.stops==0);
        finalOwner.SetActive(true);string finalId=Open(finalOwner,d);Call(finalOwner,d,"play",Play(finalId));
        finalBackend.stop=false;var unconfirmed=finalOwner.CloseAsync();d.Drain();Check(!unconfirmed.Result.released&&finalBackend.stops==1);
        finalBackend.stop=true;var recovered=finalOwner.CloseAsync();d.Drain();Check(recovered.Result.released&&finalBackend.stops==2);
        finalOwner.SetActive(true);finalId=Open(finalOwner,d);bool scopeValid=true;InputReply scopeReply=null;
        finalOwner.RequestScoped("play",Play(finalId),()=>scopeValid,r=>scopeReply=r);scopeValid=false;d.Drain();
        Check(!scopeReply.ok&&finalBackend.sends==1);Close(finalOwner,d,finalId);finalOwner.Dispose();
        Console.WriteLine("{\"ownerVectors\":"+vectors+",\"windowsSdkRuntimeExecuted\":false,\"physicalOutput\":false,\"realSessionAndLease\":true,\"injectedDispatcherAndBackend\":true}");
    }
}
