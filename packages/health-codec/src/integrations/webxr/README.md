# WebXR input haptics

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/WEBXR.md) · [API reference and types](#api-reference-and-types)

**Check which feedback effects an XR controller offers.** Start an XR session in the browser and pass the selected input source and its actuator.

**External resources** · [WebXR gamepads](https://github.com/immersive-web/webxr-gamepads-module/blob/f620e6c7b335ed9da2bf18735b0ff1b763752cf7/index.bs)

<details>
<summary>Supported formats and testing limits</summary>

Borrowed XR input source and reported actuator/effect

Typed receipts and owned capability-driven workflow. Exact headset/browser actuator availability and output acceptance pending.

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

### Profile or device status · Device status and controls · `webXrHapticsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/WEBXR.md).

| Pass in | Where it comes from |
| --- | --- |
| `kind` | Choose the format or device type the driver should use. `WebXrHapticsKind`. |
| `input` | The data or connection your app gives the driver. Include `session`, `inputSource`, `targetUserId`, `connectionId`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ kind, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { webXrHapticsDevice } from 'health-codec/local/webxr';

export async function runSensor({ kind, input }) {
  const sensor = webXrHapticsDevice(kind, input);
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

**What you should see** · The console shows the reading under `profile`. Look for `sessionVisibility`, `input`, `gamepad`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `sessionVisibility`, `input`, `gamepad`, `actuator` |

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

[API reference and types for `webXrHapticsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) owns this independently selected native route. [../../../WEBXR.md](../../../docs/haptics/WEBXR.md) covers borrowed session/input identity,explicit pulse/effect APIs,expected I/O,capability/runtime limits and cleanup. [source.json](source.json) pins contracts;[NOTICE](NOTICE) records attribution. No browser/headset/driver acceptance is inferred from source or fixture coverage.

<!-- generated driver guide -->

## WebXR input haptics

<img src="../../../assets/icons/webxr.svg" width="24" height="24" alt="WebXR"> Priority10/browser-mobile haptics: **second selected route implemented**. This optional Window adapter borrows an already authorized XR session and one exact input-source object. It controls only a native actuator API actually exposed by that browser/runtime. It does not create an XR session,choose a controller by handedness or end the host session.

```ts
import { createHealthApi } from 'health-codec/api';
import { webXrHapticsDevice } from 'health-codec/local/webxr';

// Your app creates/authorizes session and explicitly chooses an active inputSource.
// Use pulse mode only if inputSource.gamepad.hapticActuators[0].pulse exists.
const feedback = createHealthApi({
  left: webXrHapticsDevice('pulse', {
    session,
    inputSource,
    actuatorIndex: 0,
    targetUserId: 'participant',
    connectionId: 'xr-feedback',
  }),
}).device('left');
await feedback.start({}); // Borrows objects and installs lifecycle listeners;no output.
const profile = await feedback.getProfile();
const r = await feedback.command('play', { value: 0.1, duration: 100 });
if (r.status === 'ok') console.log(r.data.kind, r.data.raw); // pulse,boolean
await feedback.command('stop'); // Native pulse(0,0) request,not fabricated completion.
await feedback.disconnect(); // Stops owned output/listeners;never calls session.end().
```

Choose `effect` instead when the selected input source exposes `gamepad.vibrationActuator.playEffect/reset` and its reported effect list:

```ts
const feedback = createHealthApi({
  right: webXrHapticsDevice('effect', {
    session,
    inputSource,
    targetUserId,
    connectionId,
  }),
}).device('right');
await feedback.start({});
const r = await feedback.command('play', {
  effect: 'trigger-rumble',
  parameters: { duration: 50, leftTrigger: 0.1, rightTrigger: 0 },
});
// Result is the native effect enum,not a pulse boolean.
await feedback.disconnect();
```

The mode is fixed by registration. There is no pulse/effect substitution, first-actuator selection, automatic navigator fallback or copied controller index. Setup requests cannot retarget the borrowed objects. Missing access/capabilities return native-permission guidance; the app obtains the actual session/controller before registration. `discoverWebXrInputs(session)` explicitly returns the current original source objects in session order, without a chooser or polling loop.

## Coverage and compatibility boundary

| Contract | Implemented behavior and limit |
| --- | --- |
| WebXR Gamepads module | Exact active `session.inputSources` object and its associated Gamepad. Native empty ID, index-1, profiles, handedness, mapping, buttons/axes and non-UTC timestamp remain unchanged. An XR label is not authenticated hardware identity. |
| Pulse extension | Explicit `hapticActuators[actuatorIndex].pulse(value,duration)`. Finite dimensionless value0..1 and finite nonnegative milliseconds, including fractional durations, are forwarded without rounding. Boolean results remain boolean. |
| Effect API | Explicit `vibrationActuator.playEffect/reset`. Only reported dual/trigger effects; native parameters/omission and complete/preempted/Chromium invalid-parameter/not-supported results use the same canonical request contract as ordinary Gamepad output. |
| Pinned Chromium XR source | `XRInputSource::GetVibrationActuatorForGamepad` returns null. This is an explicit unsupported-runtime boundary, not a promise that Chromium XR controllers can vibrate through this API. The adapter returns setup guidance when no actuator is exposed. |
| Mozilla pulse source | Public IDL/native implementation defines a vibration pulse API. This establishes the callable contract, not universal WebXR availability or browser/headset support. |
| Other browser/headset forks | Supported only when the selected runtime actually exposes one of the reviewed callable contracts. No Quest, Vision Pro, SteamVR, OpenXR driver or headset/firmware acceptance is inferred from a profile string or mocked test. |

The WebXR Gamepads module does not itself establish a universal haptic API. [Pinned sources](source.json) distinguish XR source/session behavior, Gamepad effect shapes and earlier browser pulse behavior. There is no SDK, driver, polyfill or private endpoint bundled or fetched to bypass a missing native API. Physical browser/headset/controller acceptance remains priority 1, last. [Web Vibration](../../../docs/haptics/WEB-VIBRATION.md) is independently implemented; mobile/native platform haptics and Meta/OpenXR rendering remain queued.

## Native results and original APIs

Pulse true/false is an opaque native receipt with its implementation's meaning. It is **not converted to complete/preempted**, and a fulfilled pulse promise does not clear the conservative owned-active flag:the requested duration may still be running. Explicit stop sends pulse(0, 0); its boolean remains in both the operation receipt and cleanup report. A true zero-intensity request receipt is not independent proof of physical stop. A false result is retained; the adapter does not hide it behind a success label or automatically try another actuator.

Effect requests preserve their own enum results. The common command's `status:'ok'` means it returned a native receipt; its result may still be `not-supported` or `invalid-parameter`. Unknown result shapes reject with `native` and close ownership. Direct native errors retain their cause; the common coordinator uses its sanitized failure vocabulary.

`getProfile().raw` is the original selected XRInputSource, not a serialized replacement. `.api.connection()` exposes the owner with original `.api.session`, `.api.inputSource`, `.api.gamepad` and `.api.actuator`. Generic session/input-source types preserve the host's complete native methods and additional fields in editor hints, including reference-space, rendering and input APIs where declared by the host. The minimal structural types avoid forcing a WebXR typings/SDK dependency. Applications may provide their own full WebXR types.

```ts
import { connectWebXrHaptics } from 'health-codec/local/webxr';

const owner = connectWebXrHaptics('pulse', options);
const nativeSession = owner.api.session; // Same borrowed object and concrete host type.
const receipt = await owner.play({ value: 0.2, duration: 75.5 });
const cleanup = await owner.close();
```

Direct calls through original native objects bypass owned limits, operation tracking and common command authorization. The host owns those calls and can attach its own native event callbacks. Pose/reference-space/frame clocks stay on the native API; no fabricated gaze, pose or physiological measurement getter is added.

## Session lifetime and resources

Import/registration performs no enumeration, output, global Window lookup or listener installation. Connect verifies visible XR state, exact active-source membership, connected Gamepad and explicit actuator presence. Commands/profile reads recheck source membership, Gamepad object and actuator object; they never follow a replacement with the same handedness/profile. Source-removal events fence reuse even when native labels or objects are reused by another source.

Session `end`, `inputsourceschange`, XR `visibilitychange`, Window `pagehide` and lifecycle abort close the owner. Hidden and visible-blurred XR sessions close rather than silently resuming output later. Document visibility is deliberately independent:an immersive session can remain visible while its HTML page is hidden. The adapter does not reuse ordinary navigator visibility/index ownership for XR. An already-ended session has no portable public `ended` flag to query; the app must supply a current authorized session/source and observe its own session lifecycle.

The shared private actuator owner and effect-request validator are used by both Gamepad and XR entries. One canonical lease pool prevents both library routes from driving the same native actuator concurrently. Different explicit actuators can be used independently. This local lease does not exclude unrelated applications or direct native escapes.

Defaults:5000 ms requested duration+delay, 1000 ms promise grace/reset-close budget, four outstanding plays. Maximums are 60000 ms, 10000 ms and 64. No queue, polling, auto-replay, reconnect, animation-frame loop or required worker is added. Timers exist only around pending calls. Native dispatch reserves credit before invoking the host method; even synchronous reentrant play consumes the limit. A reset promise is published before native reset invocation, so concurrent/reentrant stops share the same bounded work.

Abort/deadline fences pending delivery and requests the selected API's stop. Close publishes one idempotent promise before cleanup/native reentry, removes listeners and reports `{forced,pendingRequests,reset}` with the native enum/boolean or failed/deadline/not-needed. Reacquisition requires settled native work and acknowledged stop; failed cancellation remains quarantined even after its promise settles. A late valid stop acknowledgement can release ownership without rewriting the original timeout receipt. See [the shared cleanup review](../../../docs/haptics/HAPTICS.md). No browser promise or JavaScript deadline is a hard realtime/physical-output guarantee.

Window-side native objects are not transferred to workers. Application analysis can run in optional workers, while explicit actuator dispatch stays with its session. The existing common profile/command/disconnect, authorization and request/response vocabulary is reused. The adapter creates no remote actuator endpoint; parent haptics work retains the final cross-platform/server policy audit.

## Verification

30 XR tests plus 31 affected Gamepad regressions cover both result families, exact membership/actuator selection, anonymous native data, borrowed lifetime, visibility/removal/abort/deadline, reentrant limits, shared leases and common authorization. Actual browser Window and offline core-only installed-package proofs use injected session/actuator fixtures, not a real headset. Strict consumers check mode-specific requests/results and preservation of concrete native session/input-source hints. [Audit](../../../evidence/audits/webxr-audit.json) records selected graph and source hashes.

[Integration ownership](integration.json) · [Gamepad route](../../../docs/haptics/GAMEPAD.md) · [Queue](../../../../../docs/health-codec-priority-queue.md)

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · Device status and controls · Core · webXrHapticsDevice

`health-codec/local/webxr` · [Type declarations](../../../dist/local/webxr.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `webXrHapticsDevice(kind, input)` | The driver to register as `sensor`. |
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
  kind: Parameters<typeof webXrHapticsDevice>[0];
  input: Parameters<typeof webXrHapticsDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ kind, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof webXrHapticsDevice>;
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
