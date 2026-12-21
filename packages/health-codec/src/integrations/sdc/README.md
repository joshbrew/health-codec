# IEEE11073 SDC / read-only BICEPS gateway

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/SDC.md) · [API reference and types](#api-reference-and-types)

**Read device descriptions and follow changes to reported measurements.** Provide a compatible SDC service or recorded messages. The optional Python host handles the network connection.

**External resources** · [Python SDC implementation](https://pypi.org/project/sdc11073/3.0.0/)

<details>
<summary>Supported formats and testing limits</summary>

BICEPS/SDC SOAP records and optional sdc11073 process

Typed read/subscription/TLS and synthetic worker checks. Actual device/profile acceptance pending. Upstream clinical-use limitation applies.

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

### Choose a reading · Network feed · `sdcDevice`

#### Setup

[Find the connection settings and examples](../../../docs/clinical/SDC.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. |
| `setup` | The connection settings your network reader needs to reach the sender. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { sdcDevice } from 'health-codec/clinical/sdc';

export async function runSensor({ options, setup, metric, request }) {
  const sensor = sdcDevice(options);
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

Listen for the selected reports. Each event batch can contain multiple reports. Retain the device identity and sequence when applying updates.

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

[API reference and types for `sdcDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Network feed · Node · sdcDevice</summary>

### Choose a reading · Network feed · `sdcDevice`

#### Setup

**Node host** · `health-codec-node` requires Python 3.10–3.14 and sdc11073==3.0.0.

[Find the connection settings and examples](../../../docs/clinical/SDC.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | The value passed to the connection function when the driver starts. Include `pythonPath`, `providerUrl`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { sdcDevice } from 'health-codec-node/sdc';

export async function runSensor({ setup, metric, request }) {
  const sensor = sdcDevice();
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Listen for the selected reports. Each event batch can contain multiple reports. Retain the device identity and sequence when applying updates.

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

[API reference and types for `sdcDevice`](#api-2)

</details>

<!-- end overview -->

[integration.json](integration.json) maps this integration's owned schema,generated native hints,dependency-free codec/version tracking and common device handle to its optional isolated runtime. [SDC.md](../../../docs/clinical/SDC.md) documents expected I/O,exact native data,clock/reset semantics,backend installation,resource limits and acceptance.

The source-derived model includes all255 type shapes,not a clinical rules engine or IHE SDPi conformance certification. The optional sdc11073 3.0.0 route is external and explicitly selected;its upstream excludes clinical routine/products/studies. No backend is bundled or downloaded.

<!-- generated driver guide -->

## IEEE 11073 SDC — typed read-only BICEPS gateway

<img src="../../../assets/icons/sdc.svg" width="28" height="28" alt="SDC device gateway">

`health-codec/clinical/sdc` decodes the pinned BICEPS participant/message model in browsers, workers or Node without dependencies. `health-codec-node/sdc` optionally connects to an explicit provider using an existing **sdc11073 3.0.0** installation in an owned Python process. No interpreter, SDK, native library or Python dependency is downloaded by this package.

This implements a read-only SDC tooling route. It does **not** establish IHE SDPi-P/R/A/xC conformance, alarm responsibility, clinical suitability or physical-device acceptance. The selected [upstream library](https://pypi.org/project/sdc11073/3.0.0/) expressly excludes medical products, clinical trials/studies and clinical routine. Use this route for synthetic, development and approved research/tooling evaluation within those conditions.

## Few-line device setup

```js
import { createHealthApi } from 'health-codec/api';
import { sdcDevice } from 'health-codec-node/sdc';

const health = createHealthApi({
  monitor: sdcDevice({
    metrics: {
      heartRate: { handles: ['numeric.hr'], type: 'pm:NumericMetricState' },
      ecg: {
        handles: ['wave.ecg'],
        type: 'pm:RealTimeSampleArrayMetricState',
      },
    },
  }),
});

const monitor = await health.start('monitor', {
  pythonPath: '/absolute/path/to/your/venv/bin/python',
  providerUrl: 'https://provider.example/device',
  tls: {
    keyFile: '/absolute/client-key.pem',
    certFile: '/absolute/client-cert.pem',
    caFile: '/absolute/ca.pem',
  },
});
const result = await monitor.getHeartRate();
if (result.status === 'ok') {
  const nativeStates = result.data.heartRate; // precise NumericMetricState[] hints
  const value = nativeStates[0]?.elements.MetricValue?.attributes.Value; // exact decimal string
  const originalResponse = result.raw; // typed response + exact SOAP bytes
}
await monitor.disconnect();
```

Use actual descriptor handles from `monitor.getDevices()` / the provider's MDIB. A descriptor's native coded `Type`, `Unit`, availability, activation, range, quality and version determine its meaning; a handle named `hr` does not prove heart-rate semantics. The mapping declares your application's interpretation. Unexpected state types or returned handles fail rather than being silently cast or filtered.

`getDevices()` performs GetMdib. Each mapped metric getter performs GetMdState for its declared handles; it does not drain notifications or start polling. `getEvents({waitMs:1000})` and `monitor.stream('events', {waitMs:1000})` receive all selected report families, including waveforms. The common API wraps readings by metric; native tools are exposed only under `.api`.

## Native tools and streaming

```js
import { connectSdc } from 'health-codec-node/sdc';

const connection = await connectSdc({
  pythonPath: '/absolute/path/to/python',
  providerUrl: 'http://127.0.0.1:5000/synthetic-device',
  allowInsecureDemo: true, // explicit HTTP demo opt-in; HTTPS never downgrades
  reports: [
    'EpisodicMetricReport',
    'WaveformStream',
    'DescriptionModificationReport',
  ],
});

try {
  const initial = connection.initial; // GetMdib after subscriptions start
  const states = await connection.getMdState(['numeric.hr']);
  const description = await connection.getMdDescription(['numeric.hr']);
  const contexts = await connection.getContextStates(['patient-context']); // explicit; may identify a person
  const batch = await connection.take({ waitMs: 1000, maxReports: 16 });
  for (const { decoded, continuity } of batch) {
    if (decoded.name === 'WaveformStream') {
      const values = decoded.message.elements.State[0]?.elements.MetricValue;
      // values.attributes.Samples:readonly exact decimal strings[]
      // values.elements.MetricQuality:quality/mode,not inferred clinical validity
    }
    if (continuity.baselineRequired) {
      // Archive/handle the boundary explicitly;then request a new snapshot when appropriate.
    }
  }
} finally {
  await connection.close();
}
```

`monitor.api.connection()` retains the concrete Node connection's hints (`backend`, `initial`, `snapshot`, `getMdState`, `getMdDescription`, `getContextStates`, `take`, `close`). The core `sdcDevice({metrics,connect})` accepts a custom connection, so another approved SDC backend can use the same handles without Python.

There is one pending native request per connection. Await requests sequentially. An event stream with a pending wait occupies that request lane; use its metric/state reports directly, or stop it before an explicit Get query. No unbounded request queue, duplicate polling loop, automatic reconnect or background state-query cache is created. SDK subscription renewal remains necessary background network work.

## Expected output and preservation

The [bundled model](model.ts) contains **255 generated type shapes: 204 complex and 51 simple**, including anonymous nested structures, plus **54 message roots** and the extension root. It derives from all 142 named participant types, 20 named message types and 54 anonymous message roots plus nested anonymous types in the release's three XSDs. Exact counts and hashes are in [sdc-coverage.json](../../../evidence/coverage/sdc-coverage.json). Type generation preserves inheritance, sequence order/cardinality, required/optional attributes, enum values, lists and source documentation in JSDoc. No arbitrary `Record<string,unknown>` substitutes for known device/state structures.

- `SdcMessageMap`, `SdcTypeMap`, `SdcStateType`, `SdcDescriptorType` expose specific expected shapes. `SdcDecoded` is a discriminated union:checking `name` narrows its message. State `type` similarly narrows native fields.
- A complex value has `type`, `attributes`, and `elements`; simple-content objects also have `text`. Repeated elements are arrays, including empty optional repetitions; absent optional singletons/attributes stay absent. Implied defaults are not injected.
- Native scalar attributes remain XML lexical strings. Decimal waveform samples and handle lists become bounded arrays of strings. This preserves precision, signs and supplied formatting without a float conversion. `sdcUnsigned()` explicitly converts a 32/64-bit unsigned lexical integer to `bigint`.
- Every decoded message/element includes its **owned, exact input UTF-8 bytes**. The gateway uses `ReceivedSoapMessage.raw_data`, not SDK-converted timestamps, decimals, containers or reserialized XML. SOAP headers remain in those bytes. They are not projected as an authentication claim.
- Extensions retain namespace-aware `XmlNode` trees. `ext:MustUnderstand=true/1` rejects by default. Offline archival can explicitly request `preserveRequiredExtensions:true`, receiving `requiredExtensions`; this does not implement those extensions. The live gateway keeps the default rejection.
- Unknown ordinary fields, incompatible/unknown `xsi:type`, invalid enums/numeric lexical forms, wrong order/cardinality, entities, external DTDs and malformed UTF-8/XML reject. Schema-location hints never trigger fetching. This bounded parser is not a general XSD engine or a clinical rules validator; all BICEPS SHALL constraints and vendor profiles are not executed. XML names use the shared parser's ASCII-name subset.

```js
import {
  decodeSdcMessage,
  decodeSdcElement,
} from 'health-codec/clinical/sdc';

const response = await decodeSdcMessage(soapBytes, {
  expected: 'GetMdibResponse',
});
const state = await decodeSdcElement(
  detachedElementBytes,
  'pm:NumericMetricState',
);
```

`decodeSdcElement` applies the explicitly chosen type; it does not invent a global participant element declaration. Complete SOAP/message decoding checks the actual BICEPS message root. Core parsing and version tracking require no gateway/backend and can run in your existing worker.

## Report coverage and boundaries

| Family | Codec | Selected Node SDK route |
| --- | --- | --- |
| GetMdib/GetMdState/GetMdDescription/GetContextStates responses | Full pinned expected shapes, raw bytes | Explicit read queries; initial GetMdib |
| Episodic/periodic metric, alert, component, operational-state and context reports | Typed report parts and concrete state variants | Optional selected subscriptions |
| DescriptionModificationReport | Typed create/update/delete modes, parent/source handles, descriptor/state versions | Subscription; application owns MDIB assembly |
| WaveformStream | Exact decimal arrays, first-sample determination time, quality, annotations and indices | Subscription |
| ObservedValueStream | Typed pinned schema and raw bytes | **No SDK3 subscription handler/action; codec only** |
| SystemErrorReport | Typed native errors and version group | Subscription |
| Other BICEPS requests/responses, operation invocation payloads | Expected types/codec | No Set/Activate/remote-control or alarm acknowledgement endpoint |

Default subscriptions select nonperiodic reports from `sdcReportNames`. `reports` on a connection is the requested set, not proof that a provider implements/emits every report. Actual hosted services and accepted subscriptions still depend on the provider. Get/context data can contain identifying information; configure your trusted server registration and per-operation/application permissions accordingly. No patient/device ownership, clinical identity association or public sharing is inferred.

## Clocks,versions and reconnects

BICEPS `Timestamp` is unsigned milliseconds since the epoch, not a JS float timestamp. SampleArrayValue `DeterminationTime` refers to the **first** array sample; `SamplePeriod` is the descriptor's native XML duration, not a guessed sampling frequency. Quality and annotations apply according to the native model. Missing periods, times, clock accuracy, RemoteSync, activation or quality are not filled in. There is no automatic conversion to reconstructed sample clocks, common units or synchronized multi-device timelines.

`SdcVersionTracker` observes `(SequenceId,InstanceId,MdibVersion)` exactly. Initial/new GetMdib gives `baseline`; reports classify as `forward`, `same-version`, `stale` or `needs-snapshot`. Equal-version reports are retained because different families can share a version. A version jump is not automatically called packet loss. A sequence/instance change invalidates the baseline until an explicit snapshot; no implicit joining or replay merge occurs. Queued reports acquired before a snapshot are still delivered and classified; the result is not a current-state cache.

Clock `LastSet`, DateAndTime, RemoteSync, accuracy, activation and extensions remain intact. [SDPi's epoch/reset requirements](https://profiles.ihe.net/DEV/SDPi/index.html) need application/profile interpretation; we do not claim to resolve clock epochs or establish cross-epoch comparability from sequence numbers alone. Description deletion, context unbinding and state versions must be handled explicitly when building an MDIB cache. Reconnect means a new connection and a new initial snapshot; it does not recover missed reports.

## Backend,threads and limits

Install into an environment **you select**, only when using the Node SDC route:

```text
<your Python> -m pip install sdc11073==3.0.0
```

Release 3 supports Python >=3.10, <3.15 and brings lxml/aiohttp/ifaddr and their dependencies in that environment. The consumer package does not install them, load them during import, or modify PATH. The tested environment is Windows x64 / Python 3.11.0, sdc11073 3.0.0, lxml 6.1.3, aiohttp 3.14.5. Other releases/platforms require acceptance.

- Hidden, shell-free, isolated `-I -B -u` owned process. SDK parsing/network threads stay outside the JS UI; the existing [worker HTTP server](../../../docs/api/SERVER.md) can also host the JS codec/getters. No SDK ConsumerMdib state cache is constructed. A synchronous notification dispatcher replaces the SDK's extra 1000-entry deferred queue; the callback only enqueues raw byte references under a condition lock.
- Default message limit 8 MiB, max 16 MiB; default report queue 64, max 256; default queued bytes 16 MiB, max 64 MiB. Queue overflow marks failure and rejects/closes on the next request. No silent oldest/newest drop. A drained reply has at most 64 reports and at most the queue-byte ceiling. SDK HTTP transport buffers are allocated before the XML-reader limit; these limits are **not** a hostile-network preallocation guarantee for upstream sockets/HTTP/metadata/decompression. Select a trusted provider and host boundary; no network security certification is claimed.
- Core default 100000 nodes, max 500000; depth 64, max 256; list 65536, max 262144. No DTD/entity resolution, XML schema execution, DOM/network or runtime dependencies. Decoder returns a compact typed projection plus one original byte copy; it does not repeat the entire XML tree at every typed node. Source annotations are kept in JSDoc/model.json, not the runtime schema table.
- One request at a time; default deadline 35s, max 120s; wait 0..30000 ms and below the deadline. Wait expiry yields an empty array. Bounds, abort, deadline, malformed backend frames, disconnect or failed SDK operations terminate the owned process. Close is idempotent; idle close attempts unsubscribe/cleanup before a 1s kill fallback. Active-read close kills/rejects promptly. Native logs/stderr do not enter results or framed stdout.
- Direct provider URL only; no WS-Discovery multicast/LAN scan. The SDK follows hosted metadata/service endpoints supplied by that selected provider. HTTPS requires explicit absolute PEM key/cert/CA paths, mutual TLS and hostname verification; the upstream helper's disabled hostname check is restored. No verification bypass or HTTPS→HTTP fallback. HTTP requires explicit `allowInsecureDemo:true`.
- Errors are value-free `SdcError` codes. SDK exceptions are not serialized with patient values or credential material. No arbitrary SDK command execution, public unauthenticated listener, device-control method or implicit authorization flow is exposed.

For HTTP/socket apps, register `sdcDevice` and its setup in a trusted `createDevices()` module using the [server guide](../../../docs/api/SERVER.md). Remote requests cannot choose Python executable paths or provider/TLS configuration. The existing authenticated request/response layer carries exact raw bytes, bigint versions and typed objects; its separate response-size limit can reject a large MDIB/report batch, so choose appropriate message/batch ceilings. `.api` remains local.

## Validation and remaining acceptance

Focused tests cover independent upstream MDIB XML, SOAP namespaces, all 32 upstream synthetic state instances plus a synthetic waveform descriptor, exact lexical values/64-bit versions, quality/annotations, extension rejection, malformed input/bounds/abort, version reset/stale/equal handling, common getters and strict TypeScript consumers. Actual synthetic sdc11073 provider/consumer tests cover state/description/context queries, metric/waveform/context/clock reports, queue overflow, busy/wait/read cancellation/process cleanup, mutual TLS/untrusted-CA rejection, and SDK→process→worker HTTP→browser-compatible client. The upstream synthetic sender limits emitted decimals to 18 digits; gateway assertions match actual wire values, while core fixtures independently verify longer lexemes unchanged.

The core types include more message/report fields than this acceptance fixture emits. No physical monitor, surgical device, hospital network, vendor profile, SDCcc suite, SDPi plugfest/full conformance, certificate lifecycle, discovery, alarm delegation/control, automatic MDIB cache/recovery or clinical deployment has been accepted. These remain explicit follow-up work. The [evidence inventory](../../../evidence/coverage/sdc-coverage.json) separates source/type coverage from synthetic and physical acceptance.

Reproduce targeted checks after building core:

```text
python scripts/generate-sdc.py --check
node scripts/check-sdc.mjs
node --test tests/sdc.test.mjs
```

Node tests use an explicitly configured `HEALTH_CODEC_TEST_SDC_PYTHON`. TLS tests additionally require `HEALTH_CODEC_TEST_SDC_TLS` JSON with absolute keyFile/certFile/caFile paths and `HEALTH_CODEC_TEST_SDC_WRONG_CA` pointing to a different local test CA. Those files stay outside packages. Nothing generates or installs test credentials/runtimes implicitly.

Final acceptance: **92 focused checks passed, 0 failures, 0 skips**. Strict core/Node consumer declarations and offline source/model/icon audits passed. A fresh three-package archive install imported **132 public entries** with zero optional backends or implicit downloads; all six package archives excluded native SDK binaries, temporary credentials and backend dependencies.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Network feed · Core · sdcDevice

`health-codec/clinical/sdc` · [Type declarations](../../../dist/clinical/sdc.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `sdcDevice(options)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof sdcDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof sdcDevice>[0];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof sdcDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Network feed · Node · sdcDevice</summary>

`health-codec-node/sdc` · [Type declarations](../../../../health-codec-node/src/sdc.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `sdcDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `SdcNodeOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof sdcDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof sdcDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
