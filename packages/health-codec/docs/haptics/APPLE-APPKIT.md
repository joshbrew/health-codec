# AppKit feedback

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

![Apple feedback](../../assets/icons/apple-haptics.svg)

Priority 10, Apple haptics **selected source baseline complete; native acceptance pending**. This independently selected route provides all native `NSHapticFeedbackPerformer` patterns and timing choices, plus native-only alignment-filter access. JavaScript contracts and Swift source are implemented; actual macOS SDK compilation and physical trackpad output remain unverified. Native build/device acceptance is priority 1, last.

```ts
import {
  connectAppKitFeedback,
  createWebKitAppKitFeedbackBridge,
} from 'health-codec/local/apple-appkit';

const feedback = await connectAppKitFeedback({
  bridge: createWebKitAppKitFeedbackBridge(window),
});
// Submit from the app's authorized user-action flow.
const receipt = await feedback.play({
  pattern: 'alignment',
  performanceTime: 'drawCompleted',
});
const state = await feedback.snapshot();
await feedback.close();
```

The core import includes no AppKit SDK or native backend and no other Apple/Capacitor/file integrations. Select the independent `HealthCodecAppKitFeedback` Swift product in the macOS app. It has no target/package dependencies on Core Haptics, UIKit or watch products. The package deployment floor is macOS13; the selected AppKit APIs date to 10.11. See [native setup](../../../health-codec-apple-haptics/APPKIT.md).

## Exact native choices

| Input | Values | Meaning |
| --- | --- | --- |
| `pattern` | `generic`, `alignment`, `levelChange` | Native feedback pattern |
| `performanceTime` | `default`, `now`, `drawCompleted` | Native scheduling choice |

Both fields are required and retain their native names. The wrapper never equates `default` with `now`, converts draw synchronization into milliseconds, or estimates applied intensity. There is no arbitrary duration, amplitude or waveform API here. See [patterns](https://developer.apple.com/documentation/appkit/nshapticfeedbackmanager/feedbackpattern) and [performance times](https://developer.apple.com/documentation/appkit/nshapticfeedbackmanager/performancetime).

AppKit feedback accompanies user actions and may be suppressed by the system, including when the person is not touching the trackpad. The native host therefore requires an `authorizeFeedback` callback reflecting the app's actual interaction context. A JavaScript `userInitiated:true` field is not accepted as authorization. Active app/view checks precede every cue. Profile and snapshot do not call this callback, so inspecting state cannot consume a one-use host permit. See [the native performer contract](https://developer.apple.com/documentation/appkit/nshapticfeedbackperformer/perform(_:performancetime:)).

The current `defaultPerformer` is selected on every native play, following the current input device/accessibility preferences. It is not cached as a permanent actuator identity. `physicalOutput:'unknown'` distinguishes API availability from hardware/settings. A receipt contains the original pattern/timing, session, `method:'perform'`, `accepted:true` and `userActionAuthorized:true`; these mean the host authorized the operation and the native void method returned, not measured or completed feedback.

AppKit supplies no physical stop or completion callback for this route. There is no `stop()`, prewarm/prepare alias, output timer or synthetic completion event. Close releases the owned session/filter reference and returns `outputStop:'unsupported'`. It cannot cancel feedback already handed to the system for a later drawing update.

## Alignment filter and full native access

`AppKitFeedbackSession.withPerformer` exposes the actual `NSHapticFeedbackPerformer` on the main actor. `withAlignmentFilter` lazily owns one `NSAlignmentFeedbackFilter` per native session and exposes its complete native event, pan-recognizer, movement/token and feedback methods. These operations stay synchronous in the native event loop; no per-mouse-move JSON/network/worker hop is introduced. `snapshot().alignmentFilterAllocated` reports owned allocation, not physical feedback state. The native [alignment filter](https://developer.apple.com/documentation/appkit/nsalignmentfeedbackfilter) and its `NSAlignmentFeedbackToken` objects are not replaced with a guessed JavaScript movement schema.

## Common handles and ownership

```ts
import { createHealthApi } from 'health-codec/api';
import {
  appKitFeedbackDevice,
  createWebKitAppKitFeedbackBridge,
} from 'health-codec/local/apple-appkit';

const device = createHealthApi({
  mac: appKitFeedbackDevice({
    bridge: createWebKitAppKitFeedbackBridge(window),
  }),
}).device('mac');
await device.start({}); // no output or consumed host authorization
await device.command('play', {
  pattern: 'generic',
  performanceTime: 'default',
});
const profile = await device.getProfile();
await device.disconnect();
```

Common commands are `play` and `snapshot`; `.api.connection().api.bridge` retains the concrete host type and extensions. No sensor getters are fabricated. Custom native/HTTP/socket hosts may implement the same typed request interface, but this entry installs no headless Node AppKit runtime. This user-action feedback route needs a native UI context.

The shared discrete-cue owner provides one client request at a time, no hidden output queue/polling, and owned late setup/abort/deadline/close behavior. Defaults are 5000 ms per request and 2000 ms for close waiting. An unresolved operation or missing/invalid release acknowledgment keeps its bridge reserved. A forced receipt does not assert physical cancellation. Native callbacks/errors retain NSError domain/code/description/recovery information through `AppKitFeedbackError.native`. Native AppKit codes cover input1, ownership2, app/view state3, user-action policy4 and busy5.

The optional macOS WKWebView attachment enforces exact main-frame origins and navigation/app-state gates. Native host lifecycle and cleanup hooks are shown in [APPKIT.md](../../../health-codec-apple-haptics/APPKIT.md). The native session retains its last close receipt, so delayed cleanup after invalidation cannot close a new owner. There is no automatic replay or synthetic actuator discovery.

Validation uses labeled protocol fixtures, strict consumer types, actual browser-worker execution and an offline core-only installation. These do not run AppKit or simulate Force Touch. Actual macOS SDK compilation, view/input/preferences/touch behavior, alignment-filter interaction and physical timing/output remain unverified under priority 1, last.

[Apple source review](APPLE-FINAL.md) is complete. Native SDK builds and physical acceptance remain priority 1, last.
