# Optional Windows input haptics source

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Setup guide](../health-codec/src/integrations/windows-haptics/README.md) · [Windows haptics](https://learn.microsoft.com/en-us/windows/apps/develop/input/haptics)

This independent source package supplies InputSession, the native WinRT backend,
wire DTOs and focused portable owner tests. It has no runtime package
dependencies, bundled SDK, compiled DLL/executable, WebView SDK, automatic server or
tool installer. Core JavaScript imports do not import this package.

Construct the backend/session on your app's actual input/UI thread after the
window and dispatcher exist:

~~~cs
var backend = new WinRtInputBackend();
var session = new InputSession(backend, appInputDispatcher,
    cue => NativeAppPolicyAllows(cue), error => ReportNativeError(error));
session.SetActive(true); // host activation;setup still sends no feedback
session.Request("open", new InputRequest(), reply => ReplyToTrustedCaller(reply));
~~~

The app implements IInputDispatcher.CheckAccess and TryPost(Action). TryPost must
enqueue asynchronously on that same input-owning thread and return false if the
thread is shutting down. For WinUI, adapt DispatcherQueue.HasThreadAccess and
TryEnqueue; for WinForms, adapt a live Control.InvokeRequired/BeginInvoke.
Do not use a thread pool or newly created background manager for UI input
routing. Request admission can occur from a transport worker; SDK calls stay on
the input thread.

The host forwards focus/suspension/navigation/transport revocation through
SetActive(false) or Invalidate. Invalidate retains the current native opt-in but
revokes the request generation; SetActive(false) also revokes opt-in. Reactivation
does not replay output. The [stock app/frame binding](../health-codec/docs/haptics/WINDOWS-WEBVIEW.md) now supplies exact-origin, top-level token/ready wiring and bounded worker decoding.
No all-frame bridge or arbitrary request callback is installed.

InputSession. Request accepts open/play/stop/snapshot/close and their canonical
typed DTOs. See the [JavaScript/data contract](../health-codec/docs/haptics/WINDOWS-HAPTICS.md).
Replies are native envelopes. Callback exceptions are isolated and reported to
the required lifecycle error handler. One input-thread lease spans all session
instances. Queue credits are 15 ordinary, one close and one lifecycle task;
dispatch yields after 16 operations. There is no background polling.

Policy gets an independent request copy on the input thread. Generation/active
state and receiver expiry are checked after policy immediately before SDK entry.
Source scalars are copied before queueing. Current thread identity and retained
close receipts cannot be redirected by mutating exposed DTOs. No SDK call holds
the admission/lifecycle or static lease lock.

Native false booleans remain false. Failed/ambiguous stop retains potentially
active ownership; do not destroy a quarantined session and report cancellation.
Close can be retried on the native exact session. Dispose requires confirmed
release and drained dispatch. After verified native recovery, the app may bind a
fresh transport scope. A JS owner whose close failed remains quarantined.
Entered SDK calls cannot be forcibly preempted.

For full native SDK access, use backend.WithManager(session, sessionId, callback,
mayProduceOutput, reply). The callback receives the real typed InputHapticsManager
on the same owner thread. It may use properties, TryGetForThread and temporary
controller overrides; clear any override in finally. It must not retain native
targets or independently interfere with owner stop/close. The output flag is a
trusted native assertion, not an option accepted from JSON.

## Local source checks

Run node scripts/check-sdk.mjs from a checkout. It uses your existing Windows
SDK WinMD, classic C# compiler and .NET facade references. Environment overrides:
HEALTH_CODEC_WINDOWS_SDK, HEALTH_CODEC_WINDOWS_SDK_VERSION,
HEALTH_CODEC_WINDOWS_FACADES and HEALTH_CODEC_WINDOWS_CSC.
No SDK is downloaded. Generated DLLs/executables stay in workspace .temp.

The development check compiled all source and explicit SDK signatures against
installed10.0.28000.0 metadata. The classic compiler emitted CS1701 for the
System. Runtime facade version unification. This is a source/signature proof,
not verified runtime deployment. Use your host's supported WinRT/.NET projection
and app build configuration; runtime and packaging acceptance remain pending.

Portable tests separately compile the real owner/contracts/number codec with an
injected dispatcher and backend. They execute40 owner/lease/number checks, 45 strict wire/origin vectors and 18 actual bounded-worker frame checks without loading WinRT or simulating physical
output. SDK signature checks are compile-only. Actual WinRT activation, app
focus/routing, WebView, driver/model/OEM, physical output/latency and deployment
acceptance remain priority 1, last.

Build web assets with node scripts/build-demo.mjs. Add --native and HEALTH_CODEC_WEBVIEW2_DIR to compile/copy a local runnable development demo; this downloads nothing and never launches it. Await session.CloseAsync on the live UI loop before destroying the dispatcher. See the linked frame guide for scope, limits, SDK acquisition, teardown and runtime acceptance details.
