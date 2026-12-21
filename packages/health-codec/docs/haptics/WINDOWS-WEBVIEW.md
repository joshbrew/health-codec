# Windows app/frame transport and source closure

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

![Windows](../../assets/icons/windows-haptics.svg)

Windows' two selected source stages are complete. The optional WebView2 binding
connects the typed InputHapticsManager/common API to a trusted top-level document.
It preserves the input-thread SDK requirement and shares one neutral JavaScript
port engine with Android. There is no parallel payload format, automatic backend
download, global native object interface or playback replay.
Actual WebView2/WinRT/app deployment and device acceptance remain priority 1, last.

~~~js
import {
  installWindowsInputHapticsBootstrap,
  createWindowsInputHapticsBridge,
  windowsInputHapticsDevice,
} from 'health-codec/local/windows-input-haptics';
import { createHealthApi } from 'health-codec/api';

installWindowsInputHapticsBootstrap(window, {
  async onHost(host) {
    const input = createHealthApi({
      input: windowsInputHapticsDevice({
        bridge: createWindowsInputHapticsBridge(host),
      }),
    }).device('input');
    await input.start({}); // passive;does not send a cue
    // Connect app input callbacks to input.command('play',cue).
  },
  onError(error) {
    console.error(error);
  },
});
~~~

For one-shot setup, use waitForWindowsInputHapticsHost(window). For a caller-owned
MessagePort, use createWindowsInputHapticsPortHost(port, nativeToken), including in
a worker. Only bootstrap needs a Window. Concrete WebView extensions remain at
.api.bridge.host.webview; ports retain their type at .api.bridge.host.port.
The original client/bridge and injected transports remain independent.

## Native host

~~~cs
// Construct on the actual input/UI thread after WebView2 initialization.
var session = new InputSession(new WinRtInputBackend(), appInputDispatcher,
    cue => NativeAppPolicyAllows(cue), ReportNativeError);
var binding = new InputWebViewBinding(coreWebView2, session,
    appInputDispatcher, () => NativeWindowIsInteractive(),
    new[] {"https://your-trusted-app.example"}, ReportNativeError);
binding.SetActive(true);
// After bootstrap installation and successful navigation:
await binding.OfferAsync();
~~~

The adapter subscribes to top-level WebMessageReceived, navigation and process
loss events. It does not subscribe to frame/worker message events or replace app
navigation policies. Forward focus/suspension with SetActive, and app-specific
hiding/replacement with Invalidate. Detach unsubscribes and releases the binding
registration; an old detached binding cannot revoke a replacement. The app owns
the SDK view and native session.

Native code arms a fresh GUID in the top frame through ExecuteScriptAsync, then
offers the channel through PostWebMessageAsString. Only a validated native GUID
is interpolated into that fixed script. Configured HTTP(S) origins are exact;
no wildcard, user-info, path/query configuration or file/data origin is accepted.
Source origin, document generation and token are checked. Same-document routing
can change the URL; new-document navigation revokes the old generation.
Retired tokens cannot enter or revoke a replacement channel.

Callbacks can be async; failure closes that host and reports the error. Native
closure aborts the idle client. A fresh connection needs an explicit native
offer. Pagehide, abort and close remove listeners/arm slots. The 10s handshake
timer only runs during a handoff; there is no polling, retry or replay loop.

## Wire,threading and shutdown

The channel is health-codec.windows-input-haptics. Frames carry channel, token, id,
method, request; responses carry channel, token, id, reply. Positive request IDs are
monotonic through2147483647. Ready/closed/detach are controls.
Budgets:1Mi UTF-16 units, 131072 JSON values including keys, depth 16, 15 ordinary
requests and reserved close. Close frames are at most 1024 units. Duplicate keys,
bad Unicode, unsafe integers, rounded lexical fractions, replayed IDs and additional
native objects reject. TimeSpan ticks retain canonical decimal strings.

Small header admission stays on UI. A bounded worker per binding parses input
and serializes replies, retaining at most 16 jobs and yielding after 16. It has no
idle thread loop. Transport scopes are checked before admission and output.
The existing native owner keeps its separate15 ordinary/one close/one lifecycle
budget. SDK calls and native delivery use the real input dispatcher; moving the
SDK manager to a generic worker would change routing.

Close stays small and eager, so exact-session revocation does not wait behind a
large decoder. Lifecycle cancellation, late exact cleanup and ambiguous-stop
quarantine remain canonical. Transport closure does not acknowledge cancellation.
An SDK call already entered cannot be forcibly preempted.

TryStopFeedback addresses the manager's most recent output device. Serial calls
do not create an all-device cancellation API. End a continuous interaction
before switching input devices or native overrides. Release acknowledges this
SDK contract, not silence across every device previously used.

Before destroying the native dispatcher, await session.CloseAsync() on its live
UI loop. It uses reserved cleanup and returns the actual release result.
False release keeps the owner/window available for explicit recovery. After
confirmed release, detach and drain before session disposal. Never synchronously
Wait or read Result on the input thread.

## Demo and evidence

The [native package](../../../health-codec-windows-haptics/README.md) includes a
WinForms/WebView2 demo, web assets and explicit build tools:

~~~powershell
$env:HEALTH_CODEC_WEBVIEW2_DIR = 'C:\path\to\extracted\Microsoft.Web.WebView2'
node packages/health-codec-windows-haptics/scripts/build-demo.mjs --native
# Optional manual acceptance later:
# & .temp/windows-haptics-demo/native/windows-input-demo.exe .temp/windows-haptics-demo/assets
~~~

Without --native, only typed assets are built. Native development output copies
the selected SDK's Core/WinForms/loader files into workspace .temp; neither
archive ships them. No script installs a WebView runtime or downloads a backend.
This pass used official SDK1.0.4314.35 in development only.
The demo starts native consent off, shows original receipts, uses explicit play/
stop actions, resets consent on deactivation and awaits native shutdown.
Actual WebView input-thread/recency behavior requires runtime acceptance.

[windows-frame-audit.json](../../evidence/audits/windows-frame-audit.json) records focused core/native
checks, real MessageChannels, desktop Window/iframe fixtures, offline core-only
installation and SDK source/demo compilation. Fixture WebView peers and injected
native backends are labeled; they are not hardware/runtime evidence.
The compiler's framework facade warning remains recorded. The native app was
not launched and runtime compatibility remains unverified.

Next:Meta/OpenXR, then parent ownership/resource/server review.

References:[top-level messages](https://learn.microsoft.com/en-us/dotnet/api/microsoft.web.webview2.core.corewebview2.webmessagereceived),
[native string delivery](https://learn.microsoft.com/en-us/dotnet/api/microsoft.web.webview2.core.corewebview2.postwebmessageasstring),
[WebView2 SDK](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4314.35).

The fixed DTO encoder and strict parser use base C# APIs, without reflection or a Framework-only JSON serializer. Native continuation delivery uses the explicit input dispatcher rather than relying on an ambient synchronization context. Host-specific modern .NET/WinRT projections still require runtime acceptance.
