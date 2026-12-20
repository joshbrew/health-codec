# Thought Technology ProComp / BioGraph selected text exports

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [Guide](../../../docs/biofeedback/PROCOMP-BIOGRAPH.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected BioGraph text export and Node file host**

Bounded selected reader/common/browser/HTTP baseline checked. Other/current exports and live COM/TCP remain gated.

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

### Recording or file · `bioGraphDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `options` when creating the driver. See the [driver guide](../../../docs/biofeedback/PROCOMP-BIOGRAPH.md) for the accepted values. Pass the [connection or input settings](../../../docs/biofeedback/PROCOMP-BIOGRAPH.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`options` uses `BioGraphDeviceOptions { source, metric, unit, parser }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bioGraphDevice } from 'health-codec/files/biograph';

const sensor = bioGraphDevice(options);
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

| While connected | `bioGraphDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `headerBytes`, `readBytes`, `read`, `close` |

Map each BioGraph column to a metric and unit. Rows carry export-relative times and the rate may be unknown. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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
<summary>bioGraphFileDevice · Recording or file · health-codec-node/procomp/biograph</summary>

### Recording or file · `bioGraphFileDevice`

#### Setup

**Node host** · `health-codec-node`.

Supply `options` when creating the driver. See the [driver guide](../../../docs/biofeedback/PROCOMP-BIOGRAPH.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`options` uses `BioGraphFileOptions { source, parser, unit, metric, path }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bioGraphFileDevice } from 'health-codec-node/procomp/biograph';

const sensor = bioGraphFileDevice(options);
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

| While connected | `bioGraphFileDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `headerBytes`, `readBytes`, `read`, `close` |

Map each BioGraph column to a metric and unit. Rows carry export-relative times and the rate may be unknown. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

<img src="../../../assets/icons/recording-files.svg" width="24" height="24" alt="Recording-file protocol">

Owned route pointers: [integration.json](integration.json). Public guide: [../../../PROCOMP-BIOGRAPH.md](../../../docs/biofeedback/PROCOMP-BIOGRAPH.md); native access audit: [../../../PROCOMP.md](../../../docs/biofeedback/PROCOMP.md).

`biograph/` owns the independent selected nine-line/two-column text export parser, complete expected types and finite common getter. Browser public entry: `health-codec/files/biograph`; Node entry: `health-codec-node/procomp/biograph`, whose implementation is in `packages/health-codec-node/src/integrations/procomp/biograph.mjs`. The Node route reuses the shared pinned async regular-file owner and existing authenticated worker/server. File/CSV ownership, error identity and common cursor are shared. No live COM/TCP/backend or physical acceptance is implied.

<!-- generated driver guide -->

## ProComp / BioGraph selected text exports

<img src="../../../assets/icons/recording-files.svg" width="24" height="24" alt="Recording-file protocol">

Priority6, ProComp **selected export baseline3/3 complete**: independent browser-compatible import, typed common handle, Node regular-file/worker gateway and final source/resource audit implemented. The overall ProComp target remains partial/access-gated for live SDK/TCP access; see [the final audit](../../../docs/biofeedback/PROCOMP-AUDIT.md). The selected layout is BioGraph Infiniti's header-bearing nine-line, two-column channel/interval CSV export, as described by the pinned [PsPM importer](https://github.com/bachlab/PsPM/blob/1739a7472e3284f58680f4401f340bdd3724a9c1/src/pspm_get_biograph.m). This is an independently written format reader, with no MATLAB/PsPM code or runtime dependency. The local icon represents file acquisition, not a manufacturer logo or device certification.

This step does not establish physical ProComp acceptance, current BioGraph-version compatibility or live COM/TCP acquisition. The original PsPM tests name external `Biograph_SCR.txt` and `Biograph_HB.txt` fixtures; those recordings are not in the inspected repository tree and were not used here. Checks use an original synthetic layout vector. See [the native access audit](../../../docs/biofeedback/PROCOMP.md) and [source/proof record](../../../evidence/audits/procomp-step1-audit.json).

## Small common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { bioGraphDevice } from 'health-codec/files/biograph';

const channel = createHealthApi({
  channel: bioGraphDevice({
    source: {
      targetUserId: 'alice',
      connectionId: 'session',
      deviceId: 'bvp',
      transport: 'file',
    },
    metric: 'ppg',
    unit: null, // explicit unknown; or a unit established for this actual exported channel
    parser: { mode: 'channel' },
    open: (file: File) => ({ input: file }),
  }),
}).device('channel');

await channel.start(selectedFile);

try {
  const result = await channel.getPpg();
  if (result.status === 'ok') {
    console.log(result.data.ppg.rows); // native seconds + unchanged numeric values
    console.log(result.raw.header, result.raw.rows); // original header lines and CSV cells
  }
} finally {
  await channel.disconnect();
}
```

