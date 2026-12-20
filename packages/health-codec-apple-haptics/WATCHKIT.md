# Optional WatchKit endpoint and paired-phone relay

Source is implemented;watchOS/iOS SDK compilation and real pairing/output remain unverified. Select **`HealthCodecWatchKitFeedback`** in the watchOS 9+ app. Select **`HealthCodecWatchKitFeedbackRelay`** only in the paired iPhone app when JavaScript/phone control is needed. These targets have no package/target dependencies on the Core Haptics or UIKit products. WatchConnectivity is used by the optional iOS relay;the watch endpoint only depends on WatchKit/Foundation and exposes a message-forwarding hook. It neither imports HealthKit nor starts a workout. A macOS build excludes these conditional source bodies and does not validate them.

```swift
import HealthCodecWatchKitFeedback

// Retain on the watch. These callbacks must reflect your real app's state.
let feedback = WatchKitFeedbackSession(
    isCollectingHeartRate: { acquisition.isCollectingHeartRate },
    backgroundWorkoutHapticsAllowed: { workout.hasActiveAuthorizedBackgroundWorkout }
)
```

For an app that does not collect heart rate, explicitly supply `{ false }`. Apple documents that haptics pause HealthKit heart-rate collection until feedback finishes. The default host policy blocks cues during declared collection. Only an intentional native `allowHeartRateInterruption:true` override permits that interaction;the browser cannot enable it. Background permission must reflect the actual running workout and required Workout processing/Audio modes. The endpoint rechecks app state and host policy for each cue. No source-level capability flag establishes physical output.

Use the endpoint directly from native watch code:

```swift
// Deadlines are Unix milliseconds;native direct calls use the same clock.
let opened = feedback.request(method: "open", request: [:])
if let value = opened["value"] as? [String: Any], let session = value["session"] as? String {
    let deadline = Int64((Date().timeIntervalSince1970 * 1000).rounded(.down)) + 1000
    let receipt = feedback.request(method: "play", request: ["session": session, "type": "success", "expiresAtMs": deadline])
}
```

For remote requests, your existing watch `WCSessionDelegate` forwards the channel without surrendering delegate ownership:

```swift
func session(_ session: WCSession, didReceiveMessage message: [String: Any],
             replyHandler: @escaping ([String: Any]) -> Void) {
    if feedback.receive(message, replyHandler: replyHandler) { return }
    // Route the app's other channels and always answer messages that expect a reply.
}
```

`receive` is callable from the WatchConnectivity delegate thread and bounds main-actor credits to eight. Retain the endpoint through queued messages. Call `feedback.invalidate()` on teardown or lifecycle loss that revokes the allowed app/workout context. It releases the session and never plays a stop cue. Its last close receipt remains idempotent. Native `request` itself is synchronous on the main actor;there is no cue timer or replay scheduler.

In the iPhone app, configure and activate the app-owned `WCSession` through its existing delegate, then wait for successful activation and reachability. The package does not replace or activate it:

```swift
import HealthCodecWatchKitFeedbackRelay

let relay = WebKitWatchKitFeedback(
    webView: webView,
    session: configuredSession,
    allowedOrigins: [.init(scheme: "app", host: "localhost")]
)
webView.navigationDelegate = relay
```

Retain `relay`. If a navigation delegate already exists, forward provisional navigation start, finish and content-process termination. With multiple Apple attachments, forward to each rather than replacing one with another. Connect JavaScript after navigation finishes. Call `relay.setActive(false)`/`setActive(true)` for native app activity and `detach()` on teardown. Only exact allowed main-frame origins can call the named `healthCodecWatchKitFeedback` message handler. Late opens from a lost page generation receive best-effort close. Direct native phone hosts can use `WatchKitFeedbackRelay.request` without WebKit.

Requests use the same `{method,request}` native envelope, tagged with channel `health-codec-watchkit-feedback` for the app's WatchConnectivity router. No sensor-data format is introduced. Method and key-count bounds are checked at both entry points. There is no offline delivery queue. Pairing changes are fenced using native `watchDirectoryURL` identity,which is not sent to JavaScript. An iPhone immediate message does not launch an unreachable watch app. Release the native watch endpoint through its own lifecycle if remote cleanup is unreachable;neither delayed packets nor watch wake-up workarounds are scheduled.

Expiry checks compare sender and watch Unix clocks and cannot promise hard real-time cancellation. Default client wait is5000ms;native rejects a past deadline or one more than60000ms ahead. Watch pacing defaults100ms and may be configured0–60000ms on the native host. Accepted output is the void-returning WatchKit call,not a measurement. Native state/clock fields,errors and named cues are documented in the [core guide](../health-codec/docs/haptics/APPLE-WATCHKIT.md).

Use actual watchOS and iOS/Mac host Xcode build targets to validate the respective products. Browser protocol fixtures and macOS conditional builds do not compile WatchKit or prove WatchConnectivity behavior. All native builds,real pairing,workout modes/settings/clock skew/heart-rate interaction/output/latency checks remain priority1,last.
