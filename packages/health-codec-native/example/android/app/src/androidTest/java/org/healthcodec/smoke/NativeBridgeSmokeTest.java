package org.healthcodec.smoke;

import android.graphics.Bitmap;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

/** Validates actual JavaScript -> Capacitor -> Health Connect availability and permission-status calls.
 * Never taps permission controls, grants health access, or reads the phone's health records. */
@RunWith(AndroidJUnit4.class)
public class NativeBridgeSmokeTest {
    @Test public void bleBindingReachesActualNativePluginWithoutScanningOrRequestingPermissions() throws Exception {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> assertNotNull(activity.getBridge().getPlugin("BluetoothLe")));
            long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(15); String result="";
            while(System.nanoTime()<deadline) {
                CountDownLatch received=new CountDownLatch(1); AtomicReference<String> value=new AtomicReference<>("");
                scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(
                    "if(window.healthCodecBleSmoke && !window.__bleSmoke){window.__bleSmoke='pending';window.healthCodecBleSmoke.isEnabled().then(v=>window.__bleSmoke=JSON.stringify({enabled:v})).catch(e=>window.__bleSmoke=JSON.stringify({nativeError:e.message}));} window.__bleSmoke",
                    text->{value.set(text);received.countDown();}));
                assertTrue(received.await(2,TimeUnit.SECONDS)); result=value.get();
                if(result.contains("enabled") || result.contains("nativeError")) break;
                Thread.sleep(100);
            }
            // isEnabled before initialize is expected to reject on Android; validates the real JS/native path.
            assertTrue(result,result.contains("enabled") || result.contains("initialized") || result.contains("Bluetooth LE not available"));
        }
    }
    @Test public void wearablePluginAnswersAcrossActualJavascriptBridgeWithoutConnectingSensors() throws Exception {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> assertNotNull(activity.getBridge().getPlugin("HealthCodecWear")));
            CountDownLatch started = new CountDownLatch(1);
            scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(
                "window.__wearSmoke='pending'; window.Capacitor.nativePromise('HealthCodecWear','nodes',{}).then(r=>window.__wearSmoke=JSON.stringify({ok:Array.isArray(r.nodes)})).catch(e=>window.__wearSmoke=JSON.stringify({error:e.code,message:e.message})); 'started'",
                value -> started.countDown()));
            assertTrue(started.await(3,TimeUnit.SECONDS));
            String result="pending"; long deadline=System.nanoTime()+TimeUnit.SECONDS.toNanos(15);
            while(System.nanoTime()<deadline) {
                CountDownLatch received=new CountDownLatch(1); AtomicReference<String> value=new AtomicReference<>("");
                scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript("window.__wearSmoke",text->{value.set(text);received.countDown();}));
                assertTrue(received.await(2,TimeUnit.SECONDS)); result=value.get();
                if(result.contains("ok") || result.contains("WEAR_ERROR")) break;
                Thread.sleep(100);
            }
            // Emulator may not provide Wearable Google Play services. Either a valid inventory or
            // the real bounded platform availability error verifies this native method boundary.
            assertTrue(result,result.contains("ok") || result.contains("WEAR_ERROR"));
        }
    }
    @Test public void nativePluginLoadsAndNoHealthRecordsAreAutomaticallyRead() throws Exception {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            scenario.onActivity(activity -> assertNotNull(activity.getBridge().getPlugin("HealthCodecHealth")));
            String result = "";
            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(20);
            while (System.nanoTime() < deadline) {
                CountDownLatch received = new CountDownLatch(1);
                AtomicReference<String> value = new AtomicReference<>("");
                scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(
                    "JSON.stringify({status:document.getElementById('status')?.textContent,access:document.getElementById('access')?.textContent,result:document.getElementById('result')?.textContent,originFilter:globalThis.healthCodecOriginAvailability?.originFilterAvailability})",
                    text -> { value.set(text); received.countDown(); }));
                assertTrue(received.await(2, TimeUnit.SECONDS)); result = value.get();
                if (result.contains("Native plugin connected") && result.contains("heartRate:")) break;
                Thread.sleep(100);
            }
            assertTrue(result, result.contains("Native plugin connected"));
            assertTrue(result, result.contains("health-connect: available"));
            assertTrue(result, result.contains("heartRate:") && result.contains("steps:"));
            assertTrue(result, result.contains("No records have been read"));
            assertTrue(result, result.contains("supported"));
            Bitmap screenshot = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
            assertNotNull(screenshot);
            File output = new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getExternalFilesDir(null), "native-bridge-smoke.png");
            try (FileOutputStream stream = new FileOutputStream(output)) { assertTrue(screenshot.compress(Bitmap.CompressFormat.PNG, 100, stream)); }
            screenshot.recycle();
        }
    }
}
