# HeartMath emWave selected DB9 native session records

<!-- generated overview -->

[All drivers](../README.md) / [Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Detailed guide](../../../docs/biofeedback/HEARTMATH-EMDB.md) · [API reference and types](#api-reference-and-types)

**Inspect beat intervals from a saved emWave session.** Open a supported emWave session database in read-only mode and select a session.

**External resources** · [HeartMath support](https://kb.heartmath.com/en/emwave-pro/sampled-vs-live-ibi-data)

<details>
<summary>Supported formats and testing limits</summary>

Selected historical emWave DB9 session database

Readonly SQLite/source/browser/common/HTTP baseline checked. Current database variants, live hardware and cloud remain gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Beat intervals or variability (HRV)](#setup) | Recording or file · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Recording or file · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read beat intervals or variability (HRV) once](#connect-and-read-once). Check the console for the result.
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

### Beat intervals or variability (HRV) · Recording or file · `emWaveSessionDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/biofeedback/HEARTMATH-EMDB.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`, `parser`, `ibiUnit`, `sampledIbiRateHz`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { emWaveSessionDevice } from 'health-codec/files/heartmath-emdb';

export async function runSensor({ options, setup }) {
  const sensor = emWaveSessionDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getHrv();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `hrv`. Look for `liveIbi`, `sampledIbi`, `done`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Beat intervals or variability (HRV) | `device.getHrv()` | `'hrv'` | `result.data.hrv` | `liveIbi`, `sampledIbi`, `done` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `readBytes`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('hrv', (data) => {
  console.log(data?.liveIbi, data?.sampledIbi);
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
  for await (const reading of device.stream('hrv')) {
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
const live = device.subscribe('hrv', {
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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `emWaveSessionDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Recording or file · Node · emWaveDatabaseDevice</summary>

### Choose a reading · Recording or file · `emWaveDatabaseDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the selected emWave database.

[Find the connection settings and examples](../../../docs/biofeedback/HEARTMATH-EMDB.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`, `parser`, `ibiUnit`, `sampledIbiRateHz`, `path`, `pythonExecutable`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { emWaveDatabaseDevice } from 'health-codec-node/heartmath/emdb';

export async function runSensor({ options, metric, request }) {
  const sensor = emWaveDatabaseDevice(options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ options, metric, request })`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Read the selected session’s liveIbi and sampledIbi series separately. The former follows individual beats and the latter has a sampling rate.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats`, `database` |
| `device.api.connection()` | `metadata`, `read`, `readBytes`, `close` |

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

[API reference and types for `emWaveDatabaseDevice`](#api-2)

</details>

<!-- end overview -->

<img src="../../../assets/icons/recording-files.svg" width="24" height="24" alt="Native recording-data protocol">

Route pointers: [integration.json](integration.json). Guide: [../../../HEARTMATH-EMDB.md](../../../docs/biofeedback/HEARTMATH-EMDB.md).

Selected DB9 baseline3/3 complete. [Final audit](../../../docs/biofeedback/HEARTMATH-AUDIT.md) records resource/format/access limits and current manufacturer references;overall target partial/access-gated for live/current-export/processing contracts.

`emdb/` owns the selected historical version9native record schema,all expected types,bounded byte-order-aware decoder and finite common getter. Core entry: `health-codec/files/heartmath-emdb`. Node entry: `health-codec-node/heartmath/emdb`,implemented in its own Node integration folder with a lazy stdlib incremental SQLite helper and existing process/worker gateway. The core has no database engine;the Node route requires an explicit host Python with checked signed64 BLOB support. No live sensor driver or backend download is added.

The shared binary helpers,pull coordinator and generic owned-input implementation retain the canonical data/raw and `.api` workflow. No manufacturer-current export schema,physical device or live SDK support is inferred.

<!-- generated driver guide -->

## HeartMath emWave checked session records

<img src="../../../assets/icons/recording-files.svg" width="24" height="24" alt="Native recording-data protocol">

Priority 6, HeartMath **3/3 selected steps complete** after [the final source/resource audit](../../../docs/biofeedback/HEARTMATH-AUDIT.md): independent browser-compatible decoder/common handle and optional read-only Node database extraction for the selected historical database-version 9 `PrimaryData` contract. Overall HeartMath remains partial/access-gated for live hardware, current exports and proprietary processing. Core entry: `health-codec/files/heartmath-emdb`; Node entry: `health-codec-node/heartmath/emdb`. No SQLite engine or SDK is required by the core entry.

The core host supplies an observed version, one selected native record and its BLOBs/range sources. The Node route now opens an actual host-selected `.emdb` database and checks its version/schema/session/owner before streaming. Neither route parses current manufacturer JSON/XML/CSV/RR exports. Source evidence is pinned in [the source audit](../../../docs/biofeedback/HEARTMATH-SOURCE-AUDIT.md); [step 1 evidence](../../../evidence/audits/heartmath-step1-audit.json) records the core proofs and [step 2 evidence](../../../evidence/audits/heartmath-step2-audit.json) records actual synthetic SQLite/worker/offline checks. No real vendor database, physical sensor, current emWave-version compatibility or live hardware access is claimed.

## Small common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { emWaveSessionDevice } from 'health-codec/files/heartmath-emdb';

const session = createHealthApi({
  session: emWaveSessionDevice({
    source: {
      targetUserId: 'alice',
      connectionId: 'recording',
      deviceId: 'emwave',
      transport: 'file',
    },
    parser: {
      expected: {
        clientRecId: selectedNativeClientId,
        testRecId: selectedNativeSessionId,
      },
    },
    ibiUnit: null, // explicit unknown,or 'ms' after establishing this exact stored session's unit
    sampledIbiRateHz: null, // explicit unknown;not inferred from IBIIntervalTime or duration
    open: () => ({
      input: { databaseVersion: observedVersion, row: selectedPrimaryData },
    }),
  }),
}).device('session');

await session.start({});

try {
  for await (const result of session.stream('hrv')) {
    if (result.status === 'ok') {
      await yourStore.append('alice', result); // both typed common data and original raw fields
    }
  }
} finally {
  await session.disconnect();
}
```

This produces `getHrv()`/`stream('hrv')` with distinct `liveIbi` and `sampledIbi` projections. It does not compute HRV or proprietary coherence. Add `ppg:true` to expose `getPpg()`/`stream('ppg')`; readiness then requires a nonnull stored `Pulse` BLOB. The stored unsigned 16 Pulse words do not establish calibrated PPG, raw-versus-processed provenance, sensor model, physical availability or sample rate.

The host pins the exact native client/session IDs. They are checked against `ClientRecID`/`TestRecID` before any BLOB I/O. A native row ID does not grant access or identify an authenticated user; map authorized user/device/session selections in the application's trusted configuration. No `Client` account/contact/password table is read or represented by this API.

## Exact input contract and expected outputs

`EmWaveSessionInput` has exactly `databaseVersion`, `row` and optional `readBatch`. Version must equal9. `row` has all 35selected `PrimaryData` columns, with explicit nulls rather than omitted fields. Unknown/extra fields, accessors, symbol keys and custom record prototypes are rejected. A current/different database schema must not be passed off as this profile.

| Columns | Admitted native representation / output |
| --- | --- |
| `TestRecID`, `ClientRecID` | Required safe integer `number` or exact signed 64 `bigint`; must match host pins |
| `DateCreated`, `LastModified`, `ChallengeLevel`, `PulseStartTime`, `PulseEndTime`, `IBIStartTime`, `IBIEndTime`, `ZoneEPStartTime`, `ZoneEPEndTime`, `e2Starttime` | Nullable safe integer number or signed 64 bigint; retained without timestamp expansion or derived sample times |
| `Title`, `Comment`, `CoreModuleVersion`, `SensorVersion`, `e2DevID`, `e2FWVer` | Nullable UTF-8-valid strings; original Unicode/content retained |
| `PulseIntervalTime`, `IBIIntervalTime`, `EntrainmentIntervalTime`, `PctMedium`, `PctHigh` | Nullable finite numbers; no guessed interval/rate/unit conversion or new derived percentages |
| `Endian` | Exactly 0/0n big endian or 1/1n little endian; original integer representation retained. Optional `expected.endian` pins it. No computer-native byte-order default |
| `Pulse` | Nullable BLOB, exact unsigned 16 words in declared byte order |
| `LiveIBI`, `SampledIBI`, `ArtifactFlag`, `AccumZoneScore`, `ZoneScore`, `EntrainmentParameter` | Nullable BLOBs, exact signed 32 words; zeroes, negative values, flags/sentinels and unscaled EP/score words retained |
| `Free2`, `Free3`, `Tags`, `PowerSpectrum` | Nullable opaque BLOB or original finite scalar number/signed 64 bigint/string; unknown packed content/placeholder storage classes are retained without guessed decoding |

A BLOB can be an owned/snapshotted `Uint8Array`, immutable `Blob` or the existing `BinaryFileSource` interface `{size,read(offset,length,signal)}`. Other columns do not accept numeric strings, arrays from an arbitrary JSON exporter, omitted nulls, unsafe number integers or nonfinite values. Original database-version integer representation is retained in `metadata.nativeVersion`; `databaseVersion:9` identifies the admitted format.

`openEmWaveSession(input, options)` validates the complete shape, scalar types, version/session/client/optional endian pins, BLOB widths and all configured budgets synchronously before snapshots or native reads. The parser does not prove that a host's version/row receipt came from SQLite; the Node adapter verifies the actual database/schema. This boundary makes independently supplied native records usable without forcing a database engine into the browser bundle.

## Raw access,clock provenance and common getters

`metadata()` on `.api.connection()` returns all 24original scalar columns, byte-order interpretation, actual native version value and per-field BLOB length/count or opaque scalar. SQL NULL, an empty BLOB and scalar zero remain distinct. The typed field/column constants are exported for a host extractor to use without inventing a second schema.

Each raw `EmWaveReading` contains `source`, `metadata`, `clockId`, `tracks` and `done`. All 11BLOB/opaque columns remain available regardless of selected common getters:

- Numeric tracks carry exact owned `bytes`, typed `Int32Array`/`Uint16Array`, `firstIndex` and `totalCount`. Each track keeps its own extent and index domain.
- Opaque BLOBs carry `byteOffset`, `totalBytes` and original `bytes`. Opaque scalar fields carry `storage:'scalar'` and their original value. Nullable fields remain `null`.
- Array lengths are not forced to agree. Exhausted present tracks have empty arrays at their exact terminal index while longer tracks continue. No byte, zero, artifact flag or opaque tail is discarded.

`data.hrv.liveIbi` is labeled `per-beat`; `data.hrv.sampledIbi` is labeled `uniformly-sampled`. The [manufacturer distinguishes these two offerings](https://kb.heartmath.com/en/emwave-pro/sampled-vs-live-ibi-data). Their index clock IDs differ and include target user, connection, device and exact native client/session identity. No UTC, per-beat time accumulation, beat-event synthesis, resampling, artifact correction, nonpositive-value removal or coherence calculation occurs. Host-supplied `ibiUnit`/`sampledIbiRateHz` are assertions alongside unchanged words, not inferred from stored metadata or blindly assigned from current documentation to a historical record.

All getters/streams share **one all-field finite cursor**. A call advances each nonexhausted track by its own next block. `getMany()` is sequential and does not align unrelated index domains. To make both projections from the same raw block, use `.api.connection().read()` once and the exported pure `emWaveHrv(reading,unit,rate)`/`emWavePulse(reading)` helpers. The latter requires a present native Pulse track. The direct parser also offers `read()` and bounded `readBytes(field,offset,length)` without owning a host resource's lifetime.

Common native tools are `.api.connection().metadata()`, `.read()`, `.readBytes()` and `.close()`, with counters/close receipt on `.api`. No `.specific` alias, live sensor command, login workflow or undeclared hardware getter is added. Returned arrays are owned for that reading; projections can share those arrays with `raw`, so copy before editing. Editing returned bytes does not alter the parser's source snapshot.

## Bounded acquisition and optional bulk reads

Default limits:256elements per numeric field per pull, up to 1024 bytes per opaque BLOB, 64 MiB total native BLOB bytes, 64 MiB combined unique input backing buffers plus memory snapshots, 1 MiB combined raw/decoded block payload and 32768UTF-8 metadata text bytes. Configurable maxima are 65536elements, 8 GiB total BLOB bytes, 256 MiB memory-input budget, 16 MiB block budget and 262144metadata bytes. Header checks read no BLOB bytes; custom range sources and Blob bodies remain lazy. Metadata text has an early length bound before UTF-8 traversal.

Widths/total sizes and worst selected block payload are checked before allocating snapshots. Returned source backing allocations are capped separately by `maxBlockBytes`; therefore peak temporary input buffers plus owned raw/decoded blocks can exceed one block budget. Host sources must return owned bounded views, not a tiny view retaining an unbounded backing allocation. Only one bounded batch is in flight; there is no retained history, per-sample worker message, background poller or automatic replay/reconnect.

An optional host `readBatch(requests,signal)` combines **all custom-range reads for one requested block into one host call**. Requests carry exact field/offset/length and results must match their order/count/length. Memory snapshots/immutable Blobs keep their own reads and are never replaced by a bulk callback. Empty/exhausted/nullable/scalar fields request no I/O. This is an internal pluggable callback, not another HTTP/socket format. The Node database adapter uses it to avoid one message per field/value. Native `readBytes()` uses the individual bounded range source.

Raw field reads are exclusive with cursor pulls. Short/malformed/oversized/error results fail the cursor before publishing a partial block; diagnostics contain codes/positions rather than database paths or contents. A failed cursor cannot silently retry partly consumed native I/O. Native sources must remain open and immutable; the Node database adapter enforces its own transaction/schema/version checks rather than trust a mutable live database.

The common handle reuses the canonical owned-input lifecycle. Its internal input type is now generic; the implementation of deadlines, abort, late-open cleanup, one operation at a time and acknowledged close is unchanged. It closes a supplied owner once and reports `{forced:true}` when disposal is unconfirmed. Custom range resources/bulk owners are single-use across handles; fresh memory-only receipts may replay with fresh owners. Plain `openEmWaveSession()` does not close caller-owned sources. Always disconnect a started common handle in `finally`.

## Evidence and next work

- 16focused core tests cover both byte orders/signed extrema, all 35 columns/IDs/schema/accessors, raw precision/null/empty/opaque distinctions, snapshots/budgets, lazy ranges/bulk requests, source faults, IBI clock provenance, explicit Pulse, finite cursor, lease ownership, deadline/abort/late cleanup and source-error redaction.
- 35affected BioGraph/NEDF regression checks pass after making the existing owned-input payload type generic; 51core checks total for this increment. Strict consumer compilation verifies exact native shapes, conditional `getPpg()`, typed IBI projections and absent aliases/live commands.
- Actual Edge module-worker proof reads Blob-backed native records in both byte orders, including exact large native IDs, Unicode, negative values/flags, unscaled EP and independent clock labels; invalid byte order is refused. No native/database backend is installed.
- An independent original Python `struct` reference verifies40numeric words across both byte orders and seven numeric tracks. No original Python/R implementation or vendor code is executed.
- Source audit checks reconcile all 35 column names against the pinned original schema. No original code, customer data, SQLite/vendor SDK library or backend binary is packaged.

## Read-only Node database workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { emWaveDatabaseDevice } from 'health-codec-node/heartmath/emdb';

const session = createHealthApi({
  session: emWaveDatabaseDevice({
    path: absoluteDatabasePath,
    pythonExecutable: installedPythonPath,
    source: {
      targetUserId: 'alice',
      connectionId: 'recording',
      deviceId: 'emwave',
      transport: 'file',
    },
    parser: {
      expected: {
        clientRecId: permittedNativeClientId,
        testRecId: selectedNativeSessionId,
      },
    },
    ibiUnit: null,
    sampledIbiRateHz: null,
  }),
}).device('session');
await session.start({});

try {
  for await (const r of session.stream('hrv')) {
    if (r.status === 'ok') await yourStore.append('alice', r);
  }
} finally {
  await session.disconnect();
}
```

Construction is inert. Only empty plain-object setup is accepted; paths, interpreter, SQL, native IDs and source attribution remain host configuration. The same core getter/raw shapes and optional `ppg:true` apply. No broad session/user enumeration or account-table export is performed. Integer IDs retain exact signed 64 values, including values beyond JavaScript's safe number range.

The optional route uses one host-installed Python 3.11+ process and its standard SQLite library. It requires working signed 64 incremental BLOB support:an in-memory capability probe checks both signed 64 extremes **before opening the selected source**. The tested old Python 3.11.0 build fails explicitly as `backend-version`; the existing Python 3.13.5/SQLite3.49.1 runtime passes. No interpreter, SQLite package, FFI package, SDK or binary is downloaded/bundled. The [installed Node 22.18 SQLite interface](https://nodejs.org/download/release/v22.18.0/docs/api/sqlite.html) lacks incremental BLOB handles; the selected [stdlib incremental API](https://docs.python.org/3.11/library/sqlite3.html#sqlite3.Connection.blobopen) avoids whole-BLOB materialization. Python/SQLite work stays in the existing killable process bridge.

The source opens with `mode=ro`, private cache, query-only and untrusted-schema protections verified, read-uncommitted off, mmap disabled and a2 MiB suggested page cache. One read transaction spans schema/metadata and all field handles. BLOBs and TEXT are read through read-only incremental handles; metadata text is bounded before decoding. SQLite UTF-8/UTF-16LE/UTF-16BE text is supported and kept separate from the physiological BLOB's `Endian` declaration. Null/empty/opaque scalar/negative/flag values remain unchanged. There is no full-table `.all()`/`SELECT *`, whole-file copy, automatic database discovery or per-value process message.

Schema checks require actual ordinary tables, one version 9 row, the exact35-column/type/PK contract, nonnull native client identity and a matching rowid/session/client selection. Views, virtual/generated/extra-column schemas, missing/wrong owner/session/format and duplicate version rows fail closed. The schema descriptor comes from the canonical core table and is checked against a sealed fingerprint by the helper; there is no second column schema to maintain. An authorizer permits only the selected data/version reads and `typeof` operation, with account-table reads denied. No arbitrary SQL or command surface is exposed.

Each requested block makes one bounded native `ranges` call across its nonexhausted custom fields. Persistent read-only BLOB handles supply the original bytes; the existing core decoder supplies typed words. At readiness the actual8 MiB synthetic BLOB proof reads **zero sensor bytes**; its first block reads under100total sensor bytes. All limits remain explicit. Node `parser.maxBlockBytes` defaults 1 MiB and is capped at 4 MiB so raw bytes/base64/metadata fit the existing8 MiB canonical wire envelope.

Node-specific bounds are `maxDatabaseBytes` (default 512 MiB, max 64 GiB main-file size checked before open), `maxSqlSteps` (default 1million, max 10million approximate VM steps per operation), operation deadline (default 5 seconds, max 120 seconds) and close deadline (default 2 seconds, max 30 seconds). Main-file bounds do not bound existing WAL sidecars or impose a hard process-RAM limit. Incremental reads, page-cache settings, metadata/field/block caps and the isolated process keep work bounded at the stated boundaries. A read transaction can hold database locks; use an authorized snapshot/copy where appropriate for a running source application. WAL/coordination sidecars follow SQLite's normal behavior; the adapter does not change journal mode. A WAL writer test confirms an open reader sees its consistent old snapshot until explicit disconnect/restart.

The existing native process lease defaults to 30 seconds idle, configurable 1–60 seconds. There is no keepalive, polling or automatic rewind/reconnect. Lease expiry closes the child; subsequent reads fail until explicitly restarted. If no close acknowledgment arrived, the close receipt remains unconfirmed even when the process has exited. Explicit normal close reports the native database/BLOB-handle acknowledgment and actual process exit.

### Native diagnostics and gateway

`.api.database()` is an inert diagnostic handle available before readiness:

- `.metadata()` after readiness gives Python/SQLite versions, the checked64-bit row-ID capability, schema fingerprint, column count, readonly/snapshot/text-encoding declarations and exact selected IDs. It does not return a local path or account fields.
- `.stats()` gives native range calls, bytes/max range, open BLOB handles, approximate SQL steps, metadata bytes and process/request-buffer counters. It performs one explicit request and starts no background monitor.
- `.lastFailure` gives a sanitized provider code, including runtime capability failure, before readiness. Common setup/read results retain their usual generic error handling.
- `.lastCloseReceipt` retains the full native acknowledgment (`databaseClosed`, `blobHandlesClosed`, `processExited`, `forced` where known). `.api.lastCloseResult` remains the canonical common close report. `.closed` indicates the request channel is closed; use the receipts to assess confirmed resource disposal.

For HTTP/socket applications, export a trusted `createDevices(context)` registration with `setup:{}` and `source:context.source('session','file')`. The packaged `health-codec-node/examples/heartmath-emdb-devices.mjs` uses explicit host environment paths/client/session settings. Pass its module URL to the existing `startHealthDemoWorker`; the usual `connectHealthServer(...).start('session',{})` then returns common getters. Configure exact browser origins and application authorization as for other devices. Remote setup does not select SQL/path/owner, `.api` stays local, and no commands are remotely declared by this adapter. Existing `onReading` hooks can attach storage/business logic without another format.

Step 2 verification:12focused Node checks cover actual BE/LE databases, large exact IDs, readonly file hashes, restart, incremental8 MiB BLOBs, WAL snapshot consistency, UTF16 text, version/schema/view/client/session/setup/capacity boundaries, idle lease, old-runtime refusal and authenticated worker HTTP.16core regressions and a real offline two-package install also pass (29focused checks this increment), with strict Node hints. Offline proof installs only the two Node packages and uses the explicitly supplied external Python; it is not a bundled-runtime claim. Source/helper/account/sensor failures are sanitized; synthetic databases only were used.

Next step 3/3:current export/native scope and final source/resource audit. Current JSON/XML/RR/assessment CSV schemas and proprietary live access remain separate; actual vendor database/current-runtime/device acceptance remains priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Beat intervals or variability (HRV) · Recording or file · Core · emWaveSessionDevice

`health-codec/files/heartmath-emdb` · [Type declarations](../../../dist/files/heartmath-emdb.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `emWaveSessionDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHrv()` | `result.data.hrv` |
| `device.subscribe('hrv', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('hrv')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `readBytes`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof emWaveSessionDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof emWaveSessionDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof emWaveSessionDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHrv']>;
type Reply = Awaited<ReturnType<Device['getHrv']>>;
type HrvData = typeof result.data.hrv;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Recording or file · Node · emWaveDatabaseDevice</summary>

`health-codec-node/heartmath/emdb` · [Type declarations](../../../../health-codec-node/src/heartmath-emdb.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `emWaveDatabaseDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats`, `database` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `readBytes`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof emWaveDatabaseDevice>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof emWaveDatabaseDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
