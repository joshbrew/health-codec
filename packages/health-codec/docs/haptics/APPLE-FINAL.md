# Apple haptics source review

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

Priority 10:the selected Apple source baseline is complete. This means the JavaScript adapters, types, source contracts, optional Swift products, documentation and package boundaries have been reviewed and the portable checks pass. **Apple SDK builds and actual device acceptance have not run.** They remain priority 1, last. Browser/Node fixtures do not simulate Apple frameworks or prove physical output.

| Route | Select this JavaScript entry | Optional Swift product | Native execution | Close semantics |
| --- | --- | --- | --- | --- |
| Core Haptics | `health-codec/local/apple-haptics` | `HealthCodecAppleHaptics` | Engine/player work on one serial queue | Join one engine stop and resource receipt |
| UIKit | `health-codec/local/apple-uikit` | `HealthCodecUIKitFeedback` | Main actor, active app view | Release generator references; no physical cancellation |
| WatchKit | `health-codec/local/apple-watchkit` | `HealthCodecWatchKitFeedback`; optional `HealthCodecWatchKitFeedbackRelay` | Watch main actor; bounded optional paired-phone relay | Release exact session; named stop remains a cue |
| AppKit | `health-codec/local/apple-appkit` | `HealthCodecAppKitFeedback` | Main actor, host user-action policy | Release session/alignment filter; no physical cancellation |
| GameController | `health-codec/local/apple-gamecontroller` | `HealthCodecGameControllerHaptics` plus its shared Core target | Main-actor inventory; one Core serial queue per locality engine | Stop only the selected controller/locality engine |

Every common factory supports the familiar setup/start, profile, commands and disconnect workflow. Each direct connection retains its concrete host under `.api.bridge` and unedited native setup response under `.api.opened`. Framework-specific capabilities and methods remain explicit:UIKit/WatchKit/AppKit cues are not converted to arbitrary vibration or fictional sensor getters. Native extension seams retain original generators, controller tools, advanced players and synchronous AppKit alignment events. The separate [AHAP file codec](APPLE-HAPTICS.md) imports neither an actuator owner nor a native host.

The source review fixed these shared edge cases:

- Core shutdown accepts additional close callers while a lifecycle stop is pending. One stop supplies the same receipt to bounded request-credit holders. Foreign sessions still fail, and failed stops quarantine that native owner against automatic reopen.
- Controller lifecycle teardown enqueues internal Core invalidation even when external request credits are exhausted; the explicit receipt request joins the same native stop. It cannot be starved by raw bridge calls filling the request slots.
- Core engine options are validated before a one-shot external engine factory is consumed. Native player callbacks receive no engine/player/resources during shutdown.
- Asynchronous Core, GameController and paired-watch setup replies are fenced by native lifecycle generation and the originating document. Same-URL reloads, background/resume and detach cannot adopt an old setup reply. Cleanup targets the exact returned session; it never closes a newer owner as a side effect of an old reply. Watch cleanup remains explicitly best-effort when the counterpart is unreachable.
- Invalid lifecycle or operation signals fail before native work or player allocation. Browser and Node AbortSignals use the same structural validation; no global/window lookup is required.
- Core/GameController callbacks are snapshotted at setup. Async callback rejections reach `onCallbackError`; reporting failures are consumed. Callback invocation follows source order without awaiting user promises, so completion of asynchronous application work may occur in another order.
- Capability type extraction preserves the concrete response when a bridge has custom extension methods. Device profiles retain `scope:'device'` and boolean audio support; controller profiles retain their locality data and unknown audio support. Common factories preserve the same hints and concrete `.api.bridge` extensions.
- A malformed close receipt cannot release the Core lease merely because it contains `stopped:true`. Unconfirmed cleanup stays reserved; no automatic replay, retry queue or forced physical-success claim is added.

The portable cross-route suite adds 22 checks to the 141 existing Apple/AHAP checks. The combined163 checks cover JavaScript ownership, signals, callbacks, raw response fidelity, methods, errors and cleanup; they are not native execution. Strict consumer checks cover all 316 common factory bindings. The same affected cross-route proof runs in an actual browser/module worker and from an offline core-only installed package. Isolated bundles retain only the selected route and its shared owner/codec/common API. The native source archive includes no SDK, downloaded backend or compiled binary. Four XCTest source cases are supplied but have not been compiled or executed on this Windows host.

For each actual deployment, follow its framework guide: [Core/AHAP](APPLE-HAPTICS.md), [UIKit](APPLE-UIKIT.md), [WatchKit](APPLE-WATCHKIT.md), [AppKit](APPLE-APPKIT.md), [GameController](APPLE-GAMECONTROLLER.md). Confirm native platform versions, app/view/lifecycle policy, permissions/pairing when relevant, settings and real output/latency on your hardware. Watch HR/workout policy and non-cancellable cues remain native/app decisions. Controller localities/audio are not inferred from host hardware or product names.

The review evidence is [apple-final-audit.json](../../evidence/audits/apple-final-audit.json); owned source snapshots are [final-source.json](../../src/integrations/apple-haptics/final-source.json). The next platform route is Android/Wear, then Windows and Meta/OpenXR, followed by the parent haptics review.

Primary lifecycle contracts: [Core engine stop completion](https://developer.apple.com/documentation/corehaptics/chhapticengine/stop(completionhandler:)), [provisional navigation callback](https://developer.apple.com/documentation/webkit/wknavigationdelegate/webview(_:didstartprovisionalnavigation:)). The source fixes apply these native lifecycle boundaries; the SDK behavior still needs Apple build and hardware acceptance.
