# Mind Media NeXus / BioTrace+ EDF exports

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [Guide](../../../docs/biofeedback/NEXUS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Explicit BioTrace+ EDF/EDF+ exports and Node file host**

Standard recording/common/browser/HTTP checks. Vendor export acceptance and live NeXus transport remain separate.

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

**Choose a route** · Recording or file. Expand the other options below for their setup and examples.

### Recording or file · `nexusEdfDevice`

#### Setup

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Pass the [connection or input settings](../../../docs/biofeedback/NEXUS.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`options` uses `{ source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nexusEdfDevice } from 'health-codec/local/nexus';

const sensor = nexusEdfDevice(mapping, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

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

| While connected | `nexusEdfDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `stats`, `connection` |
| `device.api.connection()` | `metadata`, `read`, `close`, `container` |

Choose the EDF signal index and label from the file header. Each record has channel values, a record onset and the source rate for each channel. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>nexusFileDevice · Recording or file · health-codec-node/nexus</summary>

### Recording or file · `nexusFileDevice`

#### Setup

**Node host** · `health-codec-node`.

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Pass the [connection or input settings](../../../docs/biofeedback/NEXUS.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`options` uses `NexusFileOptions { path, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nexusFileDevice } from 'health-codec-node/nexus';

const sensor = nexusFileDevice(mapping, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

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

| While connected | `nexusFileDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `stats`, `connection` |
| `device.api.connection()` | `metadata`, `read`, `close`, `container` |

Choose the EDF signal index and label from the file header. Each record has channel values, a record onset and the source rate for each channel. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<!-- end overview -->

The owned vendor factory pins EDF/EDF+ and points to the shared standard decoder/common file cursor. See [integration.json](integration.json) for protocol/source/public pointers and [NEXUS.md](../../../docs/biofeedback/NEXUS.md) for export/setup, typed shapes, clock/calibration provenance, ownership and validation gates.

Public factories: `nexusEdfDevice` from `health-codec/local/nexus`, `nexusFileDevice` from the optional `health-codec-node/nexus`. No live device, proprietary BCD or automatic hardware-identification claim is implied.

<!-- generated driver guide -->

## Mind Media NeXus / BioTrace+ EDF exports

Use `health-codec/local/nexus` for browser/host-provided EDF files, or `health-codec-node/nexus` for a trusted local file path. Both use the existing standard EDF/EDF+ decoder and one shared finite common-handle implementation. There is no BioTrace SDK, Bluetooth backend, Python package or automatic download.

This increment supports **exported recordings**. It does not claim live NeXus Bluetooth/USB access, direct control, BCD database decoding, or successful validation with a physical device/actual BioTrace export. Channel mappings and source attribution come from the host; an EDF header cannot authenticate its hardware/exporter or patient owner.

## Export the right file

The [vendor-linked BioTrace+ V2018A manual](https://trengo.s3.eu-central-1.amazonaws.com/media/U1VauHLj82VTSkrA_usermanual-mm-biotrace-v2018a-en.pdf), printed p62, describes **File → Export session data** and EDF/EDF+ output. Its source page is the [Mind Media manual download](https://help.mindmedia.com/en_US/articles/421067). Choose the intended channels, time range and processing/export settings, and retain that configuration alongside the recording. Export settings can exclude artifacts, repeat slower channels or change output rates; the imported file cannot reconstruct discarded samples or prove original acquisition rates. Check the manual's maximum-range option when exporting EDF.

The [Export Session/BCD instructions](https://help.mindmedia.com/en_US/articles/421085-how-to-export-a-session-in-biotrace) describe a different backup workflow. A `.bcd` backup is not an EDF file; renaming it does not make it readable here. Software versions can differ; actual exporter/version acceptance remains pending.

## Minimal browser setup

```js
import { createHealthApi } from 'health-codec/api';
import { nexusEdfDevice } from 'health-codec/local/nexus';

const board = createHealthApi({
  board: nexusEdfDevice(
    {
      eeg: [{ signalIndex: 0, label: 'EEG C3' }],
      ppg: [{ signalIndex: 2, label: 'BVP' }],
    },
    {
      source: {
        targetUserId: 'authorized-owner',
        connectionId: 'export-1',
        deviceId: 'nexus-recording',
        transport: 'file',
      },
      open: () => ({ input: selectedFile }),
      events: true,
    },
  ),
}).device('board');
await board.start({});

try {
  for await (const reading of board.stream('eeg')) {
    if (reading.status === 'ok')
      await consume(reading.data.eeg, reading.raw);
  } // Ends after the checked final record; no endless EOF polling.
} finally {
  await board.disconnect();
}
```

`selectedFile` is a browser File/Blob. Replace the example indices/labels with the actual exported signal order. Setup reads the header and validates exact zero-based index/label pins; it does not read any waveform records. Other keys include `ecg`, `eog`, `emg`, `eda`, `temperature`, `pressure`, `bloodPressure`, `respiration`, `heartRate`, `hrv`, `oxygenSaturation`, `accelerometer`, `gyroscope`, `magnetometer`, `activity`, `power` and `nirs`. These describe explicitly selected exported channels, not a promise that a device provides each modality. No derived HRV/diagnosis is calculated by this adapter.

Literal mappings generate only the matching typed getters. `events:true` adds `getEvents()` with the canonical `HealthEventBatch<EdfEventRaw>`. Optional/dynamic mappings do not promise getters. There is no name-based sensor detection or default channel numbering assumption. Annotation signals cannot be selected as waveforms.

## Minimal Node setup and server reuse

```js
import { createHealthApi } from 'health-codec/api';
import { nexusFileDevice } from 'health-codec-node/nexus';

const board = createHealthApi({
  board: nexusFileDevice(
    {
      eeg: [{ signalIndex: 0, label: 'EEG C3' }],
    },
    { path: trustedAbsolutePath, source, events: true },
  ),
}).device('board');
await board.start({});
const first = await board.getEeg();
await board.disconnect();
```

The Node adapter opens one regular file read-only and range-reads one record at a time using built-in filesystem I/O. It pins that file handle and checks identity, size and modification time before/after each read. A detected change fails rather than mixing sessions. This is not an atomic filesystem snapshot; use a finished, immutable export, especially on network filesystems. It does not follow renamed/replaced paths. File errors disclose sanitized codes without paths or participant text.

The [included trusted server registration](../../../../health-codec-node/examples/nexus-devices.mjs) uses `NEXUS_EDF_PATH` and `context.source('board','file')`. Run it with the existing `startHealthDemoWorker` as in [SERVER.md](../../../docs/api/SERVER.md). File decoding and HTTP handling then execute in the worker; browser/backend clients use `connectHealthServer(url,{token})` and familiar getters. Remote setup cannot choose the file path, owner, parser limits or channel mapping. Ordinary HTTP needs no optional socket dependency; existing socket adapters remain available when explicitly selected.

## One cursor, finite ranges and ownership

All getters/events share one exclusive record cursor. `getEeg()` consumes the next record; `getEvents()` after it consumes the following record. For modalities/events from the same interval, consume one result and use `edfWaveform(raw,metric,selection)` / `edfEvents(raw)` from the public module, or inspect all `raw.record.signals`. No implicit fanout buffers or parallel re-reading are added.

`fromRecord` is inclusive and `toRecord` exclusive, both native zero-based record indices. They are validated against the fixed file extent during setup. Each reading includes that range and `done`. A stream yields the final record with `done:true`, then finishes without another source read. An empty selected range yields one checked `done:true` reading with `record:null`, empty waveform channels/events, and no invented onset. Early iterator return releases the reader; another getter continues at the next record. Restart after disconnect creates a new cursor. EOF is not an idle state and never triggers polling.

The shared `pullDevice` now has optional `isDone(reading)` for finite sources. Existing live sources omit it and retain their behavior. The predicate is evaluated before projection/yield; a skipped final reading ends the stream without an extra pull.

Custom `open(input,signal)` returns `{input,close?}`. Input can be Uint8Array, Blob/File or the existing `BinaryFileSource {size,read(offset,length,signal)}`. The connection owns the supplied close callback exactly once, including failed setup, late-open completion and cancellation. Implementations must honor abort and return exactly the requested owned bytes. Byte input is snapshotted by the standard reader; Blob input is range-read. Paths are accepted only by the optional Node adapter.

## Data, calibration and clocks

`result.raw` is `EdfReading`:

- `source`: explicit attribution tuple, not an inferred device serial or patient identifier.
- `header`: complete parsed EDF header, original header bytes and signal descriptors, including identification, calendar strings, label, unit, transducer, prefilter, physical/digital limits, native samples-per-record/rate and reserved fields.
- `record`: native record index/byte offset, onset and source (`nominal` or annotation), every signal's digital counts, raw signal bytes, optional calibrated physical values, and complete native annotations.
- `done` and the selected fixed record range.

Each common waveform carries its metric, source, record index/onset, source-owned `clockId`, selected signal descriptors, digital/raw arrays and optional physical arrays. Digital EDF is signed16 (`Int16Array`). The shared generic EDF/BDF handle also supports signed24 BDF (`Int32Array`), but **the NeXus route pins EDF** because this audit establishes EDF/EDF+ export, not BDF export.

Physical values are computed only from the file's affine calibration into `Float64Array`; `physical:false` omits that derived array. Original counts and calibration are always retained. No resampling, unit conversion, filtering, denoising, inferred ADC scale or adjustment for prior BioTrace processing is performed. Channels with different rates keep different lengths. A first-record sample of each channel is not evidence of simultaneous hardware acquisition beyond the exported timeline.

Record onsets are recording-relative seconds. Ordinary EDF uses nominal record timing; EDF+ retains the timekeeping TAL. EDF+D discontinuities stay discontinuous: records at 0.125 and 10.125 seconds are not squeezed into adjacent one-second records. Calendar date/time fields have no timezone, and no UTC/century/offset is inferred. Clock IDs include the owner/connection/device tuple; use a distinct connectionId for each recording.

All nonempty EDF annotation texts become canonical events at native onset seconds, using `EDF-TAL-text` and the annotation signal index. Empty timekeeping texts, durations, complete UTF-8 text lists and TAL bytes remain in the event batch's raw entries. Duration is not forced into a canonical event field that does not support it. Outer `result.raw` retains the entire recording interval. This is the existing canonical event/wire representation, not a second format.

`.api.connection()` exposes `metadata()` (owned header copy), `read()`, `ready`, `closed` and `close()`. Direct native reads consume the same cursor. `.api.stats()` and `.api.lastCloseResult` expose common pull counters and cleanup result. Returned metadata/header copies prevent consumer edits from changing the private decoder state.

## Bounds and compute

No file access on construction/import, no prefetch, no timer while yielding/idle, no history ring and no whole-file load for Blob/range sources. One source operation is pending at a time. The parser handles one bounded record; selected projections reuse its digital/physical arrays. Header copies keep raw metadata owned. Use the browser module-worker or existing Node acquisition-worker route for larger recordings.

`timeoutMs` defaults to5000 (1–300000) per setup or record read; `closeTimeoutMs` defaults to2000 (1–30000). Deadlines are checked after synchronous bounded decoding as well as during asynchronous operations. Close aborts the source and waits for outstanding work/input cleanup up to its deadline; `{forced:true}` means clean shutdown could not be confirmed because the cleanup deadline expired or a cleanup callback failed; it does not mean arbitrary host JavaScript was forcibly killed. Late results never reopen the connection and their resources are still released. Host uncooperative callbacks require worker/process isolation if hard termination is needed.

Existing parser bounds remain configurable through `parser`: default maximum file8GiB,512 signals,16MiB encoded record,1,000,000 samples per record and10,000,000 records. Memory also includes typed digital/physical/raw arrays and header copies. Strict parsing checks header layout, declared extent, annotation encoding and numeric fields. Invalid/unsupported/truncated inputs fail explicitly; outputs do not assert clinical validity or correct exporter configuration.

## Remaining routes

The same V2018A manual documents an optional live-output `DataChan.bin`, but it does not establish a complete binary schema, sample counters, atomic-update guarantees or capture-clock contract. A third-party Unity reader was found, but it is insufficient for claiming lossless raw streaming. Direct live SDK/Bluetooth/USB, model-specific metadata/controls, native BCD/session formats, ASCII/MATLAB/QEEG variants and actual publisher/hardware acceptance remain in the backlog. Do not infer all NeXus-4/10/32 generations share a transport because they can produce the same standard export.

## Validation

17 new core checks and3 Node checks pass, plus15 existing shared-pull regressions. Tests cover multirate/calibration/raw counts, discontinuous TAL events, finite/empty ranges, cancellation/deadline/late cleanup, exact channel pins, shared cursor ownership and changed-file detection. Actual browser Blob/module-worker and authenticated Node file/worker HTTP proofs pass. Public positive/negative compiler consumers check getter and output hints. Fixtures are synthetic standard EDF/BDF files; actual BioTrace/current-version/physical and sustained-throughput acceptance remain pending. [Machine-readable coverage](../../../evidence/coverage/nexus-coverage.json).
