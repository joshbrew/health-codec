using System;using System.Collections.Generic;using System.Threading;using System.Threading.Tasks;
namespace HealthCodec.WindowsHaptics {
    /** App-selected top-frame view. Browser SDK events/lifecycle stay in a separate optional adapter. */
    public interface IInputFrameView {
        string Source{get;}bool IsInteractive{get;}
        Task<bool> ArmAsync(string token);
        void Send(string frame);
    }
    /** Canonical finite authenticated frame protocol. Parsing/serialization use a bounded idle-free worker;
     * SDK access and WebView delivery remain on the actual input/UI dispatcher. */
    public sealed class InputFrameChannel {
        internal const string Channel="health-codec.windows-input-haptics";
        private sealed class Scope {internal string Token,Url,Origin;internal volatile bool Valid=true;internal bool Ready;internal int Pending;internal long LastId;internal Timer Timer;internal TaskCompletionSource<bool> Offer;}
        private sealed class Job {internal Scope Scope;internal Func<Action> Work;}
        private static readonly Dictionary<InputSession,InputFrameChannel> bindings=new Dictionary<InputSession,InputFrameChannel>();
        private static readonly object bindingGate=new object();
        private readonly InputSession session;private readonly IInputFrameView view;private readonly IInputDispatcher dispatcher;private readonly Action<NativeError> error;
        private readonly HashSet<string> origins=new HashSet<string>(StringComparer.Ordinal);
        private readonly object workers=new object();private readonly Queue<Job> jobs=new Queue<Job>();private int workerCount;private bool workerRunning;
        private Scope current;private bool active,ready,detached;
        public InputFrameChannel(InputSession session,IInputFrameView view,IInputDispatcher dispatcher,IEnumerable<string> allowedOrigins,Action<NativeError> error){
            if(session==null||view==null||dispatcher==null||error==null||allowedOrigins==null)throw new ArgumentNullException("Session,view,dispatcher,origins and error callback required");
            if(!dispatcher.CheckAccess())throw new InvalidOperationException("Input/UI thread required");
            this.session=session;this.view=view;this.dispatcher=dispatcher;this.error=error;
            foreach(var value in allowedOrigins){string origin=Origin(value,true);if(origin==null)throw new ArgumentException("Explicit HTTP(S) origins only");origins.Add(origin);}
            if(origins.Count==0)throw new ArgumentException("Origins required");
            lock(bindingGate){if(bindings.ContainsKey(session))throw new InvalidOperationException("Session already bound;detach its previous frame");bindings.Add(session,this);}
        }
        private void Main(){if(!dispatcher.CheckAccess())throw new InvalidOperationException("Input/UI thread required");}
        private void Report(Exception e){try{error(InputReply.Failure(e).error);}catch{}}
        internal static string Origin(string value,bool configured){
            Uri u;if(!Uri.TryCreate(value,UriKind.Absolute,out u)||(u.Scheme!="https"&&u.Scheme!="http")||String.IsNullOrEmpty(u.Host)||u.Host.IndexOf('*')>=0||u.UserInfo.Length!=0||u.Port<=0||u.Port>65535)return null;
            if(configured&&(u.AbsolutePath!="/"||u.Query.Length!=0||u.Fragment.Length!=0))return null;
            return u.Scheme.ToLowerInvariant()+"://"+u.IdnHost.ToLowerInvariant()+":"+u.Port;
        }
        private bool IsCurrent(Scope scope){return !detached&&active&&ready&&Object.ReferenceEquals(current,scope)&&scope.Valid&&origins.Contains(scope.Origin)&&Origin(view.Source,false)==scope.Origin;}
        public void SetActive(bool value){Main();if(detached)throw new InvalidOperationException("Detached");active=value;session.SetActive(value);if(!value)Invalidate();}
        public void OnNavigationStarting(){Main();if(detached)return;ready=false;Invalidate();}
        public void OnNavigationCompleted(bool success){Main();if(detached)return;ready=success&&origins.Contains(Origin(view.Source,false));}
        /** No implicit reconnect. Host explicitly offers after bootstrap is installed and native input focus is active. */
        public Task<bool> OfferAsync(){
            Main();if(detached||!active||!ready||current!=null||!view.IsInteractive)return Task.FromResult(false);
            var scope=new Scope{Token=Guid.NewGuid().ToString(),Url=view.Source,Origin=Origin(view.Source,false),Offer=new TaskCompletionSource<bool>()};current=scope;
            scope.Timer=new Timer(_=>{if(!Post(scope,()=>{if(IsCurrent(scope)&&!scope.Ready){Invalidate();Report(new TimeoutException("Native handoff timeout"));}}))scope.Offer.TrySetResult(false);},null,10000,Timeout.Infinite);
            try{
                // Do not depend on an ambient SynchronizationContext:all continuation SDK work explicitly posts back.
                view.ArmAsync(scope.Token).ContinueWith(task=>{
                    if(!Post(scope,()=>{
                        try{
                            if(task.IsCanceled||task.IsFaulted)throw new InvalidOperationException("Native arm failed",task.Exception);
                            if(!IsCurrent(scope)||!view.IsInteractive){if(Object.ReferenceEquals(current,scope))Invalidate();scope.Offer.TrySetResult(false);return;}
                            if(!task.Result){Invalidate();return;}
                            view.Send(WireHeader.Control(Channel,scope.Token,"port"));scope.Offer.TrySetResult(true);
                        }catch(Exception e){if(Object.ReferenceEquals(current,scope))Invalidate();scope.Offer.TrySetResult(false);Report(e);}
                    }))scope.Offer.TrySetResult(false);
                },TaskScheduler.Default);
            }catch(Exception e){if(Object.ReferenceEquals(current,scope))Invalidate();scope.Offer.TrySetResult(false);Report(e);}
            return scope.Offer.Task;
        }
        private bool Post(Scope scope,Action action){
            bool posted=false;try{posted=dispatcher.TryPost(action);}catch(Exception e){Report(e);}
            if(posted)return true;scope.Valid=false;session.Invalidate();Report(new InvalidOperationException("Input dispatcher unavailable;native cleanup remains required"));return false;
        }
        private void Fail(Scope scope,Exception e){Post(scope,()=>{if(Object.ReferenceEquals(current,scope))Invalidate();Report(e);});}
        private bool Enqueue(Scope scope,Func<Action> work){
            lock(workers){if(workerCount>=16)return false;workerCount++;jobs.Enqueue(new Job{Scope=scope,Work=work});if(workerRunning)return true;workerRunning=true;}
            ThreadPool.QueueUserWorkItem(_=>Drain());return true;
        }
        private void Drain(){
            for(int batch=0;batch<16;batch++){
                Job job;lock(workers){if(jobs.Count==0){workerRunning=false;return;}job=jobs.Dequeue();}
                Action next=null;try{if(job.Scope.Valid)next=job.Work();}catch(Exception e){job.Scope.Valid=false;Fail(job.Scope,e);}
                finally{lock(workers)workerCount--;}
                if(next!=null)Post(job.Scope,next);
            }
            lock(workers){if(jobs.Count==0){workerRunning=false;return;}}ThreadPool.QueueUserWorkItem(_=>Drain());
        }
        /** Called only for the top-level WebView2.WebMessageReceived event,not frame/worker events. */
        public void Receive(string source,string data,bool hasAdditionalObjects){
            Main();var scope=current;if(scope==null||!scope.Valid)return;
            if(!IsCurrent(scope)||!view.IsInteractive||Origin(source,false)!=scope.Origin||hasAdditionalObjects){Invalidate();return;}
            try{
                if(data==null||data.Length>1048576)throw new ArgumentException("Message size");
                // Retired document/offer tokens cannot revoke or enter a replacement scope.
                if(!data.StartsWith(WireHeader.Prefix(Channel,scope.Token),StringComparison.Ordinal))return;
                if(data==WireHeader.Control(Channel,scope.Token,"detach")){Invalidate();return;}
                if(data==WireHeader.Control(Channel,scope.Token,"ready")){if(scope.Ready)throw new ArgumentException("Handshake replay");scope.Ready=true;scope.Timer.Dispose();scope.Timer=null;return;}
                if(!scope.Ready)throw new ArgumentException("Ready handshake required");
                var header=WireHeader.Read(data,Channel,scope.Token);
                if(header.Method!="open"&&header.Method!="play"&&header.Method!="stop"&&header.Method!="snapshot"&&header.Method!="close")throw new ArgumentException("Method");
                bool close=header.Method=="close";if(header.Id<=scope.LastId||scope.Pending>=(close?16:15))throw new ArgumentException("Identity/capacity");scope.LastId=header.Id;scope.Pending++;
                if(close){
                    if(data.Length>1024)throw new ArgumentException("Close frame size");
                    var request=WireJson.Request(data,Channel,scope.Token,header.Id,header.Method);Admit(scope,header,request);
                }else if(!Enqueue(scope,()=>{
                    var request=WireJson.Request(data,Channel,scope.Token,header.Id,header.Method);
                    return ()=>{if(IsCurrent(scope))Admit(scope,header,request);};
                }))throw new InvalidOperationException("Decoder capacity");
            }catch(Exception e){Invalidate();Report(e);}
        }
        private void Admit(Scope scope,WireHeader header,InputRequest request){
            if(!IsCurrent(scope)||!view.IsInteractive){Invalidate();return;}
            session.RequestScoped(header.Method,request,()=>scope.Valid,reply=>{
                string late=header.Method=="open"&&reply.ok&&reply.value is Opened?((Opened)reply.value).session:null;
                if(!IsCurrent(scope)){if(late!=null)ExactClose(late);return;}
                if(!Enqueue(scope,()=>{
                    string encoded=WireHeader.Prefix(Channel,scope.Token)+"\"id\":"+header.Id+",\"reply\":"+WireJson.EncodeReply(reply)+"}";
                    WireJson.Parse(encoded);
                    return ()=>{
                        if(!IsCurrent(scope)){if(late!=null)ExactClose(late);return;}
                        scope.Pending--;try{view.Send(encoded);}catch(Exception e){Invalidate();Report(e);}
                    };
                })){Invalidate();Report(new InvalidOperationException("Reply capacity"));if(late!=null)ExactClose(late);}
            });
        }
        private void ExactClose(string id){session.Request("close",new InputRequest{session=id},reply=>{if(!reply.ok||!(reply.value is Closed)||!((Closed)reply.value).released)Report(new InvalidOperationException("Late exact-session cleanup remains unconfirmed"));});}
        public void Invalidate(){
            Main();if(detached)return;var old=current;current=null;
            if(old!=null){old.Valid=false;old.Offer.TrySetResult(false);if(old.Timer!=null){old.Timer.Dispose();old.Timer=null;}try{view.Send(WireHeader.Control(Channel,old.Token,"closed"));}catch{}}
            lock(workers){workerCount-=jobs.Count;jobs.Clear();}session.Invalidate();
        }
        /** App still owns the native session and SDK view. Old detached bindings cannot revoke a replacement. */
        public void Detach(){Main();if(detached)return;ready=false;Invalidate();detached=true;lock(bindingGate){if(bindings.ContainsKey(session)&&Object.ReferenceEquals(bindings[session],this))bindings.Remove(session);}}
    }
}
