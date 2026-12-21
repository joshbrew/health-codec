# Android multi-vibrator manager

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

![Android](../../assets/icons/android-haptics.svg)

`health-codec/local/android-vibrator-manager` independently selects Android's SDK31+ `VibratorManager`/`CombinedVibration` route. No Android SDK, native source package, Capacitor, server or other integration is imported or installed. The direct-vibrator and manager entries share one runtime error identity, the canonical effect DTO/validator and per-target capability shapes. Native workers share one implementation and one exclusive actuator lease.

```ts
import { createHealthApi } from 'health-codec/api';
import {
  androidVibratorManagerDevice,
  createAndroidVibratorManagerBridge,
} from 'health-codec/local/android-vibrator-manager';

// Caller-owned, authenticated transport to AndroidVibratorManagerSession.request.
const bridge = createAndroidVibratorManagerBridge(nativeHost);
const motors = createHealthApi({
  motors: androidVibratorManagerDevice({ bridge }),
}).device('motors');
await motors.start({}); // discovery/ownership, no output
const c = motors.api.connection();
const ids = c.profile().capabilities.vibratorIds; // native order, may be empty; ID0 is valid
if (ids.length) {
  await motors.command('play', {
    combination: {
      kind: 'parallel',
      effects: ids.map((vibratorId) => ({
        vibratorId,
        effect: { kind: 'predefined', id: 0 },
      })),
    },
    attributes: { kind: 'vibration', usage: 18 }, // SDK31 manager overload; USAGE_TOUCH
  });
}
await motors.command('stop'); // manager-wide SDK cancel, session retained
await motors.disconnect(); // cancel acknowledged before shared lease release
```

`connectAndroidVibratorManager({bridge})` is the direct connection equivalent. Common handles provide `getProfile()`, `start`, `command` and `disconnect`; `.api.connection()` retains the complete typed connection. The connection's `.api.bridge` and envelope adapter's `.api.bridge.host` retain concrete app extensions. The public `AndroidVibratorError` is the same runtime class as in the direct-vibrator entry. No duplicate earlier format or aliases.

## Native combinations and targets

| Input | Native mapping | Meaning |
| --- | --- | --- |
| `{kind:'all',effect}` | `CombinedVibration.createParallel(effect)` | One native effect across this manager's motors |
| `{kind:'parallel',effects:[{vibratorId,effect},...]}` | `startParallel().addVibrator(id,effect).combine()` | Explicit independent native effects scheduled together |

Each effect uses the [canonical Android effect structure](ANDROID-VIBRATOR.md): one-shot, waveform, predefined, primitive composition and SDK36+ repeating effects. Per-effect SDK gates and defaults remain unchanged. No JS loop, cross-motor resampling, inferred duration or completion estimate. The public installed SDK exposes these two combination constructors; hidden or unavailable APIs are not fabricated. [SDK37.2 timeline builders](ANDROID-ENVELOPES.md) now extend the same effect tree. Full SDK extensions remain available natively through `withManager` on the same worker.

Up to 64 unique enumerated target IDs per request. Empty parallel arrays and duplicate IDs are rejected: the wrapper never silently replaces an earlier row as a mutable native builder could. Native builder replacement remains available through the native extension path. The aggregate request budget is 8192 effect entries: each waveform timing/composition primitive counts once, atomic effects count once, and repeating wrappers add their finite inputs. These bounds are advertised in capabilities, checked before native allocation/output, and enforced in JS and Java. A single effect keeps its existing4096-waveform/256-primitive limits. Native extensions allow trusted app logic outside the JSON DTO bounds.

The profile preserves `vibratorIds` order and per-ID `vibrators[].capabilities`. `defaultVibrator` describes the SDK's actual default/composite target, retaining ID-1. No ID is guessed from an array position. The query selector `'default'` explicitly selects `getDefaultVibrator()`, not a parallel output target or an alias for ID0.

```ts
const target = await c.getVibratorProfile('default');
const vibratorId = ids[0] ?? 'default';
const support = await c.getEffectSupport(vibratorId, [0, 1, 2, 5]);
const primitive = await c.getPrimitiveSupport(vibratorId, [1, 7, 8]);
const durations = await c.getPrimitiveDurations('default', [1, 8]);
```

Common commands are `targetProfile:{vibratorId}` and `effectSupport`/`primitiveSupport`/`primitiveDurations:{vibratorId,ids}`. Native codes0 UNKNOWN, 1 YES, 2 NO, result order/duplicates, unsupported zero durations and false support values stay intact. Manager starts at SDK31, where individual primitive support is reliable. Per-target capability `vibrationAttributes` describes that **Vibrator's** direct overload (SDK33+); the manager's root `vibrationAttributes:true` describes its own SDK31 overload. No contradictory SDK fallback or namespace conversion.

