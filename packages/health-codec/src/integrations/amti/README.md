# AMTI observed NetForce BSF105 recordings

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/AMTI.md) · [API reference and types](#api-reference-and-types)

**Review force plate measurements from a saved trial.** Export a supported NetForce BSF105 file and choose the measurement channels.

**External resources** · [Downloads](https://www.amti.biz/support/downloads/)

<details>
<summary>Supported formats and testing limits</summary>

Observed NetForce BSF105 files → common handle/Node HTTP

Selected reader and bounded worker baseline checked. Other formats and physical/vendor acceptance pending.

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

### Choose a reading · Recording or file · `amtiBsfDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/motion/AMTI.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `AmtiBsfMapping`. |
| `options` | Settings for this driver. `AmtiBsfDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { amtiBsfDevice } from 'health-codec/files/amti';

export async function runSensor({ mapping, options, setup, metric, request }) {
  const sensor = amtiBsfDevice(mapping, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, setup, metric, request })`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Use the BSF header to identify platforms, ranges and units before mapping force and moment channels.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close` |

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

[API reference and types for `amtiBsfDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Recording or file · Node · amtiBsfDevice</summary>

### Choose a reading · Recording or file · `amtiBsfDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/motion/AMTI.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `AmtiBsfMapping`. |
| `options` | Settings for this driver. Include `profile`, `source`, `path`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { amtiBsfDevice } from 'health-codec-node/amti';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = amtiBsfDevice(mapping, options);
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

Use the BSF header to identify platforms, ranges and units before mapping force and moment channels.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stats`, `close`, `metadata`, `read` |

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

[API reference and types for `amtiBsfDevice`](#api-2)

</details>

<!-- end overview -->

[integration.json](integration.json) records the observed file route.
[../../../AMTI.md](../../../docs/motion/AMTI.md) covers exact expected I/O,source versions,
resource limits and the separately audited SDK/native access.

`types.ts` owns expected shapes,`options.ts` validates host configuration without
I/O,`header.ts` decodes the complete selected native header layout,and `reader.ts`
uses the shared binary/session owners for demand-driven readonly batches.
Public entry:`health-codec/files/amti`. No backend is downloaded or loaded.
`device.ts` supplies typed common activity/profile/explicit-unit force/torque
handles over one finite cursor. [../../../AMTI-ROUTES.md](../../../docs/motion/AMTI-ROUTES.md)
documents the optional Node worker,canonical .api and shared lifecycle pointers.

Selected baseline3/3 final audit: [../../../AMTI-AUDIT.md](../../../docs/motion/AMTI-AUDIT.md). Overall partial/gated;physical acceptance last.

<!-- generated driver guide -->

## AMTI: observed NetForce recording and SDK source audit

Selected **baseline 3/3**, reviewed 2026-11-01. The native BSF105 reader, typed common
handles and optional readonly Node file-worker/HTTP route are implemented.
[Common/native workflow and ownership](../../../docs/motion/AMTI-ROUTES.md),
[historical route evidence](../../../evidence/audits/amti-step2-audit.json).
[Final model/resource audit](../../../docs/motion/AMTI-AUDIT.md) and [final evidence](../../../evidence/audits/amti-final-audit.json)
record the completed selected baseline and remaining contracts. Physical/vendor-runtime acceptance remains priority 1, last.

[Historical step 1/3 source and validation evidence](../../../evidence/audits/amti-step1-audit.json).

## Compact usage

```js
import { openAmtiBsf } from 'health-codec/files/amti';

const recording = await openAmtiBsf(blob, {
  profile: 'bsf105-968-948-le',
  source: authorizedSource,
});

try {
  const header = recording.metadata();
  for (let batch; (batch = await recording.read()) !== null;) {
    consume(batch.values, batch.raw, batch.header);
  }
} finally {
  await recording.close();
}
```

`blob` can be a browser `Blob`, `Uint8Array`, or an explicitly supplied
`BinaryFileSource` with `size` and `read(offset,length,signal)`. `consume` is
application code. `authorizedSource` contains `targetUserId`, `connectionId`,
`deviceId` and `transport`; none is inferred from participant text in a recording.
The reader accepts bytes, not paths, URLs, login tokens or SDK handles.

The exact profile requires little-endian version 105,968-byte main header and
948-byte instrument headers, as observed in a pinned original-author reader and
public sample. Other versions/layouts reject explicitly. This is not a parser
for BSF100, a calibration `.bcf`, an SDK transfer buffer, or device USB/serial data.

## Complete expected output

`metadata(): AmtiBsfHeader` returns the original version/profile, main header,
all instrument headers, total channel count, declared sample count, data offset
and complete raw header bytes. It never consumes data. Full native field names
and I/O notes are available in the generated type hints.

| Header | Preserved native fields |
| --- | --- |
| Main | Size, platform/instrument counts, name/test date/date of birth, weight, height, sex, trial number/length, zero/weight methods, delay/trigger/pre/post settings, trigger value, rate, protocol/test/comment/trial/examiner strings and native units flag. |
| Each instrument | Size, serial/layout/model, channel count, true/data start/end indexes, length, width, XYZ offset, all 32 sensitivity/channel/gain/excitation/acquisition-range/zero entries, 16 coordinate entries, inter-platform XYZ distance, timing fields, rate, trigger/end values. |
| Raw | Prefix plus every header byte, including reserved areas, string tails and unused vector entries. Instrument/main raw views share the owned full-header buffer. |

Native text decodes exact Latin1 through first NUL, without trimming, reordering
names or interpreting dates. Parsed objects/vectors are frozen. Raw byte
snapshots are caller-readable and not a mutable source of parser dimensions;
callers should retain them unedited when preserving provenance.

`read(): Promise<AmtiBsfBatch|null>` returns:

| Field | Meaning |
| --- | --- |
| `source`, `header` | Explicit authorized identity and shared complete native header. |
| `rowStart`, `rows`, `shape` | Zero-based row offset, count and `[rows,totalChannels]`. |
| `values` | Flat row-major `Float64Array`, native stored values without transforms. |
| `finite` | One byte per value:1 finite, 0 nonfinite. Values themselves remain intact. |
| `raw` | Owned little-endian data bytes with exact IEEE754 payload bits. |
| `done` | This batch ends the declared finite recording. Later reads return null without I/O. |

Negative zero, NaN, infinities and original float bits remain available. No
calibration, sensitivity/gain application, SI conversion, coordinate transform,
COP computation, inactive-channel removal or channel reordering occurs. All 32
native vector slots are preserved rather than sliced to the total data count.
Multiple headers advance sequentially; the reader does not reuse the first
header's offset for later instruments.

The main `units` flag is retained as metadata. The original reader reports
stored imperial values even when the display flag is metric; it also applies
automatic SI/geometry conversions. Those transformations are not adopted.
Physical force/torque units require a separate exact declaration, not an assumed
six-channel order or display flag. The native reader does not assign measured
force semantics; the common `getForce()`/`getTorque()` handles require explicit
verified stored-column/unit declarations, as documented in the route guide.

Sample count is the exact integer product of native trial length and rate.
Fractional/nonfinite products reject rather than being rounded. File size must
exactly match all headers plus rows×channels×8; truncation and trailing data
reject. Declared rate/trial dates never manufacture row timestamps or UTC.

## Ownership and resource limits

The implementation reuses the canonical binary-range and owned-file-session
helpers for deadlines, abort, busy/late-completion fences and close. There is one
exclusive demand cursor, no idle polling, background history, worker per sample,
or native/runtime installation. It is safe to run in a browser module worker.

| Option | Default | Hard limit / interpretation |
| --- | --- | --- |
| `batchRows` | 256 | 1–4096; also reduced to fit maxBatchBytes. |
| `maxFileBytes` | 256 MiB | At most 8 GiB. |
| `maxMemoryBytes` | 64 MiB | At most 256 MiB; checked against the entire backing allocation before snapshotting a Uint8Array. SharedArrayBuffer input rejects. |
| `maxBatchBytes` | 1 MiB | 256 bytes–16 MiB; must fit at least one complete row. |
| `maxInstruments` | 16 | 1–64; each selected header has 1–32 channels. |
| `maxRows` | 1million | 0–10million. |
| `timeoutMs` | 15s | 1–300000 ms per setup/read operation, including header reads. |
| `closeTimeoutMs` | 2s | 1–30000 ms for acknowledged internal cleanup. |

Headers are bounded by 972+948×instrumentCount bytes. Batch raw bytes, decoded
Float64 values and finite flags coexist; these bounds do not claim a total RAM
cap or bound data retained by application code. Uint8Array input snapshots once;
Blob/custom sources stay lazy. Exact source size and range lengths are checked
around reads. A custom source returning a small view over an excessive backing
allocation rejects before copying. This does not prove adversarial same-size
content immutability or cross-process exclusive file ownership.

`close()` returns `{forced,hostSourceClosed:false}`. An external source remains
host-owned; the parser never invokes its close method. Abort/deadline cancels
parser work and forwards the operation signal. An uncooperative source may
outlive the close budget; `forced:true` does not claim it was physically closed.
Overlapping reads return `busy` without disturbing the admitted reader.

`AmtiError` exposes a sanitized `code` and byte `offset`; errors never contain
participant names, native text, paths or recordings. Codes include input, format,
unsupported, capacity, truncated, aborted, deadline, transport, busy and closed.
Unknown host errors become transport failures.

## SDK and model audit

The manufacturer's current [download page](https://www.amti.biz/support/downloads/)
offers a USB SDK request route. A public [vendor-authored SDK reference](https://amti-japan.com/link/Gen%205%20Programmers%20Reference.pdf)
is available:June 2010, version 1.0,126 pages, hosted by AMTI Japan. The document's
configuration/data tables and native buffer contract were visually checked.
It is not silently treated as the current Optima SDK ABI.

The historical SDK describes process-global DLL setup/device selection, 6/8-field
Float32 formats, 16 datasets per signal conditioner, interleaved device order,
native counters/trigger state, unit/configuration controls and explicit shutdown.
Header/error/configuration/calibration and buffer lifetime contracts must be
pinned together before a direct optional binding is enabled. Float32 counters
must remain Float32 values; they are not exact UInt64 clocks.

The original-author [AMTIUSBDeviceWrapper1.1.2 source release](https://pypi.org/project/AMTIUSBDeviceWrapper/1.1.2/)
targets SDK1.3 and was inspected without installation/execution. Its referenced
GitHub repository was unavailable. Unbounded draining loops, destructor autosave,
implicit initialization and mutable pointer/ctypes internals are not adopted.
The version 1.0 manual and version 1.3 wrapper are distinct evidence; neither
establishes the exact current installed DLL, calling convention or Optima modes.

GEN-5, Optima/OPT-SC, optimized portable plates, older serial products, analog
transducers and treadmill/multiplate assemblies remain separate contracts.
The [manufacturer FAQ](https://www.amti.biz/support/faqs/) distinguishes Optima's
amplifier-applied calibration from a generic6×6 matrix. `.bcf` configuration,
fully conditioned analog scaling and BSF recordings are not interchangeable.
Existing motion-capture forwarding is likewise separate from direct AMTI USB.

## Validation and next increment

15 focused tests and strict public consumer types cover complete native shapes,
multi-instrument offsets, raw IEEE words, limits, EOF, source ownership, busy reads,
abort/deadline, truncation, unknown layouts and inert data-only configuration.

A pinned original public recording was independently decoded with Python stdlib
pack4 structures:1000 rows×6 channels, 6000 values, every native header field and all
header/data bytes compared. Actual browser module-worker Blob tests and isolated
core-only offline packages verify public imports, types/raw values and finite EOF.
No original reader, wrapper, vendor DLL or calibration routine was executed.
Source documents and original recordings remain development-only and are not
packaged. Exact commits, Git blobs, SHA256 values and scope are in the audit JSON.

Step 2 implements common activity/profile and explicitly declared force/torque
handles, optional readonly Node file ownership and authenticated server routes.
Direct SDK/native and other exporter variants require their own complete pinned
contracts. Final model/resource/access audit follows; physical acceptance last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Recording or file · Core · amtiBsfDevice

`health-codec/files/amti` · [Type declarations](../../../dist/files/amti.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `amtiBsfDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof amtiBsfDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof amtiBsfDevice>[0];
  options: Parameters<typeof amtiBsfDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof amtiBsfDevice>;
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
<summary>Your selected channels · Recording or file · Node · amtiBsfDevice</summary>

`health-codec-node/amti` · [Type declarations](../../../../health-codec-node/src/amti.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `amtiBsfDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `stats`, `close`, `metadata`, `read` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof amtiBsfDevice>[0];
  options: Parameters<typeof amtiBsfDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof amtiBsfDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
