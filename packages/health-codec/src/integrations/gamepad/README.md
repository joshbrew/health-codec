# Browser Gamepad haptics

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/GAMEPAD.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Explicit browser Gamepad dual/trigger rumble**

Window/injected-actuator and native receipt checks. Availability and physical output depend on reported device capabilities.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Device status and controls · `gamepadHapticsDevice`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/haptics/GAMEPAD.md) for the accepted values.

`input` uses `GamepadHapticsOptions { index, targetUserId, connectionId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { gamepadHapticsDevice } from 'health-codec/local/gamepad';

const sensor = gamepadHapticsDevice(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `gamepadHapticsDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('play', input)`, `device.command('stop')` |
| `device.api` | `connection`, `discover` |
| `device.api.connection()` | `profile`, `play`, `stop`, `close`, `stats` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `device`, `actuator`, `limits` |

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

[integration.json](integration.json) owns this optional browser-native route. [../../../GAMEPAD.md](../../../docs/haptics/GAMEPAD.md) documents setup,effect/result shapes,limits,raw native access and cleanup. [source.json](source.json) pins contracts;[NOTICE](NOTICE) records attribution. Native acquisition is Window-scoped,not a worker or WebXR session. No SDK/backend or physical acceptance is implied by folder presence.

<!-- generated driver guide -->

## Browser gamepad haptics

<img src="../../../assets/icons/gamepad.svg" width="24" height="24" alt="Gamepad"> Priority10/browser-mobile haptics: **ordinary Gamepad route implemented**. [WebXR](../../../docs/haptics/WEBXR.md) is independently implemented;[Web Vibration](../../../docs/haptics/WEB-VIBRATION.md) is independently implemented;[Capacitor Haptics](../../../docs/haptics/CAPACITOR-HAPTICS.md) is independently implemented;Apple,Android/Wear,Windows and Meta/OpenXR remain pending. This is an explicitly selected browser output device,not a physiological sensor or universal haptic renderer.

```ts
import { createHealthApi } from 'health-codec/api';
import {
  gamepadHapticsDevice,
  discoverGamepads,
} from 'health-codec/local/gamepad';

// Run in a visible Window after the user interacts with a controller.
const pads = discoverGamepads(); // Original sparse array;null slots are preserved.
const selected = pads[0]; // Let your application/user choose the actual slot.
if (!selected)
  throw new Error('Interact with and select a controller first');
const feedback = createHealthApi({
  feedback: gamepadHapticsDevice({
    index: selected.index,
    expectedId: selected.id,
    targetUserId: 'participant',
    connectionId: 'feedback-session',
  }),
}).device('feedback');

await feedback.start({}); // Selects only;no vibration.
const profile = await feedback.getProfile();
// Explicit application action;apply your host authorization/consent policy.
const result = await feedback.command('play', {
  effect: 'dual-rumble',
  parameters: { duration: 100, strongMagnitude: 0.2, weakMagnitude: 0 },
});
if (result.status === 'ok')
  console.log(result.data.result, result.data.raw);
await feedback.command('stop'); // Explicit native reset.
await feedback.disconnect();
```

`getProfile()` exposes reported capabilities and configured limits. Check `actuator.supportedEffects` before choosing an effect. The example's slot0 is an application selection,not library fallback to the first controller. The selected exact browser index and optional exact ID are fixed by registration;setup and commands cannot retarget them. Browser IDs are labels,not authenticated device/participant identity. The host's user and connection labels remain separate.

## Native contracts and type hints

`dual-rumble` accepts duration,startDelay,strongMagnitude and weakMagnitude. `trigger-rumble` additionally accepts leftTrigger/rightTrigger. Durations are integer milliseconds;all magnitudes are finite0..1 dimensionless requests. Low/high frequency and trigger requests remain distinct;the adapter does not invent force,frequency,medical dose or waveform samples. Trigger-only fields are rejected for dual-rumble rather than silently ignored. Zero values and omitted parameters remain distinct in the owned request receipt;the browser applies its own native defaults.

Native `effects` is authoritative for owned playback. Unknown reported strings remain in metadata. Missing `effects`,an old `type` label or presence of a method alone does not fabricate support. No dual/trigger substitution or pulse fallback occurs. This selected route therefore needs a browser exposing its effect list. Older/type-only or pulse-only actuators remain available as original native objects where present,but are not claimed as owned supported effects.

The W3C result strings are `complete` and `preempted`;Chromium's pinned implementation also declares `invalid-parameter` and `not-supported`. All four are typed and retained verbatim at `result` and `raw`. A fulfilled common command (`status:'ok'`) means a native receipt was returned:inspect its result,which may be `not-supported`. None establishes measured physical output. Unknown future result strings reject with `native` and close ownership;native rejections retain their original cause on the direct `GamepadHapticsError`. The common coordinator returns its sanitized failure vocabulary.

```ts
import { connectGamepadHaptics } from 'health-codec/local/gamepad';