`metric` selects one typed getter: `eeg`, `emg`, `ecg`, `ppg`, `eda`, `temperature`, `respiration`, `heartRate` or `hrv`. For example, selecting `eeg` supplies `getEeg()` and `stream('eeg')`; the declaration does not advertise unrelated sensor methods. The host must establish the channel's meaning and whether it is raw, filtered, RMS, an interval or another BioGraph-derived quantity. Selecting `hrv` does not calculate HRV or assume that the second column is an RR interval in milliseconds.

`getMany()`/streams use the same common coordinator as other devices. Each configured handle owns one exported channel and one finite cursor; different getters do not independently replay it. Keep separately exported channels separate unless the application explicitly aligns their recorded times. No resampling, stream merging or invented missing samples occurs.

## Supported layout and fields

| Input/output | Exact behavior |
| --- | --- |
| Format | UTF-8 with optional BOM; LF or CRLF; exactly nine physical header lines, followed by comma-separated numeric pairs |
| Export pin | Required `mode:'channel'` finds `Export Channel Data`; `mode:'interval'` finds `Interval Data Export` in the nine lines. The other title must be absent. This is a layout check, not proof of vendor/hardware origin |
| Header | All nine original decoded strings and exact original header bytes, including BOM/line endings; metadata, names, dates and numbers remain opaque |
| Body | Exactly two finite decimal/scientific numeric cells per row; no empty/NaN/Infinity/hex substitution, extra-column truncation or row skipping |
| Raw cells | Original CSV-decoded strings preserve whitespace, signs and precision. Use bounded `readBytes()` for exact original quoting and line-ending bytes |
| First column | Native export-relative seconds; nondecreasing; duplicate timestamps retained; no UTC/date reconstruction or deduplication |
| Second column | Unscaled native number, including signed/zero values. Meaning/unit is a host assertion, not extracted from a guessed label |
| Rate | `sampleRateHz` defaults to `null`, even if the header contains numbers. Optional explicit rate is returned as supplied |
| Rate check | Explicit `toleranceSeconds` requires a positive rate and validates adjacent time differences against `1/rate`, including across chunks and common reads. Choose a tolerance accounting for actual decimal timestamp rounding |
| Exact version pin | Optional `expectedHeader` supplies all nine decoded lines. Constructor snapshots them so later caller edits cannot alter readiness checks |
| Rows | Native zero-based `index`, original one-based `lineStart`/`lineEnd`, raw two-cell tuple, `timeSeconds` and `value` |
| Clock | `export-relative-seconds`; source-specific `clockId` includes target user, connection and device identity. No wall-clock synchronization claim |
| Completeness | End of accepted input only. The format does not establish hardware loss counters or original recording completeness |

Numeric projections use JavaScript IEEE754 `Number` and can round long decimals/integers; the original cell strings and bytes remain authoritative for exact precision. No integer timestamps or values are silently relabeled as exact arbitrary-precision numbers.

One-column IBI exports, headerless files, localized decimal-comma/semicolon variants, ANSI/UTF-16 exports, other header lengths, native `.ttl` databases and arbitrary multi-column text are outside this selected layout. They fail checks rather than being reinterpreted. A host may explicitly convert a known source encoding before import, but must retain the original separately and record conversion provenance; the reader does not call that converted text the original file.

