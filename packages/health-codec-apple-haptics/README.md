# Optional Apple haptics hosts

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/src/integrations/apple-haptics/README.md) · [Xcode](https://developer.apple.com/xcode/) · [Core Haptics](https://developer.apple.com/documentation/corehaptics)

Separate Swift products for Core Haptics, UIKit, WatchKit, AppKit and GameController localities, with no external package dependencies, HealthKit, Capacitor, cloud account, Node backend or SDK download. Add this folder as a local Swift package and link only your selected product. Each framework guide below specifies its platform minimums. The Core example below selects `HealthCodecAppleHaptics` (iOS16+/macOS13+) and `health-codec/local/apple-haptics`; it does not enable the other products.

**Status:** native controller/WebKit source and JavaScript contract are implemented; Apple SDK compilation and real output have not been verified on the Windows development host. UIKit, WatchKit, AppKit and GameController localities have separately selected source adapters; Apple cross-route source review is complete; actual SDK builds and hardware acceptance remain priority 1, last. Do not interpret browser/Node bridge fixtures as native acceptance.

```swift
import HealthCodecAppleHaptics

// Use the exact security origin of your app's already-configured WKWebView.
let haptics = WebKitCoreHaptics(
    webView: webView,
    allowedOrigins: [.init(scheme: "app", host: "localhost")]
)
webView.navigationDelegate = haptics // or forward the navigation/lifecycle methods from your existing delegate
```

Retain `haptics`. Register the app's URL scheme/content through its existing web host; this package does not serve pages or register a scheme. Call `haptics.setActive(false)` when the native app becomes inactive/suspends and `setActive(true)` on reactivation; call `detach()` on teardown. When retaining an existing navigation delegate, forward provisional navigation start, navigation finish and web-content termination to the matching delegate methods. Connect JavaScript after navigation finishes; the native gate rejects new work during navigation or inactivity. These native hooks matter even if the page is unresponsive. Only allowed main-frame origins may call the named message handler. A new document must open its own session. No native engine is allocated until JavaScript explicitly connects.

```ts
import {
  connectAppleHaptics,
  createWebKitCoreHapticsBridge,
} from 'health-codec/local/apple-haptics';

const haptics = await connectAppleHaptics({
  bridge: createWebKitCoreHapticsBridge(window),
});
const player = await haptics.prepare({ ahap: selectedPattern }); // native AHAP string or typed document
await haptics.play(player);
await haptics.command('seek', { ...player, offset: 0.1 });
await haptics.stop(player);
await haptics.close();
```

Engine setup prepares no physical output. One serial native queue owns one reusable engine and up to 16 advanced players by default (host-configurable 1–128). The JavaScript connection admits one outstanding command and no output queue. Native host credits are limited to 16. `play`/`resume` start the existing engine as needed. Player controls include stop, pause, resume, seek, loop/rate/mute configuration, dynamic parameter arrays and scheduled curves. Zero schedule time means Apple's immediate engine scheduling; other times remain native engine-relative seconds. Native acknowledgments mean the command returned, not measured output or completion.

The native `completed`, `stopped`, `reset` and `closed` callbacks carry the session, generation and monotonically increasing sequence. Stopped reasons and NSError domain/code/description/recovery fields survive. Resets clear players/resources and increment generation; stale handles fail. Nothing automatically replays output. Prepared descriptors may be passed directly to play/stop controls; their session is checked and metadata is stripped before sending options. Completion events are native player callbacks, not synthetic per-command timers.

```ts
import { createHealthApi } from 'health-codec/api';
import {
  appleHapticsDevice,
  createWebKitCoreHapticsBridge,
} from 'health-codec/local/apple-haptics';

const device = createHealthApi({
  feedback: appleHapticsDevice({
    bridge: createWebKitCoreHapticsBridge(window),
    onEvent: (event) => console.log(event.kind, event.sequence),
  }),
}).device('feedback');
await device.start({});
const profile = await device.getProfile();
const prepared = await device.command('prepare', { ahap: selectedPattern });
if (prepared.status === 'ok') await device.command('play', prepared.data);
await device.disconnect();
```

`.api.connection().api.bridge` preserves the concrete host type and its extensions. `connection.command()` additionally exposes typed native snapshots, dynamic parameter attributes and explicit audio-resource registration/unregistration. `CoreHapticsSession.withNativePlayer` is an owner-queue extension seam for the actual engine/player/resource IDs; host extensions must preserve ownership and not retain native objects on other threads. Device capabilities are queried through Core Haptics; this is not a GameController locality capability test.

Audio is opt-in through `audioFiles: [String: URL]` in the Swift host. Only exact app-owned names resolve, and URLs must be local files. No JavaScript URL, traversal resolution or HTTP fetch is allowed. AHAP `EventWaveformPath` names are resolved to host-approved file paths in a native working copy. The JS source text remains unchanged. Native Core Haptics retains authority over AHAP acceptance/defaults/clamping. Native implicit custom-audio preparations are bounded by `maxResources` (default 32) per engine lifetime, even after player release, because AHAP owns implicit resource registration. Close/reopen resets that budget. Explicit audio resources have the same default maximum and opaque owned handles; they are available to native extensions through `withNativePlayer`, not substituted into AHAP paths.

Callbacks are passive and have no polling loop. Delivery buffers at most 32 events plus one in-flight WebKit delivery; sequence gaps reveal overflow. Navigation invalidates delivery epochs, preventing an old completion from starting a second event pump. A blocked page cannot grow the queue. Callbacks throwing in JS are isolated through optional `onCallbackError`.

Request deadlines and aborts close the owned session. A late open is closed when it arrives. Native close cancels retained players, stops the engine, releases resources and returns an acknowledgment with cleanup errors. Close is idempotent in JS and the native host retains the last close receipt, so delayed cleanup after lifecycle invalidation cannot close a later session; unresolved requests or a missing/failed stop acknowledgment keep that bridge reserved. A forced JS close result does not establish physical cancellation. The host must also forward native lifecycle loss as described above. No polling, timer-driven replay or automatic reset recovery is used.

On a Mac with Xcode selected, run `swift test --package-path packages/health-codec-apple-haptics` from the workspace. This compiles the actual macOS APIs and runs the two hardware-independent native contract tests. In an iOS host build this package for its actual target and verify entitlements/app state/audio session/hardware support. Both native build routes and physical settings/output/latency/interruption acceptance remain pending under priority 1, last. `node scripts/check.mjs` only checks source ownership/contracts; it does not compile Swift.

See the [core guide](../health-codec/docs/haptics/APPLE-HAPTICS.md), [source snapshots](source.json) and [NOTICE](NOTICE).

An independently selected [UIKit feedback](UIKIT.md) product is also available. Selecting it does not link the Core Haptics product; UIKit requires its own actual iOS SDK build.

[WatchKit feedback](WATCHKIT.md) adds independent watchOS and optional paired-iPhone relay products. There is no browser on the watch and no Core Haptics/UIKit/HealthKit target dependency; native builds and pairing/output are unverified.

[AppKit feedback](APPKIT.md) adds an independent Mac UI feedback product with synchronous native alignment-filter access and host user-action policy. Actual Mac SDK/output acceptance remains pending.

[GameController locality haptics](GAMECONTROLLER.md) selects only its hub/WebKit product and the shared Core engine owner. Native SDK builds, pairing and output remain unverified.
