# Haptics: common workflows and native access

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal application workflow](#minimal-application-workflow)
- [Ownership and uncertain cleanup](#ownership-and-uncertain-cleanup)
- [Worker/HTTP/socket hosting](#workerhttpsocket-hosting)
- [Review evidence and remaining acceptance](#review-evidence-and-remaining-acceptance)

</details>
<!-- end guide navigation -->

The selected browser/mobile/platform source baseline covers eight routes. Each provides inert registration, explicit setup, a typed profile, source-specific commands, terminal disconnect and native tools on .api. Import only the route you need. Native runtimes, plugins, SDKs, compiled backends and operating-system permissions remain explicit application choices. Physical/live-runtime acceptance is priority 1; this guide describes implemented source contracts.

| Route | Setup and source data | Output and cleanup boundary |
| --- | --- | --- |
| [Gamepad](GAMEPAD.md) | Exact ordinary controller slot/optional ID and current actuator | Dual/trigger effects and native result enums; reset acknowledgement required |
| [WebXR](WEBXR.md) | Existing visible XRSession and exact input/actuator | Explicit pulse or effect path; boolean acceptance differs from effect completion; borrowed session is never ended |
| [Web Vibration](WEB-VIBRATION.md) | Visible Window and its navigator | Native patterns/booleans; zero cancellation, no amplitude or completion callback invented |
| [Capacitor](CAPACITOR-HAPTICS.md) | Explicit plugin or lazy module loader | Six native methods; selectionEnd releases selection state, and does not claim to stop physical vibration |
| [Apple](APPLE-HAPTICS.md) | App-owned native bridge for selected CoreHaptics/UI/Watch/AppKit/GameController scopes | Typed players, curves, audio, native events and discrete cues; engine/resource cleanup acknowledgements remain distinct |
| [Android/Wear](ANDROID-HAPTICS.md) | Explicit View/Vibrator/Manager native owner | Native cues/effects/envelopes and capability queries; View cues have no invented physical stop, actuator routes use native cancellation |
| [Windows](WINDOWS-HAPTICS.md) | Input-thread owner, optionally the source WebView2 transport | Native waveform overloads, ticks/booleans/nulls; failed TryStopFeedback quarantines ownership |
| [Meta/OpenXR](OPENXR-PCM.md) | Valid app-owned enabled-extension action/subaction and bridge | Native signed PCM, raw rate/status/partial counts; bounded demand pump and explicit stop/focus handling |

## Minimal application workflow

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  openXrPcmDevice,
  createOpenXrPcmHost,
} from 'health-codec/local/openxr-pcm';

const feedback = createHealthApi({
  controller: openXrPcmDevice({ host: createOpenXrPcmHost(nativeRpc) }),
}).device('controller');
await feedback.start({});
const profile = await feedback.getProfile();
const receipt = await feedback.command('play', {
  samples: new Float32Array([-0.25, 0, 0.25]),
  sampleRate: 2000,
  append: false,
});
await onFeedback(receipt); // application callback; await it to apply backpressure
await feedback.disconnect();
~~~

Change the selected factory and command payload for another backend. Inputs differ where protocols differ: a login/token, controller selection, native host, typed PCM block or discrete feedback enum is not coerced into another device's contract. Setup does not probe with output. The concrete handle retains native profile/command types and .api extensions. Sensor getters unsupported by an output-only device stay unsupported.

Callbacks remain protocol-specific and optional. CoreHaptics exposes native onEvent/onCallbackError and bridge subscriptions. Direct native hosts/RPCs can expose their own typed extensions on .api; application callbacks can consume command receipts normally. The OpenXR pump is driven by your existing output callback, keeps unsent tails and awaits native acceptance. It does not create a polling loop, hide rate conversion, equate queue acceptance with physical playback, or force a worker per effect.

Window-only APIs stay on their proper Window/session. An acquisition worker can coordinate an explicit app-owned MessagePort/native bridge; it cannot acquire a Gamepad or steal an XRSession from another realm. Native owner-thread requirements remain enforced. CPU/DSP, parsing and transport work can run separately while native commands execute on the owning app thread. See each guide for the actual plugin/SDK/thread prerequisites and source-only native packages.

## Ownership and uncertain cleanup

All eight routes share one canonical per-module-realm lease pool. Different definitions cannot acquire the same actuator/bridge/plugin concurrently. Slot/action/subaction/native-thread registries add protocol-specific identity checks. Imported functions do not acquire a device or start a background task.

Close fences later commands, detaches owned listeners, requests the source's actual cleanup and returns a bounded receipt. Rejected, malformed or timed-out stop is not a successful release. Browser stop acknowledgements arriving after timeout can release a lease once all native work settles; the earlier close receipt remains a historical record and is not rewritten. Failed selectionEnd, unknown native-open ownership, unresolved engine/audio cleanup and still-pending native calls stay quarantined. There is no automatic retry or replay.

An opaque native open rejection may have lost its acknowledgement after acquisition. Without a valid token/cleanup acknowledgement, the bridge remains uncertain. Resolve the actual native scope before explicitly constructing a fresh bridge/service. Do not turn a new JavaScript wrapper into an implicit ownership reset. Closed wrappers cannot operate a newly assigned native action; native owners enforce their own scope too.

~~~js
import { hapticsOwnership } from 'health-codec/local/haptics-lifecycle';

const { unreleasedLeases } = hapticsOwnership();
~~~

The frozen snapshot contains unreleasedLeases and unconfirmedLeases. These are on-demand cleanup counts, not hardware activity measurements or an acknowledgement/reset API. Ordinary active/concurrent setup is distinct from observed uncertainty. The snapshot exposes no native objects, session tokens or user identifiers. It includes unresolved setup and quarantine; passing time or garbage collection cannot prove cleanup. Separate module copies/realms/processes need their own native or server resource authority. There is no global registry of patient data.

Finite one-shot SDK cues whose API exposes no physical stop retain that fact in capabilities/receipts. A settled stateless cue and released selection generator are distinct from proof that the device is silent. AppKit/UIKit/WatchKit/View/Capacitor method acknowledgements are not upgraded to cancellable waveform sessions. Backend policies still apply.

## Worker/HTTP/socket hosting

The existing health-codec-node/server can expose a selected common device through authenticated request/response handles. Provide a trusted createDevices module with a host-selected backend/transport and setup, an explicit command allowlist, and resourceKeys shared by every alias of the same physical/native target. Requests never choose executable modules, SDK paths or arbitrary native methods.

~~~js
// Trusted acquisition-worker module, loaded only by your host application:
import { openXrPcmDevice } from 'health-codec/local/openxr-pcm';
import { exposeHealthDevice } from 'health-codec-node/server';
import { connectAppBridge } from './your-app-bridge.js';

export async function createDevices(context) {
  const host = await connectAppBridge(context); // your authenticated native-owner transport
  return {
    feedback: exposeHealthDevice(
      openXrPcmDevice({ host }),
      {},
      {
        commands: ['play', 'getDeviceSampleRate', 'stop'],
      },
    ),
  };
}
~~~

Host it with createHealthService/createHealthRequestHandler/attachHealthSockets or startHealthDemoWorker; see [SERVER.md](../api/SERVER.md). HTTP carries typed PCM through the existing canonical health wire format. Socket support remains an explicit optional backend. The native SDK still belongs to its actual owner thread/process: registering a bridge in an acquisition worker does not transfer pointers or create a standalone OpenXR app.

Worker cleanup checks ordinary device receipts and the shared haptic lease pool, including failed setup that never returned a common connection. Failed setup/cleanup terminates its session and quarantines configured resources. These quarantines do not expire after an arbitrary timeout. service.stats().quarantinedResources exposes their count; service.close() reports forced:true after unconfirmed cleanup. Explicitly recover the actual device/native owner before replacing a service. This is in-service coordination, not a distributed lock across independent services.

## Review evidence and remaining acceptance

The final review adds focused failed-stop/late-ack/unknown-open/selection/audio cleanup checks and worker tests for failed setup, non-expiring resource quarantine and actual authenticated HTTP with float32 payloads. Existing targeted checks exercise all eight routes. A real browser module-worker runs their common workflows using injected protocol fixtures and a real MessageChannel. Offline installation verifies the same workflows, worker HTTP and strict declarations without optional backends. Each selected bundle is checked for backend isolation.

These proofs do not execute Apple/Android/Windows/OpenXR native runtimes or emit physical feedback. Existing source/SDK-compile evidence keeps its original scope; refreshing a file hash does not claim that SDK or hardware tests were rerun. Actual platform apps, bridge deployment, current firmware, mobile permissions, native ABI, sustained timing and hardware/account acceptance remain priority 1, last.

Wearable/local actuator, force-feedback and mid-air ultrasound hardware remain separate numbered targets; completing these eight platform routes does not claim those devices are implemented.
