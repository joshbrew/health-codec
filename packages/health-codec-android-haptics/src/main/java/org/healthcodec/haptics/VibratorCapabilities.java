package org.healthcodec.haptics;
import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Vibrator;
import org.json.JSONArray;
import org.json.JSONObject;
import static org.healthcodec.haptics.VibratorEffectSpec.*;
/** Canonical raw per-target SDK capabilities and ordered support queries. */
final class VibratorCapabilities {
    static JSONObject describe(Context context, Vibrator vibrator) {
        int sdk = Build.VERSION.SDK_INT;
        JSONObject c = object("platform", "android", "sdkInt", sdk, "watchDevice", context.getPackageManager().hasSystemFeature(PackageManager.FEATURE_WATCH),
            "hasVibrator", vibrator.hasVibrator(), "hasAmplitudeControl", vibrator.hasAmplitudeControl(), "vibratePermissionGranted", context.checkSelfPermission(Manifest.permission.VIBRATE) == PackageManager.PERMISSION_GRANTED,
            "effectSupportQuery", sdk >= 30, "primitiveSupportQuery", sdk >= 30, "individualPrimitiveSupportReliable", sdk >= 31, "primitiveDurationsQuery", sdk >= 31,
            "vibrationAttributes", sdk >= 33, "relativePrimitiveDelays", sdk >= 36, "repeatingEffects", sdk >= 36, "completion", false, "physicalOutput", "unknown", "maximumFutureDeadlineMs", 60000,
            "maxWaveformEntries", 4096, "maxCompositionPrimitives", 256, "maxSupportIds", 64);
        if(sdk>=36)put(c,"sdkIntFull",Build.VERSION.SDK_INT_FULL);
        if(sdk>=34){put(c,"resonantFrequencyHz",HapticsNativeNumbers.floatValue(vibrator.getResonantFrequency()));put(c,"qFactor",HapticsNativeNumbers.floatValue(vibrator.getQFactor()));}
        put(c,"envelopeEffects",sdk>=36);put(c,"frequencyProfileQuery",sdk>=36);
        boolean timeline=sdk>=36&&Build.VERSION.SDK_INT_FULL>=3700002;
        put(c,"timelineEffects",timeline);put(c,"presetQueries",timeline);put(c,"maxEnvelopeControlPoints",256);put(c,"maxEffectDepth",8);put(c,"maxEffectEntries",8192);
        if (sdk >= 31) put(c, "vibratorId", vibrator.getId()); return c;
    }

    static JSONObject query(Vibrator vibrator,String method,String session,JSONObject r) {
        if("frequencyProfile".equals(method))return VibratorFrequencyQueries.frequency(vibrator,session,r);
        if("presetSupport".equals(method))return VibratorFrequencyQueries.presetSupport(vibrator,session,r);
        sdk(30); JSONArray ids=r.optJSONArray("ids");int[] nativeIds=ints(ids);JSONArray values=new JSONArray();
        if("effectSupport".equals(method)){for(int n:vibrator.areEffectsSupported(nativeIds))values.put(n);return object("session",session,"ids",ids,"support",values);}
        if("primitiveSupport".equals(method)){for(boolean n:vibrator.arePrimitivesSupported(nativeIds))values.put(n);return object("session",session,"ids",ids,"supported",values,"individualResultsReliable",Build.VERSION.SDK_INT>=31);}
        if(!"primitiveDurations".equals(method))throw new Fault(1,"Unknown query");
        sdk(31);for(int n:vibrator.getPrimitiveDurations(nativeIds))values.put(n);return object("session",session,"ids",ids,"durationsMs",values);
    }
    static JSONObject captureQuery(String method,JSONObject r,boolean targeted){
        boolean frequency="frequencyProfile".equals(method),preset="presetSupport".equals(method);
        if(!frequency&&!preset&&!"effectSupport".equals(method)&&!"primitiveSupport".equals(method)&&!"primitiveDurations".equals(method))throw new Fault(1,"Unknown query");
        if(frequency)fields(r,targeted?new String[]{"session","vibratorId","frequenciesHz","minimumOutputAccelerationsGs"}:new String[]{"session","frequenciesHz","minimumOutputAccelerationsGs"});
        else fields(r,targeted?new String[]{"session","vibratorId","ids"}:new String[]{"session","ids"});
        JSONObject out=object("session",text(r,"session"));
        if(targeted){Object v=r.opt("vibratorId");put(out,"vibratorId","default".equals(v)?"default":integer(v,0,Integer.MAX_VALUE));}
        if(frequency){sdk(36);for(String key:new String[]{"frequenciesHz","minimumOutputAccelerationsGs"})if(r.has(key))put(out,key,VibratorFrequencyQueries.floats(r,key));}
        else if(preset){VibratorEnvelopeSpec.timelineSdk();put(out,"ids",VibratorFrequencyQueries.presets(r));}
        else put(out,"ids",ids(r,!"effectSupport".equals(method)));
        return out;
    }
}
