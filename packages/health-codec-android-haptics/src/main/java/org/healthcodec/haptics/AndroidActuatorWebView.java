package org.healthcodec.haptics;
import android.webkit.WebView;import org.json.JSONObject;import java.util.Collection;
/** Explicit stock-WebView binding;retains the concrete native SDK session type. */
public final class AndroidActuatorWebView<S extends AndroidActuatorSession> {
 private final S session;private final HapticsWebViewChannel channel;
 public AndroidActuatorWebView(WebView view,S session,Collection<String> origins){
  if(session==null)throw new IllegalArgumentException("Session required");this.session=session;
  final String protocol=session instanceof AndroidVibratorSession?"vibrator":session instanceof AndroidVibratorManagerSession?"vibrator-manager":null;
  if(protocol==null)throw new IllegalArgumentException("Selected direct/manager session required");
  channel=new HapticsWebViewChannel(view,new HapticsWebViewChannel.Endpoint(){
   public Object owner(){return session;}
   public String protocol(){return protocol;}public void setActive(boolean value){session.setActive(value);}public void invalidate(){session.invalidate();}
   public void request(String method,java.util.function.Supplier<JSONObject> input,java.util.function.BooleanSupplier guard,java.util.function.Consumer<JSONObject> reply){session.requestDeferred(method,input,guard,reply);}
   public void close(String id){session.request("close",VibratorEffectSpec.object("session",id),ignored->{});}
  },origins);
 }
 public void setActive(boolean value){channel.setActive(value);}public void onPageStarted(WebView source,String url){channel.onPageStarted(source,url);}public void onPageFinished(WebView source,String url){channel.onPageFinished(source,url);}
 public boolean offer(){return channel.offer();}public void invalidate(){channel.invalidate();}public void detach(){channel.detach();}
 public S nativeSession(){return session;}
}
