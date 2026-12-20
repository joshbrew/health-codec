# Explicit WebView transport and example

This opt-in transport uses Android's stock `WebMessagePort`,`evaluateJavascript` and exact-origin `postWebMessage` APIs. It requires no AndroidX or Capacitor. The Java host and example Activity compile against SDK37.2 and D8/min26;the example assets type-check and bundle. **The Android WebView,Gradle/AAR/APK build and actual phone/watch output have not been executed/accepted.** Desktop browser/worker channel tests are not Android runtime tests.

```java
AndroidViewFeedbackSession session = new AndroidViewFeedbackSession(webView,
    (view, name, id, flags) -> yourNativePolicy.allows(name, flags));
AndroidViewFeedbackWebView binding = new AndroidViewFeedbackWebView(
    webView, session, Collections.singleton("https://your-app.example"));
// Existing Activity/scene hooks,all on the main thread:
binding.setActive(true);  // onResume
binding.setActive(false); // onPause;invalidates queued work and closes the port
// Forward from your existing WebViewClient;this helper does not replace it:
binding.onPageStarted(webView, url);
binding.onPageFinished(webView, url);
binding.offer(); // after page finish/onResume/window focus,when the JS bootstrap is installed
// On render-process loss or teardown:binding.invalidate()/binding.detach()
```

```js
import { createHealthApi } from 'health-codec/api';
import {
  installAndroidViewFeedbackBootstrap,
  createAndroidViewFeedbackBridge,
  androidViewFeedbackDevice,
} from 'health-codec/local/android-view-feedback';

// Register synchronously before page load completes. Do not block module initialization waiting for a port.
const binding = installAndroidViewFeedbackBootstrap(window, {
  async onHost(host) {
    const view = createHealthApi({
      view: androidViewFeedbackDevice({
        bridge: createAndroidViewFeedbackBridge(host),
      }),
    }).device('view');
    await view.start({}); // setup only;no feedback replay
    // Your user flow can now call view.command('play',{type:'CONFIRM'}).
  },
  onError(error) {
    console.error(error);
  },
});
// binding.close() on app teardown. host.signal also aborts its active device on native closure.
```

Native first arms a fresh token by calling the explicitly installed JavaScript bootstrap in the top frame. JavaScript keeps it in that bootstrap's closure. Native then transfers exactly one port to the configured origin using `postWebMessage`. JavaScript ignores unarmed/incorrect-token window messages;cross-origin iframes cannot call the parent's arm function. No Java object is registered with `addJavascriptInterface`,and no wildcard target is used. The trusted top-frame app controls its scripts and must not delegate this port to untrusted frames;ports are capabilities,not an account authentication system. The native app's cue/flags policy remains mandatory for every request.

Allowed origins are exact HTTP(S) scheme/host/port values,with normalized default ports. Wildcards,user-info,opaque/file/data origins and configured paths/queries/fragments are rejected. Native checks the current allowed origin,token,lifecycle generation and channel for every request/reply. Same-document SPA URL changes preserve the channel;real navigation must forward `onPageStarted`,including same-URL reloads. Missing these host callbacks is not a supported integration. Backgrounding,render loss,detach,malformed traffic and handoff failure invalidate the native session and channel. An old setup reply is closed with its exact returned session token;it never invalidates a newer owner.

The handoff waits at most10s for JavaScript to send `ready`;there is no idle polling or reconnect loop. Persistent bootstrap accepts a fresh **explicit native** offer after resume,and never replays an old play request. Native `offer()` returnsfalse when inactive,unready,unfocused,already offering or already attached. Forward window-focus gain if an early offer returnsfalse. The one-shot `waitForAndroidViewFeedbackHost(window,{signal,timeoutMs})` is available when your application wants to manage each attachment itself. It seals its arm slot after the first host;it does not continually reconnect.

For an already supplied port,use `createAndroidViewFeedbackPortHost(port,token)`. This also works in Node/browser workers that have a caller-authorized port. Its concrete `.port` type and extensions remain visible under `.api.bridge.host.port`. UI SDK work stays on Android's main thread;message processing may use the caller's worker. The per-port host exposes `signal`,`closed` and `close()`. Disconnect the device to receive its native release receipt before closing the transport when possible. Transport close sends best-effort detach and rejects local pending work;it does not claim Android acknowledgment or physical cue cancellation.

The one wire format is JSON text. Work frames contain `{channel,token,id,method,request}` and replies contain `{channel,token,id,reply}` with the existing native `{ok,value}`/`{ok:false,error}` envelope. Controls are `{channel,token,type:'ready'|'closed'|'detach'}`. The binding token is ephemeral;never reuse it across document/channel lifetimes. Request IDs increase without reuse up to2147483647. Both endpoints retain at most16 calls,with15 work slots and one reserved close slot. JSON is limited to8192UTF16 code units,512 values and8 nesting levels,with duplicate-key,unsafe-integer,nonfinite and invalid-surrogate rejection. Unexpected transferred ports are closed and rejected. Replay IDs,unknown response IDs,wrong tokens,unknown methods,malformed data and message errors close the channel. Device deadlines keep actual in-flight work reserved until reply/closure,while receiver cue expiry prevents stale dispatch. No second RPC format or protocol alias is supplied.

The offline asset example is in `example/app` and `example/web`. Its native opt-in switch authorizes only flags0;the page shows Android's original boolean,including declined/no-op feedback. Its app WebView intercepts only two packaged HTTPS assets and returns404 for other resources. The example app declares INTERNET and VIBRATE because it also includes the separate actuator demo. UI feedback itself needs no VIBRATE permission;the library manifest adds none. Java minSdk26 does not guarantee a particular WebView version:the JavaScript bundle requires an ES2022-capable WebView.

To prepare assets from this repository,build health-codec then run:

```text
node packages/health-codec/scripts/build.mjs
node packages/health-codec-android-haptics/scripts/build-demo.mjs
```

Add the library folder and `example/app` as `:health-codec-android-haptics` and an app module in an existing Android Gradle project's settings. The host supplies its Android plugin and SDK;this package downloads neither. Set `HEALTH_CODEC_DEMO_ASSETS` to the absolute generated `.temp/android-haptics-webview-demo/assets` directory when building the app. The example Gradle fragment uses that directory directly. Then build/install using that project's own Gradle/device tooling. This workflow has been source/SDK/DEX/asset checked here,not Gradle-built or run on a device.

Primary contracts:[main-frame exact-origin handoff](https://developer.android.com/reference/android/webkit/WebView#postWebMessage(android.webkit.WebMessage,%20android.net.Uri)),[message-port ownership/callbacks](https://developer.android.com/reference/android/webkit/WebMessagePort). Native runtime/origin/lifecycle/settings/output acceptance remains priority1,last.

Current optional source requires compile SDK37.2;runtime gates remain26 direct,31 manager,36 envelope/frequency and37.2 timeline/preset. See [ENVELOPES.md](ENVELOPES.md).

Current source baseline:Android6/6 complete. [Shared actuator transport,worker/lifecycle limits and source demo](ACTUATOR-WEBVIEW.md). Injected transports remain supported;runtime/device acceptance stays priority1,last.
