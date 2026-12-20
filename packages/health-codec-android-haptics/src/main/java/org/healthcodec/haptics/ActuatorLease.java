package org.healthcodec.haptics;

/** One conservative process-wide actuator lease shared by direct and manager routes.
 * Manager cancellation can cover every motor; IDs alone do not identify independent hardware scopes. */
final class ActuatorLease {
    private static Object owner;
    static synchronized void acquire(Object value) {
        if (value == null) throw new IllegalArgumentException("Owner required");
        if (owner != null) throw new IllegalStateException("Android actuator already owned");
        owner = value;
    }
    static synchronized boolean owns(Object value) { return owner != null && owner == value; }
    static synchronized void release(Object value) {
        if (!owns(value)) throw new IllegalStateException("Only the current owner can release");
        owner = null;
    }
}
