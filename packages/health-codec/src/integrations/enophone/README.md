# Enophone EEG headphones

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/ENOPHONE.md) · [API reference and types](#api-reference-and-types)

**Read EEG from paired Enophone headphones.** Use BrainFlow on the computer that knows the headphones’ Bluetooth address.

**External resources** · [BrainFlow boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html) · [Board implementation](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/enophone/enophone.cpp)

<details>
<summary>Supported formats and testing limits</summary>

Enophone → BrainFlow native host

Versioned descriptor and actual SDK playback proof. Hardware, runtime and platform acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read brain activity (EEG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Brain activity (EEG) · BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Use this setup for 'enophone'. Set `params.mac_address` to the paired device identifier.

| Pass in | Where it comes from |
| --- | --- |
| `libraryPath` | Full path to the native library on the computer that runs Node. |
| `targetUserId` | The ID your app uses for the person who owns these readings. |
| `deviceId` | The ID of the device or store you selected. |
| `params` | The connection settings for this board, such as its serial port or IP address. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ libraryPath, targetUserId, deviceId, params })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

export async function runSensor({ libraryPath, targetUserId, deviceId, params }) {
  const setup = {
    libraryPath,
    params,
    source: {
      targetUserId,
      deviceId: deviceId,
      connectionId: crypto.randomUUID(),
      transport: 'brainflow',
    },
  };
  const sensor = brainFlowProfileDevice('enophone');
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEeg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check the BoardController path and the model settings. Close any other app using the board.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,
});

try {
  const batch = await recording.getBatch();
  if (batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  }
} finally {
  await recording.stop();
}
~~~

