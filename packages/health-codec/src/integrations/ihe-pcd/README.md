# IHE DEV/PCD-01 observations / WCM integer waveforms

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/IHE-PCD.md) · [API reference and types](#api-reference-and-types)

**Read observations and waveform samples sent in clinical messages.** Use the site’s supported HL7 feed and check the measurement codes, units and timing.

**External resources** · [IHE device profiles](https://profiles.ihe.net/DEV/index.html)

<details>
<summary>Supported formats and testing limits</summary>

PCD-01 observations/WCM integer waves over HL7 TCP/TLS

Typed hierarchy/timing/ACK and synthetic worker proof. Site device profile and clinical conformance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Events](#setup) | Network feed · Core | Read, subscribe, save messages |
| [Events](#option-1) | Network feed · Node | Read, subscribe, save messages |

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

### Events · Network feed · `pcdDevice`

#### Setup

[Find the connection settings and examples](../../../docs/clinical/IHE-PCD.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. |
| `setup` | The connection settings your network reader needs to reach the sender. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { pcdDevice } from 'health-codec/clinical/ihe-pcd';

export async function runSensor({ options, setup }) {
  const sensor = pcdDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `waveforms`, `observations`, `message`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `waveforms`, `observations`, `message`, `profileIds`, `profileStatus` |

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
  console.log(data?.waveforms, data?.observations);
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

[API reference and types for `pcdDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Events · Network feed · Node · pcdDevice</summary>

### Events · Network feed · `pcdDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/clinical/IHE-PCD.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | The value passed to the connection function when the driver starts. Include `endpoint`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { pcdDevice } from 'health-codec-node/ihe-pcd';

export async function runSensor({ setup }) {
  const sensor = pcdDevice();
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `waveforms`, `observations`, `message`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `waveforms`, `observations`, `message`, `profileIds`, `profileStatus` |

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
  console.log(data?.waveforms, data?.observations);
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

[API reference and types for `pcdDevice`](#api-2)

</details>

<!-- end overview -->

[integration.json](integration.json) maps this integration's expected structures,profile configuration,lossless typed report projection,numeric paths,scoped waveform attributes,exact clock/count helpers and common events handle. [IHE-PCD.md](../../../docs/clinical/IHE-PCD.md) documents code/identity/unit/status boundaries,one-report selection,explicit ACKs,limits and synthetic acceptance.

Core imports have no runtime dependencies. The optional Node route composes the existing HL7 TCP/verified-TLS transport without a new backend. No device/patient matching,automatic ACK,listener,SDK download,clinical interpretation or conformance certification is inferred.

<!-- generated driver guide -->

## IHE DEV/PCD observations and WCM waveforms

<img src="../../../assets/icons/ihe-pcd.svg" width="28" height="28" alt="Device observation feed">

`health-codec/clinical/ihe-pcd` adds a dependency-free typed projection for **PCD-01 / ORU^R01^ORU_R01** device feeds and **WCM1.3 integer waveforms**. `health-codec-node/ihe-pcd` composes it with the existing demand-driven MLLP TCP/verified-TLS transport. There is no extra SDK, Python, backend package, listener, download or automatic ACK.

Source boundary:[DEV Technical Framework10.0](https://profiles.ihe.net/DEV/index.html), published2024-11-04, Volume2 Sections3.1/B.1/B.8/C/G and the [WCM1.3 trial supplement](https://www.ihe.net/uploadedFiles/Documents/PCD/IHE_PCD_Suppl_WCM_TI_Rev1.3_2018-01-08.pdf), dated2018-01-08. [The inventory](../../../evidence/coverage/ihe-pcd-coverage.json) pins the downloaded document hashes and implementation evidence. This is a read-only codec/feed foundation, not a certified IHE DOC, full profile validator, clinical identity service or alarm/control implementation.

## Read once,select all needed metrics

```js
import { connectPcd } from 'health-codec-node/ihe-pcd';
import { selectPcdMetrics } from 'health-codec/clinical/ihe-pcd';

const feed = await connectPcd({
  endpoint: {
    security: 'tls',
    host: 'gateway.example',
    port: 5000,
    servername: 'gateway.example',
    ca: approvedCaPem,
    cert: approvedClientCertPem,
    key: approvedClientKeyPem,
  },
});

try {
  for (;;) {
    const report = await feed.read();
    if (report === null) break;
    const metrics = selectPcdMetrics(report, {
      heartRate: {
        type: 'NM',
        code: { identifier: '147842', codingSystem: 'MDC' },
      },
      ecg: {
        type: 'NA',
        code: { identifier: '131329', codingSystem: 'MDC' },
      },
    });
    // metrics.heartRate[i].value.value.decimal:exact string after presence check
    // metrics.ecg[i].value.value.samples:readonly lexical count strings[]
    // Application validates identity,units,quality,status and persistence here.
  }
} finally {
  await feed.close();
}
```

Choose actual codes from your approved interface/terminology mapping; the example is not an automatic physiological mapping. Selection supports primary/alternate exact code/system pairs, datatype, numeric path prefix, patient-result index, order index, native units and optional result-status filters. Unknown codes remain in the report. Identical metric codes from two pump/monitor channels remain separate observations. A path or code does not prove device ownership, patient association or calibrated units.

This is a pushed report stream with one ordered cursor. Reading separately for heart rate and ECG would consume two messages. Instead, read one report and select every metric from it. `PcdSelected<typeof selections>` retains each selection's concrete value hints. There is no implicit latest-value cache, history merge, fanout queue or hidden polling.

## Common handle and server registration

```js
import { createHealthApi } from 'health-codec/api';
import { pcdDevice } from 'health-codec-node/ihe-pcd';

const health = createHealthApi({ feed: pcdDevice() });

const feed = await health.start('feed', { endpoint: approvedEndpoint });
const result = await feed.getEvents();
if (result.status === 'ok' && result.data.events) {
  const report = result.data.events;
  // selectPcdMetrics(report,selections) selects all metrics from this one report.
}
// feed.stream('events') yields complete reports and ends at EOF.
// feed.api.connection().api.transport exposes explicit native tools locally.
await feed.disconnect();
```

The core `pcdDevice({connect})` also accepts a custom connection implementing `read` and `close`, with its exact native type preserved through `.api.connection()`. The Node factory supplies the managed TCP/TLS implementation. EOF returns `null`; malformed input or transport failure closes the owned connection rather than retrying or guessing a resynchronization point.

Register the Node factory and trusted endpoint/setup in a `createDevices()` module for the existing [worker HTTP/socket server](../../../docs/api/SERVER.md). Remote requests cannot choose executable code, trust material or network endpoints. The actual TCP→worker HTTP→authenticated browser-compatible client path is tested. The codec itself also works directly in browsers/workers receiving complete ER7 bytes from an approved host gateway. Browsers do not open native MLLP/TCP sockets through this module.

`adoptPcdSocket(socket,{security,...})` supports an authorized host listener. The host owns listening, connection counts and peer authorization. TLS adoption requires an encrypted socket with successful peer authorization; server-side client-auth policy must actually be configured. `pcdConnection(existingHl7Connection,codecOptions)` claims one existing managed HL7 cursor exactly once. `.api.transport` is the actual `Hl7Connection`, including `.api.socket`, `send`, `stats` and `close`; external reads/listeners can invalidate managed ordering/buffering guarantees.

## Typed native report

- `report.message` is the complete structural `Hl7Message`:owned raw bytes, original text, delimiters, header, ordered native segments and every field. A byte input is parsed/copied once. An existing frozen `parseHl7V2` result can be supplied directly and is reused, avoiding a second decode/copy in the Node pipeline. That overload is for a trusted parser result, not an arbitrary externally supplied object.
- `patients` scopes each optional PID/PV1 and preserves repeated CX identifiers with assigning authority/type. `orders` references its patient result and native OBR. `observations` references its order/patient and native segment index. Indices avoid duplicating complete trees at every node.
- Every OBX field1–20 has a named typed projection:ID, datatype, coded observation ID, path, value, units, reference range, abnormal flags, probability, nature, status, reference date, access checks, observation time, producer, observer, methods, equipment, analysis time and sites. Native fields beyond20 remain in the original segment.
- `PcdField<T>` distinguishes absent, empty, explicit HL7 null (`""`) and populated values. CWE/CNE/CE project nine common coded components; EI projects all four; CX projects ten. Other nested clinical person/location/participation structures retain native composite components or segment indices instead of claiming a universal patient/UDI data model. Unknown trailing composite members survive.
- NM stays a decimal string; NA becomes a bounded string array; SN retains comparator/two numbers/separator; NR retains low/high; CWE/CE/CNE, EI and ED have specific shapes. ST/TX/FT/date/time/ID/IS retain literal source strings. Unknown datatypes remain explicitly `opaque`. ED is not decoded, decompressed or executed. Values and composite strings retain transport escapes; the original raw fields always remain authoritative.
- NTE/PRT retain scoped segment indices. An unknown extension is an attachment boundary:following notes/participants are left unmodeled rather than attached to an unrelated observation. Vendor Z segments, extra logs, unmodeled demographics and all native content survive in `message.segments`/`unmodeledSegmentIndices`.
- Result statuses such as preliminary, correction, deletion and unavailable are retained. No filter silently discards them. OBX-11 must be populated, and OBX-2 must be populated unless statusX applies. This is not a full clinical correction/replacement or profile-rule engine.

## Device hierarchy and provenance

OBX-4 is parsed as a four-to-six-component numeric tuple: MDS.VMD.Channel.Metric[.Facet[.Subfacet]]. Trailing zeros distinguish device-level records; zeros within a metric path can be anonymous placeholders. Leading zeros compare numerically, so duplicate equivalent tuples within one OBR reject. A tuple in another OBR or patient result has separate scope. Shortened paths, other depths and malformed numeric paths are unsupported rather than silently expanded.

`path.raw`, canonical `key`, `parts`, `level` and potential `ancestorKeys` are retained. No missing MDS/VMD/channel record is invented. `effectiveTime` and `effectiveEquipment` point to the most specific supplied source observation; time can fall back to OBR-7. An explicit null blocks inheritance. An empty/absent field can inherit. Ancestry never crosses OBR or patient-result boundaries. The MSH creation time and host socket-read time are not substituted as acquisition time. All original time/equipment fields remain available.

Incoming observations stay in wire order; the parser does not rewrite identifiers or certify dictionary ordering. PRT/identity, terminology, value constraints, other message groups, site extensions and hardware identity still need the approved interface contract. Additional HL7 escaping/charset behavior follows the [base parser's explicit boundary](../../../docs/clinical/HL7-V2.md); numeric dotted paths require literal numeric/dot representation and not an unresolved local escape convention.

## Waveform content

OBR-4 code 69121/MDC selects continuous waveform content; 69122/MDC selects noncontinuous content. Only NA at the METRIC level becomes a WCM waveform. Its signed/unsigned integer count lexemes remain unchanged, including signs and values wider than 64 bits. An absent/null value remains a native observation rather than an invented empty waveform.

The parser recognizes14 audited attribute kinds:sample period/rate, count, preferred and earlier measurement resolution, encoding, data range, filter label, sweep speed, grid, color, scale range, size and physiological range. Exact functional IDs/refIDs/types are in `pcdWaveformAttributes`. Global attributes apply within their OBR/channel scope and must precede waveform data. Local facets override the corresponding global kind. Period/rate are one conceptual override group; preferred/earlier resolution are another. Thus a local period replaces a global rate without accidentally combining both. Duplicate effective kinds reject as ambiguous.

WCM0 is signed/unsigned decimal integer encoding. Omitted encoding is an explicit profile default 0; an unsupported supplied encoding rejects. `{waveforms:'preserve'}` is an explicit archival path that retains every native observation without assembling/interpreting waveforms. It retains future WCM encoding metadata within ordinary typed HL7 value/array syntax. Nonstandard payloads (such as hexadecimal characters inside NA) still require the base raw HL7 route or a separately approved decoder; preserve mode does not relax ER7 or numeric lexical validation.

Resolution retains its source:preferred SA facet, earlier NU facet, or native waveform units. A facet overrides waveform units; the units may contain a rational UCUM amplitude expression such as `10.mV/4096`. No arbitrary UCUM parser, physical scaling, calibration, filter execution, RGB rendering or physiological interpretation is guessed. Filter strings are device-provided metadata, not instructions to apply our DSP pipeline.

Technical-condition mappings retain their native MDC event code and count value under the effective data-range facet. Unrelated local numeric metadata is not treated as a sentinel. Counts are never silently replaced. `pcdWaveformSamples(wave)` explicitly creates a safe Float64Array and rejects integer precision loss. `{format:'bigint'}` returns exact bigint counts. `{maskTechnical:true}` explicitly replaces mapped technical counts with NaN in the Float64 projection; raw counts and condition mappings remain available. This convenience projection does not implement the supplement's entire clinical display policy or out-of-range rendering exception.

Local annotations retain indices on the waveform; global annotations are stored once on `orders[wave.orderIndex].annotationIndices`. Native phases/timestamps survive. They are not paired into episodes or converted to clinical alarms. Unrecognized facets remain native; future annotation phases are not assigned invented semantics. Shared technical maps are decoded once per range; metadata is not copied into an unbounded per-sample event queue.

## Timing and exact arithmetic

`wave.timing` implements the WCM Table X.Y.4.2-1 precedence:

1. Own OBX-14 plus effective period/rate:use them and ignore the OBR span.
2. OBR-7 plus effective period/rate:use them.
3. OBR-7/OBR-8:divide the end-exclusive interval by the number of samples.

The last sample occurs before OBR-8; even a one-sample block spans one sampling interval. Missing data does not acquire a guessed rate. Period/rate conflicts reject when an explicit clock projection is requested. An explicit unsupported sampling unit does not fall back to a convenient OBR span.

`pcdTimestamp(raw)` retains partial precision and offset text. A complete second/fraction plus explicit offset can produce exact UTC nanoseconds, without fractional Date rounding. DEV's `-0000` means UTC is known while local offset is unknown; it remains distinct from `+0000`. Missing offset/partial time produces no epoch assertion. Leap-second conversion is explicitly unsupported; the native timestamp remains in the report. No clock-epoch synchronization, daylight-saving continuity or cross-device time join is inferred.

`pcdWaveformClock(report,wave)` returns resolved exact rational period/end values, or an explicit unresolved reason. It recognizes UCUM s/ms/us/ns for periods,/s/Hz//min for rates, and the audited MDC per-second code 264608. Other units stay native and need an approved mapping; amplitude UCUM is not processed by this timing helper. `sampleCount` retains its clock-equipment/time relationship as source metadata rather than being assumed to prove lossless synchronization.

## Explicit ACK and application responsibility

The existing canonical `buildHl7Ack` now also accepts literal version 2.6 general ACK envelopes, source-audited against DEV TF10 Appendices B.1–B.3/G.1. It retains the earlier 2.5.1 route and explicit original/enhanced policy, reciprocal routing, new host control ID/time, native MSA/ERR and exact correlation. No second PCD-specific ACK alias exists.

```js
import { hl7AckRequired, buildHl7Ack } from 'health-codec/clinical/hl7-v2';

// Only after the receiving application actually accepted this specific report:
if (hl7AckRequired(report.message, 'AA')) {
  const ack = buildHl7Ack(report.message, {
    decision: { code: 'AA', responsibility: 'application-accepted' },
    controlId: freshHostControlId,
    timestamp: currentHostHl7Timestamp,
  });
  await feed.api.transport.send(ack.raw); // local write only,not peer acceptance
}
```

The host must implement the real acceptance/durable-storage boundary, negative response/ERR policy and any later application-specific exchange. Parsing, receipt in RAM or a successful socket write does not justify positive acceptance. The 20-character ID, explicit timestamp/charset and other builder limits remain documented in [HL7-V2.md](../../../docs/clinical/HL7-V2.md). Other generation versions/VID extensions and full site-specific choreography remain separate work. No socket connection or common getter sends an ACK automatically.

## Local HAPI HL7 v2 preflight

Build Health Codec, extract the official HAPI HL7 v2 2.6.0 distribution, and run the example from the Node package directory with a Java 17 or newer JDK.

```sh
node examples/pcd-hapi-preflight.mjs "/path/to/java" "/path/to/hapi-distribution/lib"
```

A Java HAPI peer sends two synthetic HL7 v2.6 reports over MLLP to a temporary Node listener bound to loopback. The Health Codec receiver checks the selected scalar and ECG waveform, including the original values and exact sample period. The fixture accepts one report and rejects the other under its test routing rule. HAPI independently parses both application acknowledgments and checks reciprocal routing, response code, and the original control ID. Both ends close at completion. The example uses plain loopback TCP, while the separate transport tests cover verified TLS. Java and HAPI are optional preflight tools. A hospital interface engine and physical monitor still need site acceptance. [HAPI HL7 v2 release](https://github.com/hapifhir/hapi-hl7v2/releases/tag/v2.6.0) · [IHE Devices technical framework](https://profiles.ihe.net/DEV/index.html)

## Limits,threading and acceptance

The core has zero runtime dependencies. Node uses only the existing built-in net/TLS route, loaded on connection. Codec settings are validated before opening a peer. One connection has one cursor and one pending read; concurrent reads reject busy. Pulls control network consumption, with no prefetch queue. Abort, parse error, framing error or active deadline closes the owned transport; earlier complete reports precede a later framing failure. Close releases the cursor and socket idempotently. No reconnect, replay, deduplication or inferred continuity is provided.

Defaults:1 MiB message, 4096 segments, 65536 fields, 1024 fields/segment, 256 patient results, 1024 orders, 65536 entries/NA and 262144 total NA entries. Explicit maxima:16 MiB, 16384 segments, 1048576 fields, 4096 fields/segment, 1024 patient results, 4096 orders, 262144 entries/NA and 1048576 total. Numeric tokens cap at 256 characters; path components cap at 32 digits and complete tuples at 256 characters. Interpreted technical maps cap at 256 entries/range; preserve mode retains the native report within the ordinary budgets. The [transport guide](../../../docs/clinical/HL7-V2.md) supplies separate socket/frame/read/write budgets. HTTP has its own response-size cap; large reports may require lower payload limits or a different approved host pipeline.

Parsing/selection/clock helpers are synchronous bounded work. For sustained feeds, use the existing worker host or your worker; the main UI need not parse socket chunks. Already-decoded transport messages are reused. There is no backend installer or silent SDK/library download. Read errors use fixed, value-free `PcdError` codes or the native `Hl7LinkError`; raw report values may contain identifying information and remain under your host's retention/access policy.

Focused synthetic tests cover all timing choices, exact scalar/count formats, scoped hierarchy/identifiers, global/local overrides, earlier resolution, sentinels, annotations, custom delimiters/UTF-8, unknown logs, allocation caps, status/null handling, strict local/remote type hints, and actual fragmented/coalesced TCP, mutual TLS, accepted sockets, explicit2.6 ACK exchange, abort/busy/deadline/framing failure and worker HTTP. No physical monitor, pump, hospital interface engine, Connectathon/NIST conformance suite, ATNA deployment, clinical acceptance, patient association service or vendor profile has been validated. WCM is a trial supplement; the codec is not a licensed terminology database, full UCUM engine, complete HL7 datatypes implementation, ACM alarm manager or device-control route.

[The evidence inventory](../../../evidence/coverage/ihe-pcd-coverage.json), [integration manifest](integration.json) and [optional-backend map](../../../docs/start/BACKENDS.md) distinguish implemented boundaries from remaining acceptance.

Final validation: **117 focused checks passed, 0 failures, 0 skips**. Strict core/Node consumer declarations, source/implementation/icon checks and the integration catalog passed. A fresh isolated three-package install imported **134 public entries**, with PCD count/ACK checks, zero optional backends and zero implicit downloads. All six package archives excluded SDK/native binaries, temporary certificates and backend dependencies.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · Network feed · Core · pcdDevice

`health-codec/clinical/ihe-pcd` · [Type declarations](../../../dist/clinical/ihe-pcd.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `pcdDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof pcdDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof pcdDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof pcdDevice>;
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
<summary>Events · Network feed · Node · pcdDevice</summary>

`health-codec-node/ihe-pcd` · [Type declarations](../../../../health-codec-node/src/ihe-pcd.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `pcdDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `PcdNodeOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof pcdDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof pcdDevice>;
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

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