Manager attributes accept `{kind:'vibration',usage,flags?}` only. There is no `AudioAttributes` manager overload, so audio attributes are rejected. Flags and usage stay native; the app's required native policy and OS settings decide whether output is allowed. This route requires the host app's VIBRATE manifest permission. It neither prompts for an unrelated runtime permission nor creates a background service.

## Ownership, topology and outcomes

The private opened target set is copied once. Raw metadata mutation cannot expand it. Queries validate explicit IDs against both the opened and current native set. Snapshots can report a changed set but never silently rebase an existing session. Before output, native code checks the current set against the opened set, and checks again after authorization immediately before the SDK call. Reordering alone is allowed; additions/removals require reconnection. Hardware changes after that last check remain subject to the Android SDK; this is not an atomic physical identity or timing guarantee.

Manager cancellation covers its native scope. One conservative **process-wide lease across direct and manager actuator sessions** prevents overlapping library owners, including composite/default motors with ID-1. Multiple physical motors should be controlled with one manager session. IDs do not establish independent scope across arbitrary managers or input devices, so unrelated managers are also exclusive under this baseline. This lease does not coordinate other processes, UI-feedback cues or app SDK calls outside this owner. Trusted native extension calls must use `withManager`/`withVibrator` on the same owner worker.

Both routes use the canonical `AndroidActuatorSession`: one idle-expiring worker, 15 ordinary request credits, one reserved close and one coalesced lifecycle slot. Admission generation survives effect construction, so queued/in-flight preparation cannot adopt a newer generation after a matching close. Native policy receives a separate bounded request snapshot. Receiver-compatible Unix-ms expiry is checked before SDK output; no wall-to-monotonic conversion. No polling, retries or automatic playback replay. Native calls cannot be forcibly interrupted while blocked in SDK/Binder code.

`accepted:true,completion:'unobserved'` acknowledges a returned `vibrate` call. It does not prove physical output, synchronized onset, output quality or completed playback. `stop()` acknowledges void manager `cancel()`, keeping the session; `close()` cancels and releases only after successful native return. Cancellation failure retains the lease and reports lifecycle errors. Exact stale-session checks prevent cancellation of a later session. Close/abort/deadline handling keeps the JS lease through late work and malformed/unsettled cleanup.

Native `System.currentTimeMillis()` receipts remain Unix milliseconds; snapshot `SystemClock.elapsedRealtime()` remains a separate monotonic clock. No invented `isVibrating`, completion observer or physical settling status.

## Native setup and evidence

See the [native manager guide](../../../health-codec-android-haptics/MANAGER.md). The existing stock `AndroidViewFeedbackWebView` port is **UI-feedback-specific**; use AndroidActuatorWebView for the direct and manager protocols. Inject an authenticated native/app transport and abort its lifetime when native authorization is revoked. The shared actuator channel and final source review are complete; see [current contract](ANDROID-FINAL.md).

Recorded evidence:31 new/128 focused Android JS checks, strict concrete/common hints, isolated manager/direct browser bundles, real browser-worker protocol fixtures, offline core-only installation, SDK37.2/D8-min 26 compilation, 20 actual SDK effect/support constants/minimum-level checks, and 10 host-JVM checks of the real shared lease class (including concurrent acquisition). The JVM checks invoke no Android SDK methods and do not simulate a motor. No Gradle/AAR/APK or Android runtime/phone/watch/output acceptance is claimed; those remain priority 1, last. SDK36 envelopes/frequency and SDK37.2 timelines/presets are implemented in the same entries; the final source review is complete.

Sources: [VibratorManager](https://developer.android.com/reference/android/os/VibratorManager), [CombinedVibration](https://developer.android.com/reference/android/os/CombinedVibration), [ParallelCombination](https://developer.android.com/reference/android/os/CombinedVibration.ParallelCombination), [VibrationAttributes](https://developer.android.com/reference/android/os/VibrationAttributes). Installed public SDK declarations and API-version metadata establish the selected overload/minimum levels; future/hidden platform APIs require separate review.

Current native source requires compile SDK37.2. The existing entries also expose [envelope/frequency and timeline/preset APIs](ANDROID-ENVELOPES.md); runtime gates remain explicit.

Current source baseline:Android 6/6 complete. [Shared actuator transport, worker/lifecycle limits and source demo](ANDROID-FINAL.md). Injected transports remain supported; runtime/device acceptance stays priority 1, last.
