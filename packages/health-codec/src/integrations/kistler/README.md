# Kistler observed single-device BioWare DAT

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/KISTLER.md) · [API reference and types](#api-reference-and-types)

**Review force measurements from one recorded device.** Provide a supported single-device BioWare DAT file and choose the columns to read.

**External resources** · [BTK reference implementation](https://github.com/Biomechanical-ToolKit/BTKCore/blob/d4c03aa9e354be16265d0efe0815c09b35abc642/Code/IO/btkKistlerDATFileIO.cpp)

<details>
<summary>Supported formats and testing limits</summary>

Observed single-device BioWare DAT files

Bounded selected reader/common/Node HTTP baseline checked. Other formats, vendor files and physical systems pending.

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

### Choose a reading · Recording or file · `kistlerDatDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/motion/KISTLER.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `KistlerDatMapping`. |
| `options` | Settings for this driver. `KistlerDatDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { kistlerDatDevice } from 'health-codec/files/kistler';

export async function runSensor({ mapping, options, setup, metric, request }) {
  const sensor = kistlerDatDevice(mapping, options);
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

Match the BioWare DAT channels and units before assigning force or torque. Retain the header for calibration context.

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

[API reference and types for `kistlerDatDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Recording or file · Node · kistlerDatDevice</summary>

### Choose a reading · Recording or file · `kistlerDatDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/motion/KISTLER.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `KistlerDatMapping`. |
| `options` | Settings for this driver. Include `profile`, `source`, `path`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { kistlerDatDevice } from 'health-codec-node/kistler';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = kistlerDatDevice(mapping, options);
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

Match the BioWare DAT channels and units before assigning force or torque. Retain the header for calibration context.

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

[API reference and types for `kistlerDatDevice`](#api-2)

</details>

<!-- end overview -->

[integration.json](integration.json) owns the selected file route and shared pointers.
[../../../KISTLER.md](../../../docs/motion/KISTLER.md) covers exact native layout,I/O,source
pins,limits and remaining acquisition/export contracts.

`types.ts` owns native expected structures and sanitized errors;`options.ts`
snapshots host configuration without I/O;`header.ts` reads the exact observed
single-device header;`reader.ts` uses the canonical binary/session owners for
finite bounded planar batches. Public entry:`health-codec/files/kistler`.
No native SDK,backend,worker or dependency is loaded by importing it.

`device.ts` supplies common profile/activity/explicit-unit channel views and
concrete native .api over one cursor. [../../../KISTLER-ROUTES.md](../../../docs/motion/KISTLER-ROUTES.md)
covers optional Node ownership and server setup;selected step2/3 complete.

[Selected baseline3/3 final audit](../../../docs/motion/KISTLER-AUDIT.md). Overall partial/gated;physical acceptance last.

<!-- generated driver guide -->

## Kistler: selected step1/3

Current selected baseline: **3/3 complete**. [Final audit](../../../docs/motion/KISTLER-AUDIT.md) and [38-test evidence](../../../evidence/audits/kistler-final-audit.json). Earlier step 1/step 2 evidence below is historical. Overall vendor coverage remains partial/contract-gated.

Current selected **step 2/3**: [common/native and optional Node workflows](../../../docs/motion/KISTLER-ROUTES.md), [route evidence](../../../evidence/audits/kistler-step2-audit.json). The step 1 reader/source evidence below remains historical. Final audit is step 3.

`health-codec/files/kistler` provides an independent, bounded readonly reader
for **`observed-dll1-planar-f32-le`**, the single-device layout verified against
BTKData's pinned `DLL1.dat`. This is a file route, not live USB/Ethernet access
or a universal BioWare DAT parser. No driver, vendor DLL, BTK, Python or optional
backend is required by the shipped reader.

```js
import { openKistlerDat } from 'health-codec/files/kistler';

const recording = await openKistlerDat(blob, {
  profile: 'observed-dll1-planar-f32-le',
  source: {
    targetUserId: 'owner',
    connectionId: 'recording',
    deviceId: 'plate',
    transport: 'file',
  },
  batchRows: 256,
});

try {
  const header = recording.metadata(); // no sample read
  for (let batch; (batch = await recording.read()) !== null;) {
    // Eight original channels, unchanged polarity and units not inferred.
    const firstValueOfChannel3 = batch.values[3 * batch.rows];
    await save({ header, batch, firstValueOfChannel3 });
  }
} finally {
  await recording.close();
}
```

`save` is application logic. Source identity comes from host authorization,
never names, dates or device strings embedded in a recording. Browser input is
`Uint8Array | Blob | BinaryFileSource`, never an arbitrary filesystem path.
Uint8Array input is snapshotted once; Blob and external sources use bounded
exact ranges. External sources remain host-owned even after failure/close.

## Native output and indexing

`metadata()` returns `KistlerDatHeader`: original prefix/table words, dimensions,
general text/count/rate/resolution fields, device fixed words, all three native
strings, contact indices, geometry values, both z values, amplifier strings,
output value and all 16 scale/range entries. Full `raw` includes every reserved
byte and string byte. `header.device.raw` shares the owned header buffer.
Strings use exact one-byte code points with no trimming, null removal, date
parsing or name reordering. Unknown words remain raw or explicitly named
`Word`, `Words` or `Values`; calibration semantics are not invented.

`read()` returns `KistlerDatBatch | null`:

- `source`, shared `header`, `rowStart`, `rows`, `done`.
- `layout:'channel-major'`, `shape:[8, rows]`.
- `values:Float32Array`, indexed as `values[channel * rows + row]`.
- `finite:Uint8Array` uses the same index, 1 for finite and 0 for nonfinite.
- `raw:Uint8Array` concatenates the eight exact original channel ranges.
- `ranges:[{channel,fileOffset,length,batchByteOffset}, ...]` identifies each
  original range; a batch is not represented as a contiguous file slice.

Raw bytes retain NaN payloads, signed zero and infinities. Finite flags do not
replace or repair values. BTK's original reader negates values and assigns
force labels/units; this reader preserves original polarity and performs no
label inference, summation, COP calculation, coordinate transform or scaling.
The native sample rate is metadata; row timestamps are not synthesized.

One finite cursor; no background acquisition, polling or retained sample history.
Each demand batch reads eight ranges sequentially under one deadline. Concurrent
read admission rejects `busy` without closing the active operation. At EOF,
`read()` returns null; a zero-row file produces no fabricated batch.
`metadata()` and reads reject after close. Close is idempotent and reports
`{forced,hostSourceClosed:false}`.

## Exact observed layout

Little-endian storage. Marker2 is observed, not asserted to be a documented
version or device count. The selected table shape is 1×3 and channel count 8.
Unknown markers, table shapes and channel counts reject as unsupported.

| Region | Layout |
| --- | --- |
| Prefix/table | 4 signed 32 words; dimensions at 16/20; table values at 28/32/36; original separators/reserved bytes retained |
| General header at 66 | channels0, rows4, unknown word8, resolution word12, Float64 sample rate 16, seven words24..51, U16 word52, U16 text-byte-length 54 |
| General text | Exact length-prefixed bytes; device header follows at 122+length |
| Device fixed 64 | All 16 signed 32 words retained; channels12, rows16, resolution24 and Float64 rate 28 must match general fields |
| Device strings | Three U8-length-prefixed strings |
| Following92 | I32 contact start/end0/4; Float64 value8; I32 word16; four Float64 geometry values20..51; reserved52..75; two Float64 z values76/84 |
| Amplifier strings | Three U8-length-prefixed strings |
| Final368 | Float64 output0, 16 Float64 scale entries8, 16 Float64 range entries136, reserved264..367 |
| Samples | Eight planar Float32 channels, each `sampleCount` values; exact EOF required |

The setup checks duplicate counts/rates and exact total file size. Truncation
rejects; additional bytes/device blocks reject instead of silently discarding
them. BTKData's `BioWare17.dat` has a different table shape and more device data;
it is an explicit unsupported reference, not accepted as one plate.
Exact current exporter/serialized DAT and multi-device contracts need separate
audit before expanding this parser. The explicit profile selects this layout;
the reader cannot attest hardware/model provenance from file bytes alone.

## Limits, errors and ownership

| Setting | Default | Hard maximum |
| --- | --- | --- |
| batchRows | 256 | 4096 |
| maxRows | 1,000,000 | 10,000,000 |
| maxFileBytes | 256 MiB | 8 GiB |
| maxMemoryBytes | 64 MiB | 256 MiB |
| maxBatchBytes | 1 MiB | 16 MiB |
| timeoutMs | 15s | 300s |
| closeTimeoutMs | 2s | 30s |

The complete header is capped at 64 KiB before each allocation/read. Numeric
options must be safe integers; minimum batch bytes 32 permits one eight-channel
row. Effective rows are bounded by both batch settings. Input backing storage
is checked before snapshotting; SharedArrayBuffer is rejected. Returned host
ranges must be exact, ordinary buffers with bounded backing storage. File size
is checked around reads; this is not an adversarial content-immutability proof.
Peak process RAM has not been measured or universally bounded.

`validateKistlerDatOptions` creates an inert frozen data-only snapshot. Unknown
options/accessors, malformed identity and invalid limits fail before I/O.
`KistlerError` exposes typed codes:input, format, capacity, truncated, unsupported,
aborted, deadline, busy, closed, transport. Errors contain only code and safe byte
offset, never file text/paths. Deadline or abort closes the parser and fences
late completion; it cannot cancel or close an external host implementation that
ignores its AbortSignal. Such a host remains responsible for releasing its source.

## Sources and validation

[Pinned BTK reader](https://github.com/Biomechanical-ToolKit/BTKCore/blob/d4c03aa9e354be16265d0efe0815c09b35abc642/Code/IO/btkKistlerDATFileIO.cpp)
and [original tests](https://github.com/Biomechanical-ToolKit/BTKCore/blob/d4c03aa9e354be16265d0efe0815c09b35abc642/Testing/C%2B%2B/KistlerDATFileReaderTest.h)
are inspected source evidence. They mark DAT support experimental and limited
to older BioWare files. Original code is not executed/copied or required at runtime.
[Pinned original DLL1 sample](https://github.com/Biomechanical-ToolKit/BTKData/blob/6aee093370ded0b6d649b36f75664c0e7a78d0a2/Input/KistlerDATSamples/DLL1.dat)
is development-only. Native strings/recordings and vendor manuals are not packaged.

13 focused tests, strict TypeScript consumer, independent Python stdlib reference
for every exposed header field /500 rows /4000 values /exact raw ranges, actual
Edge Blob/module-worker proof, and isolated core-package installation substantiate
the selected reader. [Machine-readable evidence](../../../evidence/audits/kistler-step1-audit.json).

Next, step 2/3: common activity/profile and explicit-unit channel projections,
concrete native `.api`, optional readonly Node worker and canonical server hooks.
Direct DataServer COM, device-local Ethernet schemas, current/multi-device DAT,
BioWare text/DIFF/MARS exports, analog calibration and physical acceptance remain
separate contracts. The numbered queue keeps physical/device/account work last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Recording or file · Core · kistlerDatDevice

`health-codec/files/kistler` · [Type declarations](../../../dist/files/kistler.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `kistlerDatDevice(mapping, options)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof kistlerDatDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof kistlerDatDevice>[0];
  options: Parameters<typeof kistlerDatDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof kistlerDatDevice>;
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
<summary>Your selected channels · Recording or file · Node · kistlerDatDevice</summary>

`health-codec-node/kistler` · [Type declarations](../../../../health-codec-node/src/kistler.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `kistlerDatDevice(mapping, options)` | The driver to register as `sensor`. |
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
  mapping: Parameters<typeof kistlerDatDevice>[0];
  options: Parameters<typeof kistlerDatDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof kistlerDatDevice>;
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