const owner = connectGamepadHaptics(options);
const profile = owner.profile();
const receipt = await owner.play({
  effect: 'trigger-rumble',
  parameters: {
    duration: 50,
    leftTrigger: 0.1,
    rightTrigger: 0,
    strongMagnitude: 0,
    weakMagnitude: 0,
  },
});
await owner.stop();
const cleanup = await owner.close();
```

The canonical native tree is `.api.connection()` on the common handle. Direct owners expose original `.api.gamepad`,`.api.actuator` and `.api.navigator`. Buttons,axes,mapping and browser timestamp keep their native shapes;the timestamp is not UTC. `getProfile().raw` is the original selected Gamepad,which may be browser-owned/mutable and is not a JSON wire representation. Direct actuator calls bypass owned limits,authorization and operation tracking;the application owns them. No aliases,synthetic sensor getters or polling stream are introduced.

## Setup and environment

Import and factory creation perform no global browser lookup,enumeration,listener registration,download or output. Discovery is an explicit function. `start({})` selects one existing connected actuator,then owns disconnect,pagehide,visibility and lifecycle-abort listeners without starting an effect. Unsupported/unexposed access returns native-permission guidance. A visible secure Window,allowed gamepad Permissions Policy and controller interaction are deployment requirements;browser/OS/controller support varies. Setup does not request another protocol,grant a permission or install a driver.

The Gamepad API is Window-scoped. Native handles are not transferable to a Worker;keep calls in that Window and put application analysis in separately chosen workers. No artificial high-frequency polling or HTTP control loop is added. For embedding/testing,`environment` explicitly supplies navigator,event-target and document interfaces. It is trusted host infrastructure,not data to accept from a remote request. Omit it for the browser defaults. An already aborted lifecycle signal acquires nothing.

WebXR controllers belong to XR sessions/input sources and are deliberately excluded from ordinary navigator selection (`xr-standard` rejects). This route does not create or end XR sessions. Platform/mobile haptics have their own effect and completion semantics;they are not silently routed through this adapter.

## Ownership,stop and resources

Each ordinary browser slot and selected actuator has one library owner. Setup fixes the original ID/index;each profile/play demand rechecks connection and original actuator identity. A changed ID/actuator or disconnect closes the owner instead of following a replacement. A disconnect event also fences a reconnect that reuses the same index/label. This is local consistency,not physical attestation or exclusion of unrelated pages/native applications.

Defaults are a5000ms effect budget (duration plus startDelay),1000ms completion grace/reset-close budget and four outstanding native play promises. The host can explicitly choose up to60000ms,10000ms grace and64 pending effects. Browsers may clamp more tightly. No application effect queue or automatic replay exists. Overlapping explicit plays retain native preemption results;late settlement of an older call cannot clear a newer effect's ownership. A running reset blocks new plays;concurrent stops share one reset with bounded waiter credits.

Timers exist only around outstanding operations. Abort or deadline closes owned acquisition,requests reset when an owned effect may remain active and fences late delivery. Visibility loss,pagehide and physical disconnect also close it;the browser may have already stopped output and may reject reset while hidden. Idle close sends no reset when this owner issued no potentially active effect.

`close()` is idempotent and publishes its promise before native reset can reenter. It removes owned listeners,cancels waiting calls and bounds reset settlement. Its `{forced,pendingRequests,reset}` receipt distinguishes complete,preempted,unsupported/failure/deadline and no reset needed. A complete reset receipt is browser evidence,not measurement. Unsettled native promises keep the slot/actuator reserved until they settle;this prevents a closed session's outstanding work overlapping a new library owner. A host promise that never settles can keep that reservation. Native application/browser output cannot be forcibly canceled by JavaScript,so a forced close is not labeled physical stop. `stats()` reports pending native work/waiters and conservative owned activity;it is not a physical-output sensor.

The common handle's `command('play',...)` and `command('stop')` use the existing coordinator authorization,lifecycle,deadlines and request/response vocabulary. Applications decide who can actuate;device observation or incoming EEG/HRV does not authorize feedback. No remote server exposure or arbitrary native-object serialization is enabled by this browser entry. Failed reset retains the actuator/slot lease even after its promise settles;only acknowledged cleanup and settled work permit reuse. A late valid acknowledgement can release the lease without rewriting the original close receipt. See the completed [cross-platform workflow/server review](../../../docs/haptics/HAPTICS.md).

## Packaging and evidence

One optional core import,one owned integration folder,no runtime/optional dependency. Its private actuator ownership and effect-request validator are shared with [WebXR](../../../docs/haptics/WEBXR.md);one lease pool prevents cross-route ownership. The selected graph has three modules (entry,canonical API helpers,private owner),without the XR driver. No plugin,Node,Python,SDK,cloud,device decoder or unrelated device backend is pulled. [Source manifest](source.json) pins the W3C contract and Chromium IDL;[audit](../../../evidence/audits/gamepad-audit.json) records measured graph,focused tests,actual Window proof and offline installed declarations. The browser proof injects its actuator and performs real Window discovery without physical output. Real controller/browser/OS/visibility/latency behavior remains priority1,last.

[Integration ownership](integration.json) · [Queue](../../../../../docs/health-codec-priority-queue.md)
