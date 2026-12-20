using System;using System.IO;using System.Windows.Forms;using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;using Microsoft.Web.WebView2.Core;
using HealthCodec.WindowsHaptics;
/** Source demo only. Native runtime/device acceptance is a separate opt-in stage. */
internal sealed class Demo:Form {
    private readonly WebView2 web=new WebView2();
    private readonly CheckBox consent=new CheckBox{Text="Allow this demo's haptic feedback",AutoSize=true};
    private readonly Button connect=new Button{Text="Connect",AutoSize=true};
    private readonly Label status=new Label{Text="Starting…",AutoSize=true};
    private InputSession session;private InputWebViewBinding binding;private bool releasing,allowClose;
    private sealed class Ui:IInputDispatcher {
        private readonly Control owner;internal Ui(Control owner){this.owner=owner;}
        public bool CheckAccess(){return owner.IsHandleCreated&&!owner.InvokeRequired;}
        public bool TryPost(Action action){if(owner.IsDisposed||!owner.IsHandleCreated)return false;try{owner.BeginInvoke(action);return true;}catch(InvalidOperationException){return false;}}
    }
    private readonly string assets;
    internal Demo(string assets){
        this.assets=Path.GetFullPath(assets);if(!File.Exists(Path.Combine(this.assets,"index.html"))||!File.Exists(Path.Combine(this.assets,"demo.js")))throw new ArgumentException("Build the demo assets first");
        Text="Health-codec Windows input haptics";Width=900;Height=660;
        var bar=new FlowLayoutPanel{Dock=DockStyle.Top,AutoSize=true};bar.Controls.Add(consent);bar.Controls.Add(connect);bar.Controls.Add(status);
        web.Dock=DockStyle.Fill;Controls.Add(web);Controls.Add(bar);
        Shown+=async(s,e)=>await StartAsync();
        connect.Click+=async(s,e)=>{if(binding!=null)status.Text=await binding.OfferAsync()?"Connection offered":"Focus this window and try again";};
        Activated+=async(s,e)=>{if(binding!=null&&!releasing){binding.SetActive(true);await binding.OfferAsync();}};
        Deactivate+=(s,e)=>{consent.Checked=false;if(binding!=null)binding.SetActive(false);};
        VisibleChanged+=(s,e)=>{if(binding!=null&&!Visible)binding.Invalidate();};
        FormClosing+=ClosingAsync;
    }
    private async Task StartAsync(){
        try{
            await web.EnsureCoreWebView2Async();
            var dispatcher=new Ui(this);var backend=new WinRtInputBackend();
            session=new InputSession(backend,dispatcher,c=>consent.Checked&&!releasing,Report);
            binding=new InputWebViewBinding(web.CoreWebView2,session,dispatcher,()=>Visible&&ContainsFocus&&Form.ActiveForm==this&&!releasing,new[]{"https://health-codec.demo"},Report);
            web.CoreWebView2.Settings.IsWebMessageEnabled=true;
            web.CoreWebView2.SetVirtualHostNameToFolderMapping("health-codec.demo",assets,CoreWebView2HostResourceAccessKind.DenyCors);
            web.CoreWebView2.NavigationCompleted+=async(s,e)=>{if(e.IsSuccess)await binding.OfferAsync();};
            binding.SetActive(true);web.CoreWebView2.Navigate("https://health-codec.demo/index.html");status.Text="Ready";
        }catch(Exception e){status.Text=e.Message;}
    }
    private void Report(NativeError error){if(InvokeRequired){BeginInvoke(new Action(()=>Report(error)));return;}status.Text=error.description;}
    private async void ClosingAsync(object sender,FormClosingEventArgs e){
        if(allowClose||session==null)return;e.Cancel=true;if(releasing)return;releasing=true;consent.Checked=false;
        try{
            var result=await session.CloseAsync();
            if(!result.released){status.Text="Stop is unconfirmed. Keep this owner open and retry Close.";return;}
            if(binding!=null)binding.Detach();allowClose=true;Close();
        }catch(Exception error){status.Text=error.Message;}
        finally{releasing=false;}
    }
    [STAThread]public static void Main(string[] args){
        if(args.Length!=1)throw new ArgumentException("Pass the generated asset directory");
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new Demo(args[0]));
    }
}
