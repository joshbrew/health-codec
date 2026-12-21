# Optional Android/Wear haptics host

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/src/integrations/android-haptics/README.md) · [Android Studio](https://developer.android.com/studio)

This independent, dependency-free Java source package implements **View feedback, direct Vibrator effects and VibratorManager combinations**. It compiles against the public Android 37.2 SDK and D8 with Java 8 and a minimum Android API level of 26. No Android runtime, phone/watch output, Gradle/AAR build or OEM-setting acceptance has run. The shared stock WebView engine carries separate UI/direct/manager protocols; the [actuator binding and demo guide](ACTUATOR-WEBVIEW.md) covers native setup. The [Vibrator guide](VIBRATOR.md) also describes injected transport, worker, permission and cancellation. The [manager guide](MANAGER.md) covers discovered targets, combined effects and the shared native actuator owner. [Envelopes/frequency and SDK 37.2 timelines](ENVELOPES.md) and the final shared transport/resource review are source-complete (6/6 stages). The SDK, compiled classes/DEX, AndroidX, Play Services and Capacitor are not included or downloaded by this package or the core library.

Add this folder as an app-selected Android library module using the host's existing Android Gradle plugin/SDK configuration, or include its Java sources in your app. The provided Gradle fragment selects compileSdk37.2/minSdk26 with no dependencies. The empty library manifest adds no vibration permission. View feedback needs no direct-vibrator permission; the direct actuator requires the host app to declare VIBRATE as documented in [VIBRATOR.md](VIBRATOR.md).

```java
import org.healthcodec.haptics.AndroidViewFeedbackSession;

// Create and retain this with your real app-owned View. It starts inactive.
AndroidViewFeedbackSession feedback = new AndroidViewFeedbackSession(view,
    (nativeView, constantName, constantId, flags) ->
        appUserActionPolicy.allows(constantName, flags));

// Call on the main thread from your existing Activity/scene hooks:
feedback.setActive(true);   // onResume
feedback.setActive(false);  // onPause/background;releases ownership
feedback.invalidate();    // navigation,process loss,teardown

// Forward only authenticated,authorized frame/app requests from your existing transport.
// Marshal the callback to your transport's thread;validation failures may reply on the caller thread.
feedback.request(method, requestJson, envelope -> nativeTransport.reply(envelope));
```

The module does not register a WebView JavaScript interface, own your navigation delegate, connect a network server or implicitly authorize frames. Your transport must bound message sizes, scope requests to the intended native app/view/frame, carry the native envelope intact, and invalidate on navigation/process loss. Keep one host session per intended view/transport owner. The core `createAndroidViewFeedbackBridge(nativeTransport)` simply unwraps that envelope and caches one bridge per transport object; using a shared session across unrelated documents is not supported. The optional [WebView transport/bootstrap](WEBVIEW.md) now supplies an app-owned frame transport and example.

Native methods are `open`, `play`, `snapshot` and `close`. `play` contains an exact owned session, `{type,flags?}` cue and receiver `expiresAtMs` Unix-ms deadline. Expiry is checked before policy and immediately before the SDK call; expired or over 60s future work is rejected without retries. Querying/opening consumes no user-action authorization; each actual cue requires your mandatory app callback. Invalid cue fields or non-integer native flags fail before output. Snapshot exposes View state and native wall/elapsed-realtime observations; it does not query or alter global haptics settings. The native `performed` boolean remains the original SDK result. Authorization success and reply time are not proof of physical feedback/onset.

View-feedback requests copy bounded known protocol fields before main-thread dispatch, with 16 retained request credits. Explicit lifecycle invalidation bypasses external credits and fences queued old-generation operations, including background/resume. A newer session is not released by an old close token; one last close receipt is retained idempotently. `withView(Consumer<View>)` provides full native-only access on the main thread; do not retain the View across teardown or treat raw native access as authorization from this library.

`ViewFeedbackCatalog.java` is generated from the core integration's `view-catalog.ts`; do not maintain a second catalog. `scripts/check-sdk.mjs` compares all 21 names/IDs against the real SDK's public constants, checks the generated Java catalog, compiles the source with `javac` and produces a temporary DEX using the installed D8 tool. It never runs an Android stub jar as though it were a device. Environment overrides are `HEALTH_CODEC_ANDROID_JAR`, `HEALTH_CODEC_JAVA_HOME` and `HEALTH_CODEC_D8_JAR`. Outputs stay under the workspace `.temp` folder and are excluded from the source archive. No tools are installed by the script.

Before deployment, build the app/library with its supported Android Gradle toolchain and check actual activity/View/WebView/lifecycle integration. Test each target API level and real phone/watch settings, authorization, declined requests, focus/visibility, background/resume and observed output/latency. These runtime and device checks remain priority 1, last.

[Stock WebView bootstrap and example](WEBVIEW.md) uses no global Java interface or AndroidX; Android runtime/device acceptance remains pending.

Current optional source requires compile SDK 37.2; runtime gates remain26 direct, 31 manager, 36 envelope/frequency and 37.2 timeline/preset. See [ENVELOPES.md](ENVELOPES.md).
