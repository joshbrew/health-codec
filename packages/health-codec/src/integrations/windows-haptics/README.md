# Windows Input Haptics

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/WINDOWS-HAPTICS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected WinRT/WebView2 native host sources**

Published SDK source/demo compilation and synthetic frame/ownership checks. Actual WinRT/runtime/device output acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Build the Windows host with health-codec-windows-haptics or supply a compatible host.

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Device status and controls · `windowsInputHapticsDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/WINDOWS-HAPTICS.md) for the accepted values.

`options` uses `WindowsInputHapticsOptions { bridge }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  windowsInputHapticsDevice,
} from 'health-codec/local/windows-input-haptics';

const sensor = windowsInputHapticsDevice(options);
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

| While connected | `windowsInputHapticsDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('play', input)`, `device.command('stop')`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `stop`, `snapshot`, `close` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `session`, `state`, `nativeTimeMs` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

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

Selected InputHapticsManager source baseline is complete (2/2 stages):typed browser/Node client,common workflow,native owner and [stock WebView2 transport/demo](../../../docs/haptics/WINDOWS-WEBVIEW.md). No SDK or native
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

The direct equivalent is connectWindowsInputHaptics({bridge}),with play,stop,
snapshot,profile and close. Concrete host tools remain under .api.bridge.host;
the original native open response remains .api.opened. Private method/thread
gates cannot be expanded by changing that raw object. Native backend and compiler
source live in the separate health-codec-windows-haptics package.

## Routing and setup

This API routes to the input device that most recently delivered input to the
manager's native thread. It does not select a persistent mouse,pen or touchpad
by ID. GetForCurrentThread and output must use the actual app/input thread.
IsHapticDevicePresent is a system-wide query,not proof that the current input
device supports a requested waveform. A missing optional query is null.
Recent input and native focus/routing still decide whether Windows accepts a
cue. [Microsoft guidance](https://learn.microsoft.com/en-us/windows/apps/develop/input/haptics),
[manager reference](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager?view=winrt-28000).

The current guide names SDK28000.1721 and28000.1839 for the newer waveforms;
reference metadata describes UniversalApiContract19. The implementation checks
actual type,method arity and property presence at runtime rather than inferring
availability from an OS build string. The local source check used installed
SDK10.0.28000.0 metadata. That compile check does not establish runtime support.

Keep transport and heavy parsing on workers where appropriate,then post only
the bounded SDK operation to the input thread. A background SDK manager would
change routing. Native full-SDK access includes current controller properties,
TryGetForThread and temporary override tokens through WithManager on the owned
input thread. The app must clear temporary overrides in finally and preserve
the SDK's short input lifetime. No serialized native callback or invented
controller-token format is exposed.
[Override contract](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager.setoverridehapticscontroller?view=winrt-28000).

## Native requests and responses

| Common play kind | Native method | Parameters |
|---|---|---|
| waveform,without intensity | TrySendHapticWaveform | UInt16 waveform and fallback |
| waveform,with intensity | TrySendHapticWaveform | Same IDs plus finite intensity0..1 |
| duration | TrySendHapticWaveformForDuration | IDs,intensity,positive playDurationTicks |
| play-count | TrySendHapticWaveformForPlayCount | IDs,intensity,positive Int32 playCount,nonnegative replayPauseIntervalTicks |

Waveform IDs cover the full UInt16 range,including vendor values. Zero explicitly
selects the SDK default;waveform0 requires fallback0. Omitting intensity chooses
the genuine two-argument overload;explicit0 stays zero. The runtime profile
lists available values of all19 known waveform properties without hardcoded
numeric guesses. A property being present does not prove hardware support.
[Waveforms](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.knownsimplehapticscontrollerwaveforms?view=winrt-28000).

Duration/pause fields use native100ns TimeSpan ticks. Safe integers are numbers;
unsafe positive values use canonical decimal strings through9223372036854775807.
No millisecond rounding or JS repeat scheduler is introduced. Raw controller
feedback durations retain signed64-bit ticks,including negative native values.
The SDK applies duration only to continuous waveforms and repetition only to
discrete waveforms;the wrapper does not guess a vendor waveform's category.
[Duration](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager.trysendhapticwaveformforduration?view=winrt-28000),
[play count](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager.trysendhapticwaveformforplaycount?view=winrt-28000).

Play and stop preserve the SDK boolean. False play can indicate no recent input,
unsupported device/waveforms or parameters. It is valid response data.
Snapshots retain native thread ID,current HapticDeviceType Int32 (including
future values),genuine null controller,controller feature flags,ordered feedback
records and native Unix-ms observations. No physical onset or completion is
inferred. Native errors retain domain,HRESULT,class name and description.

## Ownership and cleanup

One common client owns a concrete bridge. Its native counterpart owns one input
thread across session instances. Ordinary work has15 slots plus reserved close
and coalesced lifecycle cleanup. Native dispatch yields after16 operations to
allow real input/UI processing;idle sessions have no poll or replay timer.
Requests and policy inputs are copied independently. Receiver Unix-ms expiry,
generation and native app opt-in are rechecked immediately before SDK entry.
Neither the lifecycle lock nor lease lock is held during an SDK call.

Stop's false result is ambiguous:it can mean no previous output,an earlier stop,
or failure. If the owner has potentially active output and cannot confirm a
stop,close retains the native thread lease. A successful stop clears that
possibility;close then avoids a redundant SDK stop. Setup or false-only playback
needs no invented cancellation probe.
[Stop semantics](https://learn.microsoft.com/en-us/uwp/api/windows.devices.haptics.inputhapticsmanager.trystopfeedback?view=winrt-28000).

The shared close result reports failed/deadline conservatively;the exact failed
native receipt remains .api.lastNativeClose. A quarantined JS bridge stays
reserved. Native recovery can retry exact-session cleanup;only after confirmed
native release may the host expose a fresh explicitly bound transport scope.
Do not bypass quarantine with a new object while old native work remains.
Stale close never releases a newer session. Lifecycle loss revokes queued
output and requests owned cleanup;it cannot forcibly preempt an entered SDK call.

## Evidence and remaining work

The [source/native guide](../../../../health-codec-windows-haptics/README.md) covers
dispatch setup,policy,full SDK callbacks and compile-only toolchain checks.
The [audit](../../../evidence/audits/windows-input-audit.json) retains the original30-check client checkpoint;the final source adds20 transport checks and now executes103 portable native owner/parser/frame checks with injected views/backends,
strict common/native consumer hints,browser-worker fixtures,offline core-only
installation and SDK signature/source compilation.

The classic compiler emitted its .NET facade unification warning;runtime
compatibility and application packaging are not validated. No runtime activation,
hardware output,driver/model acceptance or performance measurement is claimed.
Those remain priority1,last. This stage covers InputHapticsManager. Direct
SimpleHapticsController acquisition,GameInput/XInput/force-feedback controllers
are separate APIs and are not inferred as implemented by this route.

The [app/frame transport and final source review](../../../docs/haptics/WINDOWS-WEBVIEW.md) are complete. Next:Meta/OpenXR and parent haptics review.
