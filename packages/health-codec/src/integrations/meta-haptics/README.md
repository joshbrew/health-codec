# Meta haptic assets and rendering

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/META-HAPTICS.md) · [API reference and types](#api-reference-and-types)

**Read a haptic clip and prepare it for a controller.** Supply a supported effect file. Playback needs a compatible OpenXR host and controller.

**External resources** · [Meta Haptics SDK](https://github.com/meta/meta-haptics-sdk/tree/41c9dcbe86faafd993244d63510c856b7345e20a)

<details>
<summary>Supported formats and testing limits</summary>

.haptic/ACF files, worker rendering and supplied OpenXR PCM host

Pinned native-C renderer comparison and synthetic host checks. Actual headset/runtime/output acceptance pending.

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

Supply the OpenXR host and runtime. See health-codec-openxr for the bridge.

### Profile or device status · Device status and controls · `openXrPcmDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/META-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `host`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { openXrPcmDevice } from 'health-codec/local/openxr-pcm';

export async function runSensor({ options }) {
  const sensor = openXrPcmDevice(options);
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

**What you should see** · The console shows the reading under `profile`. Look for `protocol`, `binding`, `state`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `protocol`, `binding`, `state` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('play', input)`, `device.command('getDeviceSampleRate')`, `device.command('stop')` |
| `device.api` | `connection` |
| `device.api.connection()` | `getDeviceSampleRate`, `submit`, `stop`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

#### Device commands

Request `getDeviceSampleRate` through the shared command API.

~~~js
const response = await device.command('getDeviceSampleRate');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `openXrPcmDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) owns the asset/DSP pipeline and selected native OpenXR host route. [../../../META-HAPTICS.md](../../../docs/haptics/META-HAPTICS.md) documents assets and rendering; [../../../OPENXR-PCM.md](../../../docs/haptics/OPENXR-PCM.md) covers the typed common/native host, demand pump, transport and C++ owner. [source.json](source.json) pins the renderer reference; [openxr-source.json](openxr-source.json) pins real header contracts. [NOTICE](NOTICE) includes the MIT renderer attribution. A file renderer is not an acquired device; OpenXR access requires an app-provided valid native context/transport.

<!-- generated driver guide -->

## Meta haptic assets and rendering

<img src="../../../assets/icons/meta-haptics.svg" width="36" height="36" alt="Haptic waveform">

Selected stage 1: bounded .haptic 1.0.0 assets, actuator settings and pull-based browser/worker/Node DSP. The separate [OpenXR native host and common device route](../../../docs/haptics/OPENXR-PCM.md) implements selected stage 2. This renderer remains usable independently of any device handle. No Meta, Unity, Unreal, OpenXR, WASM or native backend is downloaded, imported or installed by this entry.

~~~js
import {
  readMetaHaptic,
  readMetaHapticsAcf,
  createMetaHapticsRenderer,
} from 'health-codec/local/meta-haptics';

const renderer = createMetaHapticsRenderer({
  clip: readMetaHaptic(effectJson),
  acf: readMetaHapticsAcf(actuatorSettings),
  mode: 'pcm',
  sampleRate: 2000,
});
const samples = new Float32Array(256);
const written = renderer.renderInto(samples); // call when your output backend needs a block
// Feed only samples.subarray(0, written) to an explicitly selected compatible backend.
renderer.close();
~~~

The effect and ACF can each be strict JSON text or an own-data JavaScript tree. Read results carry an immutable native tree in file and original JSON text in rawText (null for object input). Envelope times remain seconds; values remain normalized design intent, not acceleration or calibrated force. Metadata extensions are retained. No URLs, files, native modules, accounts or actuators are opened by parsing or rendering.

The upstream ACF examples use JSON5. Parse JSON5 with your chosen reader and pass its tree; this entry does not evaluate text or force another parser dependency. ACF property names match upstream. No device-specific calibration is silently selected. ACF metadata does not select a hardware backend.

## Source behavior and deliberate boundaries

Source pin: [Meta Haptics SDK 41c9dcbe](https://github.com/meta/meta-haptics-sdk/tree/41c9dcbe86faafd993244d63510c856b7345e20a). [Native C oscillators](https://github.com/meta/meta-haptics-sdk/tree/41c9dcbe86faafd993244d63510c856b7345e20a/core/renderer_c) supply the MIT-licensed ramp, phasor, continuous, transient, four-shape crossfade and mix equations. The license is included in src/integrations/meta-haptics/NOTICE. The source audit records exact files and hashes; SDK sources used by the reference proof live only in the development directory.

Two upstream documentation contradictions are resolved explicitly against C implementation:

- continuous.emphasis_ducking is an additional gain: zero mutes continuous during a transient; one leaves it unchanged.
- emphasis.fade_out_percent uses 0..100. One means a one-percent fade; 100 fades to zero. Several prose examples describe 0..1 incorrectly.

The [file specification](https://github.com/meta/meta-haptics-sdk/blob/41c9dcbe86faafd993244d63510c856b7345e20a/resources/haptic-file-spec.md) allows absent or empty frequency in its prose. Both are accepted and retained; absent/empty renders at normalized 0.5. Frequency ending early holds its final value. Amplitude determines duration. Unknown metadata survives; unknown signal/ACF behavior and other file versions reject instead of being ignored.

This implementation uses an integer sample counter, not the C++ convenience renderer's batch-duration division. Rendering 1, 256 or another block size produces the same samples. There is no accumulated nanosecond truncation or per-batch sample rounding. Oscillator state uses float32 arithmetic; mathematical sine implementations can differ by a small tolerance across platforms. This is not a bit-exact claim for every compiler/libm or the upstream C++ batch scheduler.

Both amplitude and frequency envelopes must start at zero for rendering. The reader retains later starts allowed by the file schema, but the renderer reports unsupported. Duplicate/nondecreasing times are retained. Rendering consumes reached points in source order: the last same-time/sub-sample ramp or transient retrigger wins at the sample boundary. No invented transient tail is appended after amplitude duration. Short ramps follow native endpoint-inclusive interpolation; short transients truncate to whole samples. No resampling, filtering, smoothing or automatic repeating occurs.

PCM is signed waveform; amplitude mode omits oscillator shape/frequency modulation but retains gain, transient duration, fade, ducking and addition. The native mix is deliberately UNCLIPPED and can exceed +/-1 (or 1 in amplitude mode). An output backend must explicitly reject/scale/clip as its own contract requires. PCM is not automatically suitable for WebXR pulse, Gamepad dual-rumble or a medical stimulator. No audio playback fallback exists.

## Limits and ownership

Readers reject duplicate JSON keys, getters, hidden/symbol fields, sparse or decorated arrays, inherited/custom object behavior, non-finite values, invalid Unicode and unsafe metadata numbers. Unknown metadata is recursively snapshotted. Limits: 4 Mi UTF16 text units, 1048576 budgeted values/keys/string units, depth 16, 131072 combined points, 3600 seconds. Amplitude needs at least two ordered points spanning positive time, values in 0..1; emphasis cannot be below its base amplitude. Frequency cannot extend past amplitude duration.

ACF gains/ducking are 0..1; fade is 0..100; output frequencies are ordered 0..24000 Hz and transient endpoint durations 0..60000 ms. Rendering accepts integer rates 1..48000 Hz. PCM requires a rate strictly greater than twice the highest configured fundamental, stronger than the C assertion; square/saw/triangle harmonics are not band-limited. Choose rate and backend deliberately. There is no clinical safety or actuator-response claim.

renderInto writes into a caller-owned Float32Array and returns a count. Each call is limited to 65536 samples. Offset/count are checked before state advances; cells outside the written range stay unchanged. The sample loop allocates no objects. Only the effect, settings and constant-sized DSP state remain owned; the output buffer is never retained. Reset restarts local DSP. Close is idempotent and terminal. There are no timers, idle polling, sockets, shared global device leases or native resources in this stage.

Use this entry in an existing dedicated worker when CPU isolation is desired. Transfer distinct filled buffers or use a host-managed bounded pool; do not allocate a worker per effect or send a message per sample. Parsing may allocate bounded snapshots, so load assets outside the real-time callback. A structured-cloned read result must be validated again in the receiving worker; private validation marks are local to its module realm.

## Validation and next stage

Focused tests cover malformed assets, native field preservation, clipping, all oscillator shapes, duplicate timing, block invariance, output bounds, EOF/reset/close and hostile objects. The explicit reference proof compiles the pinned native C sources and compares oscillator output, including percentage fade and multiplicative ducking. A browser module-worker proof checks real worker execution and transfer without a native backend. Strict consumer hints, inert import/bundle and package checks cover the selected entry.

The selected [OpenXR source route](../../../docs/haptics/OPENXR-PCM.md) adds native action ownership, rate/partial-write receipts, stop/focus/lifecycle behavior, a typed app-host/RPC boundary and common device commands. App-specific native context/transport glue remains explicit. Parent haptics resource/server review follows. A JS renderer/reference compile or simulated SDK dispatch is not headset or OpenXR runtime acceptance; physical testing remains priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · Device status and controls · Core · openXrPcmDevice

`health-codec/local/openxr-pcm` · [Type declarations](../../../dist/local/openxr-pcm.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `openXrPcmDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('getDeviceSampleRate')` | Check `status` before using the command’s `data`. |
| `await device.command('stop')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `getDeviceSampleRate`, `submit`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof openXrPcmDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof openXrPcmDevice>;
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
