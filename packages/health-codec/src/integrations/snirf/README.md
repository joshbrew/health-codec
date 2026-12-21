# SNIRF optical recordings

<!-- generated overview -->

[All drivers](../README.md) / [Streams and recordings](../README.md#streams-and-recordings) · [Detailed guide](../../../docs/files/SNIRF.md) · [API reference and types](#api-reference-and-types)

**Read optical measurements and channel information from a recording.** Open a supported SNIRF file and choose the optical channels for the session.

**External resources** · [SNIRF specification](https://github.com/fNIRS/snirf/blob/v1.1/snirf_specification.md)

<details>
<summary>Supported formats and testing limits</summary>

Standard SNIRF1.0/1.1 files, scoped owner and optional HDF5 worker

Actual HDF5 worker plus typed raw/finite API checked. Producer/vendor files and physical instrument acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read near-infrared measurements (NIRS) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

For the Node HDF5 file worker install h5wasm@0.10.3.

### Near-infrared measurements (NIRS) · Recording or file · `snirfDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/files/SNIRF.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. `SnirfDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { snirfDevice } from 'health-codec/files/snirf';

export async function runSensor({ options, setup }) {
  const sensor = snirfDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getNirs();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `nirs`. Look for `time`, `samples`, `measurements`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `time`, `samples`, `measurements`, `format`, `formatVersion` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data?.time, data?.samples);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Near-infrared measurements (NIRS)** · Choose one file and data block. Check the first measurement’s source, detector and wavelength. Extract column zero from each row and keep its file-relative times. This example accepts seconds or milliseconds.

~~~js
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const [rows, columns] = data.samples.shape;
    if (!rows || !columns) return;
    const scale = data.time.unit === 's' ? 1000 : 1;
    if (!['s', 'ms'].includes(data.time.unit)) {
      throw new Error('Check the SNIRF time unit');
    }

    const values = new Float64Array(rows);
    for (let i = 0; i < rows; i++) {
      values[i] = data.samples.values[i * columns];
    }

    return {
      clockId: 'snirf-file',
      timestampsMs: Float64Array.from(data.time.values, t => t * scale),
      channels: [{ key: 'measurement-1', values }],
    };
  },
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
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const [rows, columns] = data.samples.shape;
    if (!rows || !columns) return;
    const scale = data.time.unit === 's' ? 1000 : 1;
    if (!['s', 'ms'].includes(data.time.unit)) {
      throw new Error('Check the SNIRF time unit');
    }

    const values = new Float64Array(rows);
    for (let i = 0; i < rows; i++) {
      values[i] = data.samples.values[i * columns];
    }

    return {
      clockId: 'snirf-file',
      timestampsMs: Float64Array.from(data.time.values, t => t * scale),
      channels: [{ key: 'measurement-1', values }],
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
  for await (const reading of device.stream('nirs')) {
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
const live = device.subscribe('nirs', {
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

[API reference and types for `snirfDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) lists file/common API routes.
[../../../SNIRF.md](../../../docs/files/SNIRF.md) documents exact subjects/series, native
data, clocks, limits, browser backends and Node worker setup.

[reader.ts](reader.ts) owns independent SNIRF semantics and bounded reads;
[types.ts](types.ts) describes native I/O; [hdf5.ts](hdf5.ts) is a structural
HDF5 backend without a bundled dependency. [device.ts](device.ts) provides a
finite common `getNirs()` / stream workflow. Optional h5wasm loads only in the
Node file worker or the host's browser worker. Vendor-file acceptance is pending.

[selection.ts](selection.ts) owns optional exact subject/tag validation and the scoped native manifest/data/aux/stim/dataset boundary. Other integrations reuse it instead of maintaining separate ownership filters.

<!-- generated driver guide -->

## SNIRF optical recordings

`health-codec/files/snirf` reads the stable SNIRF 1.0/1.1 hierarchy through an
owned random-access HDF5 backend. `health-codec-node/snirf` supplies a ready-made
file worker using the optional `h5wasm` peer. This extends the [live NIRS
integration](../../../docs/optical/NIRS.md) with saved optical sessions, auxiliary sensors, stimulus
logs and native extension data. It does not imply live access to every vendor
that exports this format.

## A few lines in Node

Install `h5wasm@0.10.3` alongside the optional Node package. It is not required
by the dependency-free main package, LSL or other integrations. HDF5 processing
runs in one owned worker per opened file; no native vendor SDK is needed.

```js
import { createHealthApi } from 'health-codec/api';
import { snirfDevice } from 'health-codec-node/snirf';

const health = createHealthApi({ head: snirfDevice({ batchRows: 256 }) });
const head = health.device('head');

try {
  const setup = await head.setup({ path: approvedAbsolutePath });
  if (setup.status !== 'ready') throw new Error('Recording unavailable');
  for await (const reading of head.stream('nirs')) {
    consume(reading.data.nirs, reading.raw);
  }
} finally {
  await head.disconnect();
}
```

`getNirs({ start: 0, count: 128 })` returns the first bounded block from the
requested range. `stream('nirs', request)` yields that range in `batchRows`
blocks and **ends at EOF**. Each call starts a fresh range; there is no hidden
playback cursor, wall-clock pacing, background prefetch or EOF polling.
`batchRows` defaults to 1,024. Getter count is capped by that block size; use a
stream for a longer range.

When multiple subjects or data series exist, select exact paths explicitly:

```js
const optical = snirfDevice({ subject: '/nirs1', series: '/nirs1/data2' });
```

The default selects only an unambiguous single subject/single data series.
Different subjects and independent series are never concatenated. Configuration
and imports do no file I/O; setup opens/indexes the recording.

## Native tools and output shapes

For subject-group isolation, `scopeSnirfRecording(recording,{subject,expected:{subjectId,metaDataTags}})` checks exact native identity and optional string tags, then returns the same native interface with a selected-subject manifest and method/path allowlist. Failure closes its owned recording; cleanup failure surfaces `backend`. `validateSnirfSelection` snapshots bounded host pins before opening. This optional shared scope also powers the [OBELAB recording route](../../../docs/optical/OBELAB-SNIRF.md); ordinary unscoped SNIRF behavior is unchanged. The host must authorize the recording and map native SubjectID to its permitted user.

`head.api.connection()` exposes the complete typed `SnirfRecording`. Standalone
use is available through `await openSnirfFile({ path })` from the Node entry.
Always close that standalone recording in `finally`.

| Method / field | Native information |
| --- | --- |
| `manifest` | Format version, all subject/data/aux/stim paths, metadata tags and every dataset's dtype/rank/shape/storage size |
| `readData(subject, series, { start, count, timeEncoding })` | Row-major Float32/Float64 matrix, file-relative time, probe geometry/parameters, complete per-column measurement list and optional data offsets/name |
| `readAux(subject, series, request)` | Independent auxiliary matrix, name/unit, own time vector and original optional `timeOffset` |
| `readStim(subject, series, { start, count })` | Trial matrix, all extra columns, optional column labels, condition name; standard stimulus onset/duration are seconds |
| `readDataset(path, { start, count })` | Original bounded values, including uncommon probe fields, vendor extensions and exact BigInt64 counters; shape/type are in `manifest.datasets[path]` |
| `close()` / `closed` | Idempotent cleanup; cancellation or a worker deadline also releases execution |

An optical block contains:

```js
const example = {
  format: 'snirf',
  formatVersion,
  subject,
  path,
  start,
  totalSamples,
  samples: { values, shape: [rows, columns], layout: 'row-major' },
  time: { values, raw, encoding, unit, origin: 'file-relative' },
  measurements,
  probe,
  dataOffset,
  name,
};
```

`reading.raw` is that same native block. The shared handle aggregates it under
`reading.data.nirs`; it does not manufacture a universal hemoglobin or vital-sign
record. Samples retain their native float width and NaN values. Per-column
metadata keeps one-based source/detector/wavelength indices, nominal and actual
wavelengths, native data type/index, labels, optional unit/power/gain and all
direct extension fields in `.raw`. Missing units stay missing. Probe metadata
retains coordinate units/system, 2D/3D positions, labels, frequency/time-delay/
correlation/moment parameters and original native fields.

CW amplitude, fluorescence, frequency-domain phase/amplitude, time-domain,
diffuse-correlation and processed data remain distinct by native code/label.
Processed `HbO`, `HbR`, `HbT`, HRF or other labels are preserved as written.
No Beer–Lambert calculation, pathlength guess, oxygenation inference, clinical
threshold or unit normalization is performed. Optional `dataOffset` remains
separate; it is never silently added to stored values.

## File clocks

An explicit `time` vector is sliced alongside its own series. The standard
two-element `[start, spacing]` representation expands **only the requested
rows**, using original `TimeUnit` units; `.time.raw` preserves the pair.
Explicit times retain their original float type; generated times use
Float64Array. Missing `TimeUnit` uses the standard default `s`.

For a series with exactly two samples and two time values, the representation
is ambiguous. Supply `timeEncoding: 'explicit'` or `'start-step'`; automatic
mode refuses to guess. Dates, time strings, auxiliary offsets and sample times
are retained separately. No UTC clock or rate is inferred from them. Stimulus
start/duration remain seconds according to the specification, independently of
optical/auxiliary `TimeUnit`.

## Browser / custom HDF5 backend

The main entry has no HDF5 dependency. Supply an initialized `h5wasm` module
with `createSnirfHdf5Backend`, or a structural `SnirfBackend` for another
random-access implementation. The same reader and common `snirfDevice({ open })`
factory work with either backend.

For browser files, run this **inside an application-owned worker**. WORKERFS
provides random access without copying the whole browser File into MEMFS:

```js
import * as h5 from 'h5wasm';
import {
  openSnirf,
  createSnirfHdf5Backend,
} from 'health-codec/files/snirf';

const { FS } = await h5.ready;
FS.mkdir('/optical');
FS.mount(FS.filesystems.WORKERFS, { files: [selectedFile] }, '/optical');
let recording;
try {
  recording = await openSnirf(
    createSnirfHdf5Backend(h5, `/optical/${selectedFile.name}`),
  );
  // Read bounded rows here; send only requested data to your app.
} finally {
  await recording?.close();
  FS.unmount('/optical');
}
```

The app bundles/resolves the optional peer and owns that browser worker,
mountpoint, requests and cancellation. This browser adapter shares the tested
HDF5 backend; an end-to-end browser WORKERFS session has not yet been tested.
The ready-made Node API owns its own worker and deadlines.

## Threading, bounds and server use

Node uses HDF5 hyperslabs for selected rows. Optical/time buffers transfer from
the worker without an additional structured-clone copy. Probe/measurement
metadata is cached and sent once per series, then reused in the parent. All
dataset headers are indexed once; direct field lookups avoid rescanning the
whole tree for each channel. Only one native operation is accepted at a time;
overlapping operations return `busy` without building a queue. A normal getter
or stream completion leaves the file open for another range; disconnect closes
the worker. Abort during a common operation closes the owned file worker.

Defaults: 256 MiB input file (configurable to 4 GiB), 16,384 entries, 16 hierarchy
levels, 1,048,576 points/16 MiB per native dataset read, 8 MiB aggregate cached
metadata and 30-second initialization/request deadlines. See `SnirfOptions`
and `SnirfFileOptions` for maximums. Dimensions/counts are checked before reads;
whole retained backing buffers and decoded string contents are checked too.
File limits measure compressed file size; native HDF5 may decompress/cache a
larger chunk internally. The JS worker heap limit does not cap WASM memory.

The supplied adapter rejects symbolic/external links, unsupported compound or
reference types and excessive depth, including hard-link cycles. Unsupported
compression filters fail; external filter plugins are not loaded. Extensions
are indexed and accessible through bounded dataset reads. This is a data
reader, not a full HDF5/SNIRF conformance validator. Stable 1.0/1.1 are accepted;
other version strings require `allowUnknownVersion: true`. Development
`measurementLists` array encoding is deliberately not interpreted yet, even
with that version opt-in; raw dataset access remains available. Active file
mutation/SWMR and writing are separate, unimplemented workflows.

Use the existing [device server](../../../docs/api/SERVER.md) to expose a host-authorized
registration with its file setup supplied by the host. Browser/HTTP/socket
clients can then use the same `getNirs` and finite stream calls. Do not expose
arbitrary remote filesystem paths as setup. Native auxiliary/event controls
remain local tools unless the host explicitly defines additional commands.

## Validation and coverage

17 format/common-workflow checks and ten actual HDF5/worker checks pass, plus
strict public main/Node consumer types. Tests use two pinned public-domain
official examples and four independent h5py-generated synthetic files, including
compressed Float32, processed labels, auxiliary/stimulus data, exact int64
extensions, cancellation, bounds, link/cycle rejection and worker cleanup.
Physical vendor exports, clinical acceptance and browser WORKERFS validation
remain pending. The full package test suite was not rerun for this increment.

See [snirf-coverage.json](../../../evidence/coverage/snirf-coverage.json) for revisions/hashes and explicit
remaining work. The format route can serve NIRx, Artinis, Kernel, Cortivision,
Gowerlabs, OBELAB and other exporters **when their actual files conform**;
no vendor file/model has been accepted solely because its manufacturer lists
SNIRF export.

Primary references: [stable SNIRF 1.1 specification](https://github.com/fNIRS/snirf/blob/v1.1/snirf_specification.md),
[official example files](https://github.com/fNIRS/snirf-samples), and
[NIST h5wasm](https://github.com/usnistgov/h5wasm). NIST/HDF5 notices remain with
the separately installed peer; the optional Node integration also includes its
h5wasm notice. No vendor package or SDK is reused.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Near-infrared measurements (NIRS) · Recording or file · Core · snirfDevice

`health-codec/files/snirf` · [Type declarations](../../../dist/files/snirf.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `snirfDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getNirs()` | `result.data.nirs` |
| `device.subscribe('nirs', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('nirs')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('nirs', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof snirfDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof snirfDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof snirfDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getNirs']>;
type Reply = Awaited<ReturnType<Device['getNirs']>>;
type NirsData = typeof result.data.nirs;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to Streams and recordings](../README.md#streams-and-recordings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