## Native file API and bounded work

`openBioGraph(bytesOrBlobOrRangeSource, options)` opens the selected parser directly. Its typed native surface is:

- `.header`: frozen layout, mode, nine lines, byte offset, total bytes, explicit rate/tolerance and UTF-8 declaration.
- `.headerBytes()`: a fresh copy of the original header bytes.
- `.rows()`: one demand-driven asynchronous cursor; a second cursor is rejected. Returning the iterator stops further range reads.
- `.readBytes(offset,length)`: fresh original bytes, limited to `chunkBytes` per request.

On a common handle use `.api.connection().metadata()`, `.headerBytes()`, `.readBytes()`, `.read()` and `.close()`. No `.specific` alias or live hardware methods are present. `data[metric]` provides metric/unit/rate/clock/rows/done; `raw` preserves source, full header and original row cells alongside the projection.

Memory input is snapshotted once, limited to64MiB. `Blob` and host `BinaryFileSource` use bounded ranges. Defaults are256MiB total accepted file size,64KiB header,32KiB chunks,128characters per cell,10million rows and256rows per common read. Configurable maxima are8GiB file,1MiB header/chunk,4096characters per cell,1billion rows and4096rows per read. Memory is bounded by the selected header/chunk/row/read limits, not recording duration. No growing history or prefetch queue is retained. The shared incremental CSV lexer handles quoting/UTF-8 across byte boundaries; no per-sample worker messages or new parser backend is needed.

The plain parser does not own a host range source's lifetime. The common adapter uses the existing owned-file session: one in-flight operation, abort/deadline handling, late-open cleanup, one close and an explicit `{forced}` close receipt. Default operation deadline is5seconds and close acknowledgment deadline2seconds. A source that ignores cancellation can leave cleanup unconfirmed; a `forced:true` receipt never claims resource disposal succeeded. Custom range sources must remain open/immutable until disconnect. Owned nonmemory sources are single-use and cannot be claimed by another handle.

For exact multiples of `blockRows`, the next read returns an empty `done:true` terminal reading; the coordinator then finishes the stream. This avoids speculative row prefetch. Use a `try/finally` disconnect for every started handle. Error messages contain only codes/positions, including when a host range reader fails.

Browser module workers can import this public entry directly and own the `Blob`/range source. Imports perform no I/O, start no worker and download no SDK/backend.

## Node files and application servers

```ts
import { createHealthApi } from 'health-codec/api';
import { bioGraphFileDevice } from 'health-codec-node/procomp/biograph';

const channel = createHealthApi({
  channel: bioGraphFileDevice({
    path: absoluteExportPath,
    source: {
      targetUserId: 'alice',
      connectionId: 'session',
      deviceId: 'bvp',
      transport: 'file',
    },
    metric: 'ppg',
    unit: null,
    parser: { mode: 'channel' },
  }),
}).device('channel');
await channel.start({});

try {
  for await (const reading of channel.stream('ppg')) {
    if (reading.status === 'ok') await yourStore.append('alice', reading);
  }
} finally {
  await channel.disconnect();
}
```

The Node factory is inert, pins an absolute host-owned path and delegates to the same core parser/common handle. It uses the existing shared `openOwnedBinaryFile` implementation, also used by other recording adapters: one asynchronous read-only file handle, regular-file check, exact bounded reads and original handle identity/size/mtime checked before and after each disk read. Already buffered rows remain the original read snapshot. It never polls the file, tails new data, opens one handle per row or silently follows a newly selected path. A changed file fails the next disk read; restart explicitly opens a fresh cursor. Initial missing/directory errors and later source errors are sanitized. Close acknowledgment remains on `.api.lastCloseResult`.

Only an empty plain object is accepted by `start({})` (including an empty null-prototype object). A path, source identity, parser settings, symbol key or custom prototype in runtime setup is rejected. Constructor options, including the exact header pins and source identity, are snapshotted by the common factory. All `BioGraphFileOptions<M>` hints follow the selected metric; the host can inspect `.api.connection().metadata()`, `.headerBytes()` and bounded `.readBytes()` locally.

