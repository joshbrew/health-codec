package android.os;
/** Test-only monotonic clock;not Android runtime execution. */
public final class SystemClock {public static long elapsedRealtime(){return System.nanoTime()/1000000;}}
