package org.healthcodec.haptics;

import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bounded DTO capture and SDK effect construction. No retained caller-owned JSON. */
final class VibratorEffectSpec {
    static final class Fault extends RuntimeException {
        final int code;
        Fault(int code, String message) { super(message); this.code = code; }
    }
    static JSONObject object(Object... pairs) {
        JSONObject out = new JSONObject();
        try { for (int i = 0; i < pairs.length; i += 2) out.put((String) pairs[i], pairs[i+1]); }
        catch (Exception e) { throw new IllegalStateException(e); }
        return out;
    }
    static void fields(JSONObject r, String... names) {
        if (r == null) throw new Fault(1, "Object required");
        Set<String> allowed = new HashSet<>(Arrays.asList(names));
        Iterator<String> it = r.keys();
        while (it.hasNext()) if (!allowed.contains(it.next())) throw new Fault(1, "Unexpected field");
    }
    static long integer(Object v, long min, long max) {
        if (!(v instanceof Number)) throw new Fault(1, "Integer required");
        double n = ((Number) v).doubleValue();
        if (!Double.isFinite(n) || n != Math.floor(n) || n < min || n > max) throw new Fault(1, "Integer outside range");
        return (long) n;
    }
    static String text(JSONObject r, String key) {
        if (r == null) throw new Fault(1, "Object required");
        Object v = r.opt(key);
        if (!(v instanceof String) || ((String) v).isEmpty() || ((String) v).length() > 256) throw new Fault(1, "Text required");
        return (String) v;
    }
    static void sdk(int min) { if (Build.VERSION.SDK_INT < min) throw new Fault(9, "Requires Android SDK " + min); }
    static JSONArray array(JSONObject r, String key, int max) {
        JSONArray a = r.optJSONArray(key);
        if (a == null || a.length() > max) throw new Fault(1, "Bounded array required");
        return a;
    }
    static JSONArray ids(JSONObject r, boolean primitive) {
        JSONArray a = array(r, "ids", 64), out = new JSONArray();
        for (int i = 0; i < a.length(); i++) {
            int id = (int) integer(a.opt(i), primitive ? 1 : 0, 8);
            if (!primitive && id != 0 && id != 1 && id != 2 && id != 5) throw new Fault(1, "Unknown predefined effect");
            out.put(id);
        }
        return out;
    }
    static int[] ints(JSONArray a) {
        int[] out = new int[a.length()];
        for (int i = 0; i < out.length; i++) out[i] = ((Number) a.opt(i)).intValue();
        return out;
    }
    static long[] longs(JSONArray a) {
        long[] out = new long[a.length()];
        for (int i = 0; i < out.length; i++) out[i] = ((Number) a.opt(i)).longValue();
        return out;
    }
    static final long SAFE = 9007199254740991L;
    static void spend(int[] budget,int count){budget[0]-=count;if(budget[0]<0)throw new Fault(1,"Effect entry budget exceeded");}
    static JSONObject effect(JSONObject r, boolean finite) {return effect(r,finite,0,new int[]{8192});}
    static JSONObject effect(JSONObject r, boolean finite,int depth,int[] budget) {
        if(depth>8)throw new Fault(1,"Effect depth exceeded");
        String kind = text(r, "kind");
        if ("one-shot".equals(kind)) {
            spend(budget,1);
            fields(r, "kind", "durationMs", "amplitude");
            long amplitude = integer(r.opt("amplitude"), -1, 255);
            if (amplitude == 0) throw new Fault(1, "One-shot amplitude cannot be zero");
            return object("kind", kind, "durationMs", integer(r.opt("durationMs"), 1, SAFE), "amplitude", amplitude);
        }
        if ("waveform".equals(kind)) {
            fields(r, "kind", "timingsMs", "amplitudes", "repeat");
            JSONArray timings = array(r, "timingsMs", 4096), copy = new JSONArray(); long total = 0;
            if (timings.length() == 0) throw new Fault(1, "Empty waveform");
            spend(budget,timings.length());
            for (int i = 0; i < timings.length(); i++) {
                long n = integer(timings.opt(i), 0, SAFE);
                if (n > SAFE - total) throw new Fault(1, "Unsafe waveform duration");
                total += n; copy.put(n);
            }
            int repeat = r.has("repeat") ? (int) integer(r.opt("repeat"), -1, timings.length()-1) : -1;
            if (total == 0 || (finite && repeat != -1)) throw new Fault(1, "Invalid finite waveform");
            if (repeat >= 0) {
                boolean positive = false;
                for (int i = repeat; i < copy.length(); i++) positive |= ((Number) copy.opt(i)).longValue() > 0;
                if (!positive) throw new Fault(1, "Zero-duration repeat");
            }
            JSONObject out = object("kind", kind, "timingsMs", copy);
            if (r.has("repeat")) put(out, "repeat", repeat);
            if (r.has("amplitudes")) {
                JSONArray a = array(r, "amplitudes", 4096), owned = new JSONArray();
                if (a.length() != timings.length()) throw new Fault(1, "Amplitude count mismatch");
                for (int i = 0; i < a.length(); i++) owned.put(integer(a.opt(i), -1, 255));
                put(out, "amplitudes", owned);
            }
            return out;
        }
        if ("predefined".equals(kind)) {
            spend(budget,1);
            fields(r, "kind", "id"); int id = (int) integer(r.opt("id"), 0, 5);
            if (id != 0 && id != 1 && id != 2 && id != 5) throw new Fault(1, "Unknown predefined effect");
            sdk(29); return object("kind", kind, "id", id);
        }
        if ("composition".equals(kind)) {
            fields(r, "kind", "primitives"); sdk(30);
            JSONArray a = array(r, "primitives", 256), out = new JSONArray();
            if (a.length() == 0) throw new Fault(1, "Empty composition");
            spend(budget,a.length());
            for (int i = 0; i < a.length(); i++) {
                JSONObject p = a.optJSONObject(i); fields(p, "id", "scale", "delayMs", "delayType");
                int id = (int) integer(p.opt("id"), 1, 8); if (id == 2 || id == 3 || id == 8) sdk(31);
                JSONObject c = object("id", id);
                if (p.has("scale")) {
                    Object v = p.opt("scale");
                    if (!(v instanceof Number)) throw new Fault(1, "Scale required");
                    double scale = ((Number) v).doubleValue();
                    if (!Double.isFinite(scale) || scale < 0 || scale > 1) throw new Fault(1, "Invalid scale"); put(c, "scale", scale);
                }
                if (p.has("delayMs")) put(c, "delayMs", integer(p.opt("delayMs"), 0, Integer.MAX_VALUE));
                if (p.has("delayType")) { sdk(36); put(c, "delayType", integer(p.opt("delayType"), 0, 1)); }
                out.put(c);
            }
            return object("kind", kind, "primitives", out);
        }
        if ("repeating".equals(kind) && !finite) {
            fields(r, "kind", "effect", "preamble"); sdk(36);
            JSONObject out = object("kind", kind, "effect", effect(r.optJSONObject("effect"), true,depth+1,budget));
            if (r.has("preamble")) put(out, "preamble", effect(r.optJSONObject("preamble"), true,depth+1,budget));
            return out;
        }
        if("basic-envelope".equals(kind)||"waveform-envelope".equals(kind)||"timeline".equals(kind)){sdk(36);spend(budget,1);return VibratorEnvelopeSpec.capture(r,finite,depth,budget);}
        throw new Fault(1, "Unknown or nested repeating effect");
    }
    static JSONObject attributes(JSONObject a) { return attributes(a, 33); }
    static JSONObject attributes(JSONObject a, int vibrationMinimumSdk) {
        String kind = text(a, "kind"); JSONObject out;
        if ("vibration".equals(kind)) {
            fields(a, "kind", "usage", "flags"); sdk(vibrationMinimumSdk);
            out = object("kind", kind, "usage", integer(a.opt("usage"), 0, Integer.MAX_VALUE));
            if (a.has("flags")) put(out, "flags", integer(a.opt("flags"), 0, 1));
        } else if ("audio".equals(kind)) {
            fields(a, "kind", "usage", "flags", "contentType");
            out = object("kind", kind, "usage", integer(a.opt("usage"), 0, Integer.MAX_VALUE));
            if (a.has("flags")) put(out, "flags", integer(a.opt("flags"), 0, Integer.MAX_VALUE));
            if (a.has("contentType")) put(out, "contentType", integer(a.opt("contentType"), 0, 4));
        } else throw new Fault(1, "Unknown attribute namespace");
        return out;
    }
    static void put(JSONObject o, String k, Object v) {
        try { o.put(k, v); } catch (Exception e) { throw new IllegalStateException(e); }
    }
    static int entries(JSONObject effect) {
        String kind = text(effect, "kind");
        if ("waveform".equals(kind)) return effect.optJSONArray("timingsMs").length();
        if ("composition".equals(kind)) return effect.optJSONArray("primitives").length();
        if ("repeating".equals(kind)) return entries(effect.optJSONObject("effect")) + (effect.has("preamble") ? entries(effect.optJSONObject("preamble")) : 0);
        if("basic-envelope".equals(kind)||"waveform-envelope".equals(kind)||"timeline".equals(kind))return VibratorEnvelopeSpec.count(effect);
        return 1;
    }
    static VibrationAttributes vibrationAttributes(JSONObject a, int minimumSdk) {
        sdk(minimumSdk);
        return new VibrationAttributes.Builder().setUsage(a.optInt("usage")).setFlags(a.optInt("flags",0),VibrationAttributes.FLAG_BYPASS_INTERRUPTION_POLICY).build();
    }
    static VibrationEffect build(JSONObject r) {
        String kind = text(r, "kind");
        if("basic-envelope".equals(kind)||"waveform-envelope".equals(kind)||"timeline".equals(kind))return VibratorEnvelopeSpec.buildAdvanced(r);
        if ("one-shot".equals(kind)) return VibrationEffect.createOneShot(((Number) r.opt("durationMs")).longValue(), ((Number) r.opt("amplitude")).intValue());
        if ("waveform".equals(kind)) {
            long[] timings = longs(r.optJSONArray("timingsMs")); int repeat = r.optInt("repeat", -1);
            return r.has("amplitudes") ? VibrationEffect.createWaveform(timings, ints(r.optJSONArray("amplitudes")), repeat) : VibrationEffect.createWaveform(timings, repeat);
        }
        if ("predefined".equals(kind)) { sdk(29); return VibrationEffect.createPredefined(r.optInt("id")); }
        if ("composition".equals(kind)) {
            sdk(30); VibrationEffect.Composition builder = VibrationEffect.startComposition(); JSONArray a = r.optJSONArray("primitives");
            for (int i = 0; i < a.length(); i++) {
                JSONObject p = a.optJSONObject(i); int id = p.optInt("id"), delay = p.optInt("delayMs", 0); float scale = (float) p.optDouble("scale", 1);
                if (p.has("delayType")) { sdk(36); builder.addPrimitive(id, scale, delay, p.optInt("delayType")); }
                else builder.addPrimitive(id, scale, delay);
            }
            return builder.compose();
        }
        sdk(36); VibrationEffect loop = build(r.optJSONObject("effect"));
        return r.has("preamble") ? VibrationEffect.createRepeatingEffect(build(r.optJSONObject("preamble")), loop) : VibrationEffect.createRepeatingEffect(loop);
    }
    static void vibrate(Vibrator vibrator, VibrationEffect effect, JSONObject a) {
        if (a == null) { vibrator.vibrate(effect); return; }
        if ("vibration".equals(text(a, "kind"))) {
            sdk(33);
            vibrator.vibrate(effect, vibrationAttributes(a,33));
        } else {
            AudioAttributes.Builder b = new AudioAttributes.Builder().setUsage(a.optInt("usage"));
            if (a.has("contentType")) b.setContentType(a.optInt("contentType"));
            if (a.has("flags")) b.setFlags(a.optInt("flags"));
            vibrator.vibrate(effect, b.build());
        }
    }
}
