# OpenXR PCM haptics

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Source contracts](#source-contracts)
- [Rendering without dropping or repeating samples](#rendering-without-dropping-or-repeating-samples)
- [Optional native owner](#optional-native-owner)
- [Validation scope](#validation-scope)

</details>
<!-- end guide navigation -->

Selected source route: XR_FB_haptic_pcm on an explicitly bound app-owned OpenXR action/subaction. JavaScript setup, raw rate/submit/stop receipts, a demand renderer pump, a common device handle, and a separately packaged C++17 owner are implemented. A native application must provide its own OpenXR session, enabled extension, bindings and host transport. This entry does not create an XR application, install a runtime, discover pointers across processes, or add PCM to browser WebXR.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  createOpenXrPcmHost,
  openXrPcmDevice,
} from 'health-codec/local/openxr-pcm';

// Your authenticated native/worker dispatcher implements the five typed request handlers below.
const host = createOpenXrPcmHost(nativeRpc);
const left = createHealthApi({ left: openXrPcmDevice({ host }) }).device(
  'left',
);
await left.start({}); // attaches only; no feedback
const rate = await left.command('getDeviceSampleRate', {});
await left.command('play', {
  samples: pcm,
  sampleRate: 2000,
  append: false,
});
await left.command('stop', {});
await left.disconnect();
~~~

The concrete native dispatcher remains available through left.api.connection().api.host.rpc, including its own extension methods. Direct hosts can instead implement OpenXrPcmHost. Common setup/profile/commands/disconnect stay consistent with other devices; no synthetic sensor readings are created from output data. Device aliases such as left/right are application registry keys, not automatic hardware selection.

## Source contracts

The [Khronos extension](https://github.com/KhronosGroup/OpenXR-Docs/blob/main/specification/sources/chapters/extensions/fb/fb_haptic_pcm.adoc) defines signed float samples in [-1, 1], explicit replace/append and an exact samplesConsumed result written before xrApplyHapticFeedback returns. The pinned headers declare a 4000-sample runtime buffer limit. This adapter also caps each submitted block to 4000. No queue depth, playback-complete time, physical feedback delivery or actual controller identity is inferred from a successful submission.

Native function signatures are checked against [OpenXR SDK 24a1f2b9](https://github.com/KhronosGroup/OpenXR-SDK/tree/24a1f2b92d212501a2b1b8d30ffd53abf55fcfa8). The deprecated upstream struct spelling is not exposed as a second health-codec API. The function pointer typedef in the headers uses its native alias, while the C++ implementation uses XrDevicePcmSampleRateStateFB. No hand-written replacement OpenXR headers are used.

| Operation | Request | Native reply |
| --- | --- | --- |
| open | Empty own-data object | Opaque session token, explicit binding label, extensionEnabled:true, raw numeric state |
| getDeviceSampleRate | session token | Signed xrResult and native float sampleRate; zero is valid |
| submit | token, block, expiresAtMs | Signed xrResult and samplesConsumed, including zero/partial |
| stop | token | Signed xrResult |
| close | token | released, possibleOutput, stopResult (null when unnecessary) |

OpenXrPcmRequests/Replies describe the dispatcher tree and every expected response. The host must validate token/connection ownership and expiry, cap messages/queued work, reserve cleanup admission, reject extra behavior and preserve float32 blocks. Structured clone/binary transports can carry Float32Array directly. JSON-only transports must explicitly reconstruct and validate float32 data; ordinary JSON.stringify on a typed array is not this protocol. Use the application's existing authenticated HTTP/socket/native-view server and dispatch to these methods; no server or network port is started by this module.

Only xrResult === 0 means normal completion in this selected route. Positive values such as XR_SESSION_NOT_FOCUSED are returned unchanged. Zero device sample rate is not replaced with a guessed rate. Native rates may be fractional. Direct blocks can request a different positive finite float32 rate and let OpenXR perform its defined resampling; there is no extra library resampler. Raw native close replies, including a failed stop, remain available on connection.api.lastNativeClose even when the cleanup owner classifies the result as failed.

## Rendering without dropping or repeating samples

~~~js
import { createOpenXrPcmPump } from 'health-codec/local/openxr-pcm';

// renderer is a fresh PCM MetaHapticsRenderer, configured at the queried device rate.
const pump = await createOpenXrPcmPump(left.api.connection(), renderer, {
  bufferSamples: 80,
  rangePolicy: 'reject', // e.g. 40ms at 2kHz; choose for your update cadence
});
// Call from your existing output/update callback, awaiting the prior call:
const receipt = await pump.tick();
// Stop/close the connection to cancel accepted hardware output.
pump.close();
~~~

The pump queries native rate once, requires an exact renderer match and explicit range policy, and begins with append:false. Each later accepted submission uses append:true. It renders into a bounded reusable buffer and advances only by samplesConsumed, retaining an unsent tail across zero and partial writes. EOF returns null; it does not append a fabricated tail. Nonzero native result or an uncertain failed request faults the pump, with no automatic retry/replay. A malformed receipt closes the connection. A rejected range faults before output; clip is an explicit alternative for the Meta renderer's unclipped sum.

There are no timers, background polling, automatic reconnects or sample-per-message workers. The application controls cadence; do not call tick in an unpaced loop. Match block duration to that cadence and handle runtime acceptance without treating it as queue-depth telemetry. Pump and renderer are exclusive to that workflow: do not reset/close/render the renderer separately or submit unrelated blocks on the same connection while the pump is active. Pump close is local; hardware cancellation requires connection stop/close. Direct submit preserves native capabilities when the pump is unsuitable.

## Optional native owner

packages/health-codec-openxr is a separate source-only package with zero runtime dependencies. It contains no SDK, loader, DLL, compiled output, Unity or Unreal dependency. The core package does not depend on it. Its CMake target requires HEALTH_CODEC_OPENXR_INCLUDE_DIR and never downloads anything:

~~~sh
cmake -S packages/health-codec-openxr -B build/openxr -DHEALTH_CODEC_OPENXR_INCLUDE_DIR=/your/OpenXR-SDK/include -DCMAKE_BUILD_TYPE=Release
cmake --build build/openxr --config Release
~~~

The app constructs health_codec_openxr::PcmSession with its existing valid instance/session/action, a NONZERO explicit subaction path, xrGetInstanceProcAddr, an explicit enabled-extension assertion and current XrSessionState. State FOCUSED is numeric 5; the runtime handles actual action binding validity. Null/all-subaction targets are intentionally excluded from the selected owner to avoid ambiguous overlapping leases. This is not a limitation on the app's native OpenXR APIs outside the selected binding.

~~~cpp
health_codec_openxr::PcmSession owner({instance, session, action, leftPath,
    xrGetInstanceProcAddr, pcmExtensionWasEnabled, currentState});
auto rate = owner.get_device_sample_rate();
auto receipt = owner.submit(samples, count, 2000.0f, false, expiresAtUnixMs);
auto closed = owner.close();
~~~

SDK calls and lifecycle events run on the construction thread. Buffer work/parsing/transport can run on workers; dispatch finite chunks onto that owner thread and do not move the session between threads. PcmSession owns no worker, queue or native OpenXR handles. It reserves one session/action/subaction lease before resolving procedures; no SDK call occurs while the global lease lock is held. It rejects reentry, inactive focus, revoked/closed bindings, expired requests, invalid rates/ranges and oversized blocks before native output.

The app maps the five request handlers to that owner: open allocates a unique connection token and returns its binding/state, query forwards get_device_sample_rate, submit forwards submit, stop forwards stop, close synchronously calls revoke and then queues/awaits owner-thread close. Map native snake_case members to the typed wire names exactly; preserve numeric XrResult and counts. Only return released:true after the owner's acknowledgement. Do not report success merely because a callback was enqueued. Revoke is thread-safe and terminal, and must happen when accepting cancel/close BEFORE putting cleanup onto an owner queue, so queued output cannot survive cancellation. Already admitted/in-flight SDK work still needs stop acknowledgement.

Forward session events to state_changed before invalidating handles. Focus loss latches output off and attempts stop. Regaining focus does not replay anything: explicit owner.resume requires focused state and a successful stop. Terminal revoke requires a fresh binding. The host should abort its lifetime signal when the binding is lost; transport failure closes the JS lease. Do not poll xrPollEvent from a second event loop owned by this library.

Failed stop preserves possibleOutput and quarantines the native lease. Keep the owner alive to retry explicit close or call session_destroyed only AFTER the application's actual xrDestroySession completes. Destruction on a wrong thread never issues an SDK call and does not silently release uncertain ownership. A failed destructor cleanup may leave a process-lifetime tombstone; deterministic owner-thread close is required. No native handles are destroyed by the library. Native context on owner.api is for host integration; directly issuing feedback on the leased action bypasses these guarantees and must be coordinated by the app.

The JS owner permits one pending ordinary operation plus cleanup, has finite open/request/close budgets, cleans up late setup and preserves uncertain leases. Defaults are 5000 ms request and 2000 ms close; both configurable to 1..60000. Unix millisecond submission expiry is checked again at native execution and may not be more than 60000 ms ahead of that clock. Map native close stop_called:false to wire stopResult:null; do not represent a skipped stop as an actual SDK call. A fresh transport token is required after actual cleanup; no implicit replay follows reconnect. Separate RPC objects targeting the same native context must still share the native lease authority.

## Validation scope

Focused JS/common/RPC/pump checks, strict concrete host/output hints, real browser module-worker/MessageChannel and isolated installed declarations cover the JS route. Native tests compile the actual owner with pinned real OpenXR headers and call simulated function pointers, including real cross-thread revocation, partial results, positive status, focus transitions, reentry, quarantine and confirmed destruction. They do not load an OpenXR runtime or claim physical output. Non-Windows native builds, app-specific transport glue, actual binding/runtime/headset behavior and sustained timing are acceptance work in priority 1. The selected native-owner/common-host source route can be used by an embedding app now; a standalone XR executable or stock Unity/Unreal/Node bridge is not shipped by this route.