Call `await recording.getBatch()` again before stopping to get the next unread group. After the last group it returns `undefined`. [Set a deadline or read several devices](../../../docs/api/RECORDING.md#wait-for-a-batch).

#### Record numeric samples in batches

Use this for automatic updates. This example runs for up to ten seconds and keeps the latest 4,096 samples per channel in memory. Replace the log with your storage call to keep each group.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  onBatch(batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
  console.log(recording.latest(10));
} finally {
  clearTimeout(timer);
}
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('eeg')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('eeg', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Device commands

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Stop the recorder before closing the board session. A reader finishing can leave acquisition active until disconnect.

[API reference and types for `brainFlowProfileDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) identifies the native protocol route, exact implementation and common factory. [Setup, native I/O and limitations](../../../docs/eeg/ENOPHONE.md) and the [source/metadata inventory](../../../evidence/coverage/extended-medical-coverage.json) document each supported model, version, selector, output and unvalidated live boundary.

Model definitions live in the optional Node package's matching folder. Shared process acquisition, transport, workers and lifecycle stay in the existing coordinator. No vendor binary or earlier decoder runtime is bundled.

<!-- generated driver guide -->

## Enophone EEG

![Representative EEG headphones glyph](../../../assets/icons/enophone.svg)

The `enophone` native model profile supplies a typed `getEeg()` workflow through the optional Node BrainFlow adapter. It uses **paired Bluetooth Classic**, not browser GATT/Web Bluetooth. Physical headphones, radio behavior, Linux/macOS and mobile platforms have not been accepted here. Actual Windows SDK5.23 synthetic playback validates the model, data types, all native rows and cleanup.

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const headphones = createHealthApi({
  headphones: brainFlowProfileDevice('enophone'),
}).device('headphones');
await headphones.setup({
  libraryPath,
  source,
  params: { mac_address: pairedAddress },
});

try {
  const result = await headphones.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
} finally {
  await headphones.disconnect();
}
```

`libraryPath` is the absolute installed BoardController path. `source` contains your authorized routing IDs and `transport: 'brainflow'`; its `deviceId` does not select or authenticate the headphones. Pair them in the OS first. Provide the OS Bluetooth identifier expected by the native library as `params.mac_address`. This profile requires it even when `allowDiscovery: true` is supplied: upstream paired-device discovery varies by platform, so it cannot silently select another headset. A `serial_number` is not a substitute. `ip_port` is the native RFCOMM/Bluetooth port (default 1), **not an IP server**. Host settings remain passed through under `params` and validated by the native adapter. No acquisition happens at import/factory time; setup opens and starts the session.

## Native outputs and interpretation

Board37/preset0 has 7 rows at a nominal 250 Hz: software/device package number0, EEG1–4, host timestamp5 and marker6. Native electrode labels are `A2,A1,C4,C3`. The EEG getter selects those four rows from the loaded descriptor. The original matrix—including counter, native time and marker—is returned unchanged as `raw`; sample arrays are shared with the semantic projection.

The audited driver parses20-byte records, converts big-endian words, performs integer division by 256, then scales using a5V reference, 2^23 denominator, gain100 and 1e6 multiplier. These are **SDK-converted electrical values**, not original signed ADC codes or wire bytes. Health-codec does not claim independent validation of that analog conversion, reverse it, calibrate it, apply filters or replace the native values. Row units stay `unknown` by default; a host can label them only with justified metadata. No impedance, signal-quality, contact, battery, audio or device log getter is inferred.

The timestamp is captured by the native host when it receives the first record byte. It is not a device capture clock or certified synchronized UTC. The native code waits for the remaining18 bytes but assumes they arrive in one read; fragmented delivery can discard/misalign data before resynchronization. This implementation does not repair that upstream parser. Delivered rate, physical sample loss and behavior under fragmented Bluetooth delivery require hardware acceptance. `raw.native.droppedSamples` remains `null`; a nominal 250 Hz descriptor is not evidence of uninterrupted delivery.

The concrete `.api.connection()` is a `BrainFlowSession`: `ready`, `read(0)`, `insertMarker` and `close`. `.api.profile()` provides validated model/rate/channel bindings. `groupBrainFlowProfileBatch` groups the same arrays without copying. Arbitrary device commands/configuration are not exposed; the audited Enophone driver reports configuration unsupported. Markers are software/native-ring events, not asserted hardware triggers.

## Runtime, efficient acquisition and validation

Supply the official SDK5.23+ and its matching `BrainFlowBluetooth` helper/dependencies. The source has Windows, Linux, macOS and Raspberry Pi Bluetooth paths; build options, OS pairing permissions and Linux BlueZ dependencies remain the host's responsibility. This is a Node desktop/gateway route; it does not imply iOS, Android, Capacitor or browser-native Bluetooth Classic support. No SDK binary is shipped, installed at import, or downloaded at runtime. The minimum 5.23 floor records the audited release; stricter host floors are preserved.

The shared child process owns native threads, cleanup deadlines, one pending request, ring/frame limits and the existing binary browser gateway. There is no added per-channel polling, automatic reconnection or sample object allocation in JS. A forced process close is reported separately from confirmed native release; it cannot certify physical radio/device shutdown. [BRIDGES.md](../../../docs/api/BRIDGES.md) explains queue, clock and capacity limits.

See the [source/descriptor inventory](../../../evidence/coverage/extended-medical-coverage.json), [unit and source-policy tests](../../../../health-codec-node/tests/extended-medical-profiles.test.mjs), [actual synthetic SDK playback](../../../../health-codec-node/tests/extended-medical.native.integration.mjs), and [strict consumer examples](../../../../health-codec-node/tests/extended-medical-types.ts). The pinned BrainFlow 5.23 commit is `7994b54b4ee23898456d96446dc7e51ebfa18840`: [Enophone driver](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/enophone/enophone.cpp), [Bluetooth ownership/selection](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/bt_lib_board.cpp), and [official setup](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#enophone). Live physical validation and an independent fragmentation-safe direct decoder remain outstanding.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### enophone · BrainFlow board session · Node · brainFlowProfileDevice

`health-codec-node/profiles` · [Type declarations](../../../../health-codec-node/src/profiles.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainFlowProfileDevice('enophone')` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `BrainFlowProfileSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `await device.command('describe')` | Check `status` before using the command’s `data`. |
| `await device.command('insertMarker', input)` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats`, `profile` |
| `device.api.connection()` | Connection members · `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof brainFlowProfileDevice<'enophone'>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  libraryPath: string;
  targetUserId: string;
  deviceId: string;
  params: NonNullable<Exclude<Settings, { playback: true }>['params']>;
};
~~~

The typed function starts with `export async function runSensor({ libraryPath, targetUserId, deviceId, params }: SensorInputs) {`.

Change `const setup =` to `const setup: Settings =`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof brainFlowProfileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
