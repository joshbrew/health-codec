# Tekscan observed MOVIE ASCII exports

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/TEKSCAN-AUDIT.md) · [API reference and types](#api-reference-and-types)

**Replay a sequence of pressure maps.** Supply a supported movie file and check the sensor grid dimensions and units.

**External resources** · [Tekscan SDK](https://www.tekscan.com/products-solutions/software/pressure-mapping-software-development-kit-sdk)

<details>
<summary>Supported formats and testing limits</summary>

Selected movie-file exports and readonly Node worker/HTTP

Typed matrices, native metadata and selected finite/common recording baseline checked. Direct SDK/COM/live hardware and other vendor editions remain contract-gated.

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

### Choose a reading · Recording or file · `tekscanMovieDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/motion/TEKSCAN-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `TekscanMovieMapping`. |
| `options` | Settings for this driver. `TekscanMovieDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tekscanMovieDevice } from 'health-codec/files/tekscan';

export async function runSensor({ mapping, options, setup, metric, request }) {
  const sensor = tekscanMovieDevice(mapping, options);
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

Match the movie metadata to the expected grid and units. Keep each frame’s cell layout and timing together.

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

[API reference and types for `tekscanMovieDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Recording or file · Node · tekscanMovieDevice</summary>

### Choose a reading · Recording or file · `tekscanMovieDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/motion/TEKSCAN-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `TekscanMovieMapping`. |
| `options` | Settings for this driver. Include `source`, `path`, `expected`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tekscanMovieDevice } from 'health-codec-node/tekscan';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = tekscanMovieDevice(mapping, options);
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

Match the movie metadata to the expected grid and units. Keep each frame’s cell layout and timing together.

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

[API reference and types for `tekscanMovieDevice`](#api-2)

</details>

<!-- end overview -->

[integration.json](integration.json) records the observed movie-export/common/
readonly worker route. [../../../TEKSCAN-AUDIT.md](../../../docs/motion/TEKSCAN-AUDIT.md)
records the final selected baseline3/3 and remaining model/contract gates.
[../../../TEKSCAN.md](../../../docs/motion/TEKSCAN.md) documents expected I/O,native
preservation and resource limits.

[movie.ts](movie.ts) is the canonical native reader; [options.ts](options.ts)
validates configuration before I/O; [device.ts](device.ts) provides common
profile/activity/explicit-unit pressure handles. [types.ts](types.ts) defines
the native recording contract. Node delegates parsing to this same implementation
in one optional readonly worker and retains full .api hints. Shared UTF8,FD,
pull and HTTP/wire owners are listed in the manifest. No SDK,.NET runtime,
direct radio or .FSX parser is bundled. Overall vendor coverage remains partial.

<!-- generated driver guide -->

## Tekscan final selected baseline audit

Reviewed 2026-11-01. **Selected steps 3/3 complete; overall partial/contract-gated.**
The implemented contract is the observed MOVIE ASCII matrix export, with typed
common handles and an optional readonly Node file worker. This is not full
Tekscan product coverage. Priority 8 now continues with Bertec controls;
physical/live-account acceptance stays priority 1, last.

[Usage and full I/O](../../../docs/motion/TEKSCAN.md) · [machine-readable evidence](../../../evidence/audits/tekscan-final-audit.json)
· [historical parser audit](../../../evidence/audits/tekscan-step1-audit.json)
· [historical route audit](../../../evidence/audits/tekscan-step2-audit.json).

## Implemented routes

| Entry | Contract |
| --- | --- |
| `health-codec/files/tekscan` | Browser/worker-safe `openTekscanMovie`, inert option validator, native types and `tekscanMovieDevice` for an explicit connector. |
| `health-codec-node/tekscan` | Host-pinned `openTekscanMovieFile` and inert `tekscanMovieDevice` registration; one lazy readonly file worker. No vendor SDK or .NET runtime. |
| Existing acquisition server | Host registers the file, source, native version/hardware/sensor declarations and getter mapping; browser uses the existing authenticated HTTP handles and canonical wire. Remote setup is `{}`. |

`getProfile()` does not consume a frame. `getActivity()` retains the complete
native reading; `getPressure()` requires an explicitly selected physical unit
matching the literal native declaration. Raw counts cannot become pressure through
that getter. `.api.connection()` retains the concrete connector's methods and
close receipt hints. All frame getters/streams share one exclusive cursor.
Process a single activity/native frame when multiple projections must refer to
the same sample; consecutive getters consume consecutive frames.

Original header order, unknown fields, raw rows, status strings, blank cells,
zero, negative zero, nonfinites and unsafe integer BigInts are preserved.
Neither calibration nor unit conversion, rotation, mirroring, cropping or
inactive-cell removal is applied. Original frame text and explicit elapsed
seconds remain separate from host source identity. Missing elapsed time is not
synthesized from the header period or parsed as UTC. A custom connector must
retain pinned source/header identity, exact matrix dimensions/cell count,
declared frame-number range and boolean completion; malformed readings close
before common results are exposed. This validation does not attest to physical
calibration or truthful host declarations.

## Model and format boundaries

| Family / route | Audited coverage |
| --- | --- |
| FSCAN6.33 | Exact original public MOVIE ASCII fixture; 205 frames, 60×21, literal KPa. |
| ISCAN6.10I | Exact original public MOVIE ASCII fixture; 309 frames, 28×28, literal raw counts. |
| Current FootVIEW/F-Scan GO | Manufacturer export/manual context reviewed. New sensor/graph/header/version variants need exact examples and declarations. |
| BPMS/CONFORMat | Multimat/export product context; no inferred composite coordinates or automatic single-matrix mapping. |
| Dental T-Scan | Historical raw-sensel export context; no current dental-format or physical-pressure-unit claim. |
| FlexiForce/FlexiPot | Analog sensor/acquisition context; a named ADC/acquisition, unit and calibration contract is required. No assumed BLE protocol. |
| Live pressure-mapping SDK | Separate Windows/.NET native API contract; no direct binding implemented. |
| DRT/.FSX | Separate recording-reader API/format contract; no proprietary parser implemented. |
| TPSS research RPC | Inspected summary/control research API; not the complete native matrix, clock, auth or production ownership contract. |

The public manufacturer pages establish route availability, not a complete ABI.
The historical vendor-authored HardwareDemo/ReadFSXDemo include calibration or
equilibration effects and do not establish a modern readonly interface. No vendor
DLL, R package, research service or calibration/control example was executed or
redistributed. Missing exact contracts are tracked requirements, not an invented
blanket approval requirement for all Tekscan access.

## Resources and ownership

The parser retains one matrix and one frame-header lookahead, without an
unbounded recording cache. Native rows are flat row-major arrays; common/native
projections share the same frame/cells/header references. One structured-clone
frame transfer occurs at the Node worker boundary; fixed metadata is sent once.
HTTP encoding uses the existing object-reference deduplication rather than
introducing a second application data format.

Defaults are 262144 cells, 1million frames, 64 KiB header, 8 MiB frame and 64 code units
per token. Hard caps are 1million cells, 10million frames, 1 MiB header, 32 MiB frame
and 4096 code units per token, with each dimension at most 4096. The bounded source
defaults to 256 MiB file, 64 KiB line/chunk and 15s read deadline; configured hard caps
are 8 GiB file, 1 MiB line/chunk and 300s read deadline. UTF8/BOM, chunk boundaries,
terminators and trailing EOF are checked by the shared text reader.

The Node worker has one pending request and no idle polling, per-frame worker,
prefetch or sample history. Normal close waits for parser/file acknowledgment
and actual worker exit. Abort, read fault, pending-read close or request deadline
can require forced termination, also awaited through actual exit.
`{forced,workerExited}` distinguishes those outcomes. Request timeout defaults
30s (cap300s); graceful-close acknowledgment defaults 2s (cap30s). Waiting for
actual exit can extend beyond that acknowledgment budget. A128 MiB V8 old-space
limit is not a bound on total process RAM, native/array memory or teardown latency.

The Node owner opens only a regular file readonly and checks its descriptor
identity, size and modification time around bounded reads. It does not claim
cross-process exclusive ownership or adversarial content immutability.
Externally supplied `BinaryFileSource` remains host-owned. File paths, source,
expected declarations and all limits are copied/validated before worker I/O;
unknown fields/accessors are rejected. No optional backend is installed for this
route or for unrelated package users.

## Validation and practical limits

- **34 focused tests:** 15 parser, 7 common configuration, 2 final contract/resource
  tests and 10 Node worker/HTTP/lifecycle tests. The final tests include8192
  structural frames, shared native references, zero idle waveform pulls,
  malformed-connector closure, exclusive native reads and startup-abort reopen.
- **514 public-reference frames /500556 cells:** independently compared every
  cell, raw row/header digest and literal unit against a Python stdlib parser.
  Fixtures and original-author code are development references, not packaged.
- **Actual browser module workers:** native Blob/UTF8 reader and browser →
  authenticated HTTP → acquisition worker → readonly file worker. Original
  statuses, BigInt, nonfinites, missing elapsed time, shared frame and finite EOF
  survived the current route. Workers and server acknowledged cleanup.
- Strict core and Node consumer types check native/common methods and expected
  results. Offline core-only and core+Node tarball installations exercise public
  imports and readonly worker cleanup without optional backends or workspace links.

These are code, reference and synthetic transport checks. The 8192-frame test is
a structural demand/identity check, not a full-size matrix throughput or peak-RAM
benchmark. The two original public fixtures are older exports, not live current
hardware. No physical device, current vendor recording, SDK/.NET/.FSX runtime,
direct radio or Tekscan-specific socket/hardware timing acceptance is claimed.

## Named follow-ups

1. Direct live SDK: exact installed ABI/version, complete method/error declarations,
   source/units/calibration/clocks and handle/buffer lifetime contract.
2. DRT/.FSX: exact readonly API/lifetime contract or complete versioned format.
3. Additional/current exporter models: sensor/graph/table/multimat/dental/acquisition
   variants, metadata, units, statuses, clocks and complete examples.
4. Priority 1 acceptance: authorized current recordings and physical device/model,
   firmware/platform/permission/calibration/timing and sustained acquisition.

## Primary sources

- [Pressure-mapping SDK](https://www.tekscan.com/products-solutions/software/pressure-mapping-software-development-kit-sdk)
  and [DRT](https://www.tekscan.com/products-solutions/software/data-reader-toolkit-drt).
- [FootVIEW](https://www.tekscan.com/products-solutions/software/footview),
  [BPMS](https://www.tekscan.com/products-solutions/systems/body-pressure-measurement-system-bpms-research),
  [historical T-Scan9](https://www.tekscan.com/news/new-t-scan-software-version-90)
  and [sensor technology](https://www.tekscan.com/company/technology).
- [Pinned original public fixtures and consumer](https://github.com/Telfer/pressuRe/tree/f847da53df27edbdf95a948c93426372207261fb).
  No consumer transformations were adopted. Exact fixture blobs, digests and
  independent comparisons are recorded in the historical parser audit.
- [Pinned research-hosted vendor examples and TPSS sources](https://github.com/SobinovLab/tekscan_pressure_sensor_server/tree/425d971274f4fa4448e6a22f483b3a69e4356e94).
  Inspected only. Full source tuples and boundaries are in the final audit JSON.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Recording or file · Core · tekscanMovieDevice

`health-codec/files/tekscan` · [Type declarations](../../../dist/files/tekscan.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `tekscanMovieDevice(mapping, options)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof tekscanMovieDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof tekscanMovieDevice>[0];
  options: Parameters<typeof tekscanMovieDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof tekscanMovieDevice>;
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
<summary>Your selected channels · Recording or file · Node · tekscanMovieDevice</summary>

`health-codec-node/tekscan` · [Type declarations](../../../../health-codec-node/src/tekscan.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `tekscanMovieDevice(mapping, options)` | The driver to register as `sensor`. |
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
  mapping: Parameters<typeof tekscanMovieDevice>[0];
  options: Parameters<typeof tekscanMovieDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof tekscanMovieDevice>;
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
