package org.healthcodec.haptics;
/** Exact JSON-safe native number representations; no SDK calls or silent null substitution. */
final class HapticsNativeNumbers {
    static Object floatValue(float value) {
        if (Float.isNaN(value)) return "NaN";
        if (value == Float.POSITIVE_INFINITY) return "Infinity";
        if (value == Float.NEGATIVE_INFINITY) return "-Infinity";
        return (double)value;
    }
    static Object longValue(long value) {
        return value > 9007199254740991L || value < -9007199254740991L ? Long.toString(value) : value;
    }
}
