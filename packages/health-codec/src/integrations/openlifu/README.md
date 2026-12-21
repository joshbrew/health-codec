# Openwater Open-LIFU UART, read-only serial/common and native exports

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/OPENLIFU-AUDIT.md) · [API reference and types](#api-reference-and-types)

**Review focused ultrasound settings or query device status.** Open a supported JSON export or supply the read-only serial connection. This integration cannot operate the emitter.

**External resources** · [OpenLIFU SDK](https://github.com/OpenwaterHealth/openlifu-sdk/tree/85240fce9d9712a5510423ceca77741481758295)

<details>
<summary>Supported formats and testing limits</summary>

Selected Openwater UART readonly queries and native JSON exports

Pinned CRC/response layouts, typed finite/common/worker baseline checked. Physical hardware, encrypted variants and actuation remain outside accepted scope.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | App-supplied data · Core | Read, subscribe, save messages |
| [Profile or device status](#option-1) | Recording or file · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Choose a reading · App-supplied data · `openLifuDevice`

#### Setup

[Find the connection settings and examples](../../../docs/imaging/OPENLIFU-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `component`. |
| `mapping` | Match the channel names in your source to the readings you want. `OpenLifuMapping`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, mapping })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { openLifuDevice } from 'health-codec/local/openlifu';

export async function runSensor({ input, mapping, metric, request }) {
  const sensor = openLifuDevice(input, mapping);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ input, mapping, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select a supported read-only query or a stored component. A temperature observation and a configuration document have different layouts.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `query`, `stats`, `close` |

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

[API reference and types for `openLifuDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Profile or device status · Recording or file · Core · openLifuExportDevice</summary>

### Profile or device status · Recording or file · `openLifuExportDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/imaging/OPENLIFU-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `kind` | Choose the format or device type the driver should use. |
| `setup` | The value passed to the connection function when the driver starts. Include `text`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ kind, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { openLifuExportDevice } from 'health-codec/files/openlifu';

export async function runSensor({ kind, setup }) {
  const sensor = openLifuExportDevice(kind);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `id`, `roles`, `name`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `id`, `roles`, `name`, `description`, `subject_id` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.id, data?.roles);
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
  for await (const reading of device.stream('profile')) {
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
const live = device.subscribe('profile', {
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

[API reference and types for `openLifuExportDevice`](#api-2)

</details>

<!-- end overview -->

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Native serial packet protocol">

Owned [route manifest](integration.json) · [final scope](../../../docs/imaging/OPENLIFU-AUDIT.md) · [setup/query guide](../../../docs/imaging/OPENLIFU-SERIAL.md) · [native exports](../../../docs/imaging/OPENLIFU-EXPORTS.md) · [packet/field guide](../../../docs/imaging/OPENLIFU.md) · [source pin](source.json) · [provenance](NOTICE.md).

**Selected observational baseline 3/3 complete.** Independent native UART/CRC and typed observations work in browsers, workers or Node without Python/SDKs. `codec.ts` owns framing; `telemetry.ts` owns response views; `queries.ts` owns the reviewed read-only command table/encoder; `client.ts` owns demand/correlation/callbacks; `device.ts` binds familiar common getters to the same native session. `types.ts` and the session/query interfaces expose native shapes. Unknown/request/unsolicited bytes remain native. Component selection is explicit, not detected from an address.

The 21 response opcodes have 23 component/query combinations: version/HWID, temperatures, trigger JSON, module/profile values, presets/capacity, voltage, fan/rail/RGB and eight-channel VMON. Values are unrounded and retain original requests/responses. Setup sends no bytes; queries/getters send only reviewed reads. There is no actuation, automatic polling, firmware loading or planning execution.

Native exports are implemented in `exports.ts` / `export-types.ts` / `export-device.ts`:ten JSON kinds,146 declared model fields,opaque logs and explicit binary references. `health-codec/files/openlifu` stays separate from the UART client. Other SDK commands/configuration/register layouts remain opaque until individually implemented. Physical acceptance stays priority 1, last.

<!-- generated driver guide -->

## Open-LIFU selected baseline audit

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Open-LIFU serial protocol">

**Priority 9 / ultrasound / Open-LIFU: 3/3 selected software increments complete.** This is observational device access and native metadata/log import. Physical hardware acceptance remains priority 1, last. Other ultrasound candidates remain separately tracked in [the ultrasound queue](../../../docs/imaging/ULTRASOUND.md).

| Increment | Implemented scope |
| --- | --- |
| 1. Native codec | UART length/CRC, owned bounded streaming, 21 native read response opcodes, typed transmitter/console observations and raw bytes |
| 2. Serial/common access | 23 component/query combinations, explicit port setup, read-only queries, getters, awaited callbacks, correlation/deadlines/cleanup and optional worker/gateway composition |
| 3. Exports/final review | Ten native JSON kinds, 19 model field sets/146 typed fields, ten index keys, opaque operational text logs, explicit binary references and final type/package/resource review |

Use the [serial guide](../../../docs/imaging/OPENLIFU-SERIAL.md), [packet guide](../../../docs/imaging/OPENLIFU.md) and [exports guide](../../../docs/imaging/OPENLIFU-EXPORTS.md). The [owned folder](README.md) and [manifest](integration.json) point to each protocol route and common factory. [Machine-readable final receipt](../../../evidence/audits/openlifu-final-audit.json).

## Source and implementation boundary

Hardware layouts/requests use [openlifu-sdk commit 85240fce](https://github.com/OpenwaterHealth/openlifu-sdk/tree/85240fce9d9712a5510423ceca77741481758295). Metadata uses [openlifu-python commit b3440921](https://github.com/OpenwaterHealth/openlifu-python/tree/b344092119936e8daa2f14e37f52ea02477637bd). Both pinned repository licenses declare Apache-2.0. The SDK and planning runtime have separate Python/dependency requirements; neither is needed, downloaded or initialized by these public entries. Original factual protocol/schema implementations live in health-codec; no upstream firmware, SDK, planning source or reference recordings are distributed. See [provenance](NOTICE.md), [UART source pin](source.json) and [export source pin](exports-source.json).

The selected contract has two explicit components, not inferred hardware models or firmware versions. Read queries do not enable acquisition, arm/transmit, change power/presets, calibrate, reset or flash firmware. Other configuration/register/control APIs are unimplemented, not hidden behind a generic arbitrary-command sender. Unsolicited/unknown packets and native errors remain visible. Planning method records are metadata, not executable plugins. NetCDF/HDF5, volumes and geometry remain unparsed references; no RF/IQ/image acquisition or acoustic reconstruction is claimed.

## Homogeneous access without forced backends

Both routes use `createHealthApi`: select a definition, start with its typed setup, get/read/stream, disconnect. Serial construction pins the authorized source/opener/component; metadata construction pins the kind and parser limits. Only explicitly supported getters are offered. Native `.api.connection()` retains concrete query/port tools or the original imported document, without aliases. Native bytes, text, units, flags and source clocks remain alongside common results. Host receipt/import time is never presented as an acquisition clock.

Select `health-codec/local/openlifu` for device access or `health-codec/files/openlifu` for metadata. Neither imports another device profile. Core has no runtime/optional dependencies. Browser permission UI remains explicit; acquisition/processing can run in a module worker. `health-codec-node` is separately selected for the existing server/host gateway; no native driver, Python environment or hardware runtime is installed by merely using the integration.

Serial reads are demand-driven with one exclusive native reader, one copied chunk, bounded scratch and no packet history or automatic polling. Awaited observers apply backpressure. Whole-operation deadlines and native I/O settlement share the canonical owner; unconfirmed cleanup keeps a port quarantined. JSON parsing bounds bytes, nodes and depth, retains unknowns and nonfinite/large integer values explicitly, and freezes the result. Log iteration adds no history. Disconnect releases owned resources/reference storage; caller-retained results remain caller-owned.

## Validation and remaining acceptance

The focused Open-LIFU set contains 50 tests: 17 codec, 20 session and 13 export tests. Source references cover 512 native packet vectors, 230 read-request vectors and 256 isolated upstream Run serialization vectors. Nineteen planning model declarations match all 146 exported known fields. The final build checks strict concrete I/O hints, including each query having a real output type, component exclusions, required selectors and concrete native port tools. Generated factory contracts cover both common definitions.

Actual browser module workers, authenticated acquisition-worker HTTP/TCP, lossless metadata wire transport, isolated offline core-only installs and selected bundle/package checks pass. Focused shared-owner checks and shared-JSON regressions supplement the integration tests. These prove software behavior against pinned/synthetic references; they are not physical firmware, USB/mobile-driver, operator/site or clinical acceptance.

Remaining acceptance: actual console/transmitter USB/UART and routing; exact firmware/module responses; long-running native timing, transport recovery and cleanup; operator/site permission and calibration/measurement provenance. These stay under priority 1. Closed/vendor-specific APIs and additional binary/planning/actuation runtimes require their own exact contracts and selected dependencies. Ultrasound-wide coverage remains in progress; this completed selected baseline does not mark the other candidates complete.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · App-supplied data · Core · openLifuDevice

`health-codec/local/openlifu` · [Type declarations](../../../dist/local/openlifu.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `openLifuDevice(input, mapping)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `query`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof openLifuDevice>[0];
  mapping: Parameters<typeof openLifuDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, mapping, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof openLifuDevice>;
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
<summary>Profile or device status · Recording or file · Core · openLifuExportDevice</summary>

`health-codec/files/openlifu` · [Type declarations](../../../dist/files/openlifu.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `openLifuExportDevice(kind)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof openLifuExportDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  kind: Parameters<typeof openLifuExportDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ kind, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof openLifuExportDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
