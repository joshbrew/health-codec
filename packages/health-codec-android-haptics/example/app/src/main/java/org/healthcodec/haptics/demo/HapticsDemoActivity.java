package org.healthcodec.haptics.demo;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.RenderProcessGoneDetail;
import android.widget.LinearLayout;
import android.widget.Switch;
import org.healthcodec.haptics.AndroidViewFeedbackSession;
import org.healthcodec.haptics.AndroidViewFeedbackWebView;
import java.util.Collections;

/** Minimal app-owned offline example. Build/packaging and device execution are separate acceptance steps. */
public final class HapticsDemoActivity extends Activity {
    private WebView web;
    private AndroidViewFeedbackWebView binding;
    private static final String ORIGIN="https://health-codec.demo";
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);LinearLayout layout=new LinearLayout(this);layout.setOrientation(LinearLayout.VERTICAL);
        Switch consent=new Switch(this);consent.setText("Allow this demo's UI feedback");layout.addView(consent);
        android.widget.Button actuator=new android.widget.Button(this);actuator.setText("Open vibration demo");actuator.setOnClickListener(v->startActivity(new android.content.Intent(this,ActuatorDemoActivity.class)));layout.addView(actuator);
        web=new WebView(this);layout.addView(web,new LinearLayout.LayoutParams(-1,0,1));setContentView(layout);
        // This example's host policy is tied to a native opt-in control,not a value accepted from JavaScript.
        AndroidViewFeedbackSession session=new AndroidViewFeedbackSession(web,(view,name,id,flags)->consent.isChecked()&&flags==0);
        binding=new AndroidViewFeedbackWebView(web,session,Collections.singleton(ORIGIN));web.getSettings().setJavaScriptEnabled(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){binding.onPageStarted(view,url);}
            @Override public void onPageFinished(WebView view,String url){binding.onPageFinished(view,url);binding.offer();}
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){binding.detach();if(view.getParent() instanceof android.view.ViewGroup)((android.view.ViewGroup)view.getParent()).removeView(view);view.destroy();web=null;finish();return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                // Only two app-owned assets are served. No wildcard file/network proxy is installed.
                String url=request.getUrl().toString();String asset=url.equals(ORIGIN+"/index.html")?"index.html":url.equals(ORIGIN+"/demo.js")?"demo.js":null;
                if(asset==null)return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
                try{return new WebResourceResponse(asset.endsWith(".js")?"text/javascript":"text/html","UTF-8",getAssets().open(asset));}catch(Exception error){return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));}
            }
        });
        web.loadUrl(ORIGIN+"/index.html");
    }
    @Override public void onResume(){super.onResume();if(binding!=null){binding.setActive(true);binding.offer();}}
    @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(focused&&binding!=null)binding.offer();}
    @Override public void onPause(){if(binding!=null)binding.setActive(false);super.onPause();}
    @Override public void onDestroy(){if(binding!=null)binding.detach();if(web!=null)web.destroy();super.onDestroy();}
}
