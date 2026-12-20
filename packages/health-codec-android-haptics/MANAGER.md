# Optional Android VibratorManager host

SDK31+ `AndroidVibratorManagerSession` extends the same `AndroidActuatorSession` as `AndroidVibratorSession`. The shared `ActuatorLease` prevents simultaneous direct/manager owners. `VibratorEffectSpec` owns all effect/attribute validation/construction; `VibratorCapabilities` owns per-target queries. Nothing is downloaded by a core import.

```java
VibratorManager target = getSystemService(VibratorManager.class); // SDK31+ host guard
AndroidVibratorManagerSession motors = new AndroidVibratorManagerSession(
    this, target,
    (context, manager, ownedRequest) -> userEnabledBiofeedback(),
    failure -> logLifecycleFailure(failure));
motors.setActive(true); // native opt-in, wire native Activity/service policy
motors.request(method, request, response -> transportReply(response));
// On shutdown or revocation:
motors.setActive(false); // invalidate output, cancel/release on the shared worker
```

Declare `android.permission.VIBRATE` in the host app, as in `example/vibrator/AndroidManifest.xml`. The base library manifest adds no actuator permission. Do not instantiate a manager on an older Android runtime; direct Vibrator remains a separately selected SDK26+ route.

Bind only a trusted app or authenticated frame-scoped transport. `health-codec/local/android-vibrator-manager` accepts the shared host envelope convention `{ok:true,value}` / `{ok:false,error}`. The stock View WebView port remains UI-specific; use the separate [actuator binding](ACTUATOR-WEBVIEW.md) on the same private channel engine. Abort the transport lifetime when native ownership is revoked. No all-frame JavaScriptInterface is installed by this package.

Each native play passes a required policy hook with an independent owned request snapshot. Enforce actual user consent, duration/repetition/usage/flags and foreground/service policy there. Mutating that snapshot cannot alter the effect ultimately submitted. Querying capabilities does not dispatch output or consume authorization. Manager VibrationAttributes exist on SDK31, distinct from SDK33 direct Vibrator overloads; audio attributes are not converted.

The manager snapshots native motor IDs on open. Requests validate IDs without inventing defaults. Native set checks happen before construction and after authorization immediately before output. Explicit-target construction does not query the complete motor list per row; the request uses the captured set and two bounded topology checks. An added/removed motor requires reconnecting. Snapshot reports current IDs without silently changing the private opened set. A hardware change after the SDK boundary cannot be prevented by this library.

One process-wide actuator lease is intentionally conservative: manager cancellation covers all of its motors, and numeric IDs alone do not establish disjoint device/manager scope. Use one combined owner for multiple motors. Direct targets, composite/default targets and other manager instances cannot acquire a second library actuator session until successful cancellation/release. UI feedback and SDK calls outside this owner are app-coordinated. No cross-process guarantee.

Both actuator routes share one bounded worker implementation:15 ordinary credits,1 close,1 coalesced lifecycle cleanup. The admission epoch is retained through effect construction and authorization. Receiver expiry is checked just before output; all native SDK work runs off the UI thread. Callbacks run on the worker except immediate validation/capacity errors; marshal UI updates yourself. Never block callbacks or synchronously wait for nested owner work.

`stop` invokes `VibratorManager.cancel()` and retains ownership. `close` cancels before release; failure keeps the lease quarantined. Lifecycle cancellation failure reaches the mandatory error hook. SDK return does not measure motor onset/completion/settling. Repeat stays native; no per-effect timer or idle poll is added. Native SDK/Binder calls cannot be forcibly preempted.

Full trusted SDK access is `motors.withManager(sessionId, action, reply)` on the same worker. Do not retain/use the original manager outside its lease or expose arbitrary callbacks to JS. App-specific methods can return their own typed data through concrete `.api.bridge.host` extensions. Close and drain before `dispose()`; an owned/busy instance cannot be discarded to bypass cleanup. Idle workers expire after15s.

`scripts/check-sdk.mjs` compiles against the installed Android SDK and D8 and runs the real shared lease class on the host JVM (10 vectors). It does not invoke Android methods, install tools or execute a device. Gradle/AAR/APK, actual phone/watch/input-device topology, settings/background rules, synchronized physical output and cancellation acceptance remain priority1,last.

Current optional source requires compile SDK37.2;runtime gates remain26 direct,31 manager,36 envelope/frequency and37.2 timeline/preset. See [ENVELOPES.md](ENVELOPES.md).

Current source baseline:Android6/6 complete. [Shared actuator transport,worker/lifecycle limits and source demo](ACTUATOR-WEBVIEW.md). Injected transports remain supported;runtime/device acceptance stays priority1,last.
