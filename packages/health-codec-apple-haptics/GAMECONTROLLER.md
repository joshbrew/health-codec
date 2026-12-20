# GameController locality host (source only)

Select the `HealthCodecGameControllerHaptics` Swift product. It depends only on the canonical `HealthCodecAppleHaptics` engine owner and Apple frameworks. It does not link the UIKit, WatchKit or AppKit feedback targets, fetch a third-party SDK or install any backend into the JavaScript package. This source currently selects iOS16+/macOS13+; other platforms have no build acceptance claim. No Xcode/Apple SDK or physical controller acceptance has run on this Windows workspace.

```swift
import WebKit
import HealthCodecGameControllerHaptics

// Retain both objects for this view's lifetime, on the main actor.
let hub = GameControllerHapticsHub()
let attachment = WebKitGameControllerHaptics(
    webView: webView,
    allowedOrigins: [.init(scheme: "https", host: "your-app.example", port: 443)],
    native: hub)
// Integrate attachment's navigation callbacks into the existing host delegate.
// On scene/application suspension: attachment.setActive(false)
// On resumption: attachment.setActive(true) -- explicit new setup required.
// On teardown: attachment.detach()
```

Use one attachment/hub per authorized document; its event callback belongs to that attachment. The helper does not replace the app's navigation delegate. Forward provisional navigation, finished navigation and web-content termination callbacks. Main-frame requests must match the exact scheme/host/port allowlist; use the actual WKSecurityOrigin values for your scheme (default ports may be0). A successful explicit discover/open binds passive event delivery to that document; notifications before binding are dropped. Navigation/suspension/detach close owned engines with no replay. Existing app-owned audio assets can be explicitly allowlisted via the hub's `audioFiles` initializer; arbitrary JS URLs are never loaded.

For a host that does not use WebKit, call `hub.request(method:request:reply:)` and forward its `{ok,value}` or `{ok:false,error}` envelope to a conforming JS bridge. Deliver `hub.onEvent` dictionaries to the corresponding engine or inventory subscriber. Requests are finite-credit bounded and replies may come from an engine queue; marshal to your transport's required thread. The WebKit helper already does that. Inventory events are metadata, not sensor streams, and may be dropped on delivery-buffer overflow; explicit rediscovery is authoritative.

Controller discovery is passive `GCController.controllers()` plus OS connect/disconnect notifications. Choose from `GCDeviceHaptics.supportedLocalities`, then create exactly that locality engine. No host-device fallback is permitted. `withController(id, body:)` gives synchronous main-actor access to the actual `GCController` (profiles, input handlers, motion, battery, lights and native haptics); don't replace SDK handlers installed by your own app accidentally. `withNativePlayer(session:player:body:)` enqueues complete engine/player/resource access on the canonical Core queue; do not retain SDK objects or block that queue. It checks connection/ownership at enqueue time; native objects can be nil if lifecycle loss wins the race. Changing controller settings/ownership underneath an active locality is the app's responsibility.

Global exact-object/locality leases prevent duplicate engines for the same selection even across hub instances. The registry is limited to64 leases,including failed-stop quarantines; capacity failure refuses new engines. Different locality IDs may overlap physically. Engine stopped/reset events invalidate playback state rather than replaying it. Disconnect fences that controller's sessions and joins one close path; pending output-free setup closes when its own reply supplies the session. Reconnect is a fresh UUID,never the same array slot or reused SDK-object connection identity. Shutdown waits for the canonical stop/resource receipt; failure quarantines the lease. Close-event lease cleanup outlives a released UI hub. External engine factories are one-shot and never fall back to the phone/Mac's actuator.

Before claiming native support: build on each selected Apple SDK; verify real supported/unsupported localities and initially empty discovery; pair/unpair/reconnect while opening/playing/closing; test active/background/navigation/process loss; exercise advanced players, reset/stopped/completed callbacks, overlapping group behavior, any app-approved audio resources and repeated teardown; measure output and latency independently. Controllers, system settings and firmware can suppress output even when requests succeed. All of this acceptance remains priority1,last.
