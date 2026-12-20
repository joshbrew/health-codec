# Optional direct Android vibrator source

Java sources: `AndroidVibratorSession.java` implements direct SDK operations;`AndroidActuatorSession.java` owns the canonical worker/lifecycle/cleanup;`ActuatorLease.java` coordinates direct and manager ownership;`VibratorCapabilities.java` owns SDK queries;`VibratorEffectSpec.java` captures bounded DTOs and builds effects. Core entry: `health-codec/local/android-vibrator`. No runtime/backend dependency is added to core. This source compiles with SDK37.2, Java8, minSdk26. Build tooling is host-supplied; no SDK or Gradle plugin is downloaded by these scripts.

Declare `<uses-permission android:name="android.permission.VIBRATE"/>` in the **host app's** manifest. The base library manifest deliberately declares no actuator permission. The optional snippet is `example/vibrator/AndroidManifest.xml`. Native setup checks permission; permission alone never authorizes JS output.

```java
Vibrator target = getSystemService(Vibrator.class);
AndroidVibratorSession motor = new AndroidVibratorSession(
    this, target,
    (context, vibrator, request) -> userEnabledBiofeedback(),
    failure -> logLifecycleFailure(failure));
motor.setActive(true); // native opt-in/lifecycle policy, never page-provided

// Trusted app transport only; JSON requests/responses match the typed JS entry.
motor.request(method, request, response -> transportReply(response));

// Activity/service shutdown or user revokes opt-in:
motor.setActive(false); // invalidate queued output, cancel/release on owner worker
```

The authorization hook runs on the worker for each play; check the owned effect/attributes/repeat request against your own user/foreground/service limits. It receives a separate request copy, so mutation cannot alter SDK output. Native host hooks decide whether background output is allowed by the actual Android app/service policy. This library does not create a background service, request exemptions, bypass OS settings or certify a watch model. VibrationAttributes flags need policy checks too.

Bind `request` only to an authenticated, frame-scoped app transport; retain a native reference, and close/abort that transport on revocation. `AndroidViewFeedbackWebView` currently handles **View UI feedback**, not this direct-vibrator protocol. No additional JavaScriptInterface is supplied. The JS entry accepts an injected `AndroidVibratorHost`, unwraps the native envelope and retains host extensions under `.api.bridge.host`.

Callbacks execute on the worker except synchronous validation/capacity failures. Marshal UI updates yourself. Never synchronously wait for nested owner work, block its callbacks or keep the original mutable JSON alive as a protocol contract. The worker has a bounded queue:15 ordinary requests,1 close,1 coalesced lifecycle task. It expires idle threads after15s. Close invalidates queued ordinary requests only when it matches the current session; a stale close has no effect on a newer session. Native calls cannot be forcibly interrupted during a blocked SDK/Binder call; no timeout claims otherwise.

`stop` calls SDK cancel and keeps the session. `close` calls cancel and releases the process-wide direct-vibrator lease only on successful return. Repeat is native, not a JS timer loop. A later play can replace the native effect. Close failure quarantines the owner; lifecycle cleanup reports failures to the mandatory `onLifecycleError` hook. A successful close receipt acknowledges a void SDK call, not measured physical stopping.

For native APIs outside the typed effects, use `motor.withVibrator(sessionId, action, reply)` on the same owner worker, with your trusted native authorization. This is full native SDK access and may affect the motor; do not expose arbitrary callbacks or use the injected target independently while leased. Retain your concrete native host extensions in the JS host type for extra app-specific request/response methods. The global lease is conservative: one actuator owner at a time in this process, shared with the [manager/combined route](MANAGER.md).

Before dropping a native instance, request close and wait for success and outstanding callbacks, then call `dispose()`. Disposing a leased or busy instance throws, preserving cancellation obligations. `setActive(false)` coalesces lifecycle cleanup without creating an unbounded queue; after a lifecycle error the native owner remains quarantined.

Run `node scripts/check-sdk.mjs` for local javac/D8 source checks; it does not run Android or install packages. Native UI transport example remains separate. Gradle/AAR/APK, actual phone/watch output/settings/background/lifecycle/latency checks remain deferred to priority1,last.

Current optional source requires compile SDK37.2;runtime gates remain26 direct,31 manager,36 envelope/frequency and37.2 timeline/preset. See [ENVELOPES.md](ENVELOPES.md).

Current source baseline:Android6/6 complete. [Shared actuator transport,worker/lifecycle limits and source demo](ACTUATOR-WEBVIEW.md). Injected transports remain supported;runtime/device acceptance stays priority1,last.
