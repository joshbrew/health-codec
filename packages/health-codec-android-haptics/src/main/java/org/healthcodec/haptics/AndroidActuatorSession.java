package org.healthcodec.haptics;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.SystemClock;
import java.util.UUID;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import java.util.function.Supplier;
import java.util.function.BooleanSupplier;
import org.json.JSONObject;
import static org.healthcodec.haptics.VibratorEffectSpec.*;

/** Canonical finite native worker/lifecycle/cancellation owner for Android actuators.
 * No polling or completion estimates. SDK/Binder calls cannot be forcibly preempted. */
public abstract class AndroidActuatorSession {
    protected final Context context;
    private final Consumer<JSONObject> onLifecycleError;
    private final Object lock = new Object();
    private final ThreadPoolExecutor worker;
    private volatile boolean active, disposed;
    private volatile long epoch;
    private long operationEpoch; // Worker-owned admission generation; never rebased during effect construction.
    private BooleanSupplier operationGuard=()->true;
    private int pending;
    private boolean closing, lifecycleQueued;
    private volatile String session;
    private JSONObject lastClose;

    protected AndroidActuatorSession(Context context, Consumer<JSONObject> onLifecycleError) {
        if (context == null || onLifecycleError == null) throw new IllegalArgumentException("Context and lifecycle error handler required");
        Context app = context.getApplicationContext(); this.context = app == null ? context : app;
        this.onLifecycleError = onLifecycleError;
        worker = new ThreadPoolExecutor(1, 1, 15, TimeUnit.SECONDS, new ArrayBlockingQueue<>(17), r -> { Thread t = new Thread(r, "health-codec-actuator"); t.setDaemon(true); return t; });
        worker.allowCoreThreadTimeOut(true);
    }
    protected abstract int minimumSdk();
    protected abstract String domain();
    protected abstract JSONObject captureNative(String method, JSONObject request);
    protected abstract JSONObject opened();
    protected abstract JSONObject performNative(String method, JSONObject request) throws Exception;
    protected abstract boolean authorize(JSONObject ownedPolicy);
    protected abstract void cancelNative();
    protected final String sessionId() { return session; }
    protected final boolean hostActive() { return active; }

