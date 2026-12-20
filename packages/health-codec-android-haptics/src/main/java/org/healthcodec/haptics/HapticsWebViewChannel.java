package org.healthcodec.haptics;

import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;
import org.json.JSONObject;
import java.lang.ref.WeakReference;
import java.net.URI;
import java.util.Collection;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/** Explicit stock-WebView capability channel. Own no app delegate,global JavaScript interface or backend. */
final class HapticsWebViewChannel {
    interface Endpoint {Object owner();String protocol();void setActive(boolean value);void invalidate();void request(String method,java.util.function.Supplier<JSONObject> input,java.util.function.BooleanSupplier guard,java.util.function.Consumer<JSONObject> reply);void close(String id);}
    private static final java.util.IdentityHashMap<Object,HapticsWebViewChannel> BINDINGS=new java.util.IdentityHashMap<>();
    private static final class Scope {volatile boolean valid=true;}
    private final String CHANNEL,armName;private final boolean actuator;private final int maxUnits;
    private final Endpoint endpoint;private Scope scope=new Scope();
    private final android.view.View.OnAttachStateChangeListener attach=new android.view.View.OnAttachStateChangeListener(){public void onViewAttachedToWindow(android.view.View v){}public void onViewDetachedFromWindow(android.view.View v){ready=false;invalidate();}};
    private final android.view.ViewTreeObserver.OnWindowFocusChangeListener focus=hasFocus->{if(!hasFocus)invalidate();};
    private android.view.ViewTreeObserver observer;
    private final WeakReference<WebView> view;

    private final Set<String> origins=new HashSet<>();
    private final Handler main=new Handler(Looper.getMainLooper());
    private boolean active,ready,detached,offering,portReady;
    private Runnable handshakeTimer;
    private long epoch,lastId;
    private int pending;
    private String token,documentUrl;
    private WebMessagePort port;

