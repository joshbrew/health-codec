package org.healthcodec.haptics;
import android.content.Context;
import android.os.Vibrator;
import java.util.function.Consumer;
import org.json.JSONObject;
import static org.healthcodec.haptics.VibratorEffectSpec.*;

/** Direct SDK target; shares bounded worker, lifecycle and process lease with manager sessions. */
public final class AndroidVibratorSession extends AndroidActuatorSession {
    public interface Authorization { boolean allow(Context context,Vibrator vibrator,JSONObject request); }
    private final Vibrator vibrator;
    private final Authorization authorization;
    public AndroidVibratorSession(Context context,Vibrator vibrator,Authorization authorization,Consumer<JSONObject> onLifecycleError) {
        super(context,onLifecycleError);
        if(vibrator==null||authorization==null)throw new IllegalArgumentException("Vibrator and authorization required");
        this.vibrator=vibrator;this.authorization=authorization;
    }
    protected int minimumSdk(){return 26;}
    protected String domain(){return "HealthCodec.AndroidVibrator";}
    protected void cancelNative(){vibrator.cancel();}
    protected boolean authorize(JSONObject r){return authorization.allow(context,vibrator,r);}
    protected JSONObject opened(){return object("session",sessionId(),"capabilities",VibratorCapabilities.describe(context,vibrator),"hostActive",hostActive(),"nativeTimeMs",System.currentTimeMillis());}
    protected JSONObject captureNative(String method,JSONObject r){
        if(!"play".equals(method))return VibratorCapabilities.captureQuery(method,r,false);
        fields(r,"session","effect","attributes","expiresAtMs");
        JSONObject out=object("session",text(r,"session"),"effect",effect(r.optJSONObject("effect"),false),"expiresAtMs",integer(r.opt("expiresAtMs"),0,SAFE));
        if(r.has("attributes"))put(out,"attributes",attributes(r.optJSONObject("attributes")));return out;
    }
    protected JSONObject performNative(String method,JSONObject r){
        if("play".equals(method)){
            android.os.VibrationEffect effect=build(r.optJSONObject("effect"));
            output(r,()->vibrate(vibrator,effect,r.optJSONObject("attributes")));
            return object("session",sessionId(),"method","vibrate","accepted",true,"nativeTimeMs",System.currentTimeMillis(),"completion","unobserved");
        }
        return VibratorCapabilities.query(vibrator,method,sessionId(),r);
    }
    /** Trusted full SDK access on the same owner worker; callbacks must not block or retain the target. */
    public void withVibrator(String sessionId,Consumer<Vibrator> action,Consumer<JSONObject> reply){
        if(action==null)throw new IllegalArgumentException("Action required");withNative(sessionId,()->action.accept(vibrator),reply);
    }
}
