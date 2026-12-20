# Wearable Sensing DSI / LSL and optional direct C SDK

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/DSI.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected DSI LSL and optional public C1.13.1 native SDK**

Actual liblsl and selected synthetic native acquisition/control proof. Real runtime, model and platform acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · LSL feed · App-supplied data · Host session. Expand the other options below for their setup and examples.

### LSL feed · `dsiLslDevice`

#### Setup

Supply `input`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/DSI.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/DSI.md) as `setup`.

`input` uses `DsiConfig { uid, eeg }`. `options` uses `DsiDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dsiLslDevice } from 'health-codec/local/dsi';

const sensor = dsiLslDevice(input, options);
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

| While connected | `dsiLslDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `timestamps`, `sampleRateHz`, `streamId`, `sequence` |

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>dsiDevice · LSL feed · health-codec-node/dsi</summary>

### LSL feed · `dsiDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/DSI.md) for the accepted values.

`config` uses `DsiConfig { uid, eeg }`. `options` uses `DsiNativeOptions { source, libraryPath }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dsiDevice } from 'health-codec-node/dsi';

const sensor = dsiDevice(config, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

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

| While connected | `dsiDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `timestamps`, `sampleRateHz`, `streamId`, `sequence` |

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

</details>

<details>
<summary>dsiSdkSourceDevice · App-supplied data · health-codec/local/dsi/sdk</summary>

### App-supplied data · `dsiSdkSourceDevice`

#### Setup

Supply `selection`, `input` when creating the driver. See the [driver guide](../../../docs/eeg/DSI.md) for the accepted values.

