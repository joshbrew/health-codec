package org.healthcodec.haptics;

import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import org.json.JSONArray;
import org.json.JSONObject;
import java.lang.ref.WeakReference;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;

/** One explicit app-view owner. SDK compilation is not physical device/output acceptance. */
public final class AndroidViewFeedbackSession {
    public interface Authorization {
        boolean allow(View view, String constantName, int constant, int flags);
    }
    private final WeakReference<View> view;
    private final Authorization authorization;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final AtomicInteger pending = new AtomicInteger();
    private final Object dispatchLock = new Object();
    private volatile long epoch;
    private String session;
    private JSONObject lastClose;
    private boolean active, processing;

    /** Host supplies actual user-action policy and wires setActive(true/false) from native lifecycle. */
    public AndroidViewFeedbackSession(View view, Authorization authorization) {
        if (view == null || authorization == null) throw new IllegalArgumentException("View and authorization required");
        this.view = new WeakReference<>(view); this.authorization = authorization;
    }
    private static void requireMain() {
        if (Looper.myLooper() != Looper.getMainLooper()) throw new IllegalStateException("Main thread required");
    }
    private static JSONObject object(Object... pairs) {
        JSONObject value = new JSONObject();
        try { for (int i=0;i<pairs.length;i+=2) value.put((String)pairs[i],pairs[i+1]); }
        catch (Exception e) { throw new IllegalStateException(e); }
        return value;
    }
    private static final class Fault extends RuntimeException {
        final int code; Fault(int code,String message){super(message);this.code=code;}
    }
    private static JSONObject failure(Exception e) {
        return object("ok",false,"error",object("domain","HealthCodec.AndroidViewFeedback","code",e instanceof Fault?((Fault)e).code:7,"className",e.getClass().getName(),"description",e.getMessage()==null?"Native request failed":e.getMessage()));
    }
    private static void fields(JSONObject r,String... keys) {
        if(r==null)throw new Fault(1,"Request required");Set<String> allowed=new HashSet<>(Arrays.asList(keys));
        Iterator<String> it=r.keys();while(it.hasNext())if(!allowed.contains(it.next()))throw new Fault(1,"Unexpected field");
    }
    private static String text(JSONObject r,String key,int max) {
        Object value=r.opt(key);if(!(value instanceof String)||((String)value).isEmpty()||((String)value).length()>max)throw new Fault(1,"Invalid text field");return(String)value;
    }
    private static int flags(JSONObject cue) {
        if(!cue.has("flags"))return 0;Object value=cue.opt("flags");if(!(value instanceof Number))throw new Fault(1,"Invalid flags");double n=((Number)value).doubleValue();if(!Double.isFinite(n)||n<0||n>3||n!=Math.floor(n))throw new Fault(1,"Invalid flags");return(int)n;
    }
    private static long expiry(JSONObject r) {
        Object value=r.opt("expiresAtMs");if(!(value instanceof Number))throw new Fault(1,"Receiver deadline required");double n=((Number)value).doubleValue();if(!Double.isFinite(n)||n<0||n>9007199254740991d||n!=Math.floor(n))throw new Fault(1,"Invalid receiver deadline");return(long)n;
    }
    private static void live(long expires) {long now=System.currentTimeMillis();if(expires<=now||expires-now>60000)throw new Fault(8,"Receiver deadline expired or outside clock window");}
    /** Copy only bounded own protocol fields before dispatch;never retain a caller's mutable JSON tree. */
    private static JSONObject capture(String method,JSONObject r) {
        if("open".equals(method)){fields(r);return object();}
        if("close".equals(method)||"snapshot".equals(method)){fields(r,"session");return object("session",text(r,"session",256));}
        if(!"play".equals(method))throw new Fault(1,"Unknown operation");fields(r,"session","cue","expiresAtMs");JSONObject cue=r.optJSONObject("cue");fields(cue,"type","flags");
        JSONObject copy=object("type",text(cue,"type",64));if(cue.has("flags"))try{copy.put("flags",flags(cue));}catch(Exception e){throw new Fault(1,"Invalid flags");}
        return object("session",text(r,"session",256),"cue",copy,"expiresAtMs",expiry(r));
    }
    private View requireView() {
        View v=view.get();if(v==null)throw new Fault(2,"View released");return v;
    }
    private View usableView() {
        View v=requireView();if(!active||!v.isAttachedToWindow()||!v.isShown()||v.getWindowVisibility()!=View.VISIBLE||!v.hasWindowFocus())throw new Fault(3,"Feedback requires an active attached focused view");return v;
    }
    private JSONObject state() {
        View v=requireView();return object("hostActive",active,"viewAttached",v.isAttachedToWindow(),"shown",v.isShown(),"windowVisible",v.getWindowVisibility()==View.VISIBLE,"windowFocused",v.hasWindowFocus(),"hapticFeedbackEnabled",v.isHapticFeedbackEnabled());
    }
    private JSONObject capabilities() {
        JSONArray constants=new JSONArray();for(ViewFeedbackCatalog.Entry e:ViewFeedbackCatalog.ALL)if(Build.VERSION.SDK_INT>=e.minSdk)constants.put(object("name",e.name,"id",e.id,"minSdk",e.minSdk));
        return object("platform","android","watchDevice",requireView().getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_WATCH),"sdkInt",Build.VERSION.SDK_INT,"constants",constants,"physicalOutput","unknown","physicalStop",false,"completion",false,"requiresHostUserAction",true,"maxPendingRequests",16,"maximumFutureDeadlineMs",60000);
    }
    /** Bounded dispatch from any authenticated host transport;no timers,polling or SDK dependency. */
    public void request(String method,JSONObject request,Consumer<JSONObject> reply) {
        if(reply==null)throw new IllegalArgumentException("Reply required");
        final JSONObject owned;try{owned=capture(method,request);}catch(Exception e){reply.accept(failure(e));return;}
        for(;;){int count=pending.get();if(count>=16){reply.accept(failure(new Fault(5,"Native request capacity")));return;}if(pending.compareAndSet(count,count+1))break;}
        boolean posted; synchronized(dispatchLock){final long submittedEpoch=epoch;
            Runnable task=()->{JSONObject response;try{if(!"close".equals(method)&&epoch!=submittedEpoch)throw new Fault(2,"Request invalidated before dispatch");if(processing)throw new Fault(5,"Feedback request reentry");processing=true;try{response=object("ok",true,"value",perform(method,owned,submittedEpoch));}finally{processing=false;}}catch(Exception e){response=failure(e);}finally{pending.decrementAndGet();}reply.accept(response);};
            posted=main.post(task);
        }
        if(!posted){pending.decrementAndGet();reply.accept(failure(new Fault(2,"Main handler unavailable")));}
    }
    private JSONObject perform(String method,JSONObject r,long submittedEpoch) {
        requireMain();if(method==null||method.length()>32)throw new Fault(1,"Invalid method");
        if(method.equals("open")){fields(r);if(session!=null)throw new Fault(5,"View already owned");usableView();JSONObject snapshot=state(),caps=capabilities();synchronized(dispatchLock){usableView();if(epoch!=submittedEpoch)throw new Fault(2,"Setup invalidated");if(session!=null)throw new Fault(5,"View already owned");session=UUID.randomUUID().toString();return object("session",session,"state",snapshot,"capabilities",caps,"nativeTimeMs",System.currentTimeMillis());}}
        String id=text(r,"session",256);
        if(method.equals("close")&&lastClose!=null&&id.equals(lastClose.opt("session"))){fields(r,"session");return lastClose;}
        if(session==null||!session.equals(id))throw new Fault(2,"Session not owned");
        if(method.equals("close")){fields(r,"session");return release();}
        if(method.equals("snapshot")){fields(r,"session");return object("session",id,"state",state(),"nativeTimeMs",System.currentTimeMillis(),"uptimeMs",SystemClock.elapsedRealtime());}
        if(!method.equals("play"))throw new Fault(1,"Unknown operation");fields(r,"session","cue","expiresAtMs");long expires=expiry(r);live(expires);
        JSONObject cue=r.optJSONObject("cue");fields(cue,"type","flags");String name=text(cue,"type",64);
        ViewFeedbackCatalog.Entry descriptor=ViewFeedbackCatalog.find(name,Build.VERSION.SDK_INT);if(descriptor==null)throw new Fault(6,"Constant unavailable at this SDK level");
        int flags=flags(cue);
        View v=usableView();if(!authorization.allow(v,name,descriptor.id,flags))throw new Fault(4,"Host did not authorize user-action feedback");
        // Keep Android's boolean,including false/NO_HAPTICS;never turn it into measured output/completion.
        boolean performed;synchronized(dispatchLock){if(epoch!=submittedEpoch||!id.equals(session)||usableView()!=v)throw new Fault(2,"Feedback invalidated during policy check");live(expires);performed=cue.has("flags")?v.performHapticFeedback(descriptor.id,flags):v.performHapticFeedback(descriptor.id);}
        return object("session",id,"type",name,"id",descriptor.id,"flags",flags,"method","performHapticFeedback","performed",performed,"userActionAuthorized",true,"nativeTimeMs",System.currentTimeMillis());
    }
    private JSONObject release() {
        if(session==null)return lastClose;
        lastClose=object("session",session,"released",true,"outputStop","unsupported");session=null;return lastClose;
    }
    /** Native lifecycle cleanup bypasses external request credits;already-dispatched cues cannot be cancelled. */
    public void invalidate() {synchronized(dispatchLock){epoch++;if(Looper.myLooper()==Looper.getMainLooper())release();else main.post(this::release);}}
    public void setActive(boolean value) {requireMain();active=value;if(!value)invalidate();}
    /** Native-only complete View access. App code owns SDK policy and must not retain this view past teardown. */
    public void withView(Consumer<View> body) {requireMain();if(session==null)throw new Fault(2,"Session closed");body.accept(requireView());}
}
