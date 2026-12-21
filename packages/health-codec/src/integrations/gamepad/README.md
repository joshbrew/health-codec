# Browser Gamepad haptics

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/GAMEPAD.md) · [API reference and types](#api-reference-and-types)

**Check whether a controller can rumble.** Connect a gamepad and press a button so the browser can see it. Choose an effect the controller reports.

**External resources** · [Gamepad specification](https://github.com/w3c/gamepad/blob/81ad0752c4dd06011722b158314eef68cbc2460d/index.html)

<details>
<summary>Supported formats and testing limits</summary>

Explicit browser Gamepad dual/trigger rumble

Window/injected-actuator and native receipt checks. Availability and physical output depend on reported device capabilities.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Check the device before sending feedback](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Profile or device status · Device status and controls · `gamepadHapticsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/GAMEPAD.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `index`, `targetUserId`, `connectionId`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { gamepadHapticsDevice } from 'health-codec/local/gamepad';

export async function runSensor({ input }) {
  const sensor = gamepadHapticsDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `device`, `actuator`, `limits`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `device`, `actuator`, `limits` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('play', input)`, `device.command('stop')` |
| `device.api` | `connection`, `discover` |
| `device.api.connection()` | `profile`, `play`, `stop`, `close`, `stats` |

</details>

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `gamepadHapticsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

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
if (!selected) throw new Error('Interact with and select a controller first');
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
if (result.status === 'ok') console.log(result.data.result, result.data.raw);
await feedback.command('stop'); // Explicit native reset.
await feedback.disconnect();
```

`getProfile()` exposes reported capabilities and configured limits. Check `actuator.supportedEffects` before choosing an effect. The example's slot0 is an application selection, not library fallback to the first controller. The selected exact browser index and optional exact ID are fixed by registration; setup and commands cannot retarget them. Browser IDs are labels, not authenticated device/participant identity. The host's user and connection labels remain separate.

## Native contracts and type hints

`dual-rumble` accepts duration, startDelay, strongMagnitude and weakMagnitude. `trigger-rumble` additionally accepts leftTrigger/rightTrigger. Durations are integer milliseconds; all magnitudes are finite0..1 dimensionless requests. Low/high frequency and trigger requests remain distinct; the adapter does not invent force, frequency, medical dose or waveform samples. Trigger-only fields are rejected for dual-rumble rather than silently ignored. Zero values and omitted parameters remain distinct in the owned request receipt; the browser applies its own native defaults.

Native `effects` is authoritative for owned playback. Unknown reported strings remain in metadata. Missing `effects`, an old `type` label or presence of a method alone does not fabricate support. No dual/trigger substitution or pulse fallback occurs. This selected route therefore needs a browser exposing its effect list. Older/type-only or pulse-only actuators remain available as original native objects where present, but are not claimed as owned supported effects.

The W3C result strings are `complete` and `preempted`; Chromium's pinned implementation also declares `invalid-parameter` and `not-supported`. All four are typed and retained verbatim at `result` and `raw`. A fulfilled common command (`status:'ok'`) means a native receipt was returned:inspect its result, which may be `not-supported`. None establishes measured physical output. Unknown future result strings reject with `native` and close ownership; native rejections retain their original cause on the direct `GamepadHapticsError`. The common coordinator returns its sanitized failure vocabulary.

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

The canonical native tree is `.api.connection()` on the common handle. Direct owners expose original `.api.gamepad`, `.api.actuator` and `.api.navigator`. Buttons, axes, mapping and browser timestamp keep their native shapes; the timestamp is not UTC. `getProfile().raw` is the original selected Gamepad, which may be browser-owned/mutable and is not a JSON wire representation. Direct actuator calls bypass owned limits, authorization and operation tracking; the application owns them. No aliases, synthetic sensor getters or polling stream are introduced.

## Setup and environment

Import and factory creation perform no global browser lookup, enumeration, listener registration, download or output. Discovery is an explicit function. `start({})` selects one existing connected actuator, then owns disconnect, pagehide, visibility and lifecycle-abort listeners without starting an effect. Unsupported/unexposed access returns native-permission guidance. A visible secure Window, allowed gamepad Permissions Policy and controller interaction are deployment requirements; browser/OS/controller support varies. Setup does not request another protocol, grant a permission or install a driver.

The Gamepad API is Window-scoped. Native handles are not transferable to a Worker; keep calls in that Window and put application analysis in separately chosen workers. No artificial high-frequency polling or HTTP control loop is added. For embedding/testing, `environment` explicitly supplies navigator, event-target and document interfaces. It is trusted host infrastructure, not data to accept from a remote request. Omit it for the browser defaults. An already aborted lifecycle signal acquires nothing.

WebXR controllers belong to XR sessions/input sources and are deliberately excluded from ordinary navigator selection (`xr-standard` rejects). This route does not create or end XR sessions. Platform/mobile haptics have their own effect and completion semantics; they are not silently routed through this adapter.

## Ownership,stop and resources

Each ordinary browser slot and selected actuator has one library owner. Setup fixes the original ID/index; each profile/play demand rechecks connection and original actuator identity. A changed ID/actuator or disconnect closes the owner instead of following a replacement. A disconnect event also fences a reconnect that reuses the same index/label. This is local consistency, not physical attestation or exclusion of unrelated pages/native applications.

Defaults are a5000 ms effect budget (duration plus startDelay), 1000 ms completion grace/reset-close budget and four outstanding native play promises. The host can explicitly choose up to 60000 ms, 10000 ms grace and 64 pending effects. Browsers may clamp more tightly. No application effect queue or automatic replay exists. Overlapping explicit plays retain native preemption results; late settlement of an older call cannot clear a newer effect's ownership. A running reset blocks new plays; concurrent stops share one reset with bounded waiter credits.

Timers exist only around outstanding operations. Abort or deadline closes owned acquisition, requests reset when an owned effect may remain active and fences late delivery. Visibility loss, pagehide and physical disconnect also close it; the browser may have already stopped output and may reject reset while hidden. Idle close sends no reset when this owner issued no potentially active effect.

`close()` is idempotent and publishes its promise before native reset can reenter. It removes owned listeners, cancels waiting calls and bounds reset settlement. Its `{forced,pendingRequests,reset}` receipt distinguishes complete, preempted, unsupported/failure/deadline and no reset needed. A complete reset receipt is browser evidence, not measurement. Unsettled native promises keep the slot/actuator reserved until they settle; this prevents a closed session's outstanding work overlapping a new library owner. A host promise that never settles can keep that reservation. Native application/browser output cannot be forcibly canceled by JavaScript, so a forced close is not labeled physical stop. `stats()` reports pending native work/waiters and conservative owned activity; it is not a physical-output sensor.

The common handle's `command('play',...)` and `command('stop')` use the existing coordinator authorization, lifecycle, deadlines and request/response vocabulary. Applications decide who can actuate; device observation or incoming EEG/HRV does not authorize feedback. No remote server exposure or arbitrary native-object serialization is enabled by this browser entry. Failed reset retains the actuator/slot lease even after its promise settles; only acknowledged cleanup and settled work permit reuse. A late valid acknowledgement can release the lease without rewriting the original close receipt. See the completed [cross-platform workflow/server review](../../../docs/haptics/HAPTICS.md).

## Packaging and evidence

One optional core import, one owned integration folder, no runtime/optional dependency. Its private actuator ownership and effect-request validator are shared with [WebXR](../../../docs/haptics/WEBXR.md); one lease pool prevents cross-route ownership. The selected graph has three modules (entry, canonical API helpers, private owner), without the XR driver. No plugin, Node, Python, SDK, cloud, device decoder or unrelated device backend is pulled. [Source manifest](source.json) pins the W3C contract and Chromium IDL; [audit](../../../evidence/audits/gamepad-audit.json) records measured graph, focused tests, actual Window proof and offline installed declarations. The browser proof injects its actuator and performs real Window discovery without physical output. Real controller/browser/OS/visibility/latency behavior remains priority 1, last.

[Integration ownership](integration.json) · [Queue](../../../../../docs/health-codec-priority-queue.md)

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · Device status and controls · Core · gamepadHapticsDevice

`health-codec/local/gamepad` · [Type declarations](../../../dist/local/gamepad.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `gamepadHapticsDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stop')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `discover` |
| `device.api.connection()` | Connection members · `profile`, `play`, `stop`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof gamepadHapticsDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof gamepadHapticsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
