package org.healthcodec.haptics;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
/** Actual shared lease implementation on host JVM; no Android methods or output. */
public final class ActuatorLeaseChecks {
    private static int vectors;
    private static void check(boolean value){if(!value)throw new AssertionError("Lease vector "+(vectors+1));vectors++;}
    private static boolean rejects(Runnable fn){try{fn.run();return false;}catch(IllegalStateException|IllegalArgumentException expected){return true;}}
    public static void main(String[] args)throws Exception{
        Object direct=new Object(),manager=new Object();
        check(rejects(()->ActuatorLease.acquire(null)));
        ActuatorLease.acquire(direct);check(ActuatorLease.owns(direct)&&!ActuatorLease.owns(manager));
        check(rejects(()->ActuatorLease.acquire(direct)));
        check(rejects(()->ActuatorLease.acquire(manager)));
        check(rejects(()->ActuatorLease.release(manager))&&ActuatorLease.owns(direct));
        // A failed cancellation must not call release: this real lease remains held.
        check(rejects(()->ActuatorLease.acquire(manager))&&ActuatorLease.owns(direct));
        ActuatorLease.release(direct);ActuatorLease.acquire(manager);check(ActuatorLease.owns(manager));
        check(rejects(()->ActuatorLease.release(direct))&&ActuatorLease.owns(manager));
        ActuatorLease.release(manager);
        CountDownLatch start=new CountDownLatch(1),attempted=new CountDownLatch(4),release=new CountDownLatch(1);
        AtomicInteger winners=new AtomicInteger();AtomicReference<Throwable> fault=new AtomicReference<>();Thread[] threads=new Thread[4];
        for(int i=0;i<threads.length;i++){threads[i]=new Thread(()->{
            Object token=new Object();boolean acquired=false;
            try{start.await();try{ActuatorLease.acquire(token);acquired=true;winners.incrementAndGet();}catch(IllegalStateException busy){}finally{attempted.countDown();}
                if(acquired){if(!release.await(5,TimeUnit.SECONDS))throw new AssertionError("Release timeout");ActuatorLease.release(token);}
            }catch(Throwable e){fault.compareAndSet(null,e);}
        });threads[i].start();}
        start.countDown();boolean finished=attempted.await(5,TimeUnit.SECONDS);release.countDown();for(Thread t:threads)t.join(6000);
        check(finished&&fault.get()==null&&winners.get()==1);
        ActuatorLease.acquire(direct);ActuatorLease.release(direct);check(!ActuatorLease.owns(direct)&&!ActuatorLease.owns(manager));
        System.out.println("{\"jvmActuatorLeaseVectors\":"+vectors+",\"androidRuntimeExecuted\":false}");
    }
}
