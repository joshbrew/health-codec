# MRD2.2.1 Yardl MRI streams

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/MRD.md) · [API reference and types](#api-reference-and-types)

**Read MRI records from a file or network feed.** Select the supported MRD 2 format and the matching binary or line-by-line JSON reader.

**External resources** · [MRD format](https://github.com/ismrmrd/mrd/tree/5ca61525e776a2b374c0350ac4a5f2fd46ccb827)

<details>
<summary>Supported formats and testing limits</summary>

MRD2.2.1 Yardl binary/NDJSON and optional file/TCP worker

Pinned typed schema/stream variants and bounded reader checked. Actual MRI producer, model and platform acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Imaging](#setup) | File or network feed · Core | Read, subscribe, save messages |
| [Imaging](#option-1) | Recording or file · Node | Read, subscribe, save messages |
| [Imaging](#option-2) | Network feed · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read imaging once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Imaging · File or network feed · `mrdDevice`

#### Setup

[Find the connection settings and examples](../../../docs/imaging/MRD.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. `MrdDeviceOptions`. |
| `setup` | Pass the file or connection settings that your reader expects. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mrdDevice } from 'health-codec/clinical/mrd';

export async function runSensor({ options, setup }) {
  const sensor = mrdDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getImaging();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `imaging`. Look for `kind`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind` |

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
const live = device.subscribe('imaging', (data) => {
  console.log(data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 1) {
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
const live = device.subscribe('imaging', {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `mrdDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Imaging · Recording or file · Node · mrdFileDevice</summary>

### Imaging · Recording or file · `mrdFileDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/imaging/MRD.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | The value passed to the connection function when the driver starts. Include `path`, `format`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mrdFileDevice } from 'health-codec-node/mrd';

export async function runSensor({ setup }) {
  const sensor = mrdFileDevice();
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getImaging();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `imaging`. Look for `kind`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind` |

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
const live = device.subscribe('imaging', (data) => {
  console.log(data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 1) {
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
const live = device.subscribe('imaging', {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `mrdFileDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Imaging · Network feed · Node · mrdTcpDevice</summary>

### Imaging · Network feed · `mrdTcpDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/imaging/MRD.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | The value passed to the connection function when the driver starts. Include `host`, `port`, `format`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mrdTcpDevice } from 'health-codec-node/mrd';

export async function runSensor({ setup }) {
  const sensor = mrdTcpDevice();
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getImaging();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `imaging`. Look for `kind`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind` |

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
const live = device.subscribe('imaging', (data) => {
  console.log(data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 1) {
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
const live = device.subscribe('imaging', {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `mrdTcpDevice`](#api-3)

</details>

<!-- end overview -->

[Guide](../../../docs/imaging/MRD.md) · [integration.json](integration.json) · [model.ts](model.ts) · [types.ts](types.ts) · [schema.ts](schema.ts) · [binary.ts](binary.ts) · [ndjson.ts](ndjson.ts) · [stream.ts](stream.ts) · [device.ts](device.ts)

Owns the independent newer MRD protocol reader:83 reachable schema definitions,22 mixed stream variants and the separate noise covariance protocol. Pinned schema JSON,field documentation and MIT license live in schema/. The development generator reads inert JSON without importing upstream libraries.

Public `health-codec/clinical/mrd` supplies browser-compatible types,raw/native records and the common typed imaging handle. Optional Node file/TCP workers live in the matching add-on folder. Established [ISMRMRD](../ismrmrd/README.md) binary/HDF5/XML are separate formats;no aliases,clock conversion,filename guessing or reconstruction/control workflow is inferred.

<!-- generated driver guide -->

## MRD2.2.1: Yardl binary and NDJSON

`health-codec/clinical/mrd` independently reads the newer [MR Raw Data format](https://github.com/ismrmrd/mrd/tree/5ca61525e776a2b374c0350ac4a5f2fd46ccb827). It covers both Yardl binary1 and NDJSON1, all 83 reachable schema definitions, all 22 mixed stream variants, and the separate `MrdNoiseCovariance` protocol. Core imports have no runtime dependencies. `health-codec-node/mrd` adds owned file/read-only TCP workers using Node built-ins.

This is a distinct protocol from established [ISMRMRD fixed messages](../../../docs/imaging/ISMRMRD.md), [HDF5 containers](../../../docs/imaging/ISMRMRD-HDF5.md) and [XML metadata](../../../docs/imaging/ISMRMRD-XML.md). The format cannot be inferred from a `.mrd` suffix. Callers explicitly select `format:'binary'|'ndjson'` and optionally `protocol:'Mrd'|'MrdNoiseCovariance'`. No earlier fallback, automatic schema migration or timestamp conversion occurs.

## Few-line setup

```js
import { createHealthApi } from 'health-codec/api';
import { mrdFileDevice } from 'health-codec-node/mrd';

const api = createHealthApi({ scan: mrdFileDevice() });

const scan = await api.start('scan', {
  path: '/absolute/authorized/recording.mrd',
  format: 'binary',
});

try {
  for await (const result of scan.stream('imaging')) {
    if (result.status !== 'ok') throw new Error(result.status);
    const record = result.data.imaging;
    if (record.kind === 'data' && record.data.kind === 'acquisition') {
      const acquisition = record.data.value;
      const complexSamples = acquisition.data.data; // Float32Array,interleaved real/imaginary
      const timestampNs = acquisition.head.acquisitionTimeStampNs; // bigint | null
    }
  }
} finally {
  await api.close();
}
```

Use `mrdTcpDevice()` with `{host:'127.0.0.1',port:9002,format:'binary'}` for a host-authorized native stream. The TCP endpoint must be an explicit IPv4/IPv6 literal. Plain read-only TCP has no discovery, login, commands, TLS, reconnect, replay or reconstruction job submission. Configure access and any secure tunnel in the host application. Schema and record reads begin only on the first getter/stream demand; setup opens the source without prefetching it.

`scan.getImaging()` reads one next native record. `stream('imaging')` preserves every record, including schema/header/intermediate/Pulseq records; it does not filter or normalize these into reconstructed images. `.api.connection()` exposes the exact `MrdRecording` with `messages`, `stats()`, `closed` and `close()`. The common envelope's raw value is the native record, which retains serialized bytes. No `.specific` alias exists.

Browser/File and host-owned sources use the same core parser:

```js
import { openMrd, mrdBlobSource } from 'health-codec/clinical/mrd';

const recording = openMrd(mrdBlobSource(file), { format: 'ndjson' });
for await (const record of recording.messages) {
  /* typed MrdRecord */
}
```

`mrdDevice({open})` adapts a host's source/workflow into the same lifecycle. A source implements `read(maxBytes,signal)` returning1..maxBytes owned or safely snapshot-able bytes, or `null` at EOF, and `close()`. Core snapshots each packet; source implementations must honor cancellation/close and impose their own I/O deadlines. No filesystem path, WebSocket, native Bluetooth or SDK is accessed by a browser import. Use your existing application worker for large browser parses; the module does not launch a worker for every metadata/sample object.

For an existing backend, use `exposeHealthDevice(mrdFileDevice(),{path:authorizedPath,format:'binary'})` in its trusted `createDevices` registration, and the normal `connectHealthServer()` / `start()` / `stream('imaging')` remote workflow. [HTTP/socket adapters](../../../docs/api/SERVER.md) and worker hosts retain native metadata Maps, exact bigints and typed arrays through the bounded shared wire format. Client/server builds must both support its Map node tag. Server authorization, source ownership and request/path mapping remain host-controlled; no raw capture path or executable module is accepted automatically from a remote request. The network wire adds JSON/base64 overhead; use suitably bounded batches or a purpose-built binary transport for sustained large-volume acquisition.

## Native records and formats

The iterator emits a discriminated `MrdRecord`:

| `kind` | Typed contents |
| --- | --- |
| `schema` | Exact expected protocol/schema identity, selected format and raw serialized preamble |
| `header` | `MrdHeader | null`; experiment metadata is native typed data, not XML |
| `data` | Exact bigint `index` and `MrdStreamItem` `{kind,value}` union |
| `noiseCovariance` | `MrdNoiseCovariance`; only in the explicitly selected separate protocol |
| `end` | Binary stream terminator bytes, or empty bytes after clean NDJSON EOF / fixed noise record completion |

Every record includes an owned exact `raw:Uint8Array`. Concatenating emitted raw portions reconstructs all consumed input. In binary streams, a block-count varint belongs to the first data record in that block; later records in the same block omit it. Individual `raw` records are therefore byte-preserving portions of a protocol, not independently framed files. The full schema preamble and null/non-null header are never silently dropped.

Binary uses `yardl` magic, a fixed little-endian int32 version 1, an unsigned-varint UTF8 schema string, then the protocol steps. Schema text must match the pinned writer byte-for-byte. Integers use unsigned varints or signed ZigZag as specified; unions use byte tags; floats/complex components use LE fixed-width bytes. Optional0/1 markers are checked. Stream blocks can contain multiple values or one value at a time, and terminate with a zero block count. Unknown schema/version/tag fails rather than guessing a record length or skipping bytes. Payload widths do not use C `size_t` or host padding.

The noise protocol has its own schema and single record, with no mixed-stream count/terminator. After a binary terminator/fixed protocol completes, already-buffered trailing bytes reject; the parser closes its owned source without probing future TCP bytes. For complete external captures, the host must enforce message/session boundaries. A protocol without its required binary terminator is truncated. Core has no implicit EOF-acceptance switch.

NDJSON contains a `yardl` schema/version line, then `header` and repeated `data` lines, or one `noiseCovariance` line. Object-key order is irrelevant to schema matching, array order is significant, and all expected schema definitions must agree. Data records use schema camelCase names rather than Python's snake_case attribute names. Required fields must be present; missing optional fields become null. Unknown fields, duplicate object keys, extra union members, incorrect shapes and coercions reject. This is a strict receiver profile for pinned writer output; it does not reproduce every permissive Python `from_json` behavior or accept arbitrary older schemas/default omissions.

Each NDJSON line must end with LF; CRLF works and remains exact in raw bytes. Blank lines, trailing partial lines, BOM, other encodings and invalid UTF8 reject. A clean EOF after the required header is a valid empty mixed stream; NDJSON has no count/checksum proving that future complete records were not lost. The pinned Python writers emit `NaN`, `Infinity` and `-Infinity` as JSON numeric tokens; the reader explicitly supports this Yardl dialect for float fields. Ordinary `JSON.parse` alone cannot safely read it. Integer lexemes are parsed directly to bigint when required, without first rounding through a JavaScript number; fractional/exponent/string spellings for integer fields reject. No executable code, entity/schema resolver or dynamic model evaluation is used.

## All22 stream variants

| Native union tag | Data boundary |
| --- | --- |
| `acquisition` | Full acquisition header, complexfloat32 coil/sample data, optional phase and trajectory |
| `acquisitionPrototype` | Header template and shaped per-coil sample counts; no fabricated acquired samples |
| `waveformUint32` | Native waveform flags, IDs, ns clocks/interval and channel/sample uint32 array |
| `imageUint16`, `imageInt16`, `imageUint32`, `imageInt32` | Corresponding typed image samples, header and typed metadata map |
| `imageFloat`, `imageDouble` | Float32/64 image arrays |
| `imageComplexFloat`, `imageComplexDouble` | Interleaved complexfloat32/64 images |
| `acquisitionBucket` | Native data/reference acquisition lists, encoding statistics and waveforms |
| `reconData` | Recon assemblies with data/reference buffers, density, trajectory, shaped acquisition headers and sampling descriptions |
| `arrayComplexFloat` | Dynamic-rank complexfloat32 array; scalar/empty shapes preserved |
| `imageArray` | Seven-dimensional complex image data, structured image-header/metadata arrays and waveforms |
| `pulseqDefinitions`, `pulseqBlocks` | Sequence definition data/custom map and ordered block vector |
| `pulseqRfEvent`, `pulseqArbitraryGradient`, `pulseqTrapezoidalGradient`, `pulseqAdcEvent`, `pulseqShape` | Full pinned event fields/units and shaped sample arrays; all are inert data |

Pulseq support means decoding sequence descriptions. It does not upload, validate for hardware safety, execute sequences or control MRI hardware. Reconstruction intermediates remain intermediate data; no reconstruction engine, coil combination, beamforming or clinical result is implied.

## Thorough types and array access

Generated `MrdHeader`, `MrdAcquisition`, `MrdImageFloat`, `MrdWaveformUint32`, `MrdReconData`, `MrdNoiseCovariance` and all other reachable schema definitions have concrete fields and JSDoc derived from the pinned source. Public generic aliases such as `MrdImage<'float32'>` use numeric datatype tokens. Concrete stream unions narrow their shapes, sample typed arrays and complex component counts. No catch-all `any` payload is substituted for reconstruction or Pulseq variants.

```ts
if (record.kind === 'data' && record.data.kind === 'imageComplexDouble') {
  const image = record.data.value;
  image.data.data; // Float64Array
  image.data.components; // 2
  image.data.shape; // readonly [bigint,bigint,bigint,bigint]
  image.meta; // ReadonlyMap<string,readonly MrdImageMetaValue[]>
}
```

`MrdNumericArray<K,Shape>` is `{kind:'numeric',type,shape,data,components}`. Shapes are exact bigint dimensions in native C order; the last axis varies fastest. Float/complex payloads are bulk decoded; integers are decoded from native varints before placement in the matching typed array. Complex data is interleaved real, imaginary, real, imaginary; shape element counts exclude that component factor. Rank0 means one scalar; zero dimensions preserve empty arrays, including large unused dimensions without unsafe narrowing. No automatic axis transpose, coil/channel mapping, calibration or geometric transformation occurs.

`MrdObjectArray<T,Shape>` is `{kind:'objects',shape,data:readonly T[]}` in the same flat order. It covers native acquisition/image headers and metadata maps in reconstruction arrays. Binary decoding follows field serialization, not NumPy/C++ ABI memory offsets. `ImageMeta` values retain tagged `string`, `int64` or `float64` unions; maps avoid `__proto__` collisions and preserve entry order. Duplicate serialized map keys reject because projecting them into a Map would lose values; raw bytes remain authoritative for accepted records.

All native 64-bit integers and flags are bigint; 32-bit integers remain range-checked numbers. Flag constants such as `mrdAcquisitionFlags.isNoiseMeasurement` are **bit masks**, unlike the earlier API's one-based positions. Unknown numeric enum values/flag bits remain numeric/bigint; unknown NDJSON symbolic names reject. `null` stays distinct from zero. Float32 rounding, non-finite values and signed zero are retained; binary raw/typed bulk floating data retain the original component bits, while NDJSON has no NaN payload-bit representation.

Acquisition/image/waveform nanosecond fields remain the producer's clock domain. A field name ending in `Ns` does not establish Unix/UTC time or synchronization. `time` is exact wall-clock nanoseconds since midnight within one day; NDJSON accepts the reference writer's HH:MM:SS[.1..9digits] spelling without silently truncating extra precision. `date` returns `{daysSinceEpoch:bigint,lexical?:string}`; NDJSON also retains its original spelling. There is no JS Date/timezone conversion. Binary dates are retained as native signed day counts; NDJSON calendar values are checked before conversion. Identity, matching experiment/encoding references and cross-array shape relationships remain host decisions, not inferred clinical associations.

## Bounds,ownership and threading

| Option / resource | Default / maximum |
| --- | --- |
| `maxRecordBytes` | 16 MiB /256 MiB, per emitted raw record or NDJSON line |
| `maxDecodedBytes` | 64 MiB /256 MiB, typed allocations plus conservative object/token charges per record |
| `maxSchemaBytes` | 1 MiB /16 MiB; NDJSON limit includes the schema-line envelope |
| `maxStringBytes` | 1 MiB /16 MiB per decoded UTF8 string |
| `maxValues` | 1,048,576 /8,388,608 aggregate container entries, elements and JSON tokens per record |
| `maxChunkBytes` | 64 KiB /16 MiB per source packet |
| `maxDimensions` | 16 /32 |
| `maxDepth` | 64 /128 for model/JSON nesting |
| Native `maxFileBytes` | 32 GiB /1TiB |
| Native initialization/per-complete-record `timeoutMs` | 30s /120s |
| TCP `connectTimeoutMs` | 10s /120s |
| TCP `maxBufferedBytes` | 1 MiB /16 MiB, minimum 64 KiB |
| Pending reads / prefetch / SDK downloads | One /none /none |

Binary shapes/products, string lengths, varints and sample allocations are checked before narrowing/allocating payload arrays. The raw capture buffer grows geometrically and coalesces primitive bytes; it does not retain one object/view per varint byte. Reads span only bounded packets and one in-progress record. A record has owned raw bytes plus separate typed/native data; bulk float reads may also temporarily hold a contiguous payload and a growing raw scratch buffer. Byte/element budgets bound these components, not universal process RSS or allocator/JavaScript overhead. NDJSON additionally holds a bounded text/token tree before projection, and conservative charges may reject it sooner than binary for the same logical data. Raise explicit budgets only when that workload is intended.

Native routes own one worker, transfer each distinct raw/numeric ArrayBuffer once, and retain Maps/bigints through structured clone. They use no HDF5, Python, FFI, GPU or third-party transport runtime. The parent checks initialization/complete-record deadlines on response delivery as well as timers; consumer pauses are excluded. Slow/dribbling input cannot indefinitely reset a record deadline. A custom core source must cooperate with its signal/close; the Node routes terminate their owned worker on close/abort/error/timeout to release files/sockets.

The generic demo server retains its existing8 MiB encoded-result ceiling, including JSON/base64 overhead; direct file/TCP APIs use the independently configurable record limits above. Metadata support does not imply that an arbitrarily large MRI volume fits in one demo-server reply. Existing custom HTTP/socket hosts can choose their own bounded response/binary pipeline around the direct reader without reducing local device/data access.

Breaking a direct `messages` loop closes its source. Common streaming follows the normal shared lifecycle:stop/disconnect the handle when the session is no longer needed. Close is idempotent; one outstanding next is enforced instead of queuing requests. Final protocol completion releases owned state. Fixed errors are `MrdError` with `input`, `format`, `version`, `schema`, `value`, `bounds`, `truncated`, `busy`, `closed`, `aborted`, `io`, `timeout`; source/participant/file diagnostics are not included in messages. The host must keep opened files unchanged and enforce path, source ownership, permissions and retention.

## Source audit and validation limits

The schema/source pin is `ismrmrd/mrd@5ca61525e776a2b374c0350ac4a5f2fd46ccb827`, version 2.2.1. Inert protocol JSON was extracted by Python AST literal parsing, without importing downloaded source. The repository development generator `scripts/generate-mrd.py --check` verifies the checked-in descriptor/type generation. Pinned protocol JSON, field documentation and upstream MIT license are bundled in `src/integrations/mrd/schema/`. Browser/Node runtime parsing uses only generated JS, not Python, YAML or upstream SDKs.

`scripts/import-mrd-schema.py CHECKOUT --check` reproducibly checks the bundled schema/docs/license against an explicit upstream checkout, verifying three fixed source digests before AST extraction. It never imports the checkout or downloads tools. Yardl's nonserialized computed helpers such as rows/coils/sample counts are represented by native array shapes rather than duplicate state or fabricated serialized fields.

Independent compatibility fixtures use the pinned unmodified official Python binary/NDJSON writers and readers with an already-installed development NumPy. Eight full protocol captures cover all 22 variants, both protocols, block-list versus iterator framing, all 8 image datatypes, exact integer/date/time/complex/non-finite values and structured NDJSON arrays. This Python code is a test oracle, not a runtime dependency or implicit installer.

The pinned Python binary writer fails on nonempty structured acquisition/image-header arrays:generated model/serializer nested optional layouts differ, and its NumPy record writer invokes object enum writers on NumPy scalar fields. The fixture generator leaves those binary arrays explicitly empty instead of patching upstream code; the NDJSON fixtures populate them. A ninth binary capture independently assembles the documented reconstruction framing with unmodified reference scalar/header field writers to test a populated acquisition-header array. That supplemental capture is explicitly identified; it is not presented as an accepted unmodified complete-writer roundtrip. No native ABI layout is copied into this JS implementation.

Focused tests cover those fixtures, malformed input, bounds, raw preservation, browser Blob boundaries, strict public consumers, common handles, actual file/TCP workers, deadlines, cancellation, buffer transfers and absence of command writes. [Machine evidence](../../../evidence/coverage/mrd-coverage.json) records source/implementation digests and final counts. The Node add-on includes `examples/mrd-read.mjs FILE binary|ndjson [Mrd|MrdNoiseCovariance]`, which logs structural counts only.

Actual scanner/vendor/C++/MATLAB capture acceptance, older schemas/upgrade registries, newer MRD HDF5, writing/reconstruction, site identity/calibration and clinical use remain separate work. No patient files, real scanner or reconstruction backend were used. Continue with BIDS provenance, approved ultrasound RF/IQ and medical gateways in [the imaging roadmap](../../../docs/imaging/IMAGING.md).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Imaging · File or network feed · Core · mrdDevice

`health-codec/clinical/mrd` · [Type declarations](../../../dist/clinical/mrd.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `mrdDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof mrdDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof mrdDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof mrdDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Imaging · Recording or file · Node · mrdFileDevice</summary>

`health-codec-node/mrd` · [Type declarations](../../../../health-codec-node/src/mrd.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `mrdFileDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `MrdFileOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof mrdFileDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof mrdFileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-3"></a>

<details>
<summary>Imaging · Network feed · Node · mrdTcpDevice</summary>

`health-codec-node/mrd` · [Type declarations](../../../../health-codec-node/src/mrd.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `mrdTcpDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `MrdTcpOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof mrdTcpDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof mrdTcpDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
