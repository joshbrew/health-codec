package org.healthcodec.haptics;
import android.os.Vibrator;
import android.os.vibrator.VibratorEnvelopeEffectInfo;
import android.os.vibrator.VibratorFrequencyProfile;
import android.util.Range;
import android.util.SparseArray;
import java.time.Duration;
import org.json.JSONArray;
import org.json.JSONObject;
import static org.healthcodec.haptics.VibratorEffectSpec.*;

/** SDK36 frequency/envelope queries and SDK37.2 preset queries; no interpolation or duration rounding in JS. */
final class VibratorFrequencyQueries {
    static JSONArray floats(JSONObject r,String key){
        JSONArray out=new JSONArray();if(!r.has(key))return out;JSONArray a=array(r,key,64);
        for(int i=0;i<a.length();i++)out.put((Object)Double.valueOf(VibratorEnvelopeSpec.number(a.opt(i),0,Float.MAX_VALUE)));return out;
    }
    static JSONArray presets(JSONObject r){
        JSONArray a=array(r,"ids",64),out=new JSONArray();for(int i=0;i<a.length();i++){int id=(int)integer(a.opt(i),1,8);if(id!=1&&id!=7&&id!=8)throw new Fault(1,"Unknown preset");out.put(id);}return out;
    }
    static Object f(float n){return HapticsNativeNumbers.floatValue(n);}
    static JSONObject frequency(Vibrator vibrator,String session,JSONObject r){
        sdk(36);VibratorEnvelopeEffectInfo info=vibrator.getEnvelopeEffectInfo();
        JSONObject envelope=object("supported",vibrator.areEnvelopeEffectsSupported(),"maxSize",info.getMaxSize(),"minControlPointDurationMs",HapticsNativeNumbers.longValue(info.getMinControlPointDurationMillis()),"maxControlPointDurationMs",HapticsNativeNumbers.longValue(info.getMaxControlPointDurationMillis()),"maxDurationMs",HapticsNativeNumbers.longValue(info.getMaxDurationMillis()));
        JSONObject result=object("session",session,"nativeTimeMs",System.currentTimeMillis(),"resonantFrequencyHz",f(vibrator.getResonantFrequency()),"qFactor",f(vibrator.getQFactor()),"envelope",envelope,"profile",JSONObject.NULL);
        VibratorFrequencyProfile profile=vibrator.getFrequencyProfile();if(profile==null)return result;
        SparseArray<Float> values=profile.getFrequenciesOutputAcceleration();if(values.size()>4096)throw new Fault(9,"Native frequency map exceeds selected response budget");
        JSONArray map=new JSONArray(),samples=new JSONArray(),ranges=new JSONArray();
        for(int i=0;i<values.size();i++)map.put(object("frequencyHz",values.keyAt(i),"maxOutputAccelerationGs",f(values.valueAt(i))));
        JSONArray frequencies=r.optJSONArray("frequenciesHz");if(frequencies!=null)for(int i=0;i<frequencies.length();i++){
            Number n=(Number)frequencies.opt(i);samples.put(object("frequencyHz",n,"outputAccelerationGs",f(profile.getOutputAccelerationGs(n.floatValue()))));
        }
        JSONArray thresholds=r.optJSONArray("minimumOutputAccelerationsGs");if(thresholds!=null)for(int i=0;i<thresholds.length();i++){
            Number n=(Number)thresholds.opt(i);Range<Float> range=profile.getFrequencyRange(n.floatValue());
            ranges.put(object("minimumOutputAccelerationGs",n,"frequencyRangeHz",range==null?JSONObject.NULL:object("lower",f(range.getLower()),"upper",f(range.getUpper()))));
        }
        put(result,"profile",object("minFrequencyHz",f(profile.getMinFrequencyHz()),"maxFrequencyHz",f(profile.getMaxFrequencyHz()),"maxOutputAccelerationGs",f(profile.getMaxOutputAccelerationGs()),"frequenciesOutputAcceleration",map,"samples",samples,"ranges",ranges));return result;
    }
    static JSONObject presetSupport(Vibrator vibrator,String session,JSONObject r){VibratorEnvelopeSpec.timelineSdk();return Api372.query(vibrator,session,r);}
    private static final class Api372 {
        static JSONObject query(Vibrator vibrator,String session,JSONObject r){
            JSONArray ids=r.optJSONArray("ids"),out=new JSONArray();
            for(int i=0;i<ids.length();i++){
                int id=ids.optInt(i);boolean supported=vibrator.isPresetSupported(id);JSONObject row=object("id",id,"supported",supported);
                if(supported){Duration d=vibrator.getPresetDuration(id);put(row,"duration",object("seconds",HapticsNativeNumbers.longValue(d.getSeconds()),"nano",d.getNano()));}out.put(row);
            }
            return object("session",session,"presets",out);
        }
    }
}
