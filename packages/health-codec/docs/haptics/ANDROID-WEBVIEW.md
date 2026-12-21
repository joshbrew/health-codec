# Android WebView bootstrap

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The optional frame transport now accompanies `health-codec/local/android-view-feedback`. It uses stock Android ports and a top-frame exact-origin handoff; AndroidX, Capacitor and an all-frame JavaScript interface are not required.

```js
import { createHealthApi } from 'health-codec/api';
import {
  installAndroidViewFeedbackBootstrap,
  createAndroidViewFeedbackBridge,
  androidViewFeedbackDevice,
} from 'health-codec/local/android-view-feedback';

const binding = installAndroidViewFeedbackBootstrap(window, {
  async onHost(host) {
    const view = createHealthApi({
      view: androidViewFeedbackDevice({
        bridge: createAndroidViewFeedbackBridge(host),
      }),
    }).device('view');
    await view.start({});
    // Call view.command('play',{type:'CONFIRM'}) from your authorized app flow.
  },
  onError(error) {
    console.error(error);
  },
});
```

Install this synchronously before module/page initialization completes. Native explicitly offers each new channel after page finish/resume/window focus. The library never replays an old play command. Device ownership follows `host.signal`, so native channel closure aborts an idle or in-flight device. Call `binding.close()` on app teardown. For one attachment, use `waitForAndroidViewFeedbackHost`; for a caller-authorized port, use `createAndroidViewFeedbackPortHost`. Concrete port extensions stay visible under `.api.bridge.host.port`.

The native app creates `AndroidViewFeedbackWebView` with its real view/session, exact HTTP(S) origin allowlist and mandatory cue policy. It forwards navigation, lifecycle and render-process loss rather than replacing its existing delegates. Native first arms a fresh token in the top frame, then transfers one port to that origin. The trusted app must keep the port private; it is a capability rather than an account login. Same-document SPA routing can preserve the channel; real navigation, including same-URL reloads, must invalidate it.

One JSON envelope carries the existing native method/request/reply contract with a binding token and monotonic request ID. Controls are ready/closed/detach. Both endpoints enforce8192UTF16 units, 512 values, depth 8 and at most 16 pending calls, including a reserved close slot. Duplicate keys, unsafe integers, invalid surrogates, replay IDs, wrong tokens and unexpected transfers fail closed. Handoff has a finite10s native budget; idle transport has no polling or retry timer. Transport close is conservative about unconfirmed native release and never claims physical cancellation.

The [native setup and example guide](../../../health-codec-android-haptics/WEBVIEW.md) includes Activity/WebView wiring, Gradle-module integration and asset commands. The example uses a native opt-in switch and two local app assets. Java/library/demo source compiles against SDK37.2 and D8/min 26, and assets type-check/bundle. Desktop Window/iframe and browser-worker message-channel tests pass; JVM tests cover the real native JSON/origin preflight. **Android WebView execution, Gradle/AAR/APK builds and actual device output remain unverified**, as priority 1, last. Java minSdk26 does not guarantee an ES2022-capable WebView.

[Direct/manager actuator and envelope/timeline source](ANDROID-ENVELOPES.md) is implemented separately; this stock View channel remains UI-specific. Actuator channel integration is the next Android final-review task. [Transport evidence](../../evidence/audits/android-view-transport-audit.json) · [Owned contract](../../src/integrations/android-haptics/transport-source.json).

Current native source requires compile SDK37.2. The existing entries also expose [envelope/frequency and timeline/preset APIs](ANDROID-ENVELOPES.md); runtime gates remain explicit.

Current source baseline:Android 6/6 complete. [Shared actuator transport, worker/lifecycle limits and source demo](ANDROID-FINAL.md). Injected transports remain supported; runtime/device acceptance stays priority 1, last.
