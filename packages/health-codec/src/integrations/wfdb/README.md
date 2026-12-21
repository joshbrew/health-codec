# WFDB waveform files / native annotations

<!-- generated overview -->

[All drivers](../README.md) / [Streams and recordings](../README.md#streams-and-recordings) · [Detailed guide](../../../docs/files/WFDB.md) · [API reference and types](#api-reference-and-types)

**Read waveform samples and the events marked in a recording.** Keep the header, signal files and any annotations together. Pick the signal and number of frames to read.

**External resources** · [PhysioNet WFDB guide](https://physionet.org/physiotools/wpg/) · [WFDB source](https://github.com/bemoody/wfdb/blob/de6b1d3981d69060e6a4d1b4e86375fb0d3ed2d1/lib/signal.c)

<details>
<summary>Supported formats and testing limits</summary>

Headers, waveform/annotation files, optional Node/FLAC backend

Independent encodings/annotation/source/reference and worker checks. Select FLAC explicitly. Actual dataset/producer acceptance remains.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Events](#setup) | Recording or file · Core | Read, subscribe, save messages |
| [Events](#option-1) | Recording or file · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read events once](#connect-and-read-once). Check the console for the result.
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

For FLAC records supply Python with SoundFile, NumPy and libFLAC.

### Events · Recording or file · `wfdbDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/files/WFDB.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. Include `frameCount`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { wfdbDevice } from 'health-codec/files/wfdb';

export async function runSensor({ options, setup, request }) {
  const sensor = wfdbDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEvents(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `startFrame`, `frameCount`, `parts`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents(request)` | `'events'` | `result.data.events` | `startFrame`, `frameCount`, `parts` |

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
const live = device.subscribe('events', (data) => {
  console.log(data?.startFrame, data?.frameCount);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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

[API reference and types for `wfdbDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Events · Recording or file · Node · wfdbDevice</summary>

### Events · Recording or file · `wfdbDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/files/WFDB.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | The value passed to the connection function when the driver starts. Include `headerPath`. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. Include `frameCount`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ setup, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { wfdbDevice } from 'health-codec-node/wfdb';

export async function runSensor({ setup, request }) {
  const sensor = wfdbDevice();
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEvents(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `startFrame`, `frameCount`, `parts`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents(request)` | `'events'` | `result.data.events` | `startFrame`, `frameCount`, `parts` |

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
const live = device.subscribe('events', (data) => {
  console.log(data?.startFrame, data?.frameCount);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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

[API reference and types for `wfdbDevice`](#api-2)

</details>

<!-- end overview -->

See [integration.json](integration.json) for file/codec/native route pointers and [the guide](../../../docs/files/WFDB.md) for setup, expected outputs, timing, calibration, annotation and acceptance boundaries.

This folder owns the independent header parser, all uncompressed native sample layouts, compact/AHA annotation decoders,FLAC metadata/explicit decoder seam, range/segment coordinator and common events definition. The optional Node package owns an explicit file-map worker and opt-in SoundFile process. No mandatory WFDB/Python library, automatic dataset fetch or scanner/device control is included.

Annotation export: the core owns structured compact/AHA encoders and validated byte-exact copying. The optional Node sink stages bounded chunks and atomically publishes a new exact path only after source completion. Existing destinations are never replaced. See the guide for format limits,source cancellation and filesystem requirements.

Application annotation reads share one HealthEventBatch data/raw shape through openWfdbAnnotations/readAnnotations. Browser and Node use one coordinator;source-native fields and EOF stay under raw. WFDB/AHA are external boundary codecs,not internal model versions. Persist batches with the existing health wire codec.

<!-- generated driver guide -->

## WFDB waveform files and annotations

<img src="../../../assets/icons/wfdb.svg" width="32" height="32" alt="Waveform recording files">

`health-codec/files/wfdb` reads explicitly supplied headers, waveform files and binary annotations in browsers/workers without runtime dependencies. `health-codec-node/wfdb` adds an owned file worker and an explicitly selected optional FLAC process. Neither route installs Python/WFDB/FLAC, fetches PhysioNet records, infers sibling files, decompresses archives or opens device/cloud accounts.

This is an independent reader for the stated file boundary. It is not a clinical classifier, a universal recording converter or proof of compatibility with every vendor export. Original counts, per-signal rates, missing flags, segment boundaries, calibration parameters and source timing remain visible.

## One internal model;external file codecs

Normal annotation reads use one authoritative `HealthEventBatch` with `data.events`, complete `raw` records and `done`. Browser and Node readers share one coordinator and the same event/clock types from `health-codec/api`. Native file formats are import/export adapters, not competing internal formats or schemas. They remain available for interoperability; further work on old format conventions is not the priority.

```js
import { openWfdbAnnotations } from 'health-codec/files/wfdb';
import { encodeHealthWire, decodeHealthWire } from 'health-codec/rpc/wire';

const reader = openWfdbAnnotations(selectedAnnotationFile, {
  format: 'wfdb', // source encoding only
  clockId: 'selected-record/annotator',
});
const batch = await reader.read({ limit: 128 });
console.log(batch.data.events); // common clock/code/channel shape
console.log(batch.raw); // full source fields and exact record bytes
const saved = encodeHealthWire(batch);
const restored = decodeHealthWire(saved);
await reader.close();
```

Node `recording.readAnnotations({annotator:'atr'})` returns this identical shape. An explicit binding may set `clockId` and `sampleRateHz`: `{path,format:'wfdb',clockId:'my-record/atr',sampleRateHz:500}`. Without an explicit clock ID, Node scopes it as `wfdb:<record>:<annotator>`; use an explicit unique ID when combining unrelated records with the same name. Compact source time-resolution notes populate canonical sample clocks. Conflicting supplied/source annotation rates fail. No annotation rate is guessed from a waveform header. AHA distribution times remain native segment milliseconds; AHA WFDB times remain sample indices. No rescaling to UTC or automatic code mapping occurs. `code.system` distinguishes `wfdb` from `aha`; source subtypes, native code bytes, serials, notes and reserved fields stay under `raw`.

Batches default to 128 source records, maximum 4096, with the shared8 MiB/default 64 MiB/hard memory budget. EOF remains a raw source record and sets `done`; it is not an ordinary event. One pending read, consumer backpressure, deadlines, failed-cursor fencing and cancellation are shared across browser/Node implementations. No idle polling or duplicate decoding pipeline is introduced. Low-level decoders/writers below describe external wire formats; use the canonical batch and existing health wire codec for application storage.

## Few-line native workflow

```js
import { createHealthApi } from 'health-codec/api';
import { wfdbDevice } from 'health-codec-node/wfdb';

const api = createHealthApi({ recording: wfdbDevice() });

const file = await api.start('recording', {
  headerPath: 'C:/approved/record.hea',
  signalFiles: { 'record.dat': 'C:/approved/record.dat' },
  annotations: { atr: 'C:/approved/record.atr' },
});
const result = await file.getEvents({ startFrame: 0n, frameCount: 1000 });
if (result.status === 'ok') {
  for (const part of result.data.events.parts) {
    if (part.kind === 'signals') console.log(part.channels);
  }
}
const notes = await file.api
  .connection()
  .readAnnotations({ annotator: 'atr', limit: 128 });
await api.close();
```

The common handle is `getEvents()`/`stream('events')`: a WFDB file can contain ECG, EEG, PPG, respiration, pressure or other channels, and a description alone does not establish a derived measurement. Every getter request names a frame range. There is no hidden shared waveform cursor or inferred heart-rate/EEG channel selection. Native `readSignals`, `verifyChecksums` and Node `readAnnotations` hints remain available through `.api.connection()`.

`file.stream('events', { startFrame:0n, frames:10000n })` advances finitely under consumer demand. Default batches are 1024 frames; the definition reduces that size to fit native multirate output budgets. `wfdbDevice({batchFrames:...})` changes that target. All signal channels remain in each part, without averaging to a common rate.

## Browser, Blob and host-owned ranges

```js
import { openWfdb, wfdbPhysical } from 'health-codec/files/wfdb';

const recording = await openWfdb({
  header: selectedHeaderFile,
  files: { 'record.dat': selectedSignalFile },
});
const block = await recording.readSignals({
  startFrame: 0n,
  frameCount: 500,
});
const part = block.parts.find((p) => p.kind === 'signals');
if (part) {
  const channel = part.channels[0];
  const counts = channel.digital; // Int32Array, all source counts preserved
  const physical = wfdbPhysical(channel); // explicit owned Float64 projection
}
await recording.close();
```

Inputs are Uint8Array, Blob/File, or `BinaryFileSource` `{size,read(offset,length,signal)}`. Byte inputs intentionally snapshot once; Blob/range sources read only checked ranges. A custom source must return exactly the requested owned bytes and cooperate with cancellation. Logical close/abort fences late completion; the host owns closing its supplied range/file resources. The optional Node worker instead owns and releases its file descriptors.

Every filename must have an exact mapping. A header string such as `../../other.dat` or a URL grants no filesystem/network access; absent bindings fail `missing`. Node paths must be explicitly supplied absolute paths. The host chooses ownership, authorization and source stability before import. This does not create or change sharing permissions, select a patient or upload records to Drive.

For an unknown header length (zero/omitted `nsamp`), supply `frames:1234n` explicitly. A declared nonzero length must match any supplied override. The reader never counts final packing padding as genuine samples or treats a growing stream as a completed finite recording. Header-only inspection uses `parseWfdbHeader(bytes)` and does not open any signal files.

## Supported data and precise outputs

| Format | Native storage | Digital output |
| --- | --- | --- |
| `8` | Signed 8-bit first differences | Accumulated per signal, including its samples within each frame; source initial values retained |
| `16`, `61` | Signed 16-bit, little/big-endian | Original signed counts |
| `24`, `32` | Signed 24/32-bit little-endian | Original signed counts, no float conversion |
| `80`, `160` | Offset binary 8/16-bit | Signed counts after the specified encoding offset only |
| `212` | Two packed signed 12-bit values per three bytes | Original signed counts, including requests beginning inside a packed group |
| `310`, `311` | Distinct three-value packed signed 10-bit layouts | Original signed counts; unused storage bits remain in raw bytes |
| `508`, `516`, `524` | FLAC up to 8/16/24-bit, explicit backend | Exact counts and native compressed-source sample metadata; no fabricated raw byte range |
| `0` | Null/virtual signal | Zero placeholder counts with every validity byte zero; no source file is fabricated |

All channel arrays use Int32Array, including lower-bit encodings. Each channel has its own `valid` Uint8Array, native `signal` metadata, `sampleRateHz`, `startSample` and `alignment:'stored'`. Native missing sentinels remain in `digital`; the mask identifies them. Format8 has no separate stored missing sentinel. Null signals and gap segments remain explicit.

`WfdbBlock.parts` contains native `signals` parts and `gap` parts. Signal parts include the exact header, local/global frame positions, signal metadata and per-file raw encoded ranges. Packed range `sampleOffset` identifies the requested first scalar within the retained boundary packing bytes. Preambles/byte offsets, multiplexing and multiple samples per frame are respected; source preamble bytes are not returned as waveform data.

The typed header retains record/frame/counter frequencies and lexical forms, local base date/time, 64-bit-capable bigint frame counts, source signal/segment lines, comments, info strings, ignored extra lines and exact UTF-8 bytes/text. Signal hints expose gain/baseline/unit, ADC resolution/zero, initial value/checksum/block size, native filename/format, samples per frame, positive skew and byte offset. Missing/defaulted values are explicit. Counter frequency and local calendar strings do not authenticate a clock, establish timezone or identify a patient.

`wfdbFrameTime(header,frame)` returns an exact rational relative time from the lexical frame frequency. It does not use annotation time-resolution notes, host wall time, calendar timezone or channel skew. Native annotation time is a separate integer clock. A channel's `startSample` is local to that stored segment; use the containing part's global `startFrame` for root-record positioning.

## Calibration, skew and checksums

Raw reads perform no deskewing, resampling, gap interpolation, signal-label inference, ADC calibration or clinical interpretation. Multiple samples per frame remain separate samples at `frameRateHz*samplesPerFrame`; a positive `skewSamples` stays in the native signal metadata. Leading samples are not removed and tail samples are not invented.

`wfdbPhysical(channel)` explicitly computes `(digital-baseline)/gain` into owned Float64Array values; missing samples become NaN there only. Missing/zero gain remains **uncalibrated**, producing NaN unless `useConventionalGain:true` explicitly selects WFDB's conventional 200-count fallback. The result still reports `calibrated:false`. Missing units remain null; the conventional `mV` default is exposed separately rather than silently asserting a calibrated voltage. Native gain text and original digital counts remain authoritative.

`recording.verifyChecksums()` performs an explicit independent full stored-count pass. Results are `match`, `mismatch`, `absent`, `not-applicable` for null signals, or `length-unspecified` when the native header did not declare a finite length. Partial/range reads do not claim checksum success. Mismatches are reported alongside expected/actual values; no data is quietly repaired or discarded. Checksums include native stored leading-skew samples and missing sentinels, exclude preambles, and wrap to signed 16 as specified. A checksum is not a cryptographic integrity check or measurement-validation certificate.

Format8 has one rolling per-group state for efficient successive ranges. A nonsequential range may need replay from the initial value; default replay budget is 16 MiB, maximum 256 MiB. Reads that exceed it fail `seek`. The package does not build an unbounded checkpoint index, repeatedly decode whole recordings invisibly or silently reset a differential accumulator. A full checksum pass is explicitly linear and retains only rolling state.

## Multi-segment records

```js
const recording = await openWfdb({
  header: rootHeader,
  segments: {
    segment_a: { header: headerA, files: { 'a.dat': dataA } },
    segment_b: { header: headerB, files: { 'b.dat': dataB } },
    layout: { header: layoutHeader }, // only when the root declares it
  },
});
```

Node uses the same explicit tree with `headerPath` and `signalFiles`. Root segment names/lengths and child ordinary headers must agree; nested multi-segment children and changed frame frequencies fail. Repeated segment names reuse one opened child. Fixed layouts check the corresponding gain, baseline, unit, ADC resolution/zero, description and samples per frame while allowing different storage formats. A variable layout has its explicit first zero-length layout header and can retain different per-segment signal/calibration arrangements.

Cross-segment reads return separate native parts and explicit gaps. There is **no automatic virtual-channel remapping**, physical-unit homogenization, filling absent channels, timeline interpolation or conversion of one segment's counts into another segment's ADC scale. The layout header, each part's own signal metadata and global/local frame positions let a host implement that as an explicit subsequent stage. A complete normative variable-layout/conformance validator is outside this reader's scope.

## Optional FLAC 508/516/524

```js
import { openWfdbFiles } from 'health-codec-node/wfdb';

const recording = await openWfdbFiles({
  headerPath: 'C:/approved/record.hea',
  signalFiles: { 'record.dat': 'C:/approved/record.dat' },
  flac: { pythonPath: 'C:/your-environment/python.exe' },
});
const block = await recording.readSignals({
  startFrame: 0n,
  frameCount: 500,
});
await recording.close();
```

The same option works in `wfdbDevice()` setup. Install SoundFile/NumPy/libsndfile yourself in the selected environment; for a reproducible tested starting point use `<your Python> -m pip install soundfile==0.14.0`. Development validation used Python 3.11, SoundFile 0.14.0, NumPy 2.5.4 and libsndfile 1.2.2. This package contains only the original bridge source. It does not contain or install Python, SoundFile, NumPy, libsndfile, libFLAC or the upstream WFDB library. The executable must be an explicit absolute path. Merely importing the route or reading an uncompressed record never starts it.

One parent-owned persistent process serves selected FLAC groups through bounded binary range replies; samples never expand into JSON/base64. Codec work stays off the main JavaScript thread. A separate 16-entry FLAC handle LRU keeps native resources bounded. Close, abort, timeout and worker failure kill/reap the owned process. No background decode, network discovery, retry or whole-file expansion occurs. Native frame buffers and bounded metadata add codec overhead to the core read budget; `flac.maxMetadataBytes` defaults to 1 MiB, has a 16 MiB ceiling and a 4096-block limit. Metadata is checked before opening the native decoder. Native decoding still requires trusted, maintained local libraries.

Groups must contain at most 8 channels with equal samples per frame. Formats508/516/524 allow up to 8/16/24-bit FLAC counts. This Node backend supports PCM_S8/PCM_16/PCM_24; another explicitly supplied core decoder may support additional legal resolutions. Left-justified libsndfile integers are shifted back to exact ADC counts before demultiplexing. Missing sentinels follow the WFDB storage format, even when actual FLAC resolution is lower. Frame CRC/read failures fail explicitly. A successful range does not verify the whole-stream FLAC MD5; the exact STREAMINFO MD5 remains exposed, and `verifyChecksums()` remains a separate full WFDB count-sum pass.

The native header `+offset` is **per-channel samples for FLAC**, although it is bytes in uncompressed formats. The lexical `WfdbSignal.byteOffset` retains that native number and documents the distinction. `part.compressed[]` exposes the absolute source sample range, format and native STREAMINFO. FLAC's audio sample-rate field remains source metadata; the WFDB header supplies signal rates. Compressed blocks leave `part.raw` empty for that group, because a decoded sample range does not imply an exact compressed-byte range. The explicitly mapped original file/range source remains available to its owner for archival.

Browser/worker hosts can pass `WfdbInput.flac:WfdbFlacDecoder` to `openWfdb()`. Its `open({source,info,signal,maxReadBytes})` returns a record-owned `{read(startSample,sampleCount,signal),close()}`. Reads return an owned `Int32Array` in FLAC time-major/channel-interleaved order, with exactly `sampleCount*channels` counts. Backends must enforce CRC/errors, bounded memory, cancellation and prompt cleanup; the coordinator validates shape/resolution and handles WFDB ordering. No browser codec is bundled or selected implicitly. `parseWfdbFlacInfo()` and `wfdbFlacFormats` expose the container boundary independently.

## Native annotations and logs

```js
import { readWfdbAnnotations } from 'health-codec/files/wfdb';

for await (const event of readWfdbAnnotations(selectedAnnotationFile)) {
  if (event.kind === 'annotation') {
    console.log(
      event.sample,
      event.code,
      event.subtype,
      event.channel,
      event.num,
    );
    // event.auxiliary contains exact bytes and deterministic Latin-1 value text.
  } else {
    // Only this complete end event establishes logical annotation-file completion.
  }
}
```

The explicit compact WFDB annotation format supports ordinary/unknown native codes, signed 32 PDP-word-order SKIPs accumulated exactly in bigint time, persistent NUM/CHN, reset-per-annotation SUB and all AUX fields/padding. Initial SKIPs and source metadata wrapper records are retained. No AHA annotation auto-detection/conversion occurs. Byte-prefetch is bounded to 32 KiB and decoding is consumer-driven; no background annotation queue is created.

Every event retains its exact encoded raw range and offset. SKIP modifiers following an annotation affect the subsequent clock; that annotation's captured `sample` remains its original time. Repeated AUX values are not overwritten. AUX bytes map directly to Latin-1 characters for a reversible convenience view; UTF-8 is not guessed. Source `## time resolution:` NOTE values are exposed as `declaredTimeResolutionHz`, without rescaling samples. Custom-label definitions, source comments and links remain notes; `wfdbAnnotationLabels` is an explicit lookup table of standard names/symbols, not a classifier or an override for recording-specific label definitions. Link bytes are never fetched or executed.

Truncation, malformed pseudo-fields, annotation byte/count limits and nonzero trailing data fail explicitly. Zero padding after the native end marker is checked and counted. An early consumer stop or a successfully decoded earlier batch does not establish complete import. Node keeps each annotator's cursor separate and returns bounded `{data:{events},raw,done}` batches; a failed cursor stays failed and cannot later claim successful EOF. Waveform ranges remain a separate operation. Stage imports under the authorized owner and commit only after the requested completeness/checksum policy succeeds.

## Explicit AHA annotation files

```js
import { readWfdbAhaAnnotations } from 'health-codec/files/wfdb';

for await (const event of readWfdbAhaAnnotations(selectedAhaFile, {
  format: 'aha-distribution', // or 'aha-wfdb',selected from source provenance
})) {
  if (event.kind === 'aha-annotation')
    console.log(event.time, event.timeUnit, event.raw);
}
```

Node setup accepts `annotations:{tape:{path:'C:/approved/notes.aha',format:'aha-distribution'}}`; the same `readAnnotations({annotator:'tape'})` returns the canonical batch; its raw records retain a typed native union. A string binding still explicitly selects compact WFDB. Formats are never guessed from filenames or byte patterns.

All 16 native bytes survive, including the unused first byte, ASCII code, signed 32 PDP-word timestamp, unsigned serial and reserved tail. Distribution timestamps remain milliseconds from the annotated segment's beginning, and the last 8 bytes remain uninterpreted. WFDB-generated AHA timestamps remain native sample intervals; byte 8 is a signed subtype, byte 9 is a **native annotation code, not a channel index**, and bytes 10-15 are six exact auxiliary bytes including NUL padding. Unknown ASCII codes remain intact. `mappedWfdbCode` exposes only the established AHA symbol mapping; it does not replace the original code byte or change subtype0 for a `U` record into an inferred value. No identity, timezone, diagnosis or automatic clock conversion is supplied.

Consumer-driven reads use 32 KiB prefetch and the existing file/count/record limits. EOF is explicit 255 padding; all remaining bytes must be 255 and their count is exposed. Historical unpadded/missing-EOF records fail as truncated rather than claiming completeness. Early termination does not establish complete import. Node cursors remain independent and a failed AHA cursor stays failed.

## Annotation writing and byte-exact export

```js
import { encodeWfdbAnnotations } from 'health-codec/files/wfdb';
import { writeWfdbAnnotationsFile } from 'health-codec-node/wfdb';

const saved = await writeWfdbAnnotationsFile({
  path: 'C:/approved/new-notes.atr',
  chunks: encodeWfdbAnnotations([
    { sample: 0n, code: 1 },
    {
      sample: 5000n,
      code: 22,
      auxiliary: [{ bytes: new TextEncoder().encode('Session started') }],
    },
  ]),
});
console.log(saved.bytesWritten); // bigint, after successful publication
```

`encodeWfdbAnnotations()` takes an iterable or async iterable of structured native annotations and produces owned byte chunks. Codes 0..58, exact bigint times, signed subtypes/numbers, unsigned channels, all ordered AUX fields and explicit odd-byte padding are supported. Each input's omitted subtype/channel/number defaults to 0. Channel/number persistence is encoded on the wire and subtype resets for every annotation. Long or backward time jumps use bounded signed PDP-word SKIPs; code 0 cannot be mistaken for EOF. Input order is retained, without sorting, resampling, text conversion, label inference or changing annotation time resolution. Pseudo codes 59..63 are generated internally. Each AUX payload is at most 255 bytes; oversize fields fail instead of truncating or silently splitting a note.

Parsed compact events can be edited directly after filtering out the explicit end event:

```js
import { readWfdbAnnotations } from 'health-codec/files/wfdb';

async function* edited(source) {
  for await (const event of readWfdbAnnotations(source)) {
    if (event.kind === 'annotation') yield { ...event, channel: 2 };
  }
}
const chunks = encodeWfdbAnnotations(edited(selectedAnnotationFile));
```

Structured writing regenerates encoding from semantic fields. Native `raw`, modifier ordering, redundant pseudo-fields and their unused bits are not edit instructions. Metadata NOTE records, custom-label wrappers and native null records survive when retained in the input. No frequency/custom-label table is invented from inherited convenience fields. The independent WFDB reference reader accepts a rewritten synthetic file with its original frequency/custom-label definitions, five events, long clocks, subtypes, channels, numbers and notes.

For an untouched original, use `copyWfdbAnnotations(source,{format:'wfdb'})`, or explicitly select `'aha-distribution'`/`'aha-wfdb'`. This validates the original and streams byte-exact raw data, including unusual modifier ordering, unknown codes, reserved bits, notes, odd padding and checked EOF padding. It accepts an original byte/Blob/range source, never edited semantic objects. A malformed or missing EOF fails; previous chunks or an early stop do not establish complete export.

`encodeWfdbAhaAnnotations(events,{format:'aha-wfdb'})` writes structured 16-byte records with an explicit `format`, bigint `time` and matching `timeUnit`. Distribution events retain milliseconds and an optional exact 8-byte reserved tail. WFDB events retain sample intervals, signed subtype, required `nativeWfdbCode` and up to 6 auxiliary bytes, zero padded. The native code is never inferred through the lossy AHA symbol mapping, and long notes fail instead of being cut off. Times must fit signed 32-bit. Default serials are 1-based modulo 65536; explicit serials/unused bytes survive. The first byte cannot be 255 because it denotes EOF. Canonical EOF pads with 255 to the next 1024-byte boundary, including a full block for aligned or empty streams. No automatic cross-format or clock conversion is provided.

All three core functions work in browsers/workers without a Node/native/compression backend. Chunks can feed browser writable streams, HTTP/socket pipelines or caller-owned storage. Default chunks are 64 KiB, configurable from 16 bytes to 1 MiB; the existing file/count/record caps apply. SKIP size is checked before allocation, preventing extreme timestamps from creating an unbounded encoding loop. Chunks are not reused, and full chunks stop source iteration until the consumer asks for more. No output queue or whole-file concatenation is hidden. Run large jobs in your application's worker when UI responsiveness requires it; the file sink does not create a separate compute worker.

The optional Node `writeWfdbAnnotationsFile()` accepts these chunks or another host byte iterable. It owns one asynchronous write at a time and snapshots each source chunk before awaiting the write. Default input chunk cap: 1 MiB, maximum 16 MiB; default file cap: 32 GiB, maximum 1 TiB. A whole-export deadline defaults to 30s, maximum 120s. Async writes provide backpressure, and cancellation/deadline fences late iterator output. A chunk factory can receive the sink-owned signal: `chunks:signal=>copyWfdbAnnotations(source,{format:"wfdb",signal})`. Pass that signal to codecs and range readers to stop upstream work on cancellation or timeout. Plain iterators remain caller-owned. Host iterators that ignore cancellation cannot publish late data; their return method is called without waiting indefinitely.

The sink uses the caller's exact absolute destination; its parent must already exist. It creates an exclusive random staging file in that directory, flushes contents by default and publishes with an atomic hard link only after source exhaustion. Existing files are never replaced, including one created during export. Filesystems without hard-link support fail explicitly, with no overwrite fallback. Ordinary failures remove staging. A rare cleanup failure after publication returns `cleanup:'temporary-retained'` and `temporaryPath`. Abort during publication follows the actual commit outcome. `flush:true` (default) flushes file contents; directory/crash durability remains separate. With arbitrary input chunks, the sink certifies completed stream publication, use the codec streams for annotation validation. No source recording or other annotator is modified.

## Workers, limits and server integration

The optional Node route runs parsing, sample decoding, replay and checksum work in one owned worker. One operation may be pending across signals/checksums/annotations. No queue/polling/retry is hidden. Sample/mask/raw buffers transfer to the caller; immutable parsed headers/signals are reused from the client manifest instead of repeatedly cloning them with every block. A 16-entry file-handle LRU keeps successive reads efficient without opening every source indefinitely. Closing/aborting/expiring terminates that worker and releases its handles.

Core defaults: 1 MiB/header, 4 KiB/line, 512 signals, 1024 segments, 8 MiB per signal-read budget including raw/digital/mask/temporary decode costs, 32 GiB/source, 30-second active initialization/read deadline. Configurable hard ceilings are documented in `WfdbLimits`; aggregate header input is bounded to 16 times the per-header budget and at most 64 MiB. No timer runs during consumer idle time. Annotation defaults are 10 million records and 64 KiB/record; Node batches additionally use a conservative output-memory estimate and its shared read budget. A single output exceeding its configured budget fails rather than bypassing the ceiling.

Register `wfdbDevice()` and the explicit setup object in a trusted module's `createDevices()` to reuse the [authenticated worker HTTP service](../../../docs/api/SERVER.md). Raw bytes, bigint indices and typed arrays survive the shared browser-compatible wire codec. Remote callers cannot supply native paths or arbitrary native annotation/file commands through this registration. A host can expose native `readAnnotations`/checksum operations through its own approved request/response routing. The generic recording importer for single EDF/XDF files is separate; it does not infer a WFDB multi-file bundle from one dropped file.

## Validation and remaining coverage

Reviewed 2026-10-24. Source pins and original synthetic fixtures are listed in [wfdb-coverage.json](../../../evidence/coverage/wfdb-coverage.json). Header/signal grammar was checked against the pinned public WFDB specification draft; annotation wire behavior and signal edge cases were checked against the original C source and annotation manpage, alongside the Python reference. No upstream implementation code is bundled as a runtime dependency.

**126 focused checks pass**, including strict core/Node declarations, all ten stored formats plus null signals, minimal final packing groups, unequal rates, differential state/replay limits, raw/skew/calibration/missing values, checksum failures, fixed/variable/repeated/gap segments, exact annotation metadata/long clocks, cancellation and source budgets. Actual Node workers and the worker HTTP→browser-compatible path were exercised. Independent WFDB 4.3.1 wrote five synthetic signal formats; five additional original struct fixtures were accepted by its reader. All ten agree with both core and Node readers. Its annotation writer/reader independently confirmed source-frequency/custom-label metadata and five annotated events with long time jumps. That reference environment is temporary development tooling, not a shipped dependency. No clinical/patient dataset was downloaded.

Additional checks cover optional FLAC 508/516/524, the lower-resolution524 case, SPF2/native offsets, large binary replies, 17-group LRU reuse, corrupt CRCs, metadata caps, missing runtimes, process reaping and both AHA clocks. Five original FLAC records were independently accepted by WFDB 4.3.1, including a 70000-sample/four-channel record. AHA validation uses original synthetic bytes against pinned C/manpage conventions; it is not an independent AHA corpus acceptance claim. The new Node FLAC backend has been exercised on Windows; other platforms remain unverified.

Remaining: optional external-file edge cases; full variable-layout canonical remapping/validation; explicit deskewed/high-/low-resolution virtual views; additional annotation metadata interpretation/timebase transforms; source-specific external EOF/padding/charset conventions; growing/network recordings and remote dataset discovery. No actual medical-device export, physical acquisition, calibrated clinical interpretation or hospital/site acceptance has been established.

Canonical model validation covers the common getter envelope, event projection, source clock scope, rate conflicts, shared browser/Node batching, failed-cursor/cancellation/deadline fencing and existing wire persistence. 26 shared API/wire regressions also pass.

Annotation writing/export validation adds compact/AHA round-trips, byte-exact original copies, owned chunks, SKIP amplification guards, existing/racing destination protection, publication only after completion, source-factory cancellation and late iterator fencing. An independent WFDB reader verifies five rewritten annotated events and their original metadata.

Final package verification: a fresh offline archive install exercised **138 public imports**, the installed WFDB file worker, explicit checksum verification, native annotations, structured annotation export, byte-exact copying and no-overwrite publication, and canonical event batches. Only three selected packages were installed, with zero optional backends or implicit downloads. All six package archive audits were clean. [Evidence inventory](../../../evidence/coverage/wfdb-coverage.json).

Source details for this increment: [FLAC RFC9639 section8.2](https://www.rfc-editor.org/rfc/rfc9639.html#section-8.2), [pinned WFDB FLAC implementation](https://github.com/bemoody/wfdb/blob/de6b1d3981d69060e6a4d1b4e86375fb0d3ed2d1/lib/signal.c), [pinned AHA mapping](https://github.com/bemoody/wfdb/blob/de6b1d3981d69060e6a4d1b4e86375fb0d3ed2d1/lib/ecgmap.h), [pinned annotation layout](https://github.com/bemoody/wfdb/blob/de6b1d3981d69060e6a4d1b4e86375fb0d3ed2d1/doc/wag-src/annot.5), and [SoundFile documentation](https://python-soundfile.readthedocs.io/en/latest/). Pinned WFDB source hashes and implementation digests are in the evidence inventory.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · Recording or file · Core · wfdbDevice

`health-codec/files/wfdb` · [Type declarations](../../../dist/files/wfdb.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `wfdbDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents(request)` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof wfdbDevice>;
type Settings = Parameters<Definition['setup']>[0];
type Driver = ReturnType<typeof wfdbDevice>;

type SensorInputs = {
  options: Parameters<typeof wfdbDevice>[0];
  setup: Settings;
  request: Parameters<Driver['getEvents']>[0];
};
~~~

The typed function starts with `export async function runSensor({ options, setup, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof wfdbDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Events · Recording or file · Node · wfdbDevice</summary>

`health-codec-node/wfdb` · [Type declarations](../../../../health-codec-node/src/wfdb.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `wfdbDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `WfdbFilesOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents(request)` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof wfdbDevice>;
type Settings = Parameters<Definition['setup']>[0];
type Driver = ReturnType<typeof wfdbDevice>;

type SensorInputs = {
  setup: Settings;
  request: Parameters<Driver['getEvents']>[0];
};
~~~

The typed function starts with `export async function runSensor({ setup, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof wfdbDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Streams and recordings](../README.md#streams-and-recordings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
