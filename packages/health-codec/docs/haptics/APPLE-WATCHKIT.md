# WatchKit feedback

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Native cue coverage](#native-cue-coverage)
- [App and acquisition policy](#app-and-acquisition-policy)
- [Clocks, expiry and receipts](#clocks-expiry-and-receipts)
- [Common device handle](#common-device-handle)
- [Delivery and ownership](#delivery-and-ownership)

</details>
<!-- end guide navigation -->

![Apple feedback](../../assets/icons/apple-haptics.svg)

Priority 10, Apple haptics **selected source baseline complete; native acceptance pending**. Typed JavaScript contracts, a watchOS-native endpoint and an optional iOS WatchConnectivity/WebKit relay are source-implemented. Actual watchOS/iOS SDK compilation, pairing and physical output are unverified. These native checks remain priority 1, last.

```ts
import {
  connectWatchKitFeedback,
  createWebKitWatchKitFeedbackBridge,
} from 'health-codec/local/apple-watchkit';

// Runs in the paired iPhone app's configured WKWebView,not in a watch browser.
const watch = await connectWatchKitFeedback({
  bridge: createWebKitWatchKitFeedbackBridge(window),
});
const profile = watch.profile();
await watch.play({ type: 'success' });
const state = await watch.snapshot();
await watch.close();
```

The core import loads no WatchKit/WatchConnectivity backend, Core Haptics, UIKit, AHAP, HealthKit or Capacitor. Select the watch and optional phone-relay Swift products separately. Host setup is in [WATCHKIT.md](../../../health-codec-apple-haptics/WATCHKIT.md). A custom app/HTTP/socket bridge can implement the same typed `request` interface; this entry does not claim a Node WatchConnectivity runtime. Apple Watch itself has no browser/WebKit surface.

## Native cue coverage

The selected watchOS 9+ endpoint supports all 14 documented `WKHapticType` names:

| Family | Names |
| --- | --- |
| General | `notification`, `directionUp`, `directionDown`, `success`, `failure`, `retry`, `start`, `stop`, `click` |
| Navigation | `navigationGenericManeuver`, `navigationLeftTurn`, `navigationRightTurn` |
| Depth | `underwaterDepthPrompt`, `underwaterDepthCriticalPrompt` |

Navigation cases require watchOS 7 and depth cases watchOS 9, within this target's watchOS 9 deployment floor. API availability does not establish actuator/model support. Preserve the meanings of navigation/depth cues rather than treating them as interchangeable vibration strengths. See [Apple's native cue enum](https://developer.apple.com/documentation/watchkit/wkhaptictype).

`stop` is a named feedback cue. It is **not** a physical cancellation operation. The API exposes `play`, `snapshot` and close/disconnect, without inventing `stop()`, arbitrary duration/intensity, a waveform API or cue-completion callbacks. `accepted:true` means the native method returned. User settings/hardware or app state may still affect physical output. Close returns `outputStop:'unsupported'` and releases the owned session; a dispatched cue may continue.

## App and acquisition policy

Apple documents that haptics temporarily interrupt HealthKit heart-rate collection, and background feedback requires an appropriate active workout context. The watch endpoint requires the host's `isCollectingHeartRate` callback and blocks cues during known app acquisition by default. An explicit native-only `allowHeartRateInterruption` policy can permit the interruption; JavaScript cannot change it. This is host-declared acquisition state, not a system-wide sensor detector. The module does not import HealthKit or request permissions. See [WatchKit playback](https://developer.apple.com/documentation/watchkit/wkinterfacedevice/play(_:)).

Every native play rechecks the current `WKApplication` state and both host callbacks. Inactive/unknown state rejects. Background only permits output when `backgroundWorkoutHapticsAllowed` confirms the app's real workout entitlement/session context. The host remains responsible for the required background modes. No workout is started to keep an app alive. See [Apple's workout background requirements](https://developer.apple.com/documentation/healthkit/running-workout-sessions).

Native pacing uses watch `ProcessInfo.systemUptime`, default minimum 100 ms between accepted cues, configurable 0–60000 ms by the native host (fractional values retained). Excess requests fail without an application output queue, delay timer or automatic retry. Apple's own replacement delay and power behavior remain authoritative; pacing does not establish cue completion.

## Clocks, expiry and receipts

`play({type})` snapshots the selected cue and forwards `expiresAtMs = clock() + requestTimeoutMs`. `clock` defaults to `Date.now` and must return safe nonnegative integer Unix milliseconds. The watch compares the deadline to its own `Date` clock before policy checks and again immediately before calling `WKInterfaceDevice.play`. Past deadlines and deadlines more than 60000 ms ahead fail. Clock skew/jumps can cause early rejection or delayed validity; this is **not** synchronized or hard-real-time cancellation. Sender timeouts bound waiting, not physical delivery or an already-dispatched request.

Receipts retain session ID, exact cue name, accepted method, host/app-state snapshot and the receiver's `nativeTimeMs`. `snapshot` additionally retains native `uptimeMs` and optional `lastCueUptimeMs`. Wall-clock and monotonic fields stay distinct; no cross-device or sensor-clock mapping is inferred. Original native error domain/code/description/recovery fields remain in `WatchKitFeedbackError.native`. Native watch codes cover input1, ownership2, app state3, heart-rate policy4, busy5, pacing6 and expiry7. Phone relay errors retain their own domain; WatchConnectivity NSError values are preserved.

## Common device handle

```ts
import { createHealthApi } from 'health-codec/api';
import {
  watchKitFeedbackDevice,
  createWebKitWatchKitFeedbackBridge,
} from 'health-codec/local/apple-watchkit';

const device = createHealthApi({
  watch: watchKitFeedbackDevice({
    bridge: createWebKitWatchKitFeedbackBridge(window),
  }),
}).device('watch');
await device.start({});
await device.command('play', { type: 'click' });
const profile = await device.getProfile();
await device.disconnect();
```

`.api.connection().api.bridge` preserves concrete host extensions. Setup dispatches no cue. There are no fabricated heart-rate/sleep/sensor getters on this actuator handle; acquisition APIs remain separate.

## Delivery and ownership

One private discrete-cue owner handles both UIKit and WatchKit client leases, deadlines, abort, late setup and cleanup. There is one outstanding client request and no hidden output queue. A late open is closed when its owner token arrives. Unsettled work or a missing/invalid close acknowledgment keeps the bridge reserved. Close is idempotent and does not issue a `stop` cue.

The optional phone relay requires an already-activated, paired, installed and reachable watch. It does not activate `WCSession`, replace the app delegate, wake the watch, use transfer-user-info/application-context queues, or retry unreachable requests. It permits at most two native sends (one outstanding operation plus cleanup) and rejects extra work. The current watch-directory identity is checked before sends and after replies; it remains native/private. A paired-watch change fences routing rather than silently retargeting an owner. Apple can still queue immediate messages internally; receiver expiry and exact session identity guard late delivery, subject to clock limits. See [immediate messaging](https://developer.apple.com/documentation/watchconnectivity/wcsession/sendmessage(_:replyhandler:errorhandler:)) and [reachability](https://developer.apple.com/documentation/watchconnectivity/wcsession/isreachable).

The watch receiver accepts at most eight messages awaiting its main actor and rejects overflow. Host `WCSessionDelegate` forwards only this endpoint's channel to `receive`. No background polling, replay loop, or per-cue worker is created. Forward native watch/app lifecycle changes explicitly; remote cleanup is best effort when reachability is lost. If close cannot reach the watch, release the endpoint on the watch's own lifecycle path before reconnecting. No cleanup packet is stored for a future pairing.

Validation uses labeled protocol/policy fixtures, actual browser-worker execution, strict consumer declarations and an offline core-only installation. These checks do not run WatchKit or simulate Apple hardware. Native SDK builds, actual pairing/reachability changes, permissions/workout modes, settings, heart-rate interruption, clock skew and physical latency/output remain unverified.

[Apple source review](APPLE-FINAL.md) is complete. Native SDK builds and physical acceptance remain priority 1, last.
