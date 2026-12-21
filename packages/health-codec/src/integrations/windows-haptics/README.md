# Windows Input Haptics

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/WINDOWS-HAPTICS.md) · [API reference and types](#api-reference-and-types)

**Check available Windows feedback devices and effects.** Run the native Windows host and connect your app through its WebView2 bridge.

**External resources** · [Microsoft API reference](https://learn.microsoft.com/en-us/windows/apps/develop/input/haptics)

<details>
<summary>Supported formats and testing limits</summary>

Selected WinRT/WebView2 native host sources

Published SDK source/demo compilation and synthetic frame/ownership checks. Actual WinRT/runtime/device output acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Check the device before sending feedback](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Build the Windows host with health-codec-windows-haptics or supply a compatible host.

### Profile or device status · Device status and controls · `windowsInputHapticsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/WINDOWS-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `bridge`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  windowsInputHapticsDevice,
} from 'health-codec/local/windows-input-haptics';

export async function runSensor({ options }) {
  const sensor = windowsInputHapticsDevice(options);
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

**What you should see** · The console shows the reading under `profile`. Look for `session`, `state`, `nativeTimeMs`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `session`, `state`, `nativeTimeMs` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('play', input)`, `device.command('stop')`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `stop`, `snapshot`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `windowsInputHapticsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Guide](../../../docs/haptics/WINDOWS-HAPTICS.md). The owned integration.json points to the
native protocol and optional C# source. No backend is imported by core.

The local/windows-input-haptics entry supplies typed common/direct handles and
an envelope bridge. Native InputSession uses the app's real input dispatcher;
WinRtInputBackend exposes full native manager access under trusted ownership.
Exact TimeSpan ticks,native booleans/nulls/future enum values and raw error
identity are preserved. Thread-scoped routing is not a selected device identity.

Both selected source stages are complete:manager/owner and stock WebView2 transport/demo/final review. See [frame guide](../../../docs/haptics/WINDOWS-WEBVIEW.md).
SDK source compilation does not establish runtime or physical acceptance.

<!-- generated driver guide -->

## Windows input haptics

![Windows](../../../assets/icons/windows-haptics.svg)

Selected InputHapticsManager source baseline is complete (2/2 stages):typed browser/Node client, common workflow, native owner and [stock WebView2 transport/demo](../../../docs/haptics/WINDOWS-WEBVIEW.md). No SDK or native
backend is installed by the JavaScript entry. Windows SDK/runtime and physical
device acceptance are separate.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  windowsInputHapticsDevice,
  createWindowsInputHapticsBridge,
} from 'health-codec/local/windows-input-haptics';

// Your app-owned transport forwards to the native InputSession.Request.
const bridge = createWindowsInputHapticsBridge(nativeHost);
const input = createHealthApi({
  input: windowsInputHapticsDevice({ bridge }),
}).device('input');
await input.start({}); // passive setup;does not send a cue
await input.command('play', {
  kind: 'waveform',
  waveform: 0,
  waveformFallback: 0,
});
await input.command('stop', {});
await input.disconnect();
~~~

The direct equivalent is connectWindowsInputHaptics({bridge}), with play, stop,
snapshot, profile and close. Concrete host tools remain under .api.bridge.host;
the original native open response remains .api.opened. Private method/thread
gates cannot be expanded by changing that raw object. Native backend and compiler
source live in the separate health-codec-windows-haptics package.

## Routing and setup

