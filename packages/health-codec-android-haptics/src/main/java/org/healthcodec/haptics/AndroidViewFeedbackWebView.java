package org.healthcodec.haptics;
import android.webkit.WebView;import org.json.JSONObject;import java.util.Collection;
/** Typed UI facade over the canonical stock WebView channel. */
public final class AndroidViewFeedbackWebView {
 private final AndroidViewFeedbackSession session;private final HapticsWebViewChannel channel;
 public AndroidViewFeedbackWebView(WebView view,AndroidViewFeedbackSession session,Collection<String> origins){
  if(session==null)throw new IllegalArgumentException("Session required");this.session=session;
  channel=new HapticsWebViewChannel(view,new HapticsWebViewChannel.Endpoint(){
   public Object owner(){return session;}
   public String protocol(){return "view-feedback";}public void setActive(boolean value){session.setActive(value);}public void invalidate(){session.invalidate();}
   public void request(String method,java.util.function.Supplier<JSONObject> input,java.util.function.BooleanSupplier guard,java.util.function.Consumer<JSONObject> reply){if(!"close".equals(method)&&!guard.getAsBoolean())throw new IllegalStateException("Frame invalidated");session.request(method,input.get(),reply);}
   public void close(String id){session.request("close",HapticsWebViewChannel.object("session",id),ignored->{});}
  },origins);
 }
 static String origin(String value,boolean configured){return HapticsWebViewChannel.origin(value,configured);}
 public void setActive(boolean value){channel.setActive(value);}public void onPageStarted(WebView source,String url){channel.onPageStarted(source,url);}public void onPageFinished(WebView source,String url){channel.onPageFinished(source,url);}
 public boolean offer(){return channel.offer();}public void invalidate(){channel.invalidate();}public void detach(){channel.detach();}
 public AndroidViewFeedbackSession nativeSession(){return session;}
}
