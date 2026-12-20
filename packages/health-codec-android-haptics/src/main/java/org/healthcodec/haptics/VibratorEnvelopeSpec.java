package org.healthcodec.haptics;
import android.os.Build;
import android.os.VibrationEffect;
import org.json.JSONArray;
import org.json.JSONObject;
import static org.healthcodec.haptics.VibratorEffectSpec.*;

/** Canonical SDK36 envelopes and SDK37.2 timeline capture/build. No synthesized timing/fallback. */
final class VibratorEnvelopeSpec {
    static double number(Object value,double min,double max) {
        if(!(value instanceof Number))throw new Fault(1,"Native float required");double v=((Number)value).doubleValue();
        if(!Double.isFinite(v)||!Float.isFinite((float)v)||v<min||v>max)throw new Fault(1,"Native float outside range");return v;
    }
    static double positive(Object value){double n=number(value,0,Float.MAX_VALUE);if((float)n<=0)throw new Fault(1,"Positive native float required");return n;}
    static void timelineSdk(){sdk(36);if(Build.VERSION.SDK_INT_FULL<3700002)throw new Fault(9,"Requires Android SDK37.2");}
    static JSONObject capture(JSONObject r,boolean finite,int depth,int[] budget){
        String kind=text(r,"kind");
        if("basic-envelope".equals(kind)||"waveform-envelope".equals(kind)){
            sdk(36);boolean basic="basic-envelope".equals(kind);String initial=basic?"initialSharpness":"initialFrequencyHz";
            fields(r,"kind",initial,"points");JSONArray a=array(r,"points",256),points=new JSONArray();long total=0;
            if(a.length()==0)throw new Fault(1,"Empty envelope");spend(budget,a.length());
            for(int i=0;i<a.length();i++){
                JSONObject p=a.optJSONObject(i);fields(p,basic?new String[]{"intensity","sharpness","durationMs"}:new String[]{"amplitude","frequencyHz","durationMs"});
                long duration=integer(p.opt("durationMs"),1,SAFE);if(duration>SAFE-total)throw new Fault(1,"Unsafe envelope duration");total+=duration;
                points.put(basic?object("intensity",number(p.opt("intensity"),0,1),"sharpness",number(p.opt("sharpness"),0,1),"durationMs",duration):object("amplitude",number(p.opt("amplitude"),0,1),"frequencyHz",positive(p.opt("frequencyHz")),"durationMs",duration));
            }
            if(basic&&((Number)points.optJSONObject(points.length()-1).opt("intensity")).doubleValue()!=0)throw new Fault(1,"Basic envelope must end at explicit zero intensity");
            JSONObject out=object("kind",kind,"points",points);if(r.has(initial))put(out,initial,basic?number(r.opt(initial),0,1):positive(r.opt(initial)));return out;
        }
        if(!"timeline".equals(kind))throw new Fault(1,"Unknown effect");timelineSdk();fields(r,"kind","initialEffect","elements","repeat");
        JSONArray rows=array(r,"elements",256),elements=new JSONArray();
        for(int i=0;i<rows.length();i++){
            JSONObject e=rows.optJSONObject(i);String type=text(e,"kind");
            if("preset".equals(type)){
                fields(e,"kind","startTimeMs","id","scale");int id=(int)integer(e.opt("id"),1,8);if(id!=1&&id!=7&&id!=8)throw new Fault(1,"Unknown preset");spend(budget,1);
                JSONObject out=object("kind",type,"startTimeMs",integer(e.opt("startTimeMs"),0,SAFE),"id",id);if(e.has("scale"))put(out,"scale",number(e.opt("scale"),0,1));elements.put(out);
            }else if("envelope".equals(type)){
                fields(e,"kind","startTimeMs","envelope");JSONObject env=effect(e.optJSONObject("envelope"),true,depth+1,budget);String k=text(env,"kind");if(!"basic-envelope".equals(k)&&!"waveform-envelope".equals(k))throw new Fault(1,"Envelope element required");
                elements.put(object("kind",type,"startTimeMs",integer(e.opt("startTimeMs"),0,SAFE),"envelope",env));
            }else if("events".equals(type)){
                fields(e,"kind","startTimeShiftMs","effect");elements.put(object("kind",type,"startTimeShiftMs",integer(e.opt("startTimeShiftMs"),0,SAFE),"effect",effect(e.optJSONObject("effect"),true,depth+1,budget)));
            }else throw new Fault(1,"Unknown timeline element");
        }
        if(elements.length()==0&&!r.has("initialEffect")&&!r.has("repeat"))throw new Fault(1,"Empty timeline");
        JSONObject out=object("kind",kind,"elements",elements);if(r.has("initialEffect"))put(out,"initialEffect",effect(r.optJSONObject("initialEffect"),true,depth+1,budget));
        if(r.has("repeat")){
            if(finite)throw new Fault(1,"Finite timeline required");JSONObject p=r.optJSONObject("repeat");fields(p,"startTimeMs","effect","cycleDurationMs");
            put(out,"repeat",object("startTimeMs",integer(p.opt("startTimeMs"),0,SAFE),"effect",effect(p.optJSONObject("effect"),true,depth+1,budget),"cycleDurationMs",integer(p.opt("cycleDurationMs"),1,SAFE)));
        }
        return out;
    }
    static VibrationEffect.BasicEnvelopeBuilder basic(JSONObject r){
        VibrationEffect.BasicEnvelopeBuilder b=new VibrationEffect.BasicEnvelopeBuilder();if(r.has("initialSharpness"))b.setInitialSharpness((float)r.optDouble("initialSharpness"));
        JSONArray a=r.optJSONArray("points");for(int i=0;i<a.length();i++){JSONObject p=a.optJSONObject(i);b.addControlPoint((float)p.optDouble("intensity"),(float)p.optDouble("sharpness"),((Number)p.opt("durationMs")).longValue());}return b;
    }
    static VibrationEffect.WaveformEnvelopeBuilder waveform(JSONObject r){
        VibrationEffect.WaveformEnvelopeBuilder b=new VibrationEffect.WaveformEnvelopeBuilder();if(r.has("initialFrequencyHz"))b.setInitialFrequencyHz((float)r.optDouble("initialFrequencyHz"));
        JSONArray a=r.optJSONArray("points");for(int i=0;i<a.length();i++){JSONObject p=a.optJSONObject(i);b.addControlPoint((float)p.optDouble("amplitude"),(float)p.optDouble("frequencyHz"),((Number)p.opt("durationMs")).longValue());}return b;
    }
    static VibrationEffect buildAdvanced(JSONObject r){
        String kind=text(r,"kind");sdk(36);if("basic-envelope".equals(kind))return basic(r).build();if("waveform-envelope".equals(kind))return waveform(r).build();timelineSdk();return Api372.buildTimeline(r);
    }
    private static final class Api372 {
        static VibrationEffect buildTimeline(JSONObject r){
            VibrationEffect.Builder b=r.has("initialEffect")?new VibrationEffect.Builder(build(r.optJSONObject("initialEffect"))):new VibrationEffect.Builder();
            JSONArray a=r.optJSONArray("elements");for(int i=0;i<a.length();i++){
                JSONObject e=a.optJSONObject(i);String kind=text(e,"kind");
                if("preset".equals(kind)){
                    VibrationEffect.Preset preset=e.has("scale")?VibrationEffect.Preset.create(e.optInt("id"),(float)e.optDouble("scale")):VibrationEffect.Preset.create(e.optInt("id"));
                    b.addPreset(((Number)e.opt("startTimeMs")).longValue(),preset);
                }else if("envelope".equals(kind)){
                    JSONObject env=e.optJSONObject("envelope");VibrationEffect.Envelope envelope="basic-envelope".equals(text(env,"kind"))?VibrationEffect.Envelope.create(basic(env)):VibrationEffect.Envelope.create(waveform(env));
                    b.addEnvelope(((Number)e.opt("startTimeMs")).longValue(),envelope);
                }else b.addEvents(((Number)e.opt("startTimeShiftMs")).longValue(),build(e.optJSONObject("effect")).getEvents());
            }
            if(r.has("repeat")){JSONObject p=r.optJSONObject("repeat");b.setRepeatingEffect(((Number)p.opt("startTimeMs")).longValue(),build(p.optJSONObject("effect")),((Number)p.opt("cycleDurationMs")).longValue());}
            return b.build();
        }
    }
    static int count(JSONObject r){
        String kind=text(r,"kind");if(!"timeline".equals(kind))return 1+r.optJSONArray("points").length();
        int n=1;if(r.has("initialEffect"))n+=entries(r.optJSONObject("initialEffect"));if(r.has("repeat"))n+=entries(r.optJSONObject("repeat").optJSONObject("effect"));
        JSONArray a=r.optJSONArray("elements");for(int i=0;i<a.length();i++){JSONObject e=a.optJSONObject(i);String type=text(e,"kind");n+="preset".equals(type)?1:entries(e.optJSONObject("envelope".equals(type)?"envelope":"effect"));}return n;
    }
}
