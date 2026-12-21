# Android/Wear direct vibrator

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Effects and SDK availability](#effects-and-sdk-availability)
- [Attributes and outcomes](#attributes-and-outcomes)
- [Native setup, transport and ownership](#native-setup-transport-and-ownership)
- [Evidence and remaining work](#evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

![Android](../../assets/icons/android-haptics.svg)

Import **only** `health-codec/local/android-vibrator` for a direct Android `Vibrator` target. It imports the common device API and bounded haptics owner, not the Android SDK, Java sources, Capacitor, a server, UI-feedback transport, or other integrations. The optional Java source is in `../health-codec-android-haptics`. Minimum runtime SDK26; individual APIs have higher gates. A watch feature flag describes the native device, not certification of any Wear model.

```ts
import { createHealthApi } from 'health-codec/api';
import {
  androidVibratorDevice,
  createAndroidVibratorBridge,
} from 'health-codec/local/android-vibrator';

// Your app supplies an authenticated transport to AndroidVibratorSession.request.
const bridge = createAndroidVibratorBridge(nativeHost);
const motor = createHealthApi({
  motor: androidVibratorDevice({ bridge }),
}).device('motor');
await motor.start({}); // reserve, query profile; no vibration
await motor.command('play', {
  effect: { kind: 'one-shot', durationMs: 20, amplitude: -1 },
});
await motor.command('stop'); // SDK cancel(), session retained
await motor.disconnect(); // cancel acknowledged before release
```

`getProfile()` follows the common health reading format. Commands are `play`, `stop`, `snapshot`, `effectSupport`, `primitiveSupport`, and `primitiveDurations`; the last three take `{ids:[...]}`. `motor.api.connection()` gives the concrete connection and direct `getEffectSupport`, `getPrimitiveSupport`, `getPrimitiveDurations` methods. `.api.bridge` retains caller extensions; `.api.bridge.host` retains the concrete envelope host. No sensor readings are fabricated for an actuator.

## Effects and SDK availability

| Shape | SDK | Native mapping |
| --- | --- | --- |
| `one-shot` | 26 | `createOneShot(durationMs,amplitude)`; positive integer ms; amplitude1..255 or -1 DEFAULT_AMPLITUDE |
| `waveform` | 26 | `createWaveform(timingsMs,repeat)` or explicit `amplitudes` overload |
| `predefined` | 29 | `createPredefined(id)`; CLICK0, DOUBLE_CLICK1, TICK2, HEAVY_CLICK5 |
| `composition` | 30 | `startComposition().addPrimitive(...).compose()` |
| `repeating` | 36 | `createRepeatingEffect(effect)` or `(preamble,effect)`; inputs must be finite |

Waveforms contain up to 4096 timings, integer nonnegative ms, at least one positive duration, safe total duration. Without amplitudes the first timing is **off**, then on/off alternation. Explicit amplitudes have the same length, values0..255 or -1; zero means off. `repeat` is the timing index, -1/default is finite. A repeating tail must have positive total duration. The bridge does not clamp durations or strengths, substitute effects, loop in JavaScript, or estimate when a motor stops. The app's native authorization hook should enforce its own duration/amplitude/repeat policy.

Compositions contain up to 256 primitives. IDs: CLICK1, THUD2, SPIN3, QUICK_RISE4, SLOW_RISE5, QUICK_FALL6, TICK7, LOW_TICK8. THUD/SPIN/LOW_TICK require31; the others30. Each primitive has optional `scale` [0, 1], `delayMs` nonnegative32-bit integer, and SDK36+ `delayType`0 PAUSE or 1 RELATIVE_START_OFFSET. Omitted scale/delay become native 1/0. Scale is converted to Android's native float. Omitting `delayType` selects the original three-argument overload, not a fabricated timeline conversion. Unsupported primitives may cause Android to decline the entire composition: check native support first. [Envelope/timeline APIs](ANDROID-ENVELOPES.md) now extend this same effect tree with native frequency/preset queries.

```ts
const c = motor.api.connection();
const support = await c.getEffectSupport([0, 1, 2, 5]);
const primitives = await c.getPrimitiveSupport([1, 7, 8]);
await c.play({
  effect: {
    kind: 'composition',
    primitives: [
      { id: 1, scale: 0.5 },
      { id: 7, delayMs: 20 },
    ],
  },
  attributes: { kind: 'vibration', usage: 18 }, // native USAGE_TOUCH, SDK33+
});
```

Support queries (up to 64 IDs) retain input order, duplicates and empty arrays. SDK30+ predefined results retain **0 UNKNOWN, 1 YES, 2 NO**. NO is not an instruction to suppress a predefined effect: Android may provide its own fallback. SDK30 primitive results are labeled `individualResultsReliable:false`, since that release reports general composition availability rather than reliable per-primitive support. SDK31+ duration results retain0 for unsupported primitives. No estimated or fabricated capability values.

## Attributes and outcomes

Omit attributes to call `vibrate(effect)`. `{kind:'audio',usage,contentType?,flags?}` selects the native `AudioAttributes` overload. `{kind:'vibration',usage,flags?}` selects `VibrationAttributes` on SDK33+. Usage integers stay in their selected namespace; Android validates native values and applies OS policy. Only public vibration flag0/1 is accepted; flag1 requests BYPASS_INTERRUPTION_POLICY and neither grants privileges nor overrides settings. Native policy sees the requested effect and attributes before dispatch. No automatic namespace remapping or SDK fallback.

`accepted:true,completion:'unobserved'` means the SDK `vibrate` call returned. It does not assert onset, duration, fallback selection, device activity, user perception, or completion. `stop` acknowledges the void `cancel()` call; it does not measure settling. Snapshot reports native capabilities/host state, Unix milliseconds from `System.currentTimeMillis`, and separate monotonic milliseconds from `SystemClock.elapsedRealtime`. No `isVibrating` polling or completion observer is invented.

## Native setup, transport and ownership

See the [native host guide](../../../health-codec-android-haptics/VIBRATOR.md). The host must declare `android.permission.VIBRATE`, inject its actual target and authorization policy, enable native access explicitly, and forward lifecycle revocation. A native error retains its domain/code/class/description. Native setup fails when VIBRATE is absent; it does not prompt for an unrelated runtime permission.

**The existing `AndroidViewFeedbackWebView`/`createAndroidViewFeedbackPortHost` route is UI-feedback-specific. Use AndroidActuatorWebView and the actuator transport entry for this protocol.** Select the stock [actuator binding](ANDROID-FINAL.md) or supply an authenticated per-frame/native app transport for `AndroidVibratorHost`; do not expose the request method to arbitrary frames or install a global JavaScriptInterface. The host returns `{ok:true,value}` or `{ok:false,error}`; the JS adapter unwraps that envelope. Local Node/browser fixtures test protocol semantics, not an Android runtime. The final shared transport and resource review is source-complete.

One process-wide conservative native lease is shared by direct-vibrator and [manager](ANDROID-VIBRATOR-MANAGER.md) owners, including default/composite targets with ID-1. It does not control other processes, app code outside the owner or UI feedback. Coordinate native SDK use through `withVibrator` on the shared `AndroidActuatorSession` worker. The manager route supports native synchronized combinations without a second overlapping owner.

Native ordinary work is limited to 15 outstanding requests, plus a reserved close and coalesced lifecycle cancellation. Work runs on one idle-expiring worker thread. JavaScript admits one operation at a time, no hidden playback queue; a busy operation can be cancelled by `close()` or lifetime abort. Native play rechecks authorization, lifecycle epoch and receiver expiry immediately before SDK output. Requests are bounded copies, including a separate policy snapshot. Expiry uses receiver-compatible Unix ms, maximum 60s future; expiry is checked before output, not a maximum playback duration. No polling, automatic replay, per-sample messaging, backend download, or per-effect JS timer.

Close is idempotent for the most recently closed session; stale requests cannot cancel a new one. The JS owner stays reserved through late open/work and failed/malformed/unsettled cancellation. Native cancellation failure retains the global lease and reports the lifecycle error; do not assume the target is safe to reuse. `dispose()` requires successful close and drained work; idle worker threads expire after 15s even if a session object is retained. Raw native callbacks must not block the owner worker.

## Evidence and remaining work

Focused JS validation/lifecycle/protocol tests, strict concrete/common type consumers, isolated browser bundle, real browser worker fixture, offline core-only install and actual installed Android SDK37.2/D8 compilation are recorded in `android-vibrator-audit.json`. SDK compilation is not Gradle/AAR/APK or Android runtime execution. Phone/watch/OEM settings, vibration quality, timing, lifecycle and physical cancellation acceptance remain priority 1, last. No tools, native binaries or API keys ship in the core package.

Sources: [Vibrator](https://developer.android.com/reference/android/os/Vibrator), [VibrationEffect](https://developer.android.com/reference/android/os/VibrationEffect), [Composition](https://developer.android.com/reference/android/os/VibrationEffect.Composition), [VibrationAttributes](https://developer.android.com/reference/android/os/VibrationAttributes), [Android haptics APIs](https://developer.android.com/develop/ui/views/haptics/haptics-apis). API signatures/constants/minimum levels also checked against the installed API37 public SDK and its API-version metadata.

Current native source requires compile SDK37.2. The existing entries also expose [envelope/frequency and timeline/preset APIs](ANDROID-ENVELOPES.md); runtime gates remain explicit.

Current source baseline:Android 6/6 complete. [Shared actuator transport, worker/lifecycle limits and source demo](ANDROID-FINAL.md). Injected transports remain supported; runtime/device acceptance stays priority 1, last.
