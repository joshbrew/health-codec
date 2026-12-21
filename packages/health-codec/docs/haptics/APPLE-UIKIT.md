# UIKit feedback

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

![Apple feedback](../../assets/icons/apple-haptics.svg)

Priority 10, Apple haptics **selected source baseline complete; native acceptance pending**. This independently selected route provides typed impact, notification, selection and canvas feedback through an optional native host. JavaScript contracts and Swift source are implemented; actual UIKit SDK compilation and physical output remain unverified. Native build/device acceptance is priority 1, last.

```ts
import {
  connectUIKitFeedback,
  createWebKitUIKitFeedbackBridge,
} from 'health-codec/local/apple-uikit';

// The native app installs the UIKit Swift host first. No SDK/backend is loaded by this import.
const feedback = await connectUIKitFeedback({
  bridge: createWebKitUIKitFeedbackBridge(window),
});
await feedback.prepare({ kind: 'impact', style: 'soft' });
const receipt = await feedback.play({
  kind: 'impact',
  style: 'soft',
  intensity: 0.5,
});
await feedback.close();
```

The JavaScript import does not include Core Haptics, AHAP, Capacitor, a native package or other device drivers. Native source is shipped in the separately selected `HealthCodecUIKitFeedback` Swift product. It has no target/package dependencies and does not link the Core Haptics product. See [native setup](../../../health-codec-apple-haptics/UIKIT.md).

## Native methods and data

| Cue | Typed input | UIKit method |
| --- | --- | --- |
| Impact | `kind:'impact'`, style `light`, `medium`, `heavy`, `soft` or `rigid`; optional normalized `intensity`; optional `at` | `impactOccurred` with the native matching overload |
| Notification | `kind:'notification'`, type `success`, `warning` or `error`; optional `at` | `notificationOccurred` |
| Selection | `kind:'selection'`; optional `at` | `selectionChanged` |
| Canvas | `kind:'canvas'`, event `alignment` or `pathCompleted`; required `at` | `alignmentOccurred` or `pathCompleted` |

Coordinates are UIKit **points in the fixed host UIView**, not CSS pixels or screen pixels. The host owns any layout/scale conversion. Negative/fractional coordinates and intensity zero survive unchanged. Omitted intensity/location selects the overload without that argument; no implicit values, coordinates or applied-intensity estimates are supplied. Intensity must be finite and within 0–1. The native generator still decides how to deliver a cue. See Apple's [impact methods](https://developer.apple.com/documentation/uikit/uiimpactfeedbackgenerator), [notification methods](https://developer.apple.com/documentation/uikit/uinotificationfeedbackgenerator) and [selection generator](https://developer.apple.com/documentation/uikit/uiselectionfeedbackgenerator).

Location-aware methods, view-bound initialization and canvas APIs require iOS/iPadOS/Mac Catalyst 17.5. On older supported iOS releases, the host uses earlier generator initialization for ordinary impact/notification/selection cues. Unsupported location/canvas requests fail before native dispatch; their arguments are not silently removed. Canvas API availability does not establish compatible Apple Pencil or other actuator hardware. See [UIKit canvas feedback](https://developer.apple.com/documentation/uikit/uicanvasfeedbackgenerator) and the exact [source snapshots](../../src/integrations/apple-haptics/uikit-source.json).

`profile().capabilities` reports API availability, the native platform, the five impact styles, three notification types and the fixed eight-generator maximum. `physicalOutput:'unknown'`, `physicalStop:false` and `completion:false` deliberately distinguish API availability from hardware/settings or physical delivery. Setup allocates no generators and dispatches no cue. `prepare` optionally creates/warms the selected native generator; it does not promise lasting readiness. Cached generators are reused on subsequent calls. `release` drops that generator's owned reference without allocating or playing anything. `snapshot().generatorKeys` lists cached keys, not current prepared/physical state.

UIKit methods return no physical completion information. Receipts preserve the native session, acknowledged method and current cache count. `accepted:true` means the native method returned. No output timer or completion callback is synthesized. UIKit has no cue-stop API: neither the connection nor common commands expose `stop`. Close returns `outputStop:'unsupported'` and a released-reference count. A dispatched cue may continue after release/close.

## Common device access

```ts
import { createHealthApi } from 'health-codec/api';
import {
  uikitFeedbackDevice,
  createWebKitUIKitFeedbackBridge,
} from 'health-codec/local/apple-uikit';

const device = createHealthApi({
  feedback: uikitFeedbackDevice({
    bridge: createWebKitUIKitFeedbackBridge(window),
  }),
}).device('feedback');
await device.start({});
await device.command('play', { kind: 'notification', type: 'success' });
const profile = await device.getProfile();
await device.disconnect();
```

Common commands are `prepare`, `play`, `release` and `snapshot`. Concrete `.api.connection().api.bridge` preserves host extensions and all typed request/response methods. There are no fabricated sensor getters. Native apps can use `UIKitFeedbackSession.withGenerator` on the main actor for the actual `UIFeedbackGenerator` and subclass APIs.

## Ownership and lifecycle

The common private discrete-cue owner admits one outstanding request, with no output queue or polling. The native host runs synchronously on UIKit's main actor, as required by the framework, and caches at most eight generators (five impact styles plus three other families). No worker/thread is spawned for a cue. Pre-validate and aggregate application logic off the UI thread when useful, then issue the discrete native request.

Requests use default 5000 ms deadlines and close waits default to 2000 ms. Abort/deadline closes the owned session. Late setup is closed when its response arrives. A late outstanding native operation keeps the bridge reserved until it settles; missing/invalid release acknowledgment retains the reservation. Close receipts report forced/bounded waiting and pending work, without claiming physical cancellation. Original NSError domain/code/description/recovery fields remain on `UIKitFeedbackError.native`; stable local codes cover input, unsupported capabilities, ownership and timing.

The host restricts exact allowed main-frame origins, checks the visible active UIView/scene and rejects new work during navigation/inactivity. Forward native navigation and app lifecycle events as described in the [host guide](../../../health-codec-apple-haptics/UIKIT.md). The native session retains its last close receipt so cleanup after lifecycle invalidation is idempotent and cannot close a later owner's session. Reconnection is explicit; no cue is replayed automatically.

Validation uses labeled protocol fixtures, strict consumer declarations, actual browser module-worker execution and an offline core-only package installation. These checks establish JavaScript contracts and packaging, not a UIKit simulator or native hardware result. UIKit build, UIView/scene interaction, user settings, latency and physical/Pencil output remain unverified.

[Apple source review](APPLE-FINAL.md) is complete. Native SDK builds and physical acceptance remain priority 1, last.
