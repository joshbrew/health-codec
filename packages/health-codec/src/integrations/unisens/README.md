# Unisens 2.0 recordings

<!-- generated overview -->

[All drivers](../README.md) / [Streams and recordings](../README.md#streams-and-recordings) · [Detailed guide](../../../docs/files/UNISENS.md) · [API reference and types](#api-reference-and-types)

**Replay several signals saved together in a study folder.** Open the Unisens description file with the data files it references. Select the entries to read.

**External resources** · [Unisens format](https://docs.movisens.com/Unisens/UnisensFileFormat/)

<details>
<summary>Supported formats and testing limits</summary>

Unisens2.0 manifest/binary/CSV/XML and Node directory reader

Typed per-entry finite/common/worker and path checks. Actual exporter/model/calibration and throughput pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | Recording or file · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Recording or file · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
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

### Choose a reading · Recording or file · `unisensDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/files/UNISENS.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `UnisensMapping`. |
| `input` | The data or connection your app gives the driver. Include `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { unisensDevice } from 'health-codec/files/unisens';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = unisensDevice(mapping, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, input, metric, request })`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select an entry and check its channel names, data type and sample rate. Handle indexed events separately from uniform samples.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `blocks`, `readRaw`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `unisensDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Recording or file · Node · unisensDirectoryDevice</summary>

### Choose a reading · Recording or file · `unisensDirectoryDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/files/UNISENS.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `UnisensMapping`. |
| `options` | Settings for this driver. Include `path`, `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { unisensDirectoryDevice } from 'health-codec-node/unisens';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = unisensDirectoryDevice(mapping, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, metric, request })`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select an entry and check its channel names, data type and sample rate. Handle indexed events separately from uniform samples.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `blocks`, `readRaw`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `unisensDirectoryDevice`](#api-2)

</details>

<!-- end overview -->

[integration.json](integration.json) records format, directory, ownership and shared-parser pointers. The [full guide](../../../docs/files/UNISENS.md) lists exact metadata/block types, binary/CSV/XML layouts, source clocks, optional physical projection, resource limits and validation gates. The public format entry is `health-codec/files/unisens`; built-in Node filesystem access stays in `health-codec-node/unisens`.

<!-- generated driver guide -->

## Unisens recordings

Import `health-codec/files/unisens`; use `health-codec-node/unisens` for an explicitly selected local directory. This independent reader covers Unisens 2.0 manifests, continuous signals, timestamped values, events, binary/CSV/XML data and bounded raw access to declared custom files. It adds no Java, Python, native SDK, archive or database backend. A dataset's manifest remains the authority for data types, channel order, calibration and independent sample clocks.

The [published format documentation](https://docs.movisens.com/Unisens/UnisensFileFormat/) and [reference source pinned at ffd4640a5db9dec236fd2eca82fe983456d923f4](https://github.com/Unisens/unisens4java/tree/ffd4640a5db9dec236fd2eca82fe983456d923f4) establish the contracts. The reference has LGPL-3.0-or-later licensing; no Java implementation/runtime or vendor sample recording is redistributed. New JavaScript code follows factual layouts/defaults, and development-only Python `struct` vectors independently exercise all ten declared numeric types. [Coverage evidence](../../../evidence/coverage/unisens-coverage.json) records audited source blobs and remaining exporter/hardware gates.

## Minimal application use

Map verified manifest IDs to familiar getters. Data-type pins generate precise array hints and are checked before readiness. Names such as `ecg` do not guess a filename, source model, channel or unit.

```js
import { createHealthApi } from 'health-codec/api';
import { unisensDevice, unisensFiles } from 'health-codec/files/unisens';

const board = createHealthApi({
  recording: unisensDevice(
    {
      ecg: { id: 'ecg.bin', dataType: 'int16' },
      accelerometer: { id: 'acc.bin', dataType: 'int16' },
      events: { id: 'markers.csv' },
    },
    {
      source: {
        targetUserId: 'authorized-owner',
        connectionId: 'capture-1',
        deviceId: 'recording-1',
        transport: 'file',
      },
      open: () =>
        unisensFiles(headerBlob, {
          'ecg.bin': ecgBlob,
          'acc.bin': accBlob,
          'markers.csv': markersBlob,
        }),
      parser: { rowsPerBlock: 1024 },
    },
  ),
}).device('recording');
await board.start({});

try {
  for await (const reading of board.stream('ecg')) {
    if (reading.status === 'ok')
      await consume(reading.data.ecg, reading.raw);
  }
} finally {
  await board.disconnect();
}
```

Each selected entry has its own reader key and cursor. ECG and acceleration at different rates remain independent; no implicit resampling, cross-file row alignment or merged master clock is created. A common definition maps each file ID once. Different modalities can be read concurrently within the native read budget. `channels:[{index:0,name:'x'}]` optionally pins/selects original channel positions and labels. Omit it to retain every channel. `fromRow`/exclusive `toRow` select a finite range of rows for that entry.

Numeric mappings support EEG, ECG, EOG, EMG, PPG, EDA, temperature, pressure, blood pressure, respiration, heart rate, HRV, oxygen saturation, accelerometer, gyroscope, magnetometer, activity, power and NIRS. Only selected getters appear on the handle. These are application projections of verified entries, not blanket claims about every recorder's available physiology. `events` selects one event entry; native tools can independently inspect all other entries.

## Native API and sources

```js
import { openUnisens, unisensFiles } from 'health-codec/files/unisens';

const recording = await openUnisens(unisensFiles(headerBlob, filesById));

try {
  const header = recording.metadata();
  for await (const block of recording.blocks('ecg.bin', {
    fromRow: 0,
    toRow: 10000,
  })) {
    await consume(block);
  }
  const originalBytes = await recording.readRaw('extra.log', 0, 1024);
} finally {
  await recording.close();
}
```

`createUnisens(sourceOrFactory,options)` returns an immediate owned recording with a `ready` promise. A factory receives the session `AbortSignal`; late acquisition and cleanup remain inside the same deadline/ownership mechanism. `openUnisens(source,options)` awaits a supplied source and closes on setup failure. The common handle exposes this recording through `.api.connection()`, plus its typed `read(id)` cursor. `.api.stats()` and `.api.lastCloseResult` retain coordinator diagnostics. There is no compatibility alias or second wire format.

`UnisensSource` provides `header`, `openEntry(id,signal)` and optional dataset `close()`. `closed`, if supplied, must become true after confirmed cleanup. `openEntry` receives only a manifest-declared validated filename. Inputs are `Uint8Array`, immutable `Blob`, or `BinaryFileSource` with a safe integer `size` and exact `read(offset,length,signal)` results. Source functions are trusted host capabilities; no URLs, schema locations or remote setup paths become automatic reads.

`unisensFiles(header,filesById)` supplies a browser-friendly source. It captures the file map. Byte-array content snapshots on first access, while Blob data stays lazy and immutable. Header bytes are read once under a separate bound; data files open only when selected. This is not an atomic snapshot of a mutable multi-file producer. Use completed recordings or a host source with its own snapshot guarantees.

## Expected metadata

`UnisensHeader` includes `version:'2.0'`, `measurementId`, untouched `timestampStart`, optional `duration`/`comment`, all entries, logical groups and their references, optional custom-attribute keys/values, complete namespace-aware XML `node`, and original `raw:Uint8Array` header bytes. Repeated custom attributes and foreign extension nodes/attributes remain visible in their source order. Context/schema references are retained as metadata; they are never fetched or executed.

Each `UnisensEntry` contains:

| Fields | Meaning |
| --- | --- |
| `kind`, `id` | Signal, values, event or custom; ID is the declared data filename |
| `name`, `contentClass`, `source`, `sourceId`, `comment` | Original optional recorder metadata; no device identity attestation |
| `sampleRate` | This entry's own sample/time base, required and positive for numeric/event entries |
| `dataType`, `unit`, `channels` | Declared numeric type, optional source unit and channel names in stored order |
| `baseline`, `lsbValue`, `adcZero`, `adcResolution` | Original optional calibration/ADC fields, without default physical scaling |
| `typeLength`, `commentLength` | Binary event field widths; absent values use reference defaults 1 and 10 bytes |
| `format` | Binary/CSV/XML/custom, effective byte order/separators and original format attributes |
| `node` | Original parsed entry subtree, including custom attributes/extensions and attribute absence |

Binary default byte order is `LITTLE`; the native spelling is `endianess`, and explicit `BIG` is supported. CSV defaults are semicolon and decimal point; comma/semicolon/tab field separators, decimal comma/point and the reference's literal `\t` separator representation are accepted. A field separator equal to the decimal separator is rejected. Native metadata spelling/case is not silently corrected. XML metadata namespaces/version are pinned to Unisens 2.0; this is a focused semantic reader, not a general XSD validation engine.

IDs follow the schema's ASCII filename profile, with additional cross-platform rejection of traversal, drive/URL syntax, trailing dots and reserved device basenames. Duplicate entry IDs and unresolved/duplicate groups fail. Calendar fields and explicit offset ranges are checked without using the computer's timezone. Unknown data types/formats do not trigger a guessed decoder.

## Data blocks

All blocks have `entry`, zero-based `firstRow`, `rowCount`, `done` and native `raw`. `done` means the checked end of the requested range, not a clinical validity claim. Empty entries/ranges yield one terminal zero-row block. A completed stream needs no EOF polling request. Explicit bounded text ranges stop at their requested boundary and do not assert that the unrequested remainder was validated.

Numeric blocks have `kind:'signal'|'values'`, a discriminating `dataType`, ordered `channels[]` with `name`/`digital`, optional `physical`, and sample stamps for values entries. Binary rows are decoded exactly in stored channel order. No filtering, baseline removal, resampling, native count narrowing, packet deduplication or artifact rejection occurs implicitly.

| Declared type | Digital output |
| --- | --- |
| `int8` / `uint8` | `Int8Array` / `Uint8Array` |
| `int16` / `uint16` | `Int16Array` / `Uint16Array` |
| `int32` / `uint32` | `Int32Array` / `Uint32Array` |
| `float` / `double` | `Float32Array` / `Float64Array` |
| `int64` / `uint64` | `BigInt64Array` / `BigUint64Array` |

The published overview lists eight common types; the pinned XSD also declares signed/unsigned 64-bit integers. Those use their exact eight-byte representation here, without copying reference implementation overflow bugs. The audited Java writer does not implement every declared 64-bit route; real exporters still need acceptance. Text entries without a declared type use Float64 parsing consistent with their numeric XML schema. Original numeric lexemes remain in raw text records. Integer range checks and finite Float32 overflow checks prevent silent wrapping; explicit IEEE NaN/infinity values retain their native meaning and source representation.

Binary signal rows are channel-interleaved. Binary values rows begin with an eight-byte signed sample stamp followed by the declared channel values. Binary event rows contain the signed stamp, fixed-width type bytes and fixed-width comment bytes. Both byte orders are supported. Exact stride/row boundaries are checked; partial final rows fail. Historical malformed writer widths are not automatically repaired or autodetected.

`physical:true` explicitly adds separate Float64 arrays using `(digital - baseline) * lsbValue`. Both calibration fields must be present. `adcZero` is retained and is not substituted for the baseline. Original digital arrays and raw bytes remain available. A 64-bit integer outside the exact Number range cannot be silently narrowed for physical projection; that projection rejects while exact native reads/raw access remain available in a recording opened without it. Source units are retained; no unit conversion or original acquisition precision is inferred.

For binary blocks, `raw` is the exact original byte range. For CSV it is an array of original parsed cells and line positions; for XML it contains original selected subtree text and parsed nodes. These are explicit text-record views, not byte-for-byte copies of outer file framing. Use `readRaw(id,offset,length)` for exact CSV quoting/newlines/BOM, XML prologues/comments or custom bytes. Custom files are not interpreted or executed.

CSV has no inferred header row. The shared bounded CSV lexer preserves empty/quoted cells, escaped quotes and multiline quoted content. Numeric/event column counts are checked. CSV stamps follow the reference's signed 64-bit integer contract. XML row roots accept the schema-defined namespace or the audited Java writer's unqualified representation, retaining the original namespace in raw nodes; both feed the same block model. Foreign namespaces, nested numeric values, external entities and unexpected row elements fail rather than selecting a different meaning.

## Source clocks and events

Continuous signals use `firstRow` with their own `entry.sampleRate`; the reader does not allocate a redundant timestamp for every sample. Values/event stamps are in that entry's sample/time base, not milliseconds or UNIX time. Binary stamps remain `BigInt64Array` or bigint event fields. Textual signed integer stamps remain bigint where exact, and XML schema double stamps can be fractional; their original lexemes stay raw. Order, duplicates, negative/backward stamps and original precision remain present. No sorting, interpolation or clock repair is performed.

`timestampStart` stays the original calendar string, including fractional seconds and any explicit offset. A naive start during a DST overlap is not converted to UTC. Timezone custom attributes are preserved without silently resolving ambiguity or changing native timestamps.

Event blocks expose `events[]` with sample stamp, optional original stamp text, type/comment text when known, and binary type/comment bytes. The reference binary writer uses a platform-dependent encoding. The default therefore preserves those strings as bytes only. Explicit `eventTextEncoding:'utf-8'` or `'latin1'` enables decoding; UTF-8 is strict and Latin1 maps each byte directly. Only trailing zero padding is removed from the text view; original bytes remain.

Common `getEvents()` uses the existing `HealthEventBatch`. Known type strings become `code:{system:'unisens:event-type',value:type}`. Exact integer stamps use a sample clock with the entry rate; fractional XML stamps use an explicit source-owned device clock with the original sample-stamp lexeme. No host receipt time is substituted. Binary events without an explicit text decoding choice remain in batch raw data with no invented canonical code. Event comments, bytes, rows and terminal state remain in raw.

## Bounds, ownership and compute

Binary data uses bounded range reads and typed output blocks. CSV/XML stream through shared incremental parsers; text batching keeps one bounded lookahead row and does not preload the recording. Independent entries can be consumed at their native rates. No per-file worker/process, background reader or unbounded row cache is started. The existing acquisition/server worker can host the dataset, and the actual browser proof runs Blob parsing/common streams inside a module worker.

| Option | Default / accepted limit |
| --- | --- |
| `maxHeaderBytes` | 4 MiB / 1–16 MiB |
| `maxEntries`, `maxChannels` | 1024, 256 / 1–4096 each |
| `maxReadBytes` | 1 MiB / 1024–16 MiB; binary batch sizing also budgets decoded arrays |
| `rowsPerBlock` | 1024 / 1–65536 |
| `maxFileBytes` | 8 GiB / safe integer; text parsers also retain their format-specific limits |
| `maxTextRecordChars` | 1,048,576 / 64–16,777,216 UTF-16 code units |
| `maxConcurrentReads` | 8 / 1–64 outstanding native read/setup operations |
| `timeoutMs` | 30000 / 1–300000, per native setup/read operation |
| `closeTimeoutMs` | 2000 / 1–30000, bounded cleanup wait |

CSV supports at most 4096 columns, 100 million rows and 8 GiB; values rows include their stamp column. XML has bounded depth/token/record/node/event counts. Text limits are separate from raw read-byte limits: one large permitted text row can exceed a batch's estimated target. These limits are resource budgets, not claims of exact VM heap usage.

Same-entry consumers and overlapping `next()` calls reject busy. Excess read concurrency also rejects busy rather than creating a hidden queue. Metadata snapshots are owned copies; block descriptors are frozen so a caller cannot change future decoding. Cancellation/deadline faults close the session, fence late results and retain ownership until outstanding I/O settles and dataset cleanup acknowledges. A host that still reports open, failed cleanup or a stalled source returns `{forced:true}`. `close()` is idempotent and calls the owned source close once. Unsupported custom decoders/unsafe physical projections can reject without closing unrelated entries. A source failure never triggers automatic reopen/reconnect.

## Native directory and server

```js
import { unisensDirectoryDevice } from 'health-codec-node/unisens';

const definition = unisensDirectoryDevice(
  { ecg: { id: 'ecg.bin', dataType: 'int16' } },
  {
    path: trustedAbsoluteDirectory,
    source,
    parser: { rowsPerBlock: 1024 },
  },
);
```

`openUnisensDirectory({path,...parserOptions})` is the native convenience reader. The directory helper lazily opens read-only regular files, checks basename/real-path containment and pins file identity, size and mtime before/after each range read. Declared symlinks and changing files are rejected. `maxOpenFiles` includes the manifest handle, defaults to 64 and accepts 2–1024; exceeding it fails visibly. This is not an atomic filesystem snapshot or an operating-system capability sandbox against a malicious concurrent filesystem.

The [trusted registration example](../../../../health-codec-node/examples/unisens-devices.mjs) uses existing acquisition-worker HTTP hosting and `context.source()` attribution. Remote setup cannot select the directory, manifest IDs, data types, range pins or source owner. Typed arrays, bigints, raw records and canonical events use the existing wire format. See [SERVER.md](../../../docs/api/SERVER.md) and [BACKENDS.md](../../../docs/start/BACKENDS.md). No backend downloads or separate file server are required.

## Validation and remaining work

32 focused checks cover 27 core tests, four actual filesystem tests and one authenticated acquisition-worker HTTP proof. Another 19 shared XML regressions pass. Independent Python fixtures cover forty binary signal/value profiles (ten types × two byte orders × two entry families), both binary event byte orders and all three text entry families. Strict core/Node consumer checks verify pinned array types, canonical events and absent getters. The actual browser worker validates all forty binary profiles from Blobs, exact integers, finite independent cursors, naive calendar preservation and structured cloning.

Actual Movisens/current exporter recordings, device/firmware-specific acquisition/calibration provenance, sustained large-dataset/platform throughput and adversarial filesystem races remain acceptance work. No proprietary file formats, encrypted archives, archive extraction, automatic schema/context downloads, live tailing, dataset writing or UTC inference are claimed. [Movisens BLE](../../../docs/biofeedback/MOVISENS.md) remains a separate live route; this shared recording API can read declared Unisens exports without adding a vendor-specific duplicate format or pairing backend.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Recording or file · Core · unisensDevice

`health-codec/files/unisens` · [Type declarations](../../../dist/files/unisens.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `unisensDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `blocks`, `readRaw`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof unisensDevice>[0];
  input: Parameters<typeof unisensDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof unisensDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Recording or file · Node · unisensDirectoryDevice</summary>

`health-codec-node/unisens` · [Type declarations](../../../../health-codec-node/src/unisens.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `unisensDirectoryDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `blocks`, `readRaw`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof unisensDirectoryDevice>[0];
  options: Parameters<typeof unisensDirectoryDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof unisensDirectoryDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Streams and recordings](../README.md#streams-and-recordings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
