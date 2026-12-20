package org.healthcodec.haptics;

import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.CombinedVibration;
import android.os.Vibrator;
import android.os.VibratorManager;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONObject;
import static org.healthcodec.haptics.VibratorEffectSpec.*;

/** SDK31 manager route; same worker and exclusive process lease as direct targets. */
public final class AndroidVibratorManagerSession extends AndroidActuatorSession {
    public interface Authorization { boolean allow(Context context,VibratorManager manager,JSONObject request); }
    private final VibratorManager manager;
    private final Authorization authorization;
    private int[] pinnedIds;
    private Set<Integer> pinnedTargets;
    private String pinnedSession;
    public AndroidVibratorManagerSession(Context context,VibratorManager manager,Authorization authorization,Consumer<JSONObject> onLifecycleError){
        super(context,onLifecycleError);
        if(manager==null||authorization==null)throw new IllegalArgumentException("Manager and authorization required");
        this.manager=manager;this.authorization=authorization;
    }
    protected int minimumSdk(){return 31;}
    protected String domain(){return "HealthCodec.AndroidVibratorManager";}
    protected void cancelNative(){manager.cancel();}
    protected boolean authorize(JSONObject r){return authorization.allow(context,manager,r);}
    private int[] available(){
        int[] ids=manager.getVibratorIds().clone();
        if(ids.length>64)throw new Fault(9,"More than 64 motors requires native extension access");
        Set<Integer> seen=new HashSet<>();for(int id:ids)if(id<0||!seen.add(id))throw new Fault(7,"Invalid SDK vibrator IDs");
        return ids;
    }
    private static JSONArray jsonIds(int[] ids){JSONArray out=new JSONArray();for(int id:ids)out.put(id);return out;}
    protected JSONObject opened(){
        int[] current=available();
        if(!sessionId().equals(pinnedSession)){pinnedIds=current.clone();pinnedTargets=new HashSet<>();for(int id:pinnedIds)pinnedTargets.add(id);pinnedSession=sessionId();}
        JSONArray targets=new JSONArray();for(int id:current)targets.put(object("id",id,"capabilities",VibratorCapabilities.describe(context,manager.getVibrator(id))));
        JSONObject c=object("platform","android","sdkInt",Build.VERSION.SDK_INT,"watchDevice",context.getPackageManager().hasSystemFeature(PackageManager.FEATURE_WATCH),
            "vibratePermissionGranted",context.checkSelfPermission(android.Manifest.permission.VIBRATE)==PackageManager.PERMISSION_GRANTED,
            "vibratorIds",jsonIds(current),"vibrators",targets,"defaultVibrator",VibratorCapabilities.describe(context,manager.getDefaultVibrator()),
            "vibrationAttributes",true,"maxTargets",64,"maxTotalEffectEntries",8192,"maximumFutureDeadlineMs",60000,"completion",false,"physicalOutput","unknown");
        if(Build.VERSION.SDK_INT>=36)put(c,"sdkIntFull",Build.VERSION.SDK_INT_FULL);
        return object("session",sessionId(),"capabilities",c,"hostActive",hostActive(),"nativeTimeMs",System.currentTimeMillis());
    }
    private void topology(){
        int[] current=available(),expected=pinnedIds.clone();Arrays.sort(current);Arrays.sort(expected);
        if(!Arrays.equals(current,expected))throw new Fault(2,"Vibrator topology changed; reconnect before output");
    }
    private Vibrator target(Object target){
        if("default".equals(target))return manager.getDefaultVibrator();
        int id=(int)integer(target,0,Integer.MAX_VALUE);
        boolean pinned=false,current=false;for(int n:pinnedIds)pinned|=n==id;for(int n:available())current|=n==id;
        if(!pinned||!current)throw new Fault(2,"Vibrator ID not in opened and current target sets");
        return manager.getVibrator(id);
    }
    private static Object targetValue(JSONObject r){Object v=r.opt("vibratorId");return "default".equals(v)?"default":integer(v,0,Integer.MAX_VALUE);}
    private static JSONObject combination(JSONObject r){
        String kind=text(r,"kind");
        if("all".equals(kind)){fields(r,"kind","effect");return object("kind",kind,"effect",effect(r.optJSONObject("effect"),false));}
        if(!"parallel".equals(kind))throw new Fault(1,"Unknown combination");
        fields(r,"kind","effects");JSONArray a=array(r,"effects",64),out=new JSONArray();Set<Integer> ids=new HashSet<>();int cost=0;
        if(a.length()==0)throw new Fault(1,"Empty parallel combination");
        for(int i=0;i<a.length();i++){
            JSONObject row=a.optJSONObject(i);fields(row,"vibratorId","effect");int id=(int)integer(row.opt("vibratorId"),0,Integer.MAX_VALUE);
            if(!ids.add(id))throw new Fault(1,"Duplicate vibrator ID; native replacement requires explicit SDK extension");
            JSONObject e=effect(row.optJSONObject("effect"),false);cost+=entries(e);if(cost>8192)throw new Fault(1,"Combined effect budget exceeded");
            out.put(object("vibratorId",id,"effect",e));
        }
        return object("kind",kind,"effects",out);
    }
    protected JSONObject captureNative(String method,JSONObject r){
        if("targetProfile".equals(method)){fields(r,"session","vibratorId");return object("session",text(r,"session"),"vibratorId",targetValue(r));}
        if(!"play".equals(method))return VibratorCapabilities.captureQuery(method,r,true);
        fields(r,"session","combination","attributes","expiresAtMs");
        JSONObject out=object("session",text(r,"session"),"combination",combination(r.optJSONObject("combination")),"expiresAtMs",integer(r.opt("expiresAtMs"),0,SAFE));
        if(r.has("attributes")){
            JSONObject a=r.optJSONObject("attributes");if(!"vibration".equals(text(a,"kind")))throw new Fault(1,"Manager requires vibration attributes,not audio attributes");
            put(out,"attributes",attributes(a,31));
        }
        return out;
    }
    protected JSONObject performNative(String method,JSONObject r){
        if("play".equals(method)){
            topology();JSONObject c=r.optJSONObject("combination");boolean all="all".equals(text(c,"kind"));
            if(pinnedIds.length==0)throw new Fault(9,"No enumerated motors");
            final CombinedVibration combined;final JSONArray selected;
            if(all){combined=CombinedVibration.createParallel(build(c.optJSONObject("effect")));selected=jsonIds(pinnedIds);}
            else{
                CombinedVibration.ParallelCombination builder=CombinedVibration.startParallel();JSONArray effects=c.optJSONArray("effects");selected=new JSONArray();
                for(int i=0;i<effects.length();i++){JSONObject row=effects.optJSONObject(i);int id=row.optInt("vibratorId");if(!pinnedTargets.contains(id))throw new Fault(2,"Vibrator ID not in opened target set");builder.addVibrator(id,build(row.optJSONObject("effect")));selected.put(id);}
                combined=builder.combine();
            }
            output(r,()->{
                topology(); // Native policy must not retarget an already captured combined request.
                if(r.has("attributes"))manager.vibrate(combined,vibrationAttributes(r.optJSONObject("attributes"),31));else manager.vibrate(combined);
            });
            return object("session",sessionId(),"method","vibrate","accepted",true,"nativeTimeMs",System.currentTimeMillis(),"completion","unobserved","kind",text(c,"kind"),"vibratorIds",selected);
        }
        Object requested=r.opt("vibratorId");Vibrator target=target(requested);
        if("targetProfile".equals(method))return object("session",sessionId(),"vibratorId",requested,"capabilities",VibratorCapabilities.describe(context,target),"nativeTimeMs",System.currentTimeMillis());
        JSONObject out=VibratorCapabilities.query(target,method,sessionId(),r);put(out,"vibratorId",requested);return out;
    }
    /** Full trusted SDK access on the same owner worker,not an arbitrary JS callback. */
    public void withManager(String sessionId,Consumer<VibratorManager> action,Consumer<JSONObject> reply){
        if(action==null)throw new IllegalArgumentException("Action required");withNative(sessionId,()->action.accept(manager),reply);
    }
}
