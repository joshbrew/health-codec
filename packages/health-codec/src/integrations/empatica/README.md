# Empatica E4 / EmbracePlus

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [Guide](../../../docs/biofeedback/EMPATICA.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**E4 recording archives and authorized EmbracePlus study-storage imports**

Bounded native/common readers and study-object wiring checked. E4 live SDK/server/radio and vendor REST administration are unavailable in this adapter. Actual study/export acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · Recording or file. Expand the other options below for their setup and examples.

### Recording or file · `empaticaE4Device`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `files` when creating the driver. See the [driver guide](../../../docs/biofeedback/EMPATICA.md) for the accepted values.

~~~js
import { createHealthApi } from 'health-codec/api';
import { empaticaE4Device } from 'health-codec/files/empatica';

const sensor = empaticaE4Device(files);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `empaticaE4Device` |
| --- | --- |
| Read once | `getHeartRate()`, `getAccelerometer()`, `getPpg()`, `getEda()`, `getTemperature()`, `getHrv()` |
| Stream names | `heartRate`, `accelerometer`, `ppg`, `eda`, `temperature`, `hrv` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate`, `accelerometer`, `ppg`, `eda`, `temperature` | `values`, `channels`, `unit`, `header`, `kind` |
| `hrv` | `header`, `detections`, `kind`, `type`, `firstDetectionIndex` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.channels);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**heartRate** · Use the file start and first sample index. Keep the signal’s original unit.

~~~js
const recording = device.record('heartRate', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.values.length) return;
    const rate = data.header.sampleRateHz;
    const start = data.header.timestampStartSeconds;

    return {
      clockId: 'unix',
      startTimeMs: (start + data.firstSampleIndex / rate) * 1000,
      sampleRateHz: rate,
      channels: [{ key: 'heartRate', unit: data.unit, values: data.values }],
    };
  },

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

**accelerometer** · Use the file start and first sample index. Separate each XYZ triplet into three arrays.

~~~js
const recording = device.record('accelerometer', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.values.length) return;
    const rate = data.header.sampleRateHz;
    const start = data.header.timestampStartSeconds;

    return {
      clockId: 'unix',
      startTimeMs: (start + data.firstSampleIndex / rate) * 1000,
      sampleRateHz: rate,
      channels: data.channels.map((key, axis) => ({
        key,
        unit: data.unit,
        values: data.values.filter((_, i) => i % 3 === axis),
      })),
    };
  },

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

**hrv** · Each beat has its own offset from the file start. Keep the interval values in seconds.

~~~js
const recording = device.record('hrv', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.detections.length) return;
    const start = data.header.timestampStartSeconds;

    return {
      clockId: 'unix',
      timestampsMs: data.detections.map(
        beat => (start + beat.offsetSeconds) * 1000,
      ),
      channels: [{
        key: 'ibi',
        unit: 's',
        values: data.detections.map(beat => beat.intervalSeconds),
      }],
    };
  },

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
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>empaticaBiomarkerDevice · Recording or file · health-codec/files/empatica</summary>

### Recording or file · `empaticaBiomarkerDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

~~~js
import { createHealthApi } from 'health-codec/api';
import { empaticaBiomarkerDevice } from 'health-codec/files/empatica';

const sensor = empaticaBiomarkerDevice(mapping);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `empaticaBiomarkerDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |

Use the study’s enabled measurements. Biomarker rows carry a timestamp and missing-value reason. Raw EmbracePlus blocks keep their header and records. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>empaticaRawDevice · Recording or file · health-codec/files/empatica</summary>

### Recording or file · `empaticaRawDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `metrics`, `open` when creating the driver. See the [driver guide](../../../docs/biofeedback/EMPATICA.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`metrics` uses `readonly EmbracePlusMetric[]`. `open` uses `callback`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { empaticaRawDevice } from 'health-codec/files/empatica';

const sensor = empaticaRawDevice(metrics, open);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `empaticaRawDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |

Use the study’s enabled measurements. Biomarker rows carry a timestamp and missing-value reason. Raw EmbracePlus blocks keep their header and records. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<!-- end overview -->

Integration ID: `empatica`. [Full guide](../../../docs/biofeedback/EMPATICA.md). [Machine-readable routes](integration.json).

- File: [E4/biomarker readers](files.ts), [Avro raw data](raw.ts), [nine reports and metadata/demographics](reports.ts), [expected sensor/biomarker models](models.ts).
- Common typed file handles: [empaticaE4Device,empaticaBiomarkerDevice,empaticaRawDevice](device.ts), exported by `health-codec/files/empatica`. Native helpers remain explicit; `.api` has no invented live SDK.
- Cloud objects: [read-only scoped host driver and checkpoint polling](store.ts), exported by `health-codec/cloud/empatica`. Approved study credentials required; vendor REST administration not implemented.
- Native: E4 collection services/SDK/server retired on2025-02-14. No current E4 or EmbracePlus direct BLE route claimed.
- Shared: [independent Avro OCF reader](../../files/avro.ts), [CSV](../../files/csv.ts), [recording workers](../../files/recording-worker.ts) and [wire codec](../../rpc/wire.ts).

Imports are inert. See the guide for clocks,units,ownership,limits and validation gates.

<!-- generated driver guide -->

## Empatica: E4 archives and EmbracePlus study data

Independent file readers, typed common handles and read-only study-storage wiring. Nothing acquires a device, selects a participant, fetches data or starts a timer at import. The base package has no runtime dependencies. [Route inventory](integration.json), [coverage/validation](../../../evidence/coverage/empatica-coverage.json).

Empatica retired E4 and its collection software on **2025-02-14**. Existing recordings can be imported; this package does not claim an operational E4 SDK, realtime server, direct Bluetooth driver or replacement for the retired services. See the [vendor sunset notice](https://www.empatica.com/research/e4-sunset).

EmbracePlus is a separate, approved study product. Authorized study objects can be read through the host's AWS credentials; vendor REST administration/login/participant-management endpoints are **not implemented** without approved documentation. EmbraceMini, EpiMonitor and Embrace2 require separate model/access audits. See [Cloud API](https://www.empatica.com/cloud-api) and the [public data-access reference v2.7e](https://manuals.empatica.com/ehmp/careportal/data_access/v2.7e/en.pdf).

## Few-line common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { empaticaE4Device } from 'health-codec/files/empatica';

// File objects selected by the user after extracting an existing E4 ZIP.
const health = createHealthApi({
  wrist: empaticaE4Device({
    BVP: () => selectedBvpFile,
    ACC: () => selectedAccFile,
    IBI: () => selectedIbiFile,
  }),
});

const wrist = await health.start('wrist', {});
const first = await wrist.getPpg();
for await (const batch of wrist.stream('ppg')) await stage(batch);
await wrist.disconnect();
```

Each operation opens a fresh replayable source. A getter returns the **first bounded batch**, not the entire recording or the next unseen batch. `stream()` replays the complete selected file and ends normally at EOF. An empty file with valid headers produces no stream batches; its getter returns a source failure (`EmpaticaError('empty')` directly). One consumer per handle; concurrent reads fail without cancelling the active reader. Consumer return closes its iterator; disconnect/operation cancellation signals the host source. A host callback that ignores its signal cannot be forcibly interrupted; use a worker/deadline when required.

Concrete supplied keys select typed getters: ACC → `getAccelerometer`, BVP → `getPpg`, EDA → `getEda`, TEMP → `getTemperature`, HR → `getHeartRate`, IBI → `getHrv`. IBI is a native irregular beat-interval sequence; the shared HRV vocabulary does not assert a calculated HRV statistic. Only supplied keys are available in TypeScript. The common runtime returns `unsupported` for unregistered metrics. `.api.route` identifies file acquisition; there is no fabricated native SDK connection.

Source callbacks receive the operation `AbortSignal` and may return a string, owned byte view, Blob/File, bounded UTF-8 byte stream or `BinaryFileSource`. A source must be replayable if getters/streams will be called again. Authorization and staging are host-owned: select the owner/user before exposing or persisting a file. File contents are not authenticated patient identity. See [common API](../../../docs/api/API.md) and [server/wire integration](../../../docs/api/SERVER.md).

## E4 format and native values

```js
import {
  readEmpaticaE4,
  empaticaE4AccelerationG,
} from 'health-codec/files/empatica';

for await (const batch of readEmpaticaE4(selectedAccFile, 'ACC')) {
  consumeNative(batch.values); // Int32Array, interleaved x/y/z
  consumeExplicitG(empaticaE4AccelerationG(batch)); // new Float64Array
}
```

The implementation follows the vendor's historical [CSV description](https://www.empatica.com/blog/decoding-wearable-sensor-signals-what-to-expect-from-your-e4-data/):

| File | Native batch | Clock/rate |
| --- | --- | --- |
| ACC | interleaved signed counts; explicit `/64` projection to g | Repeated UTC start seconds and Hz must agree across axes |
| BVP | Float64 values, `vendor-BVP` unit | Header rate; nominal64Hz |
| EDA | Float64 values, microSiemens | Header rate; nominal4Hz |
| TEMP | Float64 values, Celsius | Header rate; nominal4Hz |
| HR | Float64 values, bpm | Header rate; vendor values are10-second averages |
| IBI | offsetSeconds + intervalSeconds detections | `<UTC start>,IBI` header; irregular, no sample rate |

Every batch retains original header/data cells, sample/detection offset and native values. BVP is the vendor's optical combination, not separate raw LED channels. No interpolation, artifact rejection, inferred beat gaps, HRV calculation or timezone guessing occurs. The documented IBI header is required; alternative archive layouts need an explicit audited adapter. ZIP extraction is host-owned. `info.txt` can be retained unchanged; other CSV layouts such as tags can be inspected using `readEmpaticaTable(input,{header:false})` without inventing a timestamp contract.

## EmbracePlus raw Avro

```js
import {
  readEmbracePlus,
  embracePlusSensors,
  empaticaRawDevice,
} from 'health-codec/files/empatica';

for await (const block of readEmbracePlus(selectedAvroFile)) {
  const bvp = embracePlusSensors(block, 'bvp');
  const peaks = embracePlusSensors(block, 'systolicPeaks');
  await stageNative({ bvp, peaks, native: block });
}
// Optional familiar handles, with only the metrics the host explicitly advertises:
const device = empaticaRawDevice(
  ['ppg', 'eda', 'events'],
  () => selectedAvroFile,
);
```

Raw getters return a complete validated `EmbracePlusBlock`, preserving independently clocked sensor families in `records[].rawData`. They do not concatenate channels or discard unrelated sensors. Missing/null sensors remain missing/null; empty arrays remain empty. `embracePlusSensors()` selects existing native subobjects without copying their arrays. Device selection advertises a host configuration, not proof that a study enables a sensor.

| Native family | Expected fields / units |
| --- | --- |
| accelerometer, gyroscope | timestampStart bigint UTC µs, samplingFrequency, x/y/z int arrays, physical/digital IMU parameters; native counts |
| temperature, eda, bvp, steps | timestampStart bigint UTC µs, samplingFrequency, values; respectively Celsius, µS, nW, interval counts |
| tags | tagsTimeMicros bigint[] UTC µs |
| systolicPeaks | peaksTimeNanos bigint[] UTC ns |

Sampling rates come from the file. No automatic IMU calibration, E4 conversion, clock reconstruction or derived beat intervals are applied. The embedded writer schema is authoritative: full schema text, metadata bytes, encoded block and all unknown native fields survive alongside checked sensor types. Firmware/enrollment metadata keys are deliberately not guessed from descriptive table labels.

The reusable `health-codec/files/avro` reader supports Avro Object Container Files: records, recursive names/namespaces, arrays/maps with positive/negative-sized blocks, unions, enum/fixed and all binary primitives. `long` always becomes bigint; bytes/fixed remain owned Uint8Array; records/maps use null-prototype objects. Union selection exposes its value; schema plus encoded block retain its discriminator. Logical annotations stay on the schema without implicit date/decimal conversion. No reader-schema resolution, RPC/single-object decoding or executable schema compilation.

Uncompressed and raw-DEFLATE blocks are supported. DEFLATE uses bounded `DecompressionStream('deflate-raw')`; unsupported platforms/codecs fail explicitly. A direct-reader `decompress(codec,bytes,{maxOutputBytes,signal})` hook can supply another bounded implementation. Snappy requires the host to decode and verify Avro's trailing big-endian CRC32; no unsupported codec is silently interpreted as uncompressed data. Browser worker options cannot carry functions: install a codec inside a caller-owned worker when needed. The vendor reference does not establish one codec for every study/file version.

Native envelopes are compatible with the existing health wire codec, including bigint timestamps and shared raw/data references. Ordinary `JSON.stringify` cannot represent bigint. Use the [HTTP/socket wire protocol](../../../docs/api/SERVER.md); configure bounded frame sizes or select smaller host payloads for large blocks. No automatic fragmentation or large-frame assumption is made.

## Biomarkers, reports and logs

```js
import {
  empaticaBiomarkerDevice,
  readEmpaticaBiomarker,
  readEmpaticaReport,
} from 'health-codec/files/empatica';

const derived = empaticaBiomarkerDevice({
  sleep: { kind: 'sleep-detection', open: () => sleepFile },
  heartRate: { kind: 'pulse-rate', open: () => pulseFile },
});
for await (const row of readEmpaticaBiomarker(pulseFile, 'pulse-rate')) {
  consume(row.values.pulse_rate_bpm, row.missingValueReason, row.rawCells);
}
for await (const row of readEmpaticaReport(
  sleepReportFile,
  'sleep-report',
)) {
  consume(row.fields.total_sleep_time_min, row.rawCells);
}
```

`empaticaBiomarkers` lists all30 published biomarker field/unit sets: acceleration standard deviation, actigraphy/activity counts and classifications, body position, double support, EDA, gait speed, METs, PRV, pulse/respiratory rate, sleep detection, SpO2, stance/step/stride/swing measures, temperature and wearing detection. TypeScript preserves the selected kind and fields; heterogeneous rows discriminate on `kind`.

Biomarker time is UTC milliseconds. Blank numeric cells become null, optional absent fields stay absent, zero is retained, unknown columns stay raw, and missing reasons preserve future strings. Classification/position encodings are unspecified in the public tables and remain strings. Sleep detection retains published numeric codes0/101/102/300; no sleep-stage equivalence is inferred. PRV RMSSD is a vendor-derived PRV result, not health-codec's own HRV analysis.

The source lists `mets` but shows `met` in an example filename: explicitly select kind `mets` for that schema. It spells step-time right/left columns `*_m` while documenting seconds, and step-time variance `*_s` while documenting seconds². Those exact keys survive; field/unit metadata records the discrepancy.

`empaticaReportColumns` and `readEmpaticaReport` cover all nine report families plus demographics and metadata. Report cells remain strings, with every duplicate occurrence available in `fields[name]`; absent fields are absent and blanks remain `['']`. This avoids conflating report calendar dates, UTC dates, seconds, milliseconds, timezone offsets and inconsistent percentage/fraction examples. Future columns remain in positional `columns/rawCells`. Use `readEmpaticaTable` for other logs/schema-neutral CSVs. Report types do not turn vendor classifications into diagnoses.

## Authorized study retrieval and polling

```js
import { createEmpaticaDataAccess } from 'health-codec/cloud/empatica';
import {
  readEmbracePlus,
  readEmpaticaTable,
} from 'health-codec/files/empatica';

const data = createEmpaticaDataAccess({
  binding: { bucket, prefix: approvedPrefix, ownerId, targetUserId },
  driver: authenticatedObjectDriver,
  authorize: (binding) => checkCurrentAccess(binding),
});
const pass = await data.poll({
  checkpoint: previousCheckpoint,
  signal,
  onObject: async (object, source) => {
    if (object.key.endsWith('.avro')) {
      for await (const block of readEmbracePlus(source, { signal }))
        await stage(block);
    } else {
      for await (const row of readEmpaticaTable(source, { signal }))
        await stage(row);
    }
    await commitObjectIdempotently(object.key, object.etag);
  },
});
await persistCheckpoint(pass.checkpoint);
```

Supply the approved organization/study/site/participant/date prefix from the study, not a guessed bucket or participant ID. Prefixes end in `/`. Study-wide reports may contain multiple participants: authorize each recipient before publishing row data. `authorize` is rechecked before/after list/read and around ingestion. `file(reference)` creates an inert range source; every read pins the original ETag and verifies exact byte count. The driver must enforce If-Match on each underlying range. ETags are opaque identity/change markers, never assumed to be MD5 or an authenticated patient identity.

The [optional AWS SDK v3 host example](../../../examples/empatica-s3-driver.mjs) accepts your configured S3Client and command constructors. It forwards pagination, If-Match, Range and cancellation; it verifies206/Content-Range/length/ETag and bounds body consumption. Install/configure the official AWS SDK in the host server; it is not a dependency of this package. Credentials stay with the host credential provider. The example does not configure arbitrary endpoints, anonymous access or automatic account discovery. AWS contracts: [GetObject](https://docs.aws.amazon.com/AmazonS3/latest/API/API_GetObject.html), [ListObjectsV2](https://docs.aws.amazon.com/AmazonS3/latest/API/API_ListObjectsV2.html).

`poll()` performs one awaited pass with no timer. Schedule it in the host job/worker and await completion before the next pass. It handles pagination, changed ETags, duplicate objects/tokens, bounded checkpoints and overlap rejection. A failed pass returns no new checkpoint: ingestion is at-least-once and must stage/idempotently commit by key+ETag. A listing is not a transactional bucket snapshot; changed objects can fail If-Match and retry next pass. No remote delete, write, revocation bypass or inferred data availability. Scope/rotate checkpoints by date for long studies; a bounded in-memory pass is not a replacement for a host database. Checkpoints and keys can contain study/participant identifiers and belong in private storage.

## Workers, memory and validation

```js
import { readRecordingInWorker } from 'health-codec/files/recording-worker';

await readRecordingInWorker(selectedAvroFile, {
  format: 'embraceplus',
  batchSize: 1,
  signal,
  onBatch: async (blocks) => await stageForSelectedOwner(blocks),
});
// Also: avro, empatica-e4 with options.kind, empatica-biomarker with
// options.kind, empatica-report with options.kind.
```

The shared recording runtime works in browser module workers and injected Node worker_threads. It keeps one unacknowledged batch, transfers owned encoded/sample buffers, and retains small shared schema/header buffers safely across blocks. Numbers/bigints count toward its approximate4MiB batching target; one bounded block may exceed that target. Heavy filtering/derived processing can run with direct iterators inside a caller-owned worker, without sending one message per sample. No hidden polling or decoding thread is started by the factories.

CSV defaults remain16MiB/1million rows; whole-buffer hard limit64MiB. Streaming/Blob/range imports can explicitly raise total budgets to8GiB/1billion rows while keeping chunk/row memory bounded. `maxChunkBytes` defaults to64MiB and can be lowered; larger incoming chunks fail. E4 batches default256 rows, maximum4096. UTF-8 parsing retains owned producer chunks under backpressure.

Avro defaults:1GiB file,1MiB header,16MiB encoded block,64MiB decoded block,1024 records/block,100000 total records,2million decoded nodes/block, depth64. Explicit hard limits apply. Its random-access window is64KiB; a source must honor exact range lengths/cancellation. Study access defaults:100 objects/page,1GiB/object,64MiB/range,32 pages and10000 checkpoint/scan objects per pass. Configure range sizes compatibly with the selected parser. Imports are provisional until successful EOF and host commit; no repair/resynchronization or silent truncation.

Validation: independent Apache Avro Python1.12.0 writer/reader synthetic fixtures (both codecs, multiple blocks, named/recursive/union/primitive/extreme-int64 cases); malformed framing/schema/limits; all30 biomarker inventories; all11 report/metadata inventories; file/common lifecycle; actual Node workers; common wire roundtrip; synthetic conditional storage/polling and AWS command/body checks. Real participant recordings, browser/device behavior, current study credentials, SDK HTTP requests and physical Empatica devices remain unvalidated. No full-suite rerun or publication. [Fixture generation](../../../tests/fixtures/empatica/generate.py) is test-only; vendor documents/recordings and Python dependencies are not bundled.

Avro format: [Apache specification](https://avro.apache.org/docs/1.12.0/specification/). This reader implements writer-schema decoding, not the complete Apache schema-validation/resolution toolchain.