    HapticsWebViewChannel(WebView view,Endpoint endpoint,Collection<String> allowedOrigins) {
        requireMain();if(view==null||endpoint==null||allowedOrigins==null||allowedOrigins.isEmpty())throw new IllegalArgumentException("View,session and origins required");
        this.view=new WeakReference<>(view);this.endpoint=endpoint;this.actuator=!"view-feedback".equals(endpoint.protocol());this.CHANNEL="health-codec.android-"+endpoint.protocol();this.armName=actuator?"__healthCodecAndroidActuatorBootstrap":"__healthCodecAndroidViewBootstrap";this.maxUnits=actuator?1048576:8192;
        for(String value:allowedOrigins){String origin=origin(value,true);if(origin==null)throw new IllegalArgumentException("Explicit HTTP(S) origin required;no wildcard,path,query or user-info");origins.add(origin);}
        if(BINDINGS.containsKey(endpoint.owner()))throw new IllegalStateException("Native session already bound;detach its previous WebView binding");
        BINDINGS.put(endpoint.owner(),this);view.addOnAttachStateChangeListener(attach);observer=view.getViewTreeObserver();observer.addOnWindowFocusChangeListener(focus);
    }
    private static void requireMain(){if(Looper.myLooper()!=Looper.getMainLooper())throw new IllegalStateException("Main thread required");}
    static String origin(String value,boolean configured){
        try{URI u=new URI(value);String scheme=u.getScheme(),host=u.getHost();if(scheme==null||host==null||u.getRawUserInfo()!=null)return null;scheme=scheme.toLowerCase(Locale.ROOT);host=host.toLowerCase(Locale.ROOT);if(!scheme.equals("https")&&!scheme.equals("http"))return null;
            if(configured&&((u.getRawPath()!=null&&!u.getRawPath().isEmpty()&&!u.getRawPath().equals("/"))||u.getRawQuery()!=null||u.getRawFragment()!=null))return null;
            int p=u.getPort();if(p==0||p>65535)return null;if(p<0)p=scheme.equals("https")?443:80;return scheme+"://"+host+":"+p;
        }catch(Exception e){return null;}
    }
    static JSONObject object(Object... pairs){JSONObject o=new JSONObject();try{for(int i=0;i<pairs.length;i+=2)o.put((String)pairs[i],pairs[i+1]);}catch(Exception e){throw new IllegalStateException(e);}return o;}
    private static void fields(JSONObject o,String... names){Set<String> keys=new HashSet<>();java.util.Collections.addAll(keys,names);Iterator<String> it=o.keys();while(it.hasNext())if(!keys.contains(it.next()))throw new IllegalArgumentException("Unexpected envelope field");}
    private boolean current(long version,String url,String binding){WebView v=view.get();String expected=origin(url,false);return !detached&&active&&ready&&epoch==version&&binding.equals(token)&&url.equals(documentUrl)&&v!=null&&expected!=null&&expected.equals(origin(v.getUrl(),false))&&origins.contains(expected);}
    /** Host forwards its actual native lifecycle;reactivation never replays feedback or silently offers a port. */
    public void setActive(boolean value){requireMain();if(detached)throw new IllegalStateException("Binding detached");active=value;endpoint.setActive(value);if(!value)invalidate();}
    public void onPageStarted(WebView source,String url){requireMain();if(source!=view.get())throw new IllegalArgumentException("Wrong WebView");ready=false;invalidate();}
    public void onPageFinished(WebView source,String url){requireMain();if(source!=view.get())throw new IllegalArgumentException("Wrong WebView");ready=url!=null&&url.equals(source.getUrl())&&origins.contains(origin(url,false));}
    /** Start one explicit exact-origin handoff after bootstrap JS is installed. False means not ready/already offered. */
    public boolean offer(){
        requireMain();WebView v=view.get();if(detached||!active||!ready||offering||port!=null||v==null||!v.isAttachedToWindow()||!v.isShown()||!v.hasWindowFocus()||v.getWindowVisibility()!=android.view.View.VISIBLE||v.getUrl()==null||!origins.contains(origin(v.getUrl(),false)))return false;
        offering=true;final long version=epoch;final String url=v.getUrl(),binding=UUID.randomUUID().toString();documentUrl=url;token=binding;
        handshakeTimer=()->{if(epoch==version&&!portReady)invalidate();};main.postDelayed(handshakeTimer,10000);
        String script="Boolean(window["+JSONObject.quote(armName)+"] && window["+JSONObject.quote(armName)+"]("+JSONObject.quote(binding)+"))";
        try{v.evaluateJavascript(script,result->{if(!current(version,url,binding)){if(epoch==version)invalidate();return;}offering=false;if(!"true".equals(result)){invalidate();return;}WebMessagePort[] pair=null;
            try{pair=v.createWebMessageChannel();final WebMessagePort nativePort=pair[0];port=nativePort;nativePort.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){@Override public void onMessage(WebMessagePort p,WebMessage message){receive(version,url,binding,p,message);}},main);
                v.postWebMessage(new WebMessage(object("channel",CHANNEL,"token",binding,"type","port").toString(),new WebMessagePort[]{pair[1]}),Uri.parse(origin(url,false)));
            }catch(Exception error){if(pair!=null)try{pair[1].close();}catch(Exception ignored){}invalidate();}
        });}catch(Exception error){invalidate();return false;}return true;
    }
    private boolean usable(){WebView v=view.get();return v!=null&&v.isAttachedToWindow()&&v.isShown()&&v.hasWindowFocus()&&v.getWindowVisibility()==android.view.View.VISIBLE;}
    private JSONObject decode(String data,HapticsWireHeader header,String binding){
        try{JSONObject r=actuator?HapticsPortJson.parseActuator(data):HapticsPortJson.parse(data);fields(r,"channel","token","id","method","request");
            if(!CHANNEL.equals(r.opt("channel"))||!binding.equals(r.opt("token"))||r.optLong("id",-1)!=header.id||!header.method.equals(r.opt("method"))||r.optJSONObject("request")==null)throw new IllegalArgumentException("Envelope/header mismatch");
            return r.optJSONObject("request");
        }catch(Exception e){throw new IllegalArgumentException("Invalid protocol envelope",e);}
    }
    private boolean allowed(String method){
        if(java.util.Arrays.asList("open","play","snapshot","close").contains(method))return true;
        return actuator&&(java.util.Arrays.asList("stop","effectSupport","primitiveSupport","primitiveDurations","frequencyProfile","presetSupport").contains(method)||("vibrator-manager".equals(endpoint.protocol())&&"targetProfile".equals(method)));
    }
    private void receive(long version,String url,String binding,WebMessagePort source,WebMessage message){
        requireMain();if(!current(version,url,binding)||source!=port||!usable()){if(epoch==version)invalidate();return;}
        try{
            if(message.getPorts()!=null&&message.getPorts().length!=0){for(WebMessagePort extra:message.getPorts())try{extra.close();}catch(Exception ignored){}throw new IllegalArgumentException("Nested port transfer forbidden");}
            final String data=message.getData();String prefix=HapticsWireHeader.prefix(CHANNEL,binding);
            if(HapticsWireHeader.control(CHANNEL,binding,"detach").equals(data)){invalidate();return;}
            if(HapticsWireHeader.control(CHANNEL,binding,"ready").equals(data)){if(portReady)throw new IllegalArgumentException("Handshake replay");portReady=true;if(handshakeTimer!=null)main.removeCallbacks(handshakeTimer);handshakeTimer=null;return;}
            if(!portReady)throw new IllegalArgumentException("Port handshake required");
            final HapticsWireHeader header=HapticsWireHeader.read(data,CHANNEL,binding,maxUnits);
            if(header.id<=lastId||!allowed(header.method))throw new IllegalArgumentException("Request identity/method");
            if(pending>=(header.method.equals("close")?16:15))throw new IllegalArgumentException("Port request capacity");
            // Close is small and eager:matching-session cancellation must not sit behind a large decoder job.
            if(header.method.equals("close")&&data.length()>1024)throw new IllegalArgumentException("Close envelope size");
            lastId=header.id;pending++;final Scope offered=scope;
            endpoint.request(header.method,()->{
                try{return decode(data,header,binding);}
                catch(RuntimeException e){offered.valid=false;main.post(()->{if(epoch==version)invalidate();});throw e;}
            },()->offered.valid,reply->{
                // Actuator callbacks serialize here on their worker;WebMessagePort use/state always returns to main.
                String late=null;if("open".equals(header.method)&&Boolean.TRUE.equals(reply.opt("ok"))){JSONObject v=reply.optJSONObject("value");if(v!=null&&v.opt("session") instanceof String)late=(String)v.opt("session");}
                final String lateSession=late;String encoded;
                try{encoded=object("channel",CHANNEL,"token",binding,"id",header.id,"reply",reply).toString();}catch(Exception e){encoded=null;}
                final String payload=encoded;
                main.post(()->{
                    if(!current(version,url,binding)||source!=port||!offered.valid){if(lateSession!=null)endpoint.close(lateSession);return;}
                    pending--;if(payload==null||payload.length()>maxUnits){invalidate();return;}
                    try{source.postMessage(new WebMessage(payload));}catch(Exception e){invalidate();}
                });
            });
        }catch(Exception error){invalidate();}
    }
    /** Forward navigation,suspension,render-process loss and teardown here. No transferred port is retained/closed as native-owned. */
    public void invalidate(){
        requireMain();if(detached)return;scope.valid=false;scope=new Scope();epoch++;if(handshakeTimer!=null)main.removeCallbacks(handshakeTimer);handshakeTimer=null;WebMessagePort old=port;String previous=token;port=null;token=null;documentUrl=null;pending=0;lastId=0;offering=false;portReady=false;endpoint.invalidate();
        if(old!=null){try{old.postMessage(new WebMessage(object("channel",CHANNEL,"token",previous,"type","closed").toString()));}catch(Exception ignored){}try{old.close();}catch(Exception ignored){}}
    }
    public void detach(){requireMain();if(detached)return;ready=false;invalidate();detached=true;WebView v=view.get();if(v!=null)v.removeOnAttachStateChangeListener(attach);if(observer!=null&&observer.isAlive())observer.removeOnWindowFocusChangeListener(focus);observer=null;if(BINDINGS.get(endpoint.owner())==this)BINDINGS.remove(endpoint.owner());}

}
