package org.healthcodec.haptics.demo;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.webkit.*;
import android.widget.*;
import org.healthcodec.haptics.*;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicBoolean;

/** App-owned direct/manager demo. Compile/assets proof is not Android runtime acceptance. */
public final class ActuatorDemoActivity extends Activity {
    private WebView web;
    private Switch enabled;
    private AndroidActuatorWebView<? extends AndroidActuatorSession> binding;
    private final AtomicBoolean consent=new AtomicBoolean();
    private static final String ORIGIN="https://health-codec.demo";
    private boolean allow(org.json.JSONObject r){org.json.JSONObject a=r.optJSONObject("attributes");return consent.get()&&(a==null||!a.has("flags")||Integer.valueOf(0).equals(a.opt("flags")));}
    private void lifecycleError(org.json.JSONObject error){android.util.Log.e("health-codec",error.toString());}
    private static final class Api31 {
        static AndroidActuatorWebView<AndroidVibratorManagerSession> bind(ActuatorDemoActivity app,WebView web){
            AndroidVibratorManagerSession s=new AndroidVibratorManagerSession(app,(android.os.VibratorManager)app.getSystemService(android.content.Context.VIBRATOR_MANAGER_SERVICE),(context,manager,r)->app.allow(r),app::lifecycleError);
            return new AndroidActuatorWebView<>(web,s,Collections.singleton(ORIGIN));
        }
    }
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);
        enabled=new Switch(this);enabled.setText("Allow this demo's vibration");enabled.setOnCheckedChangeListener((button,value)->consent.set(value));layout.addView(enabled);
        web=new WebView(this);layout.addView(web,new LinearLayout.LayoutParams(-1,0,1));setContentView(layout);
        boolean manager=Build.VERSION.SDK_INT>=31&&!"direct".equals(getIntent().getStringExtra("route"));
        if(manager)binding=Api31.bind(this,web);
        else {
            AndroidVibratorSession s=new AndroidVibratorSession(this,(android.os.Vibrator)getSystemService(android.content.Context.VIBRATOR_SERVICE),(context,vibrator,r)->allow(r),this::lifecycleError);
            binding=new AndroidActuatorWebView<>(web,s,Collections.singleton(ORIGIN));
        }
        web.getSettings().setJavaScriptEnabled(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){binding.onPageStarted(view,url);}
            @Override public void onPageFinished(WebView view,String url){binding.onPageFinished(view,url);binding.offer();}
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){binding.detach();if(view.getParent() instanceof android.view.ViewGroup)((android.view.ViewGroup)view.getParent()).removeView(view);view.destroy();web=null;finish();return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                android.net.Uri u=request.getUrl();String origin=u.getScheme()+"://"+u.getAuthority(),path=u.getPath();
                String asset=ORIGIN.equals(origin)&&("/actuator.html".equals(path)||"/actuator.js".equals(path))?path.substring(1):null;
                if(asset!=null)try{return new WebResourceResponse(asset.endsWith(".js")?"text/javascript":"text/html","UTF-8",getAssets().open(asset));}catch(Exception ignored){}
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
            }
        });
        web.loadUrl(ORIGIN+"/actuator.html?protocol="+(manager?"vibrator-manager":"vibrator"));
    }
    @Override public void onResume(){super.onResume();if(binding!=null){binding.setActive(true);binding.offer();}}
    @Override public void onWindowFocusChanged(boolean value){super.onWindowFocusChanged(value);if(value&&binding!=null)binding.offer();}
    @Override public void onPause(){consent.set(false);if(enabled!=null)enabled.setChecked(false);if(binding!=null)binding.setActive(false);super.onPause();}
    @Override public void onDestroy(){if(binding!=null)binding.detach();if(web!=null)web.destroy();super.onDestroy();}
}
