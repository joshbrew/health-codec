# Synchroni EEG / ECG models

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/SYNCHRONI.md) · [API reference and types](#api-reference-and-types)

**Read electrical signals from a supported Synchroni board.** Match the BrainFlow profile and Bluetooth identifier to your exact board.

**External resources** · [BrainFlow boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html) · [Board implementation](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/synchroni/synchroni_board.cpp)

<details>
<summary>Supported formats and testing limits</summary>

Trio/Octo/OB5000Max/Neo/Uno/OB3000 → BrainFlow

Actual SDK playback and separate native queues checked. Physical synchronization, firmware and runtime acceptance pending.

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

Use this setup for 'synchroni-trio'. Set `params.mac_address` to the paired device identifier.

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
  const sensor = brainFlowProfileDevice('synchroni-trio');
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

To try heart electrical signal (ecg), change `device.getEeg()` to `device.getEcg()` in the task. Look under `result.data.ecg`.

**No data?** Check the BoardController path and the model settings. Close any other app using the board.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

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

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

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

[integration.json](integration.json) identifies the native protocol route, exact implementation and common factory. [Setup, native I/O and limitations](../../../docs/eeg/SYNCHRONI.md) and the [source/metadata inventory](../../../evidence/coverage/extended-medical-coverage.json) document each supported model, version, selector, output and unvalidated live boundary.

Model definitions live in the optional Node package's matching folder. Shared process acquisition, transport, workers and lifecycle stay in the existing coordinator. No vendor binary or earlier decoder runtime is bundled.

<!-- generated driver guide -->

## Synchroni EEG / ECG models

![Representative EEG/ECG glyph](../../../assets/icons/synchroni.svg)

Six typed native model profiles use the optional Node BoardController route. Each offers only the signals declared by that model; a one-channel EEG model does not gain a fabricated ECG/heart-rate getter. Actual Windows SDK5.23 synthetic playback covers all six complete matrices. Physical devices, their firmware, the live vendor helper and other OSes are unvalidated.

```js
import { createHealthApi } from 'health-codec/api';
import {
  brainFlowProfileDevice,
  groupBrainFlowProfileBatch,
} from 'health-codec-node/profiles';

const board = createHealthApi({
  board: brainFlowProfileDevice('synchroni-trio', {
    metrics: ['eeg', 'ecg'],
  }),
}).device('board');
await board.setup({
  libraryPath,
  source,
  params: { mac_address: selectedBluetoothId },
});

try {
  const result = await board.getEeg();
  if (result.status === 'ok') {
    // Both projections refer to this same native matrix; no second consuming read.
    consume(groupBrainFlowProfileBatch(result.raw, board.api.profile()));
  }
} finally {
  await board.disconnect();
}
```

`libraryPath` is an absolute path to your installed SDK library. `source` supplies the authorized target/routing IDs and `transport: 'brainflow'`; host routing IDs are not hardware identity. Supply the exact Bluetooth identifier expected by the vendor API as `params.mac_address`. It is required even when discovery is enabled; ignored serial-number/address substitutes cannot satisfy setup. Upstream may scan to resolve this exact identifier, but the wrapper does not choose an arbitrary first device. Its channel-count check alone does not distinguish model variants sharing a channel count. The selected profile and host device validation must agree. All imports/factories are inert; setup initializes, connects and starts native acquisition.

## Model and data matrix

All profiles use default preset0. Every timestamp, counter, marker and unselected native row remains in `raw`.

| Profile | Board | EEG rows | ECG rows | Nominal Hz | Native rows / time / marker |
| --- | --- | --- | --- | --- | --- |
| `synchroni-trio` | 58 | 1–2 | 3 | 250 | 6 /4 /5 |
| `synchroni-octo` | 59 | 1–7 | 8 | 250 | 11 /9 /10 |
| `synchroni-ob5000max` | 60 | 1–8 | none | 250 | 11 /9 /10 |
| `synchroni-neo` | 61 | 1–8 | none | 250 | 11 /9 /10 |
| `synchroni-uno` | 62 | 1 | none | 250 | 4 /2 /3 |
| `synchroni-ob3000` | 63 | 1–23 | 24 | 500 | 27 /25 /26 |

The registry validates those routes against descriptors from the **loaded** SDK: model, preset, electrical row field, complete row count, clock and sampling-rate provenance. SDK5.22+ integer session-rate readback is preserved beside its static descriptor. A nominal rate is not measured sample delivery. No common EMG, optical, motion, impedance or derived heart-rate method is inferred from these models.

Each getter returns a typed `BrainFlowBatch`, containing Float64 arrays, original native timestamps and bounded-ring evidence. The semantic getter and `raw` share arrays; there is no per-sample remapping, normalization, filtering, calibration or copying. `getEeg()` and `getEcg()` consume the **same** native preset queue: use `groupBrainFlowProfileBatch` on a single raw batch for both views. Successive getters are different consuming reads, not guaranteed aligned snapshots.

### Native information and clock limitations

The wrapper requests one sample per native notification, queues EEG and ECG separately, then pairs the front entries by **queue position**. Its package number and timestamp come from the first EEG channel. Time is `host startStreamTimeStamp + EEG timeStampInMs /1000`. It does not compare ECG capture times or sample indices and does not establish simultaneous/synchronized EEG and ECG. Health-codec preserves that native matrix and makes no stronger timing claim. Cross-signal synchronization needs a verified vendor callback path retaining each source's timing.

The vendor `SensorData` header additionally includes `deviceMac`, data type, sample rate, resolution, channel mask, conversion factor `K`, package counters/indices and per-sample `rawData`, `impedance`, `saturation`, `isLost`, index and timestamp. The audited BoardController wrapper retains the converted `.data` fields plus the EEG-derived counter/time; it **drops those other fields**. Its unsupported callback types include impedance, IMU, ADC and breathing. They are not represented by fabricated getters. Original electrical codes, packet bytes and loss flags cannot be reconstructed from this matrix. Default row units stay `unknown`; neither unverified microvolt labels nor clinical interpretation is added. `droppedSamples: null` means unknown, not zero loss.

Only a subset of SDK data is available through this route. `.api.connection()` exposes `ready`, `read(preset)`, `insertMarker`, and `close`, rather than the proprietary SDK object. This release adds no arbitrary device commands, firmware writes, impedance mode switching, storage/log export or clinical interpretation. The versioned inventory records these omissions so a future direct SDK adapter can preserve them without changing the common vocabulary.

## Runtime, limits and acceptance

Install an architecture-compatible official BrainFlow 5.23 SDK and its required vendor runtime yourself. The source loads `SynchroniLib.dll`/`SynchroniLib32.dll`, `libSynchroniLib_x64.so`/`libSynchroniLib_arm64.so`, or `libSynchroniLib.dylib`, plus the vendor sensor library as required by that SDK build. The presence of mobile framework files upstream does not make this Node desktop binding an iOS/Android/Capacitor implementation. No vendor binary is redistributed or fetched by this package.

Native acquisition runs in the existing isolated process with native threads, deadlines, watchdog, bounded JS rings and pipe frames, binary browser gateway and optional worker DSP. JS adds no per-channel timer, idle prefetch or automatic reconnect. The vendor helper has its own EEG/ECG queues with no demonstrated hard bound; isolation does not bound upstream allocation. Source callbacks have timeout/lifetime and error-reporting limitations, including a device-info callback capturing stack state. Live reliability and vendor callback cancellation require physical/runtime acceptance. A forced-close result reports uncertainty, not confirmed physical shutdown. [BRIDGES.md](../../../docs/api/BRIDGES.md) documents shared limits.

The [versioned source/metadata inventory](../../../evidence/coverage/extended-medical-coverage.json), [unit tests](../../../../health-codec-node/tests/extended-medical-profiles.test.mjs), [native synthetic playback](../../../../health-codec-node/tests/extended-medical.native.integration.mjs), and [consumer type checks](../../../../health-codec-node/tests/extended-medical-types.ts) cover all six model profiles. Source pins BrainFlow 5.23 commit `7994b54b4ee23898456d96446dc7e51ebfa18840`: [BoardController driver](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/synchroni/synchroni_board.cpp), [vendor wrapper](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/third_party/synchroni/src/synchroni_wrapper.cpp), and [native SensorData contract](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/third_party/synchroni/inc/SensorData.hpp). The minimum 5.23 floor records an audit boundary, not when those devices were introduced. No regulatory or medical-grade suitability is asserted.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### synchroni-trio · BrainFlow board session · Node · brainFlowProfileDevice

`health-codec-node/profiles` · [Type declarations](../../../../health-codec-node/src/profiles.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainFlowProfileDevice('synchroni-trio')` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `BrainFlowProfileSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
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
type Definition = ReturnType<typeof brainFlowProfileDevice<'synchroni-trio'>>;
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

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof brainFlowProfileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'ecg'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