`selection` uses `DsiSdkSelection`. `input` uses `DsiSdkSourceOptions { source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dsiSdkSourceDevice } from 'health-codec/local/dsi/sdk';

const sensor = dsiSdkSourceDevice(selection, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEcg();

  if (result.status === 'ok') {
    console.log(result.data.ecg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `dsiSdkSourceDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| `profile` | `channels`, `sampleRateHz`, `profile`, `serialNumber`, `apiVersion` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.channels, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('ecg')) {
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
const live = device.subscribe('ecg', {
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<details>
<summary>dsiSdkDevice · Host session · health-codec-node/dsi/sdk</summary>

### Host session · `dsiSdkDevice`

#### Setup

**Node host** · `health-codec-node` requires the approved DSI SDK and its native library.

Supply `selection`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/DSI.md) for the accepted values.

`selection` uses `DsiSdkSelection`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dsiSdkDevice } from 'health-codec-node/dsi/sdk';

const sensor = dsiSdkDevice(selection, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEcg();

  if (result.status === 'ok') {
    console.log(result.data.ecg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `dsiSdkDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `runtime`, `getStatus`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| `profile` | `channels`, `sampleRateHz`, `profile`, `serialNumber`, `apiVersion` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.channels, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('ecg')) {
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
const live = device.subscribe('ecg', {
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<!-- end overview -->

Protocols,source ownership and public pointers: [integration.json](integration.json).

- LSL publisher profile: `types.ts`,`metadata.ts`,`device.ts`;bounded exact-UID/XML
  float32 acquisition at `health-codec/local/dsi`,optional isolated host at
  `health-codec-node/dsi`. [LSL guide](../../../docs/eeg/DSI.md).
- Direct C1.13.1 source: `sdk/types.ts`,`sdk/snapshot.ts`,`sdk/device.ts` at
  `health-codec/local/dsi/sdk`;owned raw Float64/native metadata plus typed
  selected common EEG/EMG/ECG/EOG getters. [Acquisition](../../../docs/eeg/DSI-NATIVE.md).
- Optional C host: `health-codec-node/dsi/sdk`,with `inspectDsiSdkRuntime`,
  `createDsiSdk`,`dsiSdkDevice` and explicit idle `openDsiSdk`.
  [Runtime inspection](../../../docs/eeg/DSI-SDK.md),[management/final audit](../../../docs/eeg/DSI-MANAGEMENT.md).

Selected C baseline3/3 complete:90effective bindings,all115declarations audited,
25individual exclusions. One canonical wire,no SDK or backend on import. Host
serial port feeds the C SDK;this is not an independent raw Bluetooth/serial
decoder. Current SDK,exact export schemas and physical acceptance remain gates.

<!-- generated driver guide -->

## Wearable Sensing DSI via LSL

The separate [direct SDK audit and runtime probe](../../../docs/eeg/DSI-SDK.md) is now implemented
alongside [direct C acquisition](../../../docs/eeg/DSI-NATIVE.md) and
[idle management/final audit](../../../docs/eeg/DSI-MANAGEMENT.md),completing3/3 selected steps.
The probe opens no headset;direct acquisition is explicit and separate from
this read-only LSL publisher route.

This integration reads the **vendor-linked dsi2lsl publisher profile**: float32 EEG/montage rows, advertised microvolt units, reference/channel XML and optional explicitly mapped TRG rows. It uses the existing isolated LSL inlet; it does not include the proprietary DSI SDK, access-gated TCP client or a direct Bluetooth/USB driver. The protocol profile is pinned to the public publisher source, not inferred from a marketing model name.

```js
import { createHealthApi } from 'health-codec/api';
import { dsiDevice } from 'health-codec-node/dsi';

const definition = dsiDevice(
  {
    uid: observedOutletUid,
    eeg: ['C3', 'C4'].map((label, i) => ({ key: `channel:${i}`, label })),
    // Include only if this configured source actually exports the TRG row.
    triggers: [{ key: 'channel:2', label: 'TRG', bits: 8 }],
  },
  {
    libraryPath: absolutePathToInstalledLiblsl,
    source: {
      targetUserId: 'participant-1',
      connectionId: 'dsi-inlet',
      deviceId: 'selected-source',
      transport: 'lsl',
    },
  },
);
const board = await createHealthApi({ headset: definition }).start(
  'headset',
  {},
);
try {
  const result = await board.getEeg();
  if (result.status === 'ok') {
    consume(result.data.eeg.channels, result.data.eeg.timestamps);
    inspect(result.raw.batch, result.raw.dsi); // all native rows + checked descriptor/XML
  }
} finally {
  await board.disconnect();
}
```

The source acquisition application must already be running. Discover candidates with `resolveLslStreams` from `health-codec-node`, inspect the correct outlet and explicitly choose its observed UID; no first-match selection or recovery by name/source_id runs. Configure channel labels/roles from the actual publisher montage. Removing `triggers` removes the registered event getter from its exact type and capabilities. No physical model, amplifier serial number or consent identity is established by the source metadata.

Only the native LSL route needs a host-installed, platform-matched `liblsl` and optional `koffi@3.3.3`. Neither is downloaded or loaded when importing the core profile or constructing a definition. The existing native host starts on setup; all ABI calls run in its isolated process. The linked dsi2lsl acquisition program has its own DSI SDK/runtime requirements, managed separately by the operator. No vendor executable is started, installed, stopped or reconfigured by this package.

## Browser and server workflows

Register the definition above in `createDevices()` in an acquisition module, returning `{ headset: { device: definition, setup: {} } }`, and launch it with `startHealthDemoWorker` from `health-codec-node/server`. A signed-in/authorized app can then use `connectHealthServer(url, { token })`, `client.start('headset')` and the same `getEeg`, `getEvents` and `.stream('eeg')` handles. Trusted native registration pins the source, exact UID and library path; remote setup cannot select another address/user/UID or add receiver processing. [Server hosting and app-owned permissions](../../../docs/api/SERVER.md) remain unchanged.

The browser does not open native LSL itself. The `health-codec/local/dsi` entry is browser/worker-compatible and accepts an existing structural host or gateway connection:

```js
import { dsiLslDevice } from 'health-codec/local/dsi';

const definition = dsiLslDevice(config, {
  connect: (input, signal) => openYourOwnedInlet(input, signal),
});
```

That connection supplies `source`, `ready: Promise<{ descriptors }>`, `read(): Promise<BridgeBatch|null>`, `closed` and `close()`. `ready` must contain exactly one complete LSL descriptor with XML, normally obtained using `includeXml: true`. The host owns authorization, acquisition deadlines and native cleanup; the common lifecycle closes its owned connection on validation failure, active-read abort and disconnect. Each connection object is single-use and cannot be borrowed by another definition. Do not mix direct native reads/clock calls with an active common stream; they share the inlet's serialized native request slot.

## Expected I/O and hints

| Handle | Exact output |
| --- | --- |
| `getEeg()` / `.stream('eeg')` | `data.eeg: DsiEeg`: selected channels with owned `Float32Array` values, original `Float64Array` timestamps, source/rate/clock/sequence and `DsiMetadata`. |
| `getEvents()` / `.stream('events')` | Registered only when explicit trigger rows exist. `data.events: readonly HealthEvent[]`; original complete reading stays in `raw`. |
| Each common result's `raw` | `DsiReading`: `batch` is an owned snapshot of every original native row, original units/timestamps and queue diagnostics; `dsi` retains the checked descriptor and exact original XML. |
| `.api.connection()` | The concrete host connection type. Node returns `LslInletSession`, including native `read`, `readFrame`, `clockCorrection` and `close` hints. |
| `.api.stats()` / `.api.lastCloseResult` | Existing demand-driven pull/skip/delivery counters and original native close report. `forced` remains visible. |
| `readDsiMetadata(descriptor, config)` | One bounded XML/profile check; returns immutable `DsiMetadata`. No external entities, network access or source acquisition. |
| `validateDsiConfig(config)` | Immutable snapshot of the concrete UID, electrode selections and optional trigger rows. Duplicate/overlapping row keys are rejected. |
| `dsiTriggerEvents(reading, config, { maxEvents? })` | Derive canonical events from the included raw batch without consuming another native reading. Source UID/row/unit/type and trigger width remain explicit. |

Getters share **one exclusive cursor**. If an app needs EEG and triggers from the same interval, consume EEG once and call `dsiTriggerEvents(result.raw, config)`; sequential getters read subsequent native batches. Unselected rows stay in `raw.batch`, including auxiliary/montage/TRG rows. Native empty pulls back off through the existing common reader; there is no continuous background drain, new fan-out queue or per-sample worker/timer.

Waveform values are already the publisher/DSI SDK's montage signals cast to float32, with advertised `microvolts` units. They are not raw ADC codes, independently calibrated voltages or unfiltered electrode potentials. The publisher cuts negative-reference suffixes from advertised labels; its single reference XML field cannot reconstruct every original channel expression. This adapter retains the advertised reference and labels without rereferencing, rescaling or inventing lost montage details. NaN and infinity in waveform rows remain native values. Additional receiver-side `processing` is rejected for this profile; a downstream DSP pipeline can process the returned owned arrays explicitly.

## Triggers and clocks

Select a verified `TRG` row and its four/eight-bit width explicitly. Vendor documentation lists eight-bit triggers for DSI-24 and DSI-EEG+fNIRS, and four-bit triggers for DSI-VR300, DSI-7 and DSI-Flex. This is not used to infer a physical model or silently create a channel mapping. The pinned publisher advertises every row as EEG/microvolts, even when a TRG row is selected; original advertised metadata stays unmodified in raw.

Each nonzero trigger sample yields one canonical event, including repeated held levels. Zero yields no event; no edge detection, debouncing, hardware latency compensation or output trigger command is implied. Codes are validated as integers within the selected bit width; an invalid configured trigger row fails visibly before either EEG or events are published. Events use `{ kind: 'device', value: nativeLslTimestamp, unit: 's', clockId }`, code system `wearable-sensing-dsi-trigger` and the native channel key.

The audited `OnSample` callback ignores its hardware `packetOffsetTime` argument and calls `lsl_push_sample_f` without an explicit timestamp. Therefore `dsi.clock` states **`publisher-push-time-no-utc`**. Original LSL timestamps are never replaced by receipt times or labeled UTC/hardware capture times. `clockCorrection()` provides the native LSL correction evidence on demand and does not rewrite data or remove acquisition/transport latency. A publisher UID/source_id is not an authenticated wearer identity; the pinned source_id is generated randomly by the publisher, not taken from an amplifier serial number.

Source batch sequence numbers must increase; gaps remain gaps and no samples are synthesized. Timestamp regressions remain native evidence rather than being sorted, clamped or silently corrected. Queue `bufferedSamples`, capacity, `atCapacity` and `droppedSamples: null` stay native; the capacity flag can describe the occupancy before a pull, while the returned occupancy is measured after it. Exact overwritten counts cannot be inferred from these diagnostics.

## Bounds and lifecycle

| Limit | Default | Maximum |
| --- | --- | --- |
| Source channels | Profile cap256 | 256 |
| Selected trigger channels | Explicit mapping | 16 |
| Native XML | 32768 characters,65536 UTF-8 bytes | Fixed; depth16/events8192 |
| `maxSamples` | 4096 per pull | 65536 |
| `maxValues` | 262144 aggregate source values | 1048576 |
| `maxRetainedBytes` | 8MiB | 64MiB, each retained-input and owned-output budget checked separately |
| `maxEvents` | 4096 | 65536 canonical events per pull |

Native UID, source identity, rate, clock, row order/keys/labels/units, float32 shape and queue diagnostics are checked before publication. XML is parsed once at setup and retained immutably. Typed buffers are copied once per native reading so borrowed host subarrays cannot mutate published history; projected EEG shares those owned arrays with raw. Complete underlying retained buffer sizes are charged, not just subarray lengths. SharedArrayBuffer source arrays, changed types/metadata, implicit receiver processing and over-budget results are rejected. A caller's own stored history and external publisher/native/kernel buffers are outside these per-pull bounds.

The native wrapper uses the existing isolated inlet's batch/capacity/timeout/idle-lease options. Native calls are serialized and deadline-bound; normal getter/iterator return releases only the reader and leaves the owned inlet open until disconnect or native idle expiry. Abort during an active read closes the owned inlet. Import, construction, `getEeg()` and disconnect do not send commands to a headset or stop the global publisher/recording. A forced/unconfirmed native cleanup remains visible in `.api.lastCloseResult`.

## Sources, validation and remaining scope

The vendor's [downloads page](https://support.wearablesensing.com/help/downloads/index.html) links [App-WearableSensing](https://github.com/labstreaminglayer/App-WearableSensing) for LSL integration. The profile audit pins `CLI/dsi2lsl.c` at commit `827d17700642eef814282046dfba10895af43a66`; hashes and scope are in [coverage](../../../evidence/coverage/dsi-coverage.json). The upstream README reports testing DSI-7/DSI-VR300; this implementation does not turn that into local physical acceptance or coverage of every model. [Vendor trigger documentation](https://support.wearablesensing.com/faq/triggers/questions/trigger-types.html) supplies the explicit bit-width context. No upstream SDK, binaries or code are redistributed in the production package.

Validation includes 19 focused checks:16 core profile/ownership/limits tests,2 Node/worker HTTP tests and1 actual liblsl1.17.7 C-ABI outlet/inlet check. A synthetic original publisher reproduces the verified descriptor contract; native floats, complete XML/reference metadata and original source times survive the isolated native inlet. A separate original source runs through the actual acquisition module worker and authenticated HTTP without any optional backend. Strict public consumers verify available getters and concrete native methods. The browser proof runs the core profile and owned-array/canonical-event path in a real Edge module worker; it does not claim browser-native LSL.

Physical headset/model/firmware, actual vendor app versions, sustained load, OS-specific native runtime and study/clinical acceptance remain unverified. Direct C acquisition and explicit idle controls/impedance/status/logs are implemented for the selected C1.13.1 baseline;90bindings and25 explicit exclusions account for all115header declarations. Recording/export schemas and current SDK differences remain explicit. Access-gated TCP framing,optical/fNIRS interpretation and newer publisher schema variants require their own verified contract. The package's current scope is acquisition of the specified read-only LSL profile; it does not control stimulation or fabricate unavailable sensor/log fields.
