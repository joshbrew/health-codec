using System;using System.Collections.Generic;using System.Threading.Tasks;
namespace HealthCodec.WindowsHaptics {
    /** One bounded owner per native input thread. SDK work executes only through the app's actual input dispatcher. */
    public sealed class InputSession {
        private sealed class Work {public string method;public InputRequest request;public Action<InputReply> reply;public long generation;public Action extension;public bool mayOutput;public Func<bool> scope;}
        private static readonly object leaseGate=new object();
        private static readonly Dictionary<uint,InputSession> leases=new Dictionary<uint,InputSession>();
        private readonly object gate=new object();
        private readonly Queue<Work> queue=new Queue<Work>();
        private readonly IInputBackend backend;private readonly IInputDispatcher dispatcher;
        private readonly uint threadId;
        private readonly Func<InputCue,bool> authorize;private readonly Action<NativeError> lifecycleError;
        private bool active,disposed,pumpScheduled,closing,cleanupQueued,possibleOutput;
        private int ordinary;
        private long generation;
        private string session;
        private Closed lastClose;
        public InputSession(IInputBackend backend,IInputDispatcher dispatcher,Func<InputCue,bool> authorize,Action<NativeError> lifecycleError){
            if(backend==null||dispatcher==null||authorize==null||lifecycleError==null)throw new ArgumentNullException("Backend,dispatcher,policy and lifecycle error callback required");
            if(!dispatcher.CheckAccess()||backend.ThreadId==0)throw new InvalidOperationException("Construct on actual input thread");
            this.backend=backend;this.threadId=backend.ThreadId;this.dispatcher=dispatcher;this.authorize=authorize;this.lifecycleError=lifecycleError;
        }
        public static long UnixMs(){return (DateTime.UtcNow.Ticks-621355968000000000L)/10000;}
        private void Report(Exception e){try{lifecycleError(InputReply.Failure(e).error);}catch{}}
        private void Reply(Work work,InputReply result){try{if(work.reply!=null)work.reply(result);}catch(Exception e){Report(e);}}
        /** Immediate generation revocation,then coalesced input-thread cancellation. No polling or playback replay. */
        public void SetActive(bool value){
            bool post=false;
            lock(gate){
                if(disposed&&value)throw new InvalidOperationException("Disposed");
                active=value;if(!value)post=InvalidateLocked();
            }
            if(post)PostPump();
        }
        private bool InvalidateLocked(){generation++;if(cleanupQueued||disposed)return false;cleanupQueued=true;queue.Enqueue(new Work{method="lifecycle"});if(pumpScheduled)return false;pumpScheduled=true;return true;}
        public void Invalidate(){bool post;lock(gate)post=InvalidateLocked();if(post)PostPump();}
        private static InputCue CaptureCue(InputCue cue){
            if(cue==null||cue.waveform<0||cue.waveform>65535||cue.waveformFallback<0||cue.waveformFallback>65535||(cue.waveform==0&&cue.waveformFallback!=0))throw new ArgumentException("UInt16 waveforms/default fallback required");
            var c=new InputCue{kind=cue.kind,waveform=cue.waveform,waveformFallback=cue.waveformFallback,intensity=cue.intensity,playCount=cue.playCount,playDurationTicks=cue.playDurationTicks,replayPauseIntervalTicks=cue.replayPauseIntervalTicks};
            if(c.intensity.HasValue&&(Double.IsNaN(c.intensity.Value)||Double.IsInfinity(c.intensity.Value)||c.intensity<0||c.intensity>1))throw new ArgumentException("Intensity0..1 required");
            if(c.kind=="waveform"){if(c.playCount.HasValue||c.playDurationTicks!=null||c.replayPauseIntervalTicks!=null)throw new ArgumentException("Unexpected waveform parameters");}
            else if(c.kind=="duration"){if(!c.intensity.HasValue||c.playCount.HasValue||c.replayPauseIntervalTicks!=null)throw new ArgumentException("Duration parameters");c.playDurationTicks=NativeNumbers.Ticks(NativeNumbers.ReadTicks(c.playDurationTicks,1));}
            else if(c.kind=="play-count"){if(!c.intensity.HasValue||!c.playCount.HasValue||c.playCount.Value<1||c.playDurationTicks!=null)throw new ArgumentException("Play count parameters");c.replayPauseIntervalTicks=NativeNumbers.Ticks(NativeNumbers.ReadTicks(c.replayPauseIntervalTicks,0));}
            else throw new ArgumentException("Unknown play kind");
            return c;
        }
        private static InputRequest Capture(string method,InputRequest r){
            if(r==null)throw new ArgumentNullException("request");
            if(method=="open"){if(r.session!=null||r.cue!=null||r.expiresAtMs!=0)throw new ArgumentException("Open fields");return new InputRequest();}
            if(String.IsNullOrEmpty(r.session)||r.session.Length>256)throw new ArgumentException("Session required");
            if(method=="play"){if(r.expiresAtMs<0||r.expiresAtMs>NativeNumbers.Safe)throw new ArgumentException("Safe deadline required");return new InputRequest{session=r.session,cue=CaptureCue(r.cue),expiresAtMs=r.expiresAtMs};}
            if(method!="close"&&method!="stop"&&method!="snapshot")throw new ArgumentException("Unknown method");
            if(r.cue!=null||r.expiresAtMs!=0)throw new ArgumentException("Unexpected fields");
            return new InputRequest{session=r.session};
        }
        /** Scalar requests are captured before queueing;15 ordinary slots plus reserved close and lifecycle cleanup. */
        public void Request(string method,InputRequest request,Action<InputReply> reply){
            RequestScoped(method,request,()=>true,reply);
        }
        internal void RequestScoped(string method,InputRequest request,Func<bool> scope,Action<InputReply> reply){
            if(reply==null)throw new ArgumentNullException("reply");
            InputRequest captured;try{captured=Capture(method,request);}catch(Exception e){reply(InputReply.Failure(e));return;}
            bool post=false;Work work=new Work{method=method,request=captured,reply=reply,scope=scope};Exception error=null;
            lock(gate){
                bool close=method=="close";
                if(disposed||(close?closing:ordinary>=15))error=new InvalidOperationException("Closed or request capacity");
                else{
                    if(close){closing=true;if(session==captured.session)generation++;}else ordinary++;
                    work.generation=generation;queue.Enqueue(work);if(!pumpScheduled){pumpScheduled=true;post=true;}
                }
            }
            if(error!=null){Reply(work,InputReply.Failure(error));return;}if(post)PostPump();
        }
        /** Trusted native extension shares the owner thread/lease. No callback is accepted from a JSON message. */
        public void WithNative(string id,Action<IInputBackend> action,bool mayProduceOutput,Action<InputReply> reply){
            if(String.IsNullOrEmpty(id)||action==null||reply==null)throw new ArgumentException("Exact session,callback and reply required");
            bool post=false;var work=new Work{method="extension",request=new InputRequest{session=id},reply=reply,extension=()=>action(backend),mayOutput=mayProduceOutput};
            lock(gate){
                if(disposed||ordinary>=15)throw new InvalidOperationException("Closed or request capacity");
                ordinary++;work.generation=generation;queue.Enqueue(work);if(!pumpScheduled){pumpScheduled=true;post=true;}
            }if(post)PostPump();
        }
        private void PostPump(){
            bool posted=false;try{posted=dispatcher.TryPost(Pump);}catch(Exception e){Report(e);}
            if(posted)return;
            Work[] abandoned;lock(gate){pumpScheduled=false;abandoned=queue.ToArray();queue.Clear();ordinary=0;closing=false;cleanupQueued=false;generation++;}
            var error=new InvalidOperationException("Input dispatcher unavailable;native ownership remains reserved until input-thread cleanup");
            foreach(var work in abandoned)Reply(work,InputReply.Failure(error));Report(error);
        }
        private void Pump(){
            if(!dispatcher.CheckAccess()){PostFailedThread();return;}
            for(int batch=0;batch<16;batch++){
                Work work;lock(gate){if(queue.Count==0){pumpScheduled=false;return;}work=queue.Dequeue();}
                InputReply result;
                try{
                    bool valid;lock(gate)valid=work.generation==generation;
                    if(work.method!="close"&&work.method!="release"&&work.method!="lifecycle"&&(!valid||(work.scope!=null&&!work.scope())))throw new InvalidOperationException("Request generation revoked");
                    if(work.method=="lifecycle"){
                        if(session!=null){var closed=Close(session);if(!closed.released)Report(new InvalidOperationException("Native stop returned false;thread lease quarantined"));}result=InputReply.Success(null);
                    }else result=InputReply.Success(Perform(work));
                }catch(Exception e){result=InputReply.Failure(e);if(work.method=="lifecycle")Report(e);}
                finally{lock(gate){if(work.method=="close"||work.method=="release")closing=false;else if(work.method=="lifecycle")cleanupQueued=false;else ordinary--;}}
                Reply(work,result);
            }
            // Yield to real input/UI messages even if reply callbacks keep refilling work.
            lock(gate){if(queue.Count==0){pumpScheduled=false;return;}}
            PostPump();
        }
        private void PostFailedThread(){
            Work[] abandoned;lock(gate){abandoned=queue.ToArray();queue.Clear();ordinary=0;closing=false;cleanupQueued=false;pumpScheduled=false;generation++;}
            var error=new InvalidOperationException("Dispatcher executed on wrong thread;no SDK call made");foreach(var w in abandoned)Reply(w,InputReply.Failure(error));Report(error);
        }
        private void Exact(string id){if(session==null||session!=id)throw new InvalidOperationException("Stale or closed session");}
        private Opened Describe(){var state=backend.Describe();if(state==null||state.threadId!=threadId||backend.ThreadId!=threadId)throw new InvalidOperationException("Native thread identity changed");lock(gate)state.hostActive=active;return new Opened{session=session,state=state,nativeTimeMs=UnixMs()};}
        private static Closed CopyClose(Closed c){return new Closed{session=c.session,released=c.released,possibleOutput=c.possibleOutput,stopResult=c.stopResult};}
        private Closed Close(string id){
            if(session==null&&lastClose!=null&&lastClose.session==id)return CopyClose(lastClose);Exact(id);
            bool? stopped=null;if(possibleOutput){stopped=backend.Stop();if(stopped==true)possibleOutput=false;}
            var result=new Closed{session=id,released=!possibleOutput,stopResult=stopped,possibleOutput=possibleOutput};
            if(result.released){lock(leaseGate){InputSession owner;if(leases.TryGetValue(threadId,out owner)&&Object.ReferenceEquals(owner,this))leases.Remove(threadId);}lock(gate)session=null;lastClose=CopyClose(result);}
            return result;
        }
        private void OutputAllowed(Work work){
            lock(gate){if(!active||generation!=work.generation)throw new InvalidOperationException("Input ownership revoked");}
            if(work.scope!=null&&!work.scope())throw new InvalidOperationException("Transport scope revoked");
            if(work.method=="play"){long now=UnixMs();if(work.request.expiresAtMs<=now||work.request.expiresAtMs-now>60000)throw new InvalidOperationException("Receiver deadline expired or incompatible");}
        }
        private object Perform(Work work){
            string method=work.method;InputRequest r=work.request;
            if(method=="release")return session==null?(lastClose==null?new Closed{released=true,possibleOutput=false,stopResult=null}:CopyClose(lastClose)):Close(session);
            if(method=="open"){
                lock(leaseGate){if(session!=null||leases.ContainsKey(threadId))throw new InvalidOperationException("Native input thread already leased");leases.Add(threadId,this);}
                lock(gate)session=Guid.NewGuid().ToString();
                try{return Describe();}catch{Close(session);throw;}
            }
            if(method=="close")return Close(r.session);
            Exact(r.session);if(method=="snapshot")return Describe();
            if(method=="stop"){bool stopped=backend.Stop();if(stopped)possibleOutput=false;return new OutputReceipt{session=session,method="TryStopFeedback",result=stopped,nativeTimeMs=UnixMs()};}
            OutputAllowed(work);
            if(method=="extension"){if(work.mayOutput)possibleOutput=true;work.extension();return Describe();}
            backend.ValidatePlay(r.cue);
            if(!authorize(CaptureCue(r.cue)))throw new UnauthorizedAccessException("Native app policy declined cue");
            OutputAllowed(work);
            bool previous=possibleOutput;possibleOutput=true; // An exception after SDK entry cannot prove no output.
            bool sent=backend.Send(r.cue);if(!sent)possibleOutput=previous;
            return new OutputReceipt{session=session,method=r.cue.kind=="waveform"?"TrySendHapticWaveform":r.cue.kind=="duration"?"TrySendHapticWaveformForDuration":"TrySendHapticWaveformForPlayCount",result=sent,nativeTimeMs=UnixMs()};
        }
        /** Native app shutdown helper. Uses the reserved close slot;false release leaves the owner quarantined.
         * Await on the UI loop before destroying its dispatcher/view. It never runs SDK work on a worker. */
        public Task<Closed> CloseAsync(){
            var done=new TaskCompletionSource<Closed>();bool post=false;
            var work=new Work{method="release",reply=reply=>{if(reply.ok)done.TrySetResult((Closed)reply.value);else done.TrySetException(new InvalidOperationException(reply.error.description));}};
            lock(gate){
                active=false;generation++;
                if(disposed||closing){done.SetException(new InvalidOperationException("Disposed or close already pending"));return done.Task;}
                closing=true;queue.Enqueue(work);if(!pumpScheduled){pumpScheduled=true;post=true;}
            }if(post)PostPump();return done.Task;
        }
        /** Call only after acknowledged release and drained requests. Never discard a quarantined thread lease. */
        public void Dispose(){
            lock(gate){if(session!=null||ordinary!=0||closing||cleanupQueued||pumpScheduled)throw new InvalidOperationException("Release and drain first");disposed=true;active=false;generation++;}
        }
    }
}
