# OpenICE / read-only DDS device gateways

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/OPENICE.md) · [API reference and types](#api-reference-and-types)

**Follow measurements that an OpenICE system publishes.** Select the topics and supply a compatible reader or the optional RTI Connector process.

**External resources** · [OpenICE source](https://github.com/mdpnp/mdpnp/blob/ea30b5d9ea91292353c36e87852dff84c32a3e23/data-types/x73-idl/src/main/idl/ice/ice.idl)

<details>
<summary>Supported formats and testing limits</summary>

Pinned read-only DDS topics and optional RTI Connector process

IDL/source/queue and synthetic process/HTTP checks. Actual DDS/vendor/clinical-site acceptance and runtime selection required.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | Network feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Network feed · Node | Read, subscribe, save messages |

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

### Choose a reading · Network feed · `openIceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/clinical/OPENICE.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `readers`. |
| `setup` | The connection settings your network reader needs to reach the sender. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { openIceDevice } from 'health-codec/clinical/openice';

export async function runSensor({ options, setup, metric, request }) {
  const sensor = openIceDevice(options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ options, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the DDS topic and reader. Each batch contains topic-specific samples. Keep numeric observations and waveform arrays separate.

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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `openIceDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Network feed · Node · openIceDevice</summary>

### Choose a reading · Network feed · `openIceDevice`

#### Setup

**Node host** · `health-codec-node` requires Python 3.11+ and RTI Connector 1.2.4.

[Find the connection settings and examples](../../../docs/clinical/OPENICE.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `readers`. |
| `setup` | The value passed to the connection function when the driver starts. Include `pythonPath`, `domainId`, `partitions`, `uniqueDeviceIdentifier`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { openIceDevice } from 'health-codec-node/openice';

export async function runSensor({ options, setup, metric, request }) {
  const sensor = openIceDevice(options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ options, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the DDS topic and reader. Each batch contains topic-specific samples. Keep numeric observations and waveform arrays separate.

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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `openIceDevice`](#api-2)

</details>

<!-- end overview -->

[integration.json](integration.json) maps the owned model/codec and optional isolated native backend. [OPENICE.md](../../../docs/clinical/OPENICE.md) documents few-line setup,all13 topic types,per-reader metric filters,typed native methods,wire profiles,clocks,resource limits and acceptance boundaries.

Core imports have no SDK/runtime dependencies. Existing Python/RTI is selected only for the Node compatibility route;the SDK is deprecated upstream and remains external. No automatic installation,LAN discovery,publisher/control endpoint or patient/device association is provided.

<!-- generated driver guide -->

## OpenICE / read-only DDS gateways

Core: `health-codec/clinical/openice`. Optional process backend: `health-codec-node/openice`. The core contains the typed model, explicit scope/configuration checks, bounded snapshot decoder, pure reader-XML generation and common device factory. Neither package bundles or downloads Python, RTI, Java, OpenICE device adapters, a simulator or a native DDS library.

## Minimal device workflow

```js
import { createHealthApi } from 'health-codec/api';
import { openIceDevice } from 'health-codec-node/openice';

const monitor = createHealthApi({
  monitor: openIceDevice({
    readers: {
      heartRate: { topic: 'Numeric', metricIds: ['MDC_ECG_HEART_RATE'] },
      ecg: { topic: 'SampleArray', metricIds: ['MDC_ECG_LEAD_II'] },
      devices: { topic: 'DeviceIdentity' },
      events: { topic: 'TechnicalAlert' },
    },
  }),
}).device('monitor');

await monitor.setup({
  pythonPath: '/absolute/path/to/your/python',
  domainId: 15,
  partitions: ['your-explicit-partition'],
  uniqueDeviceIdentifier: 'your-selected-device-udi',
});
const result = await monitor.getEcg({ waitMs: 1000 });
if (result.status === 'ok') {
  for (const sample of result.data.ecg.samples) {
    if (sample.data)
      console.log(sample.data.frequency, sample.data.values.length);
    else console.log(sample.info.instance_state); // lifecycle event;no stale waveform
  }
}
await monitor.disconnect();
```

Declare only the familiar getters that your application supports. Each key is a common health metric; its reader's `topic` determines concrete input/output hints. A `SampleArray` getter returns native waveform batches, while `Numeric` returns native numerics. Mapping a name to a topic does not establish physiological meaning: the host chooses actual metric identifiers and units. There is no built-in guess that every numeric is heart rate or every waveform is ECG. `getHeartRate`, `getEcg`, `getDevices`, `getEvents` and other configured common getters retain the same lifecycle as the other integrations. Unknown metrics remain unsupported.

Every declared metric owns an independent DDS reader/cache/content filter. A heart-rate getter cannot drain the ECG or device-identity reader. Configure `metricIds`, `unitIds` and `instanceIds` for Numeric/SampleArray when needed. A reader without these lists accepts all values of its selected topic for the selected UDI. Multiple source sensors remain distinguished by their native instance/key fields; the API does not collapse them into one scalar.

`stream('ecg', {waitMs: 1000})` waits natively for data and yields nonempty batches under consumer demand. A positive wait is required for streams; zero-wait getters provide explicit snapshots. There is no background polling loop, prefetch or JavaScript waveform queue. Reader caches continue receiving while the consumer pauses and remain subject to DDS QoS/resource limits.

## Direct native gateway methods

```js
import {
  connectOpenIce,
  openIceRequirements,
} from 'health-codec-node/openice';

const connection = await connectOpenIce({
  pythonPath,
  domainId: 15,
  partitions: ['selected-partition'],
  uniqueDeviceIdentifier: selectedUdi,
  readers: {
    numerics: { topic: 'Numeric' },
    waveforms: { topic: 'SampleArray' },
    alerts: { topic: 'PatientAlert' },
  },
});
const batch = await connection.take('waveforms', { waitMs: 1000 });
const writers = await connection.matchedPublications('waveforms');
console.log(connection.backend.version, writers.length);
await connection.close();
```

`take(reader, {waitMs?, signal?})` removes currently available samples from that reader. Wait expiry returns an empty batch; it is not a transport failure. Reader names are type checked against the declared object. `matchedPublications(reader)` returns the connector's available `{name: string | null}` metadata, not an authenticated device roster. `.readers`, `.selection`, `.backend`, `.closed` and `.close()` expose the selected configuration, runtime version and ownership state. Common handles expose this same concrete connection through **`.api.connection()`**. Raw SDK pointers, arbitrary XML, controller calls and publication are not exposed.

For a backend collecting several metrics together, `connection.takeAll({waitMs: 1000})` uses one native wait and one bounded process reply, returning an object keyed by every configured reader. Each value keeps its own topic, batch and clocks; this is not a synchronized acquisition. It explicitly drains those readers' caches, so choose one owner for that capture rather than mixing it with concurrent getters. Empty reader groups remain present. Separate getter calls share the one-pending-operation limit and return `busy` when another wait is active.

For another approved DDS runtime, implement `OpenIceConnection<YourReaders>` and inject it into the core `openIceDevice({readers, connect})` factory. Its `connect(input, readers, signal)` retains the host's exact setup types. The core does not depend on RTI and does not implement DDS discovery, RTPS or CDR in browser JavaScript. Modern full Connext, Cyclone DDS, OpenDDS, OpenSplice and other native bindings are not claimed as implemented backends.

## Native topic coverage

All **39 definitions** in the pinned IDL have generated types and native field hints: nine typedefs, four enums and 26 structs. The gateway subscribes only to these **13 read-only topics**:

| Topic | Native result |
| --- | --- |
| `Numeric` | Five native key fields, float32 value, device/presentation clocks |
| `SampleArray` | UDI/metric/vendor/instance/unit/frequency keys, up to 1024 float32 values, device/presentation clocks |
| `DeviceIdentity` | Manufacturer/model/serial/build/OS, opaque MIME/icon bytes |
| `DeviceConnectivity` | Native connection-state/type enums, informational text, valid targets and port |
| `MDSConnectivity` | Published partition text; does not change this connection |
| `HeartBeat` | Device/supervisor heartbeat type and UDI |
| `TimeSync` | Native heartbeat-source/recipient identifiers and two timestamp structures |
| `InfusionStatus` | Original deprecated/speculative OpenICE pump-status structure, including program/progress fields |
| `AlarmLimit` | Metric/low-high limit key, native unit identifier and float32 limit |
| `DeviceAlertCondition` | Native global device-alert status text |
| `PatientAlert` | Native alert identifier/text and UDI |
| `TechnicalAlert` | Native technical alert identifier/text and UDI |
| `Patient` | Explicitly selected MRN and UTF-32 given/family names |

Patient readers additionally require `patientMrn`. No UDI→MRN relationship is inferred. TimeSync readers select records where the explicit UDI is source or recipient. Text/icon contents are never rendered or executed. Declared target names are informational, not commands to connect serial ports. Control/objective/program types are inspectable in the complete IDL model but no such reader or writer can be created through this gateway. Infusion-status support does not imply pump control, medical calibration or clinical validation.

`openIceTypeModel` exposes the frozen definition tree, bounds, field order and key annotations without loading a backend. `openIceTopics` lists the allowed read topics. The original source's `@key` annotations are authoritative here: for example, SampleArray includes `vendor_metric_id`, even though its old `#pragma keylist` omits it; several other earlier pragmas contain inconsistent field names. The independent upstream type-XML comparison checks fields, keys, enums, alias widths and bounds.

## Raw snapshots, clocks and lifecycle

`OpenIceBatch<Topic>` contains `{reader, topic, samples}`. Valid samples have `{topic, info, data, keys: null}`; invalid lifecycle samples have `data: null` and optional disposed-instance keys. `info` preserves:

- `valid_data`, `instance_state`, `view_state`, `sample_state`;
- exact bigint `source_timestamp` and `reception_timestamp` nanoseconds;
- optional sample/related identity with 16-byte writer GUID and bigint sequence number.

`NOT_ALIVE_DISPOSED` keys are read only when the connector permits it. `NOT_ALIVE_NO_WRITERS` carries metadata without inventing keys or reusing a previous valid measurement. Consumers must inspect `valid_data`/`data` instead of drawing an old value as a new observation. DDS instance state is not physiological quality or an authenticated patient/device association.

Native `Time_t` remains two signed int32 fields, including noncanonical values. Device time, presentation time, DDS source time, DDS receipt time and the common API's host receipt time remain separate. No clock alignment, UTC assertion or timezone conversion occurs. `openIceTimeNs(time)` explicitly checks canonical nanoseconds before exact conversion; it does not establish clock validity or repair the source's signed 32-bit seconds range. OpenICE specifies SampleArray source/device timestamps at the **end** of the array. The library does not silently treat them as a first-sample timestamp or interpolate through gaps.

Waveforms use owned `Float32Array`; icons use owned `Uint8Array`. Scalars retain native float32 values, including NaN, infinities and signed zero. Floats and byte arrays travel in bounded little-endian binary frame sections rather than lossy JSON numbers. Metadata clocks/sequence integers travel as exact decimal strings inside the private process frame and become bigint in JavaScript. The shared server wire format retains these native values.

Common `data` and `raw` reference the same native gateway batch. These are **typed SDK snapshots, not serialized DDS/CDR bytes**. Native float/NaN payload bits, original RTPS packets, unknown extensions and unexposed middleware status fields cannot be recovered from this connector. No standard quantity/unit conversion, calibration, diagnosis, clinical alarm interpretation or source-time resampling is fabricated.

## Explicit wire profiles

The pinned `ice.idl` marks `Time_t` as `@final`; the same repository's independently published web-integration XML marks it `nested` with default extensibility. This changes DDS type matching even though the visible sec/nanosec fields agree. Choose the producer's profile explicitly:

| `wireProfile` | Timestamp type layout |
| --- | --- |
| `idl` (default) | Exact explicit `@final Time_t` from pinned IDL |
| `published-xml` | Exact nested/default Time_t in pinned web-integration XML |

Other unannotated structs keep default extensibility instead of inventing `final`. Both profiles have real native producer/reader checks. There is no auto-detection, retry with weaker type consistency or fallback that could silently reinterpret a mismatched source. The published-XML oracle uses unmodified upstream type definitions; the IDL oracle makes one documented Time_t attribute-family adjustment to that independent XML. Neither uses our type generator to construct its reference types.

## Backend installation and version boundaries

Select an existing Python>=3.11 environment explicitly and install the backend there yourself when choosing this route:

```sh
/absolute/path/to/python -m pip install rticonnextdds-connector==1.2.4
```

`openIceRequirements` provides this informational requirement without inspecting or starting a runtime. The adapter never searches PATH for Python, installs packages, downloads libraries or accepts a custom SDK/module/XML path. Imports and factories do not create a participant. The exact package version is checked in the isolated child; absent/incompatible runtimes fail with fixed `backend-missing`/`backend-version` codes. An SDK DLL/platform failure produces a sanitized backend error.

RTI **deprecated Connector for Python upstream**, and the current full Connext Python API is a different product. This route is an explicit compatibility backend using the released1.2.4 binding and its RTI6.1.2.21 native runtime. RTI licensing and supported-platform terms remain the host's responsibility; no RTI binary or binding source is redistributed by health-codec. Validation here used Windows x64 and Python 3.11.0. Linux/macOS/ARM and other Python/RTI versions remain unaccepted.

Two actual connector quirks are handled: its boolean getters return0/1 integers, and its ordinary string getter treats UTF-32 as narrow bytes. The bridge uses typed boolean flags and the connector's whole-sample JSON formatter for UTF-32 fields, preserving Unicode. Ordinary float arrays use a bulk read; zero and exceptional entries use numeric accessors to preserve signed zero/nonfinite values. Calls stay on one Python main thread; native DDS maintains its own middleware threads. There are no concurrent Connector calls from JavaScript.

## Selection, QoS and efficiency

Domain, literal partition list and UDI are required. Network peers/interfaces default to IPv4 loopback; additional IPv4 addresses must be supplied explicitly. Multicast, shared-memory transport and automatic peer expansion are disabled. Wildcard partitions, RTI macro syntax, control characters, unknown/control topics and malformed selectors are rejected. This does not encrypt DDS or authenticate a producer: domain/partition/UDI filters are selection, not an access-control policy. An approved host/site must supply network authorization and user/patient association before exposing data remotely. DDS Security/TLS/custom authentication plugins are not implemented by this compatibility path.

Each reader has explicit `best-effort`/`reliable` and `volatile`/`transient-local` choices. Defaults are best-effort/volatile for broad read compatibility; select stronger requirements only with compatible writers. State/history replay is not automatic. Generated filters explicitly choose `builtin.sql` and use expression parameters for UDI and metric/unit/instance values. The JavaScript boundary checks selected identities/metrics again before delivering data. A mismatch fails closed; it is not silently relabeled or dropped into another getter.

| Bound | Default / maximum |
| --- | --- |
| Declared readers | 1..32 |
| DDS domain | explicit0..232 |
| Partitions / peers / interfaces | 1..16 each |
| Metric/unit/instance selector entries | 1..32 per provided list |
| DDS cache samples per reader (`maxCacheSamples`) | 64 /256 |
| DDS keyed instances per reader (`maxInstances`) | 16 /64 |
| Native waveform values | 1024 per sample |
| Native icon bytes | 65530 per identity sample |
| Native valid targets | 128 strings of 128 UTF-32 codepoints |
| Private reply JSON | 1 MiB |
| Binary reply (`maxReadBytes`) | 8 MiB /16 MiB |
| Open/read deadline (`timeoutMs`) | 35000 /120000 ms |
| Per-reader wait (`waitMs`) | 0..30000 ms and strictly below the deadline |
| Pending process request | One; another rejects `busy` |

DDS uses bounded KEEP_ALL/resource limits; cache exhaustion can reject samples, and best-effort transport may lose data. The connector does not expose all lost/rejected/QoS diagnostics, so no complete loss counter or lossless-acquisition claim is made. Native caches keep receiving during consumer pauses. DDS cache limits are independent of process-frame byte limits; aggregate memory also includes per-reader native types/history, JSON strings and decoded results, not just binary payload bytes. Scope readers/caches to the data your application needs.

The parent owns a private temporary reader-XML configuration and an isolated hidden process. No arbitrary include, runtime XML, plugin or publisher is accepted. Startup/read failure, abort or deadline fences late frames, kills the owned process and removes its exact temporary paths. Idle close first requests graceful native cleanup, with a bounded forced-stop fallback; closing a pending wait rejects that work. Native diagnostics are discarded rather than logged with device/patient values. Errors contain a fixed machine code only. Caller code should still avoid printing batch contents into general logs.

## HTTP, workers and browser access

Register `openIceDevice` on the existing [device server](../../../docs/api/SERVER.md) with host-owned setup, then use the same typed remote `getHeartRate`, `getEcg`, `getDevices` or `stream` methods. The tested worker HTTP path keeps DDS and native calls out of the browser/UI thread. Setup selectors, Python paths and target users belong to trusted host registration, not remote arbitrary-code/path arguments. The server's existing authentication/ownership policy and 8 MiB encoded-result ceiling still apply; large raw batches may need smaller cache settings or an explicit bounded host transport. WebSocket transport remains an optional separate peer.

The Node [structural CLI example](../../../../health-codec-node/examples/openice-read.mjs) reads three bounded batches and prints only counts/topic names. It requires an actual approved sender/runtime; no credentials, patient identifiers or simulator are bundled. The [backend matrix](../../../docs/start/BACKENDS.md) distinguishes selected runtimes from ordinary installs.

## Sources and acceptance evidence

- [OpenICE IDL](https://github.com/mdpnp/mdpnp/blob/ea30b5d9ea91292353c36e87852dff84c32a3e23/data-types/x73-idl/src/main/idl/ice/ice.idl), [independent published XML](https://github.com/mdpnp/mdpnp/blob/ea30b5d9ea91292353c36e87852dff84c32a3e23/wis-docker/web_integration_service/ice.xml) and [source QoS profiles](https://github.com/mdpnp/mdpnp/blob/ea30b5d9ea91292353c36e87852dff84c32a3e23/data-types/x73-idl-rti-dds/src/main/resources/META-INF/ice_library.xml), pinned to `ea30b5d9ea91292353c36e87852dff84c32a3e23`.
- Source model material: MD PnP Program, [BSD2-clause license](schema/LICENSE). The icon is original representative artwork, not an OpenICE/RTI logo.
- [Released RTI Python 1.2.4 package](https://pypi.org/project/rticonnextdds-connector/1.2.4/), [input/lifecycle reference](https://community.rti.com/static/documentation/connector/current/api/python/input.html), [feature limits](https://community.rti.com/static/documentation/connector/current/api/python/features.html) and [upstream deprecation statement](https://github.com/rticommunity/rticonnextdds-connector).
- [Machine evidence](../../../evidence/coverage/openice-coverage.json) records source/implementation digests, independent XML checks, focused tests, native publisher/reader profiles and isolated package checks. `scripts/generate-openice.mjs --check` and `scripts/check-openice-xml.py` are offline development checks, not runtime dependencies.

Synthetic checks include all 13 read topics, both timestamp profiles, explicit wrong-device/metric/instance exclusion, native timestamps beyond JavaScript's safe integer range, float32 NaN/Inf/-0/subnormals, Unicode identity/patient fields, icon bytes, disposed keys, waits, abort/close/deadline behavior and the complete native-process→worker-HTTP pipeline. They do not establish actual Java OpenICE simulator acceptance, physical Philips/Dräger/other device compatibility, a hospital/site authorization workflow, clinical correctness or support for every DDS implementation.

Validation for this increment:80 focused checks passed (50 new/30 affected), including both real DDS wire profiles, grouped reads and native-process→worker HTTP. Strict local/remote/Node consumers passed, including exact disposed-key hints. A fresh offline install checked130 isolated imports with zero optional npm backends and seven explicit missing-backend gates. No SDK/interpreter download occurred during consumer import/setup.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Network feed · Core · openIceDevice

`health-codec/clinical/openice` · [Type declarations](../../../dist/clinical/openice.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `openIceDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof openIceDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof openIceDevice>[0];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof openIceDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Network feed · Node · openIceDevice</summary>

`health-codec-node/openice` · [Type declarations](../../../../health-codec-node/src/openice.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `openIceDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof openIceDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof openIceDevice>[0];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof openIceDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
