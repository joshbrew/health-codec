using System;using System.Collections.Generic;using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
namespace HealthCodec.WindowsHaptics {
    /** Optional WebView2 adapter. Does not own the app's navigation policy,SDK target or WebView runtime. */
    public sealed class InputWebViewBinding:IInputFrameView {
        private readonly CoreWebView2 core;private readonly Func<bool> interactive;private readonly InputFrameChannel channel;private bool detached;
        public InputSession NativeSession{get;private set;}
        public InputWebViewBinding(CoreWebView2 core,InputSession session,IInputDispatcher dispatcher,Func<bool> isInteractive,IEnumerable<string> origins,Action<NativeError> error){
            if(core==null||isInteractive==null)throw new ArgumentNullException("WebView and native interaction state required");
            this.core=core;interactive=isInteractive;NativeSession=session;channel=new InputFrameChannel(session,this,dispatcher,origins,error);
            core.WebMessageReceived+=Message;core.NavigationStarting+=Starting;core.NavigationCompleted+=Completed;core.ProcessFailed+=Failed;
        }
        public string Source{get{return core.Source;}}
        public bool IsInteractive{get{return interactive();}}
        public async Task<bool> ArmAsync(string token){
            // Token is generated natively as a GUID;no caller content is interpolated into script.
            Guid parsed;if(!Guid.TryParseExact(token,"D",out parsed))throw new ArgumentException("Native token");
            string result=await core.ExecuteScriptAsync("Boolean(window.__healthCodecWindowsInputBootstrap && window.__healthCodecWindowsInputBootstrap('"+parsed.ToString("D")+"'))");
            return result=="true";
        }
        public void Send(string frame){core.PostWebMessageAsString(frame);}
        private void Message(object sender,CoreWebView2WebMessageReceivedEventArgs e){
            try{channel.Receive(e.Source,e.TryGetWebMessageAsString(),e.AdditionalObjects!=null&&e.AdditionalObjects.Count!=0);}catch{channel.Invalidate();}
        }
        private void Starting(object sender,CoreWebView2NavigationStartingEventArgs e){channel.OnNavigationStarting();}
        private void Completed(object sender,CoreWebView2NavigationCompletedEventArgs e){channel.OnNavigationCompleted(e.IsSuccess);}
        private void Failed(object sender,CoreWebView2ProcessFailedEventArgs e){channel.Invalidate();}
        public void SetActive(bool active){channel.SetActive(active);}
        public Task<bool> OfferAsync(){return channel.OfferAsync();}
        public void Invalidate(){channel.Invalidate();}
        public void Detach(){if(detached)return;channel.Detach();detached=true;core.WebMessageReceived-=Message;core.NavigationStarting-=Starting;core.NavigationCompleted-=Completed;core.ProcessFailed-=Failed;}
    }
}