    /** Native opt-in. Revocation invalidates queued output and coalesces cancel/release on the worker. */
    public final void setActive(boolean value) {
        synchronized (lock) {
            if (disposed && value) throw new IllegalStateException("Disposed");
            active = value;
            if (!value) invalidateLocked();
        }
    }
    /** Invalidate a transport generation without changing native app opt-in. */
    public final void invalidate(){synchronized(lock){invalidateLocked();}}
    private void invalidateLocked(){
                epoch++;
                if (!lifecycleQueued && !disposed) {
                    lifecycleQueued = true;
                    worker.execute(() -> {
                        try { if (session != null) closeNative(session); }
                        catch (Exception e) { try { onLifecycleError.accept(failure(e)); } catch (RuntimeException ignored) { } }
                        finally { synchronized (lock) { lifecycleQueued = false; } }
                    });
                }
    }
    private JSONObject failure(Exception e) {
        return object("ok", false, "error", object("domain", domain(), "code", e instanceof Fault ? ((Fault)e).code : 7, "className", e.getClass().getName(), "description", e.getMessage() == null ? "Native request failed" : e.getMessage()));
    }
    private JSONObject capture(String method, JSONObject r) {
        if ("open".equals(method)) { fields(r); return object(); }
        if ("close".equals(method) || "stop".equals(method) || "snapshot".equals(method)) { fields(r, "session"); return object("session", text(r, "session")); }
        return captureNative(method, r);
    }
    /** 15 ordinary credits, one reserved close and one coalesced lifecycle slot. No unbounded queue. */
    public final void request(String method, JSONObject request, Consumer<JSONObject> reply) {
        if (reply == null) throw new IllegalArgumentException("Reply required");
        final JSONObject owned;
        try { owned = capture(method, request); } catch (Exception e) { reply.accept(failure(e)); return; }
        enqueue(method,()->owned,()->true,reply,owned.optString("session"));
    }
    /** Package-owned immutable transport input. Parsing/capture run on this same bounded owner worker.
     * Close stays eagerly captured so its matching-session generation fence is immediate. */
    final void requestDeferred(String method,Supplier<JSONObject> input,BooleanSupplier guard,Consumer<JSONObject> reply){
        if(input==null||guard==null||reply==null)throw new IllegalArgumentException("Input,guard and reply required");
        if("close".equals(method)){
            final JSONObject owned;try{owned=capture(method,input.get());}catch(Exception e){reply.accept(failure(e));return;}
            enqueue(method,()->owned,guard,reply,owned.optString("session"));
        }else enqueue(method,()->capture(method,input.get()),guard,reply,null);
    }
    private void enqueue(String method,Supplier<JSONObject> input,BooleanSupplier guard,Consumer<JSONObject> reply,String cleanupId){
        synchronized (lock) {
            boolean cleanup = "close".equals(method);
            if (disposed || (cleanup ? closing : pending >= 15)) { reply.accept(failure(new Fault(5, "Closed or request capacity"))); return; }
            if (cleanup) { closing = true; if (session != null && session.equals(cleanupId)) epoch++; }
            else pending++;
            final long submitted = epoch;
            worker.execute(() -> {
                JSONObject result;
                try {
                    if (!cleanup && (submitted != epoch||!guard.getAsBoolean())) throw new Fault(2, "Request invalidated");
                    operationEpoch = submitted;
                    operationGuard=guard;
                    JSONObject owned=input.get();
                    if(!cleanup&&(submitted!=epoch||!guard.getAsBoolean()))throw new Fault(2,"Request invalidated during capture");
                    result = object("ok", true, "value", perform(method, owned));
                } catch (Exception e) { result = failure(e); }
                finally { synchronized (lock) { if (cleanup) closing = false; else pending--; } }
                try { reply.accept(result); } catch (RuntimeException ignored) { }
            });
        }
    }
    private void exact(String id) { if (session == null || !session.equals(id)) throw new Fault(2, "Stale or closed session"); }
    protected final void withNative(String id, Runnable action, Consumer<JSONObject> reply) {
        if (id == null || action == null || reply == null) throw new IllegalArgumentException("Session, action and reply required");
        synchronized (lock) {
            if (disposed || pending >= 15) { reply.accept(failure(new Fault(5, "Closed or request capacity"))); return; }
            pending++; final long submitted = epoch;
            worker.execute(() -> {
                JSONObject result;
                try {
                    exact(id);
                    synchronized (lock) {
                        if (!active || submitted != epoch) throw new Fault(2, "Native access revoked");
                    }
                    action.run();
                    result = object("ok", true, "value", object("session", id, "nativeTimeMs", System.currentTimeMillis()));
                } catch (Exception e) { result = failure(e); }
                finally { synchronized (lock) { pending--; } }
                try { reply.accept(result); } catch (RuntimeException ignored) { }
            });
        }
    }
    /** Independently owned policy copy; lifecycle/expiry rechecked at SDK dispatch. */
    protected final void output(JSONObject r, Runnable sdkCall) {
        long expires = ((Number)r.opt("expiresAtMs")).longValue(), submitted = operationEpoch;
        live(expires);
        if (!active || !operationGuard.getAsBoolean() || !authorize(captureNative("play", r))) throw new Fault(3, "Native app policy declined vibration");
        synchronized (lock) {
            live(expires);
            if (!active || submitted != epoch || !operationGuard.getAsBoolean()) throw new Fault(2, "Native access revoked");
        }
        sdkCall.run(); // Never hold the admission/UI lifecycle lock during a possibly blocking SDK/Binder call.
    }
    private JSONObject cancel(String id) { cancelNative(); return object("session", id, "method", "cancel", "cancelRequested", true, "nativeTimeMs", System.currentTimeMillis()); }
    private JSONObject closeNative(String id) {
        if (session == null && lastClose != null && id.equals(lastClose.optString("session"))) return lastClose;
        exact(id); JSONObject receipt = cancel(id); // Failure quarantines session and shared lease.
        put(receipt, "released", true); session = null; lastClose = receipt;
        ActuatorLease.release(this); return receipt;
    }
    private JSONObject perform(String method, JSONObject r) throws Exception {
        if ("open".equals(method)) {
            sdk(minimumSdk());
            if (context.checkSelfPermission(Manifest.permission.VIBRATE) != PackageManager.PERMISSION_GRANTED) throw new SecurityException("Declare android.permission.VIBRATE in host app");
            if (session != null) throw new Fault(5, "Session already open");
            try { ActuatorLease.acquire(this); } catch (IllegalStateException e) { throw new Fault(5, e.getMessage()); }
            session = UUID.randomUUID().toString();
            try { return opened(); } catch (Exception e) { closeNative(session); throw e; }
        }
        String id = text(r, "session");
        if ("close".equals(method)) return closeNative(id);
        exact(id);
        if ("stop".equals(method)) return cancel(id);
        if ("snapshot".equals(method)) { JSONObject out = opened(); put(out, "uptimeMs", SystemClock.elapsedRealtime()); return out; }
        return performNative(method, r);
    }
    private static void live(long expires) {
        long now = System.currentTimeMillis();
        if (expires <= now || expires - now > 60000) throw new Fault(8, "Receiver deadline expired or clock incompatible");
    }
    /** Close and drain first. Never release a quarantined target by discarding its session. */
    public final void dispose() {
        synchronized (lock) {
            if (ActuatorLease.owns(this)) throw new IllegalStateException("Close must acknowledge cancellation before dispose");
            if (pending != 0 || closing || lifecycleQueued) throw new IllegalStateException("Requests pending");
            disposed = true; active = false; epoch++; worker.shutdown();
        }
    }
}
