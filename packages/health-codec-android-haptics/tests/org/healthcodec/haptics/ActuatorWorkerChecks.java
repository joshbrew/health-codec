package org.healthcodec.haptics;
import android.content.Context;import org.json.JSONObject;
import java.util.ArrayList;import java.util.List;import java.util.concurrent.*;import java.util.concurrent.atomic.*;
import static org.healthcodec.haptics.VibratorEffectSpec.*;
/** Executes the actual owner/lease on the host JVM with four test-only Android/object ABI shims.
 * No WebView,Android runtime,SDK output,or timing measurement of a device is performed. */
public final class ActuatorWorkerChecks {
    private static int vectors;
    private static void check(boolean value){if(!value)throw new AssertionError("Worker vector "+(vectors+1));vectors++;}
    private static JSONObject await(CompletableFuture<JSONObject> p)throws Exception{return p.get(5,TimeUnit.SECONDS);}
    private static boolean ok(JSONObject r){return Boolean.TRUE.equals(r.opt("ok"));}
    private static String id(JSONObject r){return r.optJSONObject("value").optString("session");}
    private static final class Owner extends AndroidActuatorSession {
        final AtomicInteger sdkCalls=new AtomicInteger(),cancels=new AtomicInteger();
        volatile boolean failCancel;volatile CountDownLatch sdkEntered,sdkRelease;
        Owner(){super(new Context(),error->{});}
        protected int minimumSdk(){return 26;}protected String domain(){return "WorkerFixture";}
        protected boolean authorize(JSONObject r){return true;}
        protected void cancelNative(){if(failCancel)throw new IllegalStateException("Injected cancellation failure");cancels.incrementAndGet();}
        protected JSONObject opened(){return object("session",sessionId());}
        protected JSONObject captureNative(String method,JSONObject r){fields(r,"session","expiresAtMs");return object("session",text(r,"session"),"expiresAtMs",integer(r.opt("expiresAtMs"),0,SAFE));}
        protected JSONObject performNative(String method,JSONObject r){output(r,()->{sdkCalls.incrementAndGet();if(sdkEntered!=null)sdkEntered.countDown();if(sdkRelease!=null)try{if(!sdkRelease.await(5,TimeUnit.SECONDS))throw new IllegalStateException("Test SDK timeout");}catch(InterruptedException e){throw new IllegalStateException(e);}});return object("session",sessionId());}
        CompletableFuture<JSONObject> call(String method,JSONObject r){CompletableFuture<JSONObject> p=new CompletableFuture<>();request(method,r,p::complete);return p;}
        CompletableFuture<JSONObject> deferred(String method,java.util.function.Supplier<JSONObject> input,java.util.function.BooleanSupplier guard){CompletableFuture<JSONObject> p=new CompletableFuture<>();requestDeferred(method,input,guard,p::complete);return p;}
    }
    private static JSONObject play(String id){return object("session",id,"expiresAtMs",System.currentTimeMillis()+60000);}
    public static void main(String[] args)throws Exception {
        Owner s=new Owner();s.setActive(true);String first=id(await(s.call("open",object())));
        Thread caller=Thread.currentThread();AtomicReference<Thread> captureThread=new AtomicReference<>();
        check(ok(await(s.deferred("play",()->{captureThread.set(Thread.currentThread());return play(first);},()->true)))&&captureThread.get()!=caller);
        CountDownLatch entered=new CountDownLatch(1),release=new CountDownLatch(1);AtomicBoolean scope=new AtomicBoolean(true);
        final CountDownLatch scopeEntered=entered,scopeRelease=release;
        CompletableFuture<JSONObject> blocked=s.deferred("play",()->{scopeEntered.countDown();try{scopeRelease.await();}catch(InterruptedException e){throw new IllegalStateException(e);}return play(first);},scope::get);
        if(!entered.await(5,TimeUnit.SECONDS))throw new AssertionError("Worker not entered");scope.set(false);release.countDown();
        check(!ok(await(blocked))&&s.sdkCalls.get()==1);
        check(ok(await(s.call("close",object("session",first)))));
        String second=id(await(s.call("open",object())));entered=new CountDownLatch(1);release=new CountDownLatch(1);
        final CountDownLatch parseEntered=entered,parseRelease=release;
        List<CompletableFuture<JSONObject>> queued=new ArrayList<>();
        queued.add(s.deferred("play",()->{parseEntered.countDown();try{parseRelease.await();}catch(InterruptedException e){throw new IllegalStateException(e);}return play(second);},()->true));
        if(!entered.await(5,TimeUnit.SECONDS))throw new AssertionError("Parser not entered");
        for(int i=0;i<14;i++)queued.add(s.call("play",play(second)));
        JSONObject busy=await(s.call("play",play(second)));CompletableFuture<JSONObject> closing=s.call("close",object("session",second));
        release.countDown();for(CompletableFuture<JSONObject> p:queued)if(ok(await(p)))throw new AssertionError("Work escaped close generation");
        check(!ok(busy)&&ok(await(closing))&&s.sdkCalls.get()==1);
        String third=id(await(s.call("open",object())));s.sdkEntered=new CountDownLatch(1);s.sdkRelease=new CountDownLatch(1);
        CompletableFuture<JSONObject> slow=s.call("play",play(third));if(!s.sdkEntered.await(5,TimeUnit.SECONDS))throw new AssertionError("SDK not entered");
        ExecutorService ui=Executors.newSingleThreadExecutor();
        boolean nonblocking=false;try{ui.submit(()->s.invalidate()).get(1,TimeUnit.SECONDS);nonblocking=true;}finally{s.sdkRelease.countDown();ui.shutdownNow();}
        await(slow);await(s.call("close",object("session",third)));check(nonblocking);
        s.sdkEntered=null;s.sdkRelease=null;
        String fourth=id(await(s.call("open",object())));s.failCancel=true;
        check(!ok(await(s.call("close",object("session",fourth)))));
        Owner other=new Owner();other.setActive(true);check(!ok(await(other.call("open",object()))));
        s.failCancel=false;await(s.call("close",object("session",fourth)));
        String next=id(await(other.call("open",object())));check(ok(await(s.call("close",object("session",fourth))))&&ok(await(other.call("play",play(next)))));
        await(other.call("close",object("session",next)));s.dispose();other.dispose();
        System.out.println("{\"jvmActuatorWorkerVectors\":"+vectors+",\"androidRuntimeExecuted\":false,\"testOnlyAndroidAbiShims\":true}");
    }
}