To serve a configured file, export a small trusted registration module:

```js
import { bioGraphFileDevice } from 'health-codec-node/procomp/biograph';

export function createDevices(context) {
  return {
    channel: {
      setup: {},
      device: bioGraphFileDevice({
        path: absoluteExportPath, // trusted host configuration
        source: context.source('channel', 'file'),
        metric: 'ppg',
        unit: null,
        parser: { mode: 'channel' },
      }),
      onReading: async (reading, context) => {
        if (reading.status === 'ok')
          await yourStore.append(context.targetUserId, reading);
      },
    },
  };
}
```

The existing `startHealthDemoWorker({moduleUrl, ownerId:'alice', deviceIds:['channel'], sockets:false})` hosts HTTP and the coordinator in a worker, with acquisition/serialization in session workers. It binds loopback and returns an ephemeral token; the application supplies that token to `connectHealthServer(url,{token})`, then uses `await client.start('channel',{})` and the usual `getPpg()`/`stream('ppg')`. Configure exact `allowedOrigins` for browser clients. The host derives attribution from the authenticated grant; remote start fields do not override registered setup/path/identity/layout. No `.api` methods are remotely callable unless the host explicitly exposes a declared command; this adapter declares none.

The hook is awaited before a successful response, so it can connect storage, application logic or another pipeline without another format. Request retries are not exactly-once delivery. Keep user permissions in the existing server's authorization callback; source identity alone does not grant sharing. Production HTTP adapters can use `createHealthService`/`createHealthRequestHandler`; the existing optional socket adapter carries the same canonical health wire v1. This increment verifies HTTP; it adds no new socket protocol or database dependency. HTTP-only runs need neither the optional `ws` backend nor liblsl/BrainFlow/COM.

The packaged Node example `examples/procomp-biograph-devices.mjs` accepts an explicit absolute `HEALTH_CODEC_BIOGRAPH_FILE` host environment setting. It exports the registration factory and starts no server/acquisition on import. Set the actual channel type/unit and layout in trusted configuration. Pass its module URL to the existing server worker. Always close the client and host when finished; host forced-close receipts remain explicit.

## Evidence and continuation

- 15focused core checks cover raw preservation, Unicode/one-byte ranges, interval duplicates, exact/mode pins, finite cursor/replay, rate checks, capacities, malformed UTF-8/CSV, source-error redaction, early return, exclusive reads, abort/deadline and late cleanup.
- Strict consumer hints verify selected metric methods, precise raw tuple/rate types and absent hardware/alias methods.
- Actual Edge module-worker proof imports the built browser entry, reads a `Blob` in one-byte ranges, verifies Unicode/raw cells/values, interval timestamps, mode refusal, finite completion and close ownership. No native backend is installed.
- Source hashes and proof result are recorded in `procomp-step1-audit.json`; `scripts/check-procomp-audit.mjs` validates source/route/type/work-state pointers without downloading or executing third-party code.
- Step2: six focused Node checks cover inert registration/configuration snapshots, invalid setup, original bytes/cells/restart/clock identity, file growth/same-size mutation, missing/directory/layout failures and an actual authenticated worker HTTP round trip. The HTTP proof includes both channel and interval files, duplicate timestamps, rejected native commands, original raw/header data and an awaited application hook with authenticated owner attribution.
- An actual offline tarball install contains only `health-codec` and `health-codec-node`, with no workspace links or optional backends, and repeats the file/worker HTTP proof. Node strict consumer hints cover exact getters, raw tuple/rate types, empty setup and the typed server business hook. Current evidence: [procomp-step2-audit.json](../../../evidence/audits/procomp-step2-audit.json); step1's proof counts remain historical.

Final step3 adds precision and bounded-demand regressions (17core checks total) and a complete historical declaration/source audit. The historical COM sources still need exact current runtime/architecture/version/permission and lifecycle evidence before a live binding can be claimed. See [final evidence](../../../evidence/audits/procomp-final-audit.json). Physical/current export fixtures and live SDK/device tests remain priority1,last. Next priority6 target: HeartMath.
