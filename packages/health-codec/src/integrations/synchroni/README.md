# Synchroni EEG / ECG models

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/SYNCHRONI.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Trio/Octo/OB5000Max/Neo/Uno/OB3000 → BrainFlow**

Actual SDK playback and separate native queues checked. Physical synchronization, firmware and runtime acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model. Include `source`, `libraryPath` in `setup` (`BrainFlowProfileSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = brainFlowProfileDevice('synchroni-trio');
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data.eeg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `brainFlowProfileDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEcg()` |
| Stream names | `eeg`, `ecg` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `ecg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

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
| `synchroni-trio` |58|1–2|3|250|6 /4 /5|
| `synchroni-octo` |59|1–7|8|250|11 /9 /10|
| `synchroni-ob5000max` |60|1–8|none|250|11 /9 /10|
| `synchroni-neo` |61|1–8|none|250|11 /9 /10|
| `synchroni-uno` |62|1|none|250|4 /2 /3|
| `synchroni-ob3000` |63|1–23|24|500|27 /25 /26|

The registry validates those routes against descriptors from the **loaded** SDK: model, preset, electrical row field, complete row count, clock and sampling-rate provenance. SDK5.22+ integer session-rate readback is preserved beside its static descriptor. A nominal rate is not measured sample delivery. No common EMG, optical, motion, impedance or derived heart-rate method is inferred from these models.

Each getter returns a typed `BrainFlowBatch`, containing Float64 arrays, original native timestamps and bounded-ring evidence. The semantic getter and `raw` share arrays; there is no per-sample remapping, normalization, filtering, calibration or copying. `getEeg()` and `getEcg()` consume the **same** native preset queue: use `groupBrainFlowProfileBatch` on a single raw batch for both views. Successive getters are different consuming reads, not guaranteed aligned snapshots.

### Native information and clock limitations

The wrapper requests one sample per native notification, queues EEG and ECG separately, then pairs the front entries by **queue position**. Its package number and timestamp come from the first EEG channel. Time is `host startStreamTimeStamp + EEG timeStampInMs /1000`. It does not compare ECG capture times or sample indices and does not establish simultaneous/synchronized EEG and ECG. Health-codec preserves that native matrix and makes no stronger timing claim. Cross-signal synchronization needs a verified vendor callback path retaining each source's timing.

The vendor `SensorData` header additionally includes `deviceMac`, data type, sample rate, resolution, channel mask, conversion factor `K`, package counters/indices and per-sample `rawData`, `impedance`, `saturation`, `isLost`, index and timestamp. The audited BoardController wrapper retains the converted `.data` fields plus the EEG-derived counter/time; it **drops those other fields**. Its unsupported callback types include impedance, IMU, ADC and breathing. They are not represented by fabricated getters. Original electrical codes, packet bytes and loss flags cannot be reconstructed from this matrix. Default row units stay `unknown`; neither unverified microvolt labels nor clinical interpretation is added. `droppedSamples: null` means unknown, not zero loss.

Only a subset of SDK data is available through this route. `.api.connection()` exposes `ready`, `read(preset)`, `insertMarker`, and `close`, rather than the proprietary SDK object. This release adds no arbitrary device commands, firmware writes, impedance mode switching, storage/log export or clinical interpretation. The versioned inventory records these omissions so a future direct SDK adapter can preserve them without changing the common vocabulary.

## Runtime, limits and acceptance

Install an architecture-compatible official BrainFlow5.23 SDK and its required vendor runtime yourself. The source loads `SynchroniLib.dll`/`SynchroniLib32.dll`, `libSynchroniLib_x64.so`/`libSynchroniLib_arm64.so`, or `libSynchroniLib.dylib`, plus the vendor sensor library as required by that SDK build. The presence of mobile framework files upstream does not make this Node desktop binding an iOS/Android/Capacitor implementation. No vendor binary is redistributed or fetched by this package.

Native acquisition runs in the existing isolated process with native threads, deadlines, watchdog, bounded JS rings and pipe frames, binary browser gateway and optional worker DSP. JS adds no per-channel timer, idle prefetch or automatic reconnect. The vendor helper has its own EEG/ECG queues with no demonstrated hard bound; isolation does not bound upstream allocation. Source callbacks have timeout/lifetime and error-reporting limitations, including a device-info callback capturing stack state. Live reliability and vendor callback cancellation require physical/runtime acceptance. A forced-close result reports uncertainty, not confirmed physical shutdown. [BRIDGES.md](../../../docs/api/BRIDGES.md) documents shared limits.

The [versioned source/metadata inventory](../../../evidence/coverage/extended-medical-coverage.json), [unit tests](../../../../health-codec-node/tests/extended-medical-profiles.test.mjs), [native synthetic playback](../../../../health-codec-node/tests/extended-medical.native.integration.mjs), and [consumer type checks](../../../../health-codec-node/tests/extended-medical-types.ts) cover all six model profiles. Source pins BrainFlow5.23 commit `7994b54b4ee23898456d96446dc7e51ebfa18840`: [BoardController driver](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/synchroni/synchroni_board.cpp), [vendor wrapper](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/third_party/synchroni/src/synchroni_wrapper.cpp), and [native SensorData contract](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/third_party/synchroni/inc/SensorData.hpp). The minimum5.23 floor records an audit boundary, not when those devices were introduced. No regulatory or medical-grade suitability is asserted.
