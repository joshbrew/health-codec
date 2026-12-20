package org.healthcodec.haptics;
/** Wire-number fidelity checks on the real SDK-independent codec; no Android methods invoked. */
public final class NativeNumberChecks {
    private static int count;
    private static void check(boolean value){if(!value)throw new AssertionError("Native number vector "+(count+1));count++;}
    public static void main(String[] args){
        check("NaN".equals(HapticsNativeNumbers.floatValue(Float.NaN)));
        check("Infinity".equals(HapticsNativeNumbers.floatValue(Float.POSITIVE_INFINITY)));
        check("-Infinity".equals(HapticsNativeNumbers.floatValue(Float.NEGATIVE_INFINITY)));
        check(((Double)HapticsNativeNumbers.floatValue(0.1f)).doubleValue()==(double)0.1f);
        check(Double.doubleToRawLongBits((Double)HapticsNativeNumbers.floatValue(-0.0f))==Double.doubleToRawLongBits(-0.0d));
        check(HapticsNativeNumbers.longValue(9007199254740991L).equals(9007199254740991L));
        check(HapticsNativeNumbers.longValue(-9007199254740991L).equals(-9007199254740991L));
        check("9223372036854775807".equals(HapticsNativeNumbers.longValue(Long.MAX_VALUE)));
        check("-9223372036854775808".equals(HapticsNativeNumbers.longValue(Long.MIN_VALUE)));
        check("9007199254740992".equals(HapticsNativeNumbers.longValue(9007199254740992L)));
        check("-9007199254740992".equals(HapticsNativeNumbers.longValue(-9007199254740992L)));
        check(HapticsNativeNumbers.longValue(0).equals(0L));
        System.out.println("{\"jvmNativeNumberVectors\":"+count+",\"androidRuntimeExecuted\":false}");
    }
}