This API routes to the input device that most recently delivered input to the
manager's native thread. It does not select a persistent mouse, pen or touchpad
by ID. GetForCurrentThread and output must use the actual app/input thread.
IsHapticDevicePresent is a system-wide query, not proof that the current input
device supports a requested waveform. A missing optional query is null.
Recent input and native focus/routing still decide whether Windows accepts a
cue. [Microsoft guidance](https://learn.microsoft.com/en-us/windows/apps/develop/input/haptics),
[manager reference](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager?view=winrt-28000).

The current guide names SDK28000.1721 and 28000.1839 for the newer waveforms;
reference metadata describes UniversalApiContract19. The implementation checks
actual type, method arity and property presence at runtime rather than inferring
availability from an OS build string. The local source check used installed
SDK10.0.28000.0 metadata. That compile check does not establish runtime support.

Keep transport and heavy parsing on workers where appropriate, then post only
the bounded SDK operation to the input thread. A background SDK manager would
change routing. Native full-SDK access includes current controller properties,
TryGetForThread and temporary override tokens through WithManager on the owned
input thread. The app must clear temporary overrides in finally and preserve
the SDK's short input lifetime. No serialized native callback or invented
controller-token format is exposed.
[Override contract](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager.setoverridehapticscontroller?view=winrt-28000).

## Native requests and responses

| Common play kind | Native method | Parameters |
| --- | --- | --- |
| waveform, without intensity | TrySendHapticWaveform | UInt16 waveform and fallback |
| waveform, with intensity | TrySendHapticWaveform | Same IDs plus finite intensity0..1 |
| duration | TrySendHapticWaveformForDuration | IDs, intensity, positive playDurationTicks |
| play-count | TrySendHapticWaveformForPlayCount | IDs, intensity, positive Int32 playCount, nonnegative replayPauseIntervalTicks |

Waveform IDs cover the full UInt16 range, including vendor values. Zero explicitly
selects the SDK default; waveform0 requires fallback0. Omitting intensity chooses
the genuine two-argument overload; explicit0 stays zero. The runtime profile
lists available values of all 19 known waveform properties without hardcoded
numeric guesses. A property being present does not prove hardware support.
[Waveforms](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.knownsimplehapticscontrollerwaveforms?view=winrt-28000).

Duration/pause fields use native 100ns TimeSpan ticks. Safe integers are numbers;
unsafe positive values use canonical decimal strings through9223372036854775807.
No millisecond rounding or JS repeat scheduler is introduced. Raw controller
feedback durations retain signed 64-bit ticks, including negative native values.
The SDK applies duration only to continuous waveforms and repetition only to
discrete waveforms; the wrapper does not guess a vendor waveform's category.
[Duration](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager.trysendhapticwaveformforduration?view=winrt-28000),
[play count](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager.trysendhapticwaveformforplaycount?view=winrt-28000).

Play and stop preserve the SDK boolean. False play can indicate no recent input,
unsupported device/waveforms or parameters. It is valid response data.
Snapshots retain native thread ID, current HapticDeviceType Int32 (including
future values), genuine null controller, controller feature flags, ordered feedback
records and native Unix-ms observations. No physical onset or completion is
inferred. Native errors retain domain, HRESULT, class name and description.

## Ownership and cleanup

One common client owns a concrete bridge. Its native counterpart owns one input
thread across session instances. Ordinary work has 15 slots plus reserved close
and coalesced lifecycle cleanup. Native dispatch yields after 16 operations to
allow real input/UI processing; idle sessions have no poll or replay timer.
Requests and policy inputs are copied independently. Receiver Unix-ms expiry,
generation and native app opt-in are rechecked immediately before SDK entry.
Neither the lifecycle lock nor lease lock is held during an SDK call.

Stop's false result is ambiguous:it can mean no previous output, an earlier stop,
or failure. If the owner has potentially active output and cannot confirm a
stop, close retains the native thread lease. A successful stop clears that
possibility; close then avoids a redundant SDK stop. Setup or false-only playback
needs no invented cancellation probe.
[Stop semantics](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager.trystopfeedback?view=winrt-28000).

The shared close result reports failed/deadline conservatively; the exact failed
native receipt remains .api.lastNativeClose. A quarantined JS bridge stays
reserved. Native recovery can retry exact-session cleanup; only after confirmed
native release may the host expose a fresh explicitly bound transport scope.
Do not bypass quarantine with a new object while old native work remains.
Stale close never releases a newer session. Lifecycle loss revokes queued
output and requests owned cleanup; it cannot forcibly preempt an entered SDK call.

## Evidence and remaining work

The [source/native guide](../../../../health-codec-windows-haptics/README.md) covers
dispatch setup, policy, full SDK callbacks and compile-only toolchain checks.
The [audit](../../../evidence/audits/windows-input-audit.json) retains the original30-check client checkpoint; the final source adds 20 transport checks and now executes103 portable native owner/parser/frame checks with injected views/backends,
strict common/native consumer hints, browser-worker fixtures, offline core-only
installation and SDK signature/source compilation.

The classic compiler emitted its .NET facade unification warning; runtime
compatibility and application packaging are not validated. No runtime activation,
hardware output, driver/model acceptance or performance measurement is claimed.
Those remain priority 1, last. This stage covers InputHapticsManager. Direct
SimpleHapticsController acquisition, GameInput/XInput/force-feedback controllers
are separate APIs and are not inferred as implemented by this route.

The [app/frame transport and final source review](../../../docs/haptics/WINDOWS-WEBVIEW.md) are complete. Next:Meta/OpenXR and parent haptics review.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · Device status and controls · Core · windowsInputHapticsDevice

`health-codec/local/windows-input-haptics` · [Type declarations](../../../dist/local/windows-input-haptics.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `windowsInputHapticsDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stop')` | Check `status` before using the command’s `data`. |
| `await device.command('snapshot')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `profile`, `play`, `stop`, `snapshot`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof windowsInputHapticsDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof windowsInputHapticsDevice>;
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
