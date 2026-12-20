# Optional AppKit host

Select **`HealthCodecAppKitFeedback`** in the macOS13+ app. This Swift target has no target/package dependencies on the other Apple products. It uses AppKit and an optional WebKit attachment,not Core Haptics,UIKit or WatchConnectivity. Source is implemented;actual Mac SDK compilation and physical Force Touch output remain unverified on the Windows development host.

```swift
import HealthCodecAppKitFeedback

let feedback = WebKitAppKitFeedback(
    webView: webView,
    feedbackView: canvasView, // optional;defaults to webView
    allowedOrigins: [.init(scheme: "app", host: "localhost")],
    authorizeFeedback: { gestureState.hasPendingFeedbackForUserAction }
)
webView.navigationDelegate = feedback
```

Retain `feedback`. Use the actual configured app origin. The host callback must authorize a real interaction context;it is invoked only for cue/native-extension operations,not open/profile/snapshot. It may consume a one-use app permit or reflect an active drag gesture. JavaScript flags cannot override it. Native checks also require an active app and an attached view. Native code may instantiate `AppKitFeedbackSession(view:authorizeFeedback:)` directly without WebKit.

If the app already owns the navigation delegate,forward provisional navigation start,finish and content-process termination. With multiple Apple attachments,forward to each rather than replacing one with another. Connect JavaScript after navigation finishes. Call `setActive(false)`/`setActive(true)` for native activity and `detach()` on teardown. The weak view reference and optional alignment filter are released through native lifecycle invalidation. Removing the attachment removes only its named `healthCodecAppKitFeedback` handler.

For high-frequency alignment handling,keep the native objects in the event loop:

```swift
try feedback.native.withAlignmentFilter { filter in
    filter.update(with: event)
    if let token = filter.alignmentFeedbackTokenForMovement(
        in: canvasView, previousPoint: previous, alignedPoint: aligned, defaultPoint: proposed
    ) {
        filter.performFeedback([token], performanceTime: .drawCompleted)
    }
}
```

The original SDK event,gesture,point and token interfaces remain available through this synchronous closure. The wrapper does not turn them into asynchronous JSON coordinates. `withPerformer` similarly exposes the original current performer. Do not retain owned filter objects or issue feedback from unauthorized/background contexts after the session closes. Native close releases the session/filter reference but cannot cancel a cue already handed to the system.

The native SDK can suppress output depending on input device,preferences and touch. The source neither probes by playing feedback nor reports hardware support from the existence of `defaultPerformer`. The JSON-facing API preserves the three pattern and timing choices;there is no duration/intensity/stop/completion fiction. Full inputs,outputs,errors and common device usage are in the [core AppKit guide](../health-codec/docs/haptics/APPLE-APPKIT.md).

On a Mac with Xcode selected,`swift test --package-path packages/health-codec-apple-haptics` compiles the package's macOS source and runs its existing hardware-independent Core Haptics tests. It does not establish AppKit physical behavior. Native AppKit compilation and real UI/touch/filter/preferences/latency/output acceptance remain priority1,last.
