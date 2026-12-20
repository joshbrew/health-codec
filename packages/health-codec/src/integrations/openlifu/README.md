# Openwater Open-LIFU UART,read-only serial/common and native exports

<!-- generated overview -->

[Driver directory](../README.md#imaging-and-ultrasound) · [Guide](../../../docs/imaging/OPENLIFU-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected Openwater UART readonly queries and native JSON exports**

Pinned CRC/response layouts, typed finite/common/worker baseline checked. Physical hardware, encrypted variants and actuation remain outside accepted scope.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · App-supplied data · Recording or file. Expand the other options below for their setup and examples.

### App-supplied data · `openLifuDevice`

#### Setup

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `{ source, component }`. `mapping` uses `OpenLifuMapping`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { openLifuDevice } from 'health-codec/local/openlifu';

const sensor = openLifuDevice(input, mapping);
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

| While connected | `openLifuDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `query`, `stats`, `close` |

Select a supported read-only query or a stored component. A temperature observation and a configuration document have different layouts. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>openLifuExportDevice · Recording or file · health-codec/files/openlifu</summary>

### Recording or file · `openLifuExportDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `kind` when creating the driver. See the [driver guide](../../../docs/imaging/OPENLIFU-AUDIT.md) for the accepted values. Include `text` in `setup`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { openLifuExportDevice } from 'health-codec/files/openlifu';

const sensor = openLifuExportDevice(kind);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `openLifuExportDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Stream names | `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `profile` | `id`, `roles`, `name`, `description`, `subject_id` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

**Priority 9 / ultrasound / Open-LIFU: 3/3 selected software increments complete.** This is observational device access and native metadata/log import. Physical hardware acceptance remains priority 1,last. Other ultrasound candidates remain separately tracked in [the ultrasound queue](../../../docs/imaging/ULTRASOUND.md).

| Increment | Implemented scope |
| --- | --- |
| 1. Native codec | UART length/CRC,owned bounded streaming,21 native read response opcodes,typed transmitter/console observations and raw bytes |
| 2. Serial/common access | 23 component/query combinations,explicit port setup,read-only queries,getters,awaited callbacks,correlation/deadlines/cleanup and optional worker/gateway composition |
| 3. Exports/final review | Ten native JSON kinds,19 model field sets/146 typed fields,ten index keys,opaque operational text logs,explicit binary references and final type/package/resource review |

Use the [serial guide](../../../docs/imaging/OPENLIFU-SERIAL.md),[packet guide](../../../docs/imaging/OPENLIFU.md) and [exports guide](../../../docs/imaging/OPENLIFU-EXPORTS.md). The [owned folder](README.md) and [manifest](integration.json) point to each protocol route and common factory. [Machine-readable final receipt](../../../evidence/audits/openlifu-final-audit.json).

## Source and implementation boundary

Hardware layouts/requests use [openlifu-sdk commit 85240fce](https://github.com/OpenwaterHealth/openlifu-sdk/tree/85240fce9d9712a5510423ceca77741481758295). Metadata uses [openlifu-python commit b3440921](https://github.com/OpenwaterHealth/openlifu-python/tree/b344092119936e8daa2f14e37f52ea02477637bd). Both pinned repository licenses declare Apache-2.0. The SDK and planning runtime have separate Python/dependency requirements; neither is needed,downloaded or initialized by these public entries. Original factual protocol/schema implementations live in health-codec; no upstream firmware,SDK,planning source or reference recordings are distributed. See [provenance](NOTICE.md),[UART source pin](source.json) and [export source pin](exports-source.json).

The selected contract has two explicit components,not inferred hardware models or firmware versions. Read queries do not enable acquisition,arm/transmit,change power/presets,calibrate,reset or flash firmware. Other configuration/register/control APIs are unimplemented,not hidden behind a generic arbitrary-command sender. Unsolicited/unknown packets and native errors remain visible. Planning method records are metadata,not executable plugins. NetCDF/HDF5,volumes and geometry remain unparsed references; no RF/IQ/image acquisition or acoustic reconstruction is claimed.

## Homogeneous access without forced backends

Both routes use `createHealthApi`: select a definition,start with its typed setup,get/read/stream,disconnect. Serial construction pins the authorized source/opener/component; metadata construction pins the kind and parser limits. Only explicitly supported getters are offered. Native `.api.connection()` retains concrete query/port tools or the original imported document,without aliases. Native bytes,text,units,flags and source clocks remain alongside common results. Host receipt/import time is never presented as an acquisition clock.

Select `health-codec/local/openlifu` for device access or `health-codec/files/openlifu` for metadata. Neither imports another device profile. Core has no runtime/optional dependencies. Browser permission UI remains explicit; acquisition/processing can run in a module worker. `health-codec-node` is separately selected for the existing server/host gateway;no native driver,Python environment or hardware runtime is installed by merely using the integration.

Serial reads are demand-driven with one exclusive native reader,one copied chunk,bounded scratch and no packet history or automatic polling. Awaited observers apply backpressure. Whole-operation deadlines and native I/O settlement share the canonical owner;unconfirmed cleanup keeps a port quarantined. JSON parsing bounds bytes,nodes and depth,retains unknowns and nonfinite/large integer values explicitly,and freezes the result. Log iteration adds no history. Disconnect releases owned resources/reference storage;caller-retained results remain caller-owned.

## Validation and remaining acceptance

The focused Open-LIFU set contains 50 tests: 17 codec,20 session and13 export tests. Source references cover 512 native packet vectors,230 read-request vectors and256 isolated upstream Run serialization vectors. Nineteen planning model declarations match all146 exported known fields. The final build checks strict concrete I/O hints,including each query having a real output type,component exclusions,required selectors and concrete native port tools. Generated factory contracts cover both common definitions.

Actual browser module workers,authenticated acquisition-worker HTTP/TCP,lossless metadata wire transport,isolated offline core-only installs and selected bundle/package checks pass. Focused shared-owner checks and shared-JSON regressions supplement the integration tests. These prove software behavior against pinned/synthetic references;they are not physical firmware,USB/mobile-driver,operator/site or clinical acceptance.

Remaining acceptance: actual console/transmitter USB/UART and routing; exact firmware/module responses; long-running native timing,transport recovery and cleanup; operator/site permission and calibration/measurement provenance. These stay under priority 1. Closed/vendor-specific APIs and additional binary/planning/actuation runtimes require their own exact contracts and selected dependencies. Ultrasound-wide coverage remains in progress; this completed selected baseline does not mark the other candidates complete.
