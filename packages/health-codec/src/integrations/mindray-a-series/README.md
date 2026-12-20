# Mindray A-Series native observations,alerts and catalog

<!-- generated overview -->

[Driver directory](../README.md#clinical-and-laboratory) · [Guide](../../../docs/clinical/MINDRAY-A-SERIES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected A-Series R01/R40 serial and TCP/TLS observations**

Readonly source/common/worker and resource audit checked. Physical model, firmware and clinical/site acceptance pending.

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

**Choose a route** · App-supplied data · Host session. Expand the other options below for their setup and examples.

### App-supplied data · `mindrayAseriesDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/clinical/MINDRAY-A-SERIES.md) for the accepted values. Pass the [connection or input settings](../../../docs/clinical/MINDRAY-A-SERIES.md) as `setup`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  mindrayAseriesDevice,
} from 'health-codec/clinical/mindray-a-series';

const sensor = mindrayAseriesDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `mindrayAseriesDevice` |
| --- | --- |
| Read once | `getEvents()`, `getRespiration()`, `getPressure()`, `getWeight()` |
| Stream names | `events`, `respiration`, `pressure`, `weight` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `done`, `report`, `native` |
| `respiration`, `pressure`, `weight` | `waveforms`, `observations`, `done` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.done, data?.report);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>mindrayAseriesDevice · Host session · health-codec-node/mindray-a-series</summary>

### Host session · `mindrayAseriesDevice`

#### Setup

**Node host** · `health-codec-node`.

Include `codec`, `endpoint` in `setup` (`MindrayAseriesNodeOptions`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { mindrayAseriesDevice } from 'health-codec-node/mindray-a-series';

const sensor = mindrayAseriesDevice();
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `mindrayAseriesDevice` |
| --- | --- |
| Read once | `getEvents()`, `getRespiration()`, `getPressure()`, `getWeight()` |
| Stream names | `events`, `respiration`, `pressure`, `weight` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `done`, `report`, `native` |
| `respiration`, `pressure`, `weight` | `waveforms`, `observations`, `done` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.done, data?.report);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<details>
<summary>mindrayAseriesSerialDevice · App-supplied data · health-codec/clinical/mindray-a-series</summary>

### App-supplied data · `mindrayAseriesSerialDevice`

#### Setup

Include `profile`, `mode`, `source`, `openPort` in `setup` (`MindrayAseriesSerialFeedOptions`).

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  mindrayAseriesSerialDevice,
} from 'health-codec/clinical/mindray-a-series';

const sensor = mindrayAseriesSerialDevice();
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `mindrayAseriesSerialDevice` |
| --- | --- |
| Read once | `getEvents()` |
| Stream names | `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `done`, `report`, `native` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.done, data?.report);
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<!-- end overview -->

The selected 03.03.00 software baseline is **3/3 complete**. Physical/site acceptance
remains priority 1,last;other firmware/models do not inherit support.

Public imports: `health-codec/clinical/mindray-a-series` and the optional
`health-codec-node/mindray-a-series` Ethernet adapter.
[Setup,expected types,bounds and audit](../../../docs/clinical/MINDRAY-A-SERIES.md).
[Protocol and shared-runtime pointers](integration.json).

- Serial:exact CRC framing,source-owned read-only acquisition and common events.
  Optimized message payloads stay opaque;no measurement getters or synthetic EOF.
- Ethernet:typed R01 observations/waves,R40 alert reports and 286 functional catalog
  terms;common events/respiration/pressure/weight with native `.api` access.
- Ownership:canonical byte-session/pull runtimes,one reader,awaited callbacks,
  bounded cleanup and original native evidence. Node close bounds the socket,
  cursor and read;forced snapshots never change after late completion.

Owned codecs: `types.ts`,`serial.ts`,`message.ts`,`observations-types.ts`,
`observations.ts`,`alerts-types.ts`,`alerts.ts`,`catalog-data.ts`,`catalog.ts`.
Owned feeds: `feed-types.ts`,`select.ts`,`device.ts`,`serial-feed.ts`.
The shared byte owner is `../../local/byte-session.ts`.

Imports open no device and load no SDK. No automatic ACK,therapy/configuration
write,clinical alarm delivery or native acquisition-stop acknowledgment is implied.

<!-- generated driver guide -->

## Mindray A-Series: native observation and framing foundation

Priority 9 → ventilator/anesthesia observations → selected A-Series baseline:
**selected software baseline 3/3 complete**. The source/model boundary and serial CRC
framing are implemented. Step 2a adds typed Ethernet ORU/R01 observations and
waveform metadata with exact optional amplitude conversion. Step2b adds typed
R40 alerts and the audited native catalog. Step2c now has common handles,an
authorized Ethernet TCP/TLS feed and a source-owned raw serial CRC feed.
The final model/resource/lifecycle audit is complete. Physical/site acceptance remains
priority1,last;this does not certify deployed hardware or clinical alarm delivery.

## Explicit source pin

The retrieved manufacturer *Communication Protocol Interface Guide (DSP)* is
PN `046-012418-00(3.0)`. Its body identifies software bundle **03.03.00** and lists
A3/A4/A5/A7 sending-application identifiers. The download filename's broader
“SW V03.01.00 and above” wording is not a compatibility assertion. The sole
layout selector is `profile: 'a-series-dsp-03.03.00'`; it does not detect a device
or prove another firmware behaves identically.

Primary source: [manufacturer communication guide](https://www.mindray.com/content/dam/xpace/en_us/service-and-support/training-and-education/resource--library/technical--documents/operators-manuals-2/A-Series-Com-Protocol-Interface-Guide-%28SW-V03.01.00-and-above%29.pdf).
The 90-page PDF was retrieved and hashed. Relevant source/setup/message/CRC
sections and all relevant observation,alert and Appendix B nomenclature pages
were read. Framing/CRC,field-layout and selected catalog tables were rendered and
visually checked. Functional identifiers are transcribed into the catalog;
manual text,trigger descriptions,manufacturer code,SDKs and recordings are not
redistributed. Software/source review does not prove physical-device compatibility.

## Serial and Ethernet stay explicit

| Route | Boundary | Implemented scope |
| --- | --- | --- |
| Serial | `0x0b` + native payload + four ASCII CRC hex characters + `0x1c 0x0d` | Exact CRC calculation, pure encoder/direct decoder, bounded incremental decoder |
| Ethernet | Standard MLLP without the serial CRC suffix | Typed A-Series ORU/R01 body parser;reuse existing `health-codec/clinical/hl7-v2` framing. Host TCP/TLS remains a separate Node import |

The serial body is described as optimized HL7. This codec retains it as opaque
bytes and does not synthesize absent fields, normalize it into an Ethernet
message or automatically feed it to the strict generic HL7/PCD parser. Serial
and Ethernet are not auto-detected. The guide places waveforms on Ethernet;
this framing increment makes no serial waveform interpretation claim.

## Few-line native usage

```js
import {
  createMindrayAseriesSerialDecoder,
  decodeMindrayAseriesSerial,
  encodeMindrayAseriesSerial,
  mindrayAseriesCrc,
  mindrayAseriesSerialSettings,
} from 'health-codec/clinical/mindray-a-series';

const options = { profile: 'a-series-dsp-03.03.00' };
const decoder = createMindrayAseriesSerialDecoder(options);
for (const chunk of hostAuthorizedChunks) {
  const batch = decoder.push(chunk);
  for (const frame of batch.frames) await consumeNative(frame);
  if (batch.status === 'error') throw new Error(batch.error);
}
const end = decoder.finish();
if (end.status === 'error') throw new Error(end.error);
```

For a complete frame, call `decodeMindrayAseriesSerial(bytes, options)`. Pure
`encodeMindrayAseriesSerial(payload, options)` builds a caller-owned frame; it
does not send a request or ACK. `mindrayAseriesCrc(bytes)` calculates the checksum
alone. An empty checksum input is valid and returns zero; an empty framed payload
is rejected. Embedded MLLP start/end control bytes cannot be framed as a body.
No serial chooser, connection, worker, timer, polling, retry or write is created.

`mindrayAseriesSerialSettings` is an inert frozen default preset:
115200 baud, 8 data bits, 1 stop bit, no parity, no flow control. Apply settings
only to a host-selected authorized endpoint matching the actual device setup;
the preset does not negotiate or reconfigure anything. The guide describes other
configured rates/stop/parity choices. Step 2 must retain those host choices rather
than silently imposing defaults.

## Expected I/O

All serial functions require the explicit profile. `MindrayAseriesSerialFrame`
contains:

| Field | Meaning |
| --- | --- |
| `profile`, `transport` | Explicit selected layout and literal `serial-crc` |
| `raw: Uint8Array` | One owned full frame |
| `payload: Uint8Array` | View into `raw`, excluding boundaries and CRC text; original message bytes |
| `checksum: number` | Verified unsigned 16-bit value |
| `checksumText: string` | Original four ASCII hex characters; encoder uses uppercase, decoder retains either source case |

Structural objects/arrays are frozen. Typed byte arrays remain caller-owned and
mutable; changing `raw` also changes its payload view. Do not treat a previously
verified checksum as validation of later caller mutations. Direct decoding copies
only the caller's visible bytes once. Incremental output reuses the canonical
MLLP framer's owned allocation, with no second payload copy.

`push()` returns a discriminated batch. `status: 'ok'` contains complete verified
frames and a pending-byte count. `status: 'error'` contains the earlier verified
frames, `pendingBytes: 0`, and `error`. Process those earlier frames before handling
the failure; later frames from that failed chunk are not declared valid. Failure
latches until explicit `reset()`, which starts fresh framing state without
reconnecting or replaying anything. `finish()` checks for truncated input.
`stats()` exposes pending bytes, allocated capacity and failure state.

## CRC and resource contract

The actual Appendix A algorithm uses reflected polynomial `0x8408` (normal
`0x1021`), seed zero and no final complement. Its reference to HDLC/RFC 1171 must
not be used to substitute generic PPP defaults. `123456789` checks to `0x2189`.
The CRC covers payload bytes only, including any final message CR; boundaries and
CRC characters are excluded. The result is rendered as four hex digits in normal
text order, not two raw CRC bytes or a byte-swapped word.

The implementation derives a 256-entry lookup from the polynomial instead of
copying a vendor table. It performs one linear CRC pass with no data history.
The existing MLLP decoder provides the incremental boundary buffer. Limits are
host resource bounds, not advertised monitor maxima:

| Option | Default | Allowed range |
| --- | --- | --- |
| `maxMessageBytes` | 1 MiB payload | 1..16 MiB minus 4 CRC bytes |
| `maxChunkBytes` | 64 KiB | 1..1 MiB |
| `maxFramesPerChunk` | 64 | 1..4096 |

Frame overhead is seven bytes. The CRC-only function accepts at most 16 MiB
minus four bytes. Invalid profile/options/accessors use `input`; malformed
boundaries/hex/body use `format`; a mismatched checksum uses `checksum`; resource
overflow uses `capacity`; final incomplete framing uses `truncated`; further input
to a failed decoder uses `failed`. Errors contain no payload. Shared memory is
rejected. This pure import pulls no backend or other device implementation.

## Typed Ethernet observations and waveforms (step 2a)

```js
import {
  parseMindrayAseriesObservations,
  mindrayAseriesWaveformValues,
} from 'health-codec/clinical/mindray-a-series';

// One host-authorized Ethernet ER7 body,after standard MLLP deframing.
const report = parseMindrayAseriesObservations(body, {
  profile: 'a-series-dsp-03.03.00',
});
await consumeNative(report);
for (const wave of report.waveforms) {
  if (wave.resolution.presence === 'value') {
    await consumeAmplitude(mindrayAseriesWaveformValues(wave), wave.units);
  }
}
```

This passive parser accepts the guide's fixed ER7 delimiters,HL7 2.6,ORU/R01 and
declared `IHE_PCD_001` profile/OID. It opens no port and sends no ACK. R40 alerts
use the separate typed parser below. Captured bytes require the correct host-selected transport/layout;
the parser cannot authenticate their physical origin or sender. Standard MLLP
frame bytes and sparse optimized serial messages are not complete ER7 bodies.

`MindrayAseriesObservationReport` exposes `message`,`orders`,`observations`,
`waveforms`,patient/visit segment indices and unmodeled segment indices. Original
bytes are copied once by the canonical HL7 parser. Native fields,extra fields,
unknown segments,codes,escapes and opaque future value types survive. Header or
patient IDs remain untrusted native metadata,not an ownership assertion. All20OBX
fields use lossless lexical types;`NM`,`SN`,`ST`,`CNE`,`NA`,`CWE` and other shared
value types narrow by `value.kind`. Missing,empty,explicit HL7 null and populated
values remain distinct. Integers/decimals stay strings. Private nomenclature
stays `99MNDRY`;the catalog below is explicit lookup,while common getters preserve native values.

`quality.invalid` reports INV or X. `standardInvalidTuple` identifies blank
OBX-2/5 plus INV/X;inconsistent values stay visible. `quality.demo` preserves DEMO.
R denotes unconfirmed machine observations and F clinician-confirmed values per
the guide,not library certification. Observation blocks require result status;
the waveform tables permit omitted OBX-11 without weakening generic PCD rules.

`effectiveTime` uses OBX-14,or OBR-7 when absent/empty;explicit null blocks fallback.
No ancestor,host time,timezone or JS Date is substituted. Equipment stays on its
original OBX. Missing settings are not inferred from modes:standby,modules and
machine configuration can suppress entire measurement/setting groups.

Wave blocks use literal `CONTINUOUS WAVEFORM`. Metadata attaches by canonical
numeric M.V.C.I base within the same OBR. Duplicate paths/metadata are `ambiguous`;
orphan facets are `format`. Leading zeros compare numerically without merging
channels or reports. Code0 requires reference text to distinguish
`MDC_ATTR_SAMP_RATE` from `MDC_ATTR_EVENT`. Resolution uses MDC2327;the optional
invalid-sample marker uses MDC262196. Unknown facets remain in the observations
and `facetIndices`. Multiple events retain individual values/native times.
Missing rate/resolution/sentinel stays absent. Rate units and physical amplitude
units are separate;amplitude units come from the resolution OBX.

`mindrayAseriesWaveformValues(wave)` explicitly multiplies count by resolution
using exact bigint numerator/denominator pairs. It compares the optional invalid
sentinel before scaling,including numerically equal lexemes (`-32768` and
`-32768.0`). Invalid results contain the original count and no amplitude. There
is no NaN replacement,Float32/64 rounding,unit conversion or sample-clock
interpolation. Missing resolution is `unsupported`. Bigint output requires the
existing health-codec wire encoding or host JSON representation;plain
JSON.stringify cannot encode bigint. Raw sample lexemes remain ordinary strings.

These bounded linear passes retain no history,background work or fanout cache.
The limits are host budgets,not advertised monitor maxima:

| Option | Default | Allowed range |
| --- | --- | --- |
| `maxMessageBytes` | 1MiB | 16..16MiB |
| `maxSegments` | 4096 | 1..16384 |
| `maxFieldsPerSegment` | 1024 | 12..4096 |
| `maxFields` | 65536 | 12..1048576 |
| `maxSamples` | 65536 per NA | 1..262144 |
| `maxTotalSamples` | 262144 | 1..1048576 |

ASCII is default;UTF-8 must be explicit and agree with MSH-18. This guide does not
establish Latin-1. Unknown option keys/accessors are rejected without invoking
getters. Already-aborted signals return `aborted`;capacity failures return no
partial report. Errors contain no payload. The scaling helper accepts parsed
waveform shapes and allocates at most262144 results. Shared PCD value parsing and
exact rational arithmetic each have one implementation;generic PCD service and
attribute validation stay unchanged.

## Typed alerts and catalog (step 2b)

```js
import {
  parseMindrayAseriesAlerts,
  findMindrayAseriesTerms,
} from 'health-codec/clinical/mindray-a-series';

const report = parseMindrayAseriesAlerts(body, {
  profile: 'a-series-dsp-03.03.00',
});
await consumeNative(report); // No ACK or stateful alarm delivery is started.
const settings = findMindrayAseriesTerms({ kind: 'setting' });
```

R40 uses its own `IHE_PCD_ACM_001` profile and OID
`1.3.6.1.4.1.19376.1.6.1.4.1`. Calling the R01 parser on R40,or vice versa,is
`unsupported`;headers are never rewritten. `MindrayAseriesAlertReport` includes
the original owned message,optional patient/location indices,orders,all native
observations and alert groups. The common options/encoding/budgets above apply.
Each group is scoped by its numeric M.V.C.I and OBR. The seven named facets are
event,source,phase,state,inactivation,priority and type. Unknown facets/segments
remain available;future six-component descendants are retained without being
treated as a known facet. Partial groups remain partial,not completed with defaults.

R40 observations use `value: PcdField<readonly PcdField<PcdValue>[]>`:each repeated
OBX-5 value keeps its own empty/null/populated state,and `value.raw` retains the
whole field. Known scalar facets permit one repetition;inactivation permits up
to three ST repetitions. Escaped repetition characters remain literal lexical
content. Source facets retain NM,SN,CWE or a missing invalid value,alongside all
20OBX fields,units,status,quality,equipment and clocks. Shared projection/value
parsing has one implementation for both native message types. Unknown NA values
are still bounded by per-array and running message totals while being parsed.

`phase`,`state`,`priority` and `type` expose lossless fields containing
`{kind:'known',value:...}` or `{kind:'unknown',value:string}`. The first means only
that the token belongs to the guide's vocabulary,not that the source observation
is valid or a clinical condition has been established. Inspect native facet
status/quality via `facetIndices` and `observations`. `inactivation` keeps its
repeated fields;absence/blank never synthesizes audio-enabled,visual-enabled or
unacknowledged state. `mindrayAseriesAlertVocabulary` exposes frozen token lists.

`orders[].parent` preserves the entire OBR-29 PRL. `parentAlert` decodes its second
component as a subcomponent-separated EI. A blank initial parent has no invented
correlation ID;MSH-10 identifies the message and is never substituted as an alert
ID. No cross-message registry,phase reconciliation,escalation timer or clinical
alarm safety/delivery service is implemented. An acknowledged token describes
source-device state;it sends no ACK or command.

`threshold` classifies only exact MDC high/low event codes196652/196674. It does
not evaluate a patient measurement or infer an alarm trigger. `limits` retains
the source OBX-7 plus a lexical range,upper,lower or opaque projection. Signed
decimal bounds such as `-10--2` survive exactly. No unit conversion,inclusivity,
clinical threshold or range-order correction is inferred.

`mindrayAseriesCatalog` contains286unique functional facts from342source rows in
Appendix B,with source page numbers. Repeated identical facts share page references;
distinct reference IDs remain separate candidates. It contains no trigger prose,
clinical alarm-condition implementation or model capability guarantee:

| Category | Terms |
| --- | --- |
| Unit | 18 |
| Setting | 28 |
| Ventilation mode observation / values | 1 / 17 |
| Status observations | 4 |
| Device status / mode / patient-type values | 3 / 3 / 3 |
| Boolean values | 2 |
| Measurements | 47 |
| Waveforms | 12 |
| Threshold sources (direction retained) | 40 |
| Non-threshold alert events | 108 |

`findMindrayAseriesTerms({kind,identifier?,codingSystem?,referenceId?,path?,threshold?})`
returns every exact candidate. Unknown IDs return an empty array;multiple matches
are not resolved automatically. Full4component paths compare leading zeros
numerically. Lookups are explicit bounded linear scans,never per-sample background
work. Parser output is not changed or rejected by catalog lookup. Specific literal
ID types cover measurement,setting,waveform and ventilation-mode categories;
generic lookup narrows its return type by category.

Source ambiguities are preserved. Code30714/path1.14.0.30714 has different
heating/breathing-system references;30720 has voltage/communication references.
Pressure plateau,pressure waveform and pressure-threshold entries use distinct
native IDs151784,151792 and151972. The library does not silently correct these.
Descriptions with multiple contexts or contradictory gas labels are not turned
into machine-readable clinical rules. Reference symbols join PDF wrapping and
typesetting spaces;incoming raw names are never normalized. Cross-page EtIso's
reference is assembled from pages59-60. Optional hardware/modes can omit entire
groups,so catalog membership does not imply that a selected device exports a term.

To reproduce the source-fact comparison,install `pypdf` in a development environment
and run `node scripts/check-a-series-catalog-reference.mjs /path/to/guide.pdf`.
The script verifies the pinned PDF hash and compares its functional facts against
the shipped catalog. The PDF and Python tooling are not library runtime dependencies
and are never downloaded or invoked by importing/using a device.

## Common handles and authorized Ethernet feeds (step 2c)

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { mindrayAseriesDevice } from 'health-codec-node/mindray-a-series';

const api = createHealthApi({ anesthesia: mindrayAseriesDevice() });

const device = await api.start('anesthesia', {
  endpoint: authorizedEndpoint,
  codec: { profile: 'a-series-dsp-03.03.00' },
});

try {
  await consumeHealthStream(device.stream('events'), async (reading) => {
    if (reading.status === 'ok') await consumeNative(reading.data.events);
  });
} finally {
  await device.disconnect();
}
```

Select the endpoint/topology permitted by the configured site. This does not
assume the anesthesia machine listens for incoming TCP. If the device connects
outbound to the host,accept that authorized connection and call
`adoptMindrayAseriesSocket(socket,{security:'plain',codec})` instead. TLS applies
only where the configured peer/gateway supports it;this library does not assert
that the pinned machine export supports native TLS. Listening,peer authorization,
operator configuration and access policy belong to the host. No discovery,
configuration writes,retry,reconnection or ACK is automatic.

Node exports `connectMindrayAseries`,`adoptMindrayAseriesSocket`,
`mindrayAseriesConnection` and `mindrayAseriesDevice`. They reuse the existing
bounded HL7 TCP/verified TLS transport,with one paused-mode socket cursor and no
extra queue. Native read/frame/write/close deadlines and buffering limits are
documented in [HL7-V2.md](../../../docs/clinical/HL7-V2.md). `codec` is required and validated before
network acquisition. Its byte/encoding/segment/field ceilings are forwarded to
the transport;an independent conflicting `parse` configuration is rejected.
`mindrayAseriesConnection(existingHl7Connection,codec)` claims an already owned
cursor once;the host must have configured compatible encoding/budgets on it.

`read()` returns `MindrayAseriesReading`:one complete R01/R40 report with its
original `native` receipt,or `{done:true,report:null,native:null}` for checked EOF.
`report.message === native.message` locally:the existing owned HL7 message and
bytes are reused,without a second byte copy/decoder pass. The pure parsers also
accept a trusted canonical `Hl7Message`,checking shape/encoding/resource bounds.
Preparsed input is not an alternative untrusted network decoder;mutating owned
bytes never reparses their metadata. `native.frame` preserves exact MLLP bytes;
`native.readTimeMs` is host read evidence,not acquisition time.

Common handles provide `getEvents`,`getRespiration`,`getPressure`,`getWeight`,
streams and disconnect. A getter consumes exactly one report. Metric getters
return `{done,observations,waveforms}` at `result.data.<metric>`;`result.raw`
retains the whole original reading. Empty arrays do not mean zero or normal.
Alert-only reports remain delivered with empty metric arrays and their full raw
alert report. Unknown codes/settings also remain in raw. No report is silently
skipped to satisfy a metric getter.

For several metrics from the same report,call `getEvents()` once,then
`selectMindrayAseriesMetrics(reading,['respiration','pressure','weight'])`.
Selections match audited code system,id and full containment. Respiration covers
audited ventilation/gas measurements and waves;pressure covers ventilation
pressures and the airway-pressure wave;weight covers the native mass observation.
No unit/time/quality conversion is applied,and invalid/demo observations remain
visible. Specific selectors/factories have concrete output/native type hints.

The core `mindrayAseriesDevice({connect})` accepts a host-supplied typed feed with
bounded read/close semantics. It imports no backend and uses the canonical
`pullDevice` implementation. `.api.connection()` retains the exact native type;
Node exposes `.api.connection().api.transport.api.socket` and the native explicit
`send` method. Direct native reads/listeners/writes can invalidate managed order
and buffers. An ACK write belongs to the host's explicit acceptance policy.

All getters/streams share one exclusive reader. Callbacks are awaited before the
next pull;there is no polling/prefetch while a consumer is paused. Checked EOF is
yielded once in a stream,then the iterator ends without another read. Normal
getter completion/iterator return leaves the connection owned until disconnect.
Abort/fault/disconnect closes it. Both configured signals also close an idle feed.
Node `eof` is separate from wrapper `closed` so
the final checked reading can be delivered after the underlying socket reaches
EOF. Close is idempotent and bounds the whole cleanup,including cursor return and
any underlying read. `.api.lastCloseResult` is a frozen
`MindrayAseriesEthernetCloseReport`: `forced`,`transportClosed`,`cursorSettled`,
`readSettled`,`native` and `nativeAcquisitionStopped:false`. The exact native
transport receipt is retained under `native` when it settled before the deadline.
A successful socket close cannot conceal a hung iterator/read. A forced snapshot
never changes after late completion,and the same native cursor cannot be adopted
again. Native receipt accessors are not invoked to classify confirmation.
`forced:true` is not confirmed resource cleanup or proof of stopped acquisition.
Nothing sends a therapy/stop command.

`closeTimeoutMs` bounds the complete Node wrapper close (default2s,range1..30000ms).
Connect/adopt use the same configured value for their underlying socket and
wrapper;`mindrayAseriesConnection(existing,codec,{closeTimeoutMs})` sets the
wrapper bound explicitly. Close interrupts the wrapper read even if an injected
native cursor is uncooperative;unsettled work stays reflected in its receipt.
Native setup failures before an owned wrapper exists may have no receipt;absence
is unknown cleanup,not confirmation. A failure after transport acquisition retains
its owned cleanup report as an own error `closeResult` when available.
Input lifecycle and codec signals are combined;the common factory preserves the
caller signal. Outer option accessors/unknown keys are rejected before acquisition.

Existing worker HTTP/socket hosting accepts this factory through a trusted module
exporting `createDevices(context)`. Register `mindrayAseriesDevice()` with host-owned
setup,an awaited `onReading` callback,and an endpoint `resourceKeys` entry shared
across users. Default remote requests cannot substitute endpoints or codec settings.
The tested example is `health-codec-node/tests/mindray-a-series-server-fixture.mjs`;
use the standard server authorization/ownership policy,not native patient IDs.
HTTP needs no optional socket package. Remote wire encoding retains typed byte
arrays and values;JavaScript object identity is not guaranteed across serialization.

The core import and Node subpath do not install native SDKs,BrainFlow,LSL or cloud
backends. Raw serial acquisition uses the separate profile below;Ethernet parsing
does not imply optimized serial semantic interpretation.

## Source-owned raw serial feed (step 2c complete)

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import {
  mindrayAseriesSerialDevice,
  mindrayAseriesSerialSettings,
} from 'health-codec/clinical/mindray-a-series';
import { openSerialBytePort } from 'health-codec/local/serial-port';

const api = createHealthApi({ anesthesia: mindrayAseriesSerialDevice() });

const device = await api.start('anesthesia', {
  profile: 'a-series-dsp-03.03.00',
  mode: 'passive-authorized-serial',
  source: hostOwnedAttribution,
  openPort: (signal) =>
    openSerialBytePort(authorizedPort, {
      ...mindrayAseriesSerialSettings,
      signal,
    }),
});

try {
  await consumeHealthStream(device.stream('events'), async (result) => {
    if (result.status === 'ok') await consumeNative(result.data.events);
  });
} finally {
  await device.disconnect();
}
```

The host obtains `authorizedPort` through its explicit device-selection workflow.
The library never opens a chooser or changes the device's export configuration.
The inert UART preset is only the guide default;select the actual configured
UART settings when opening the port. Hosts can supply any compatible selected
`ReadOnlyBytePort`,including their own native/Capacitor/Node bridge. Importing the
feed downloads no serial package or SDK. Signal cancellation and all I/O remain
owned by the selected host transport.

For native use,call `openMindrayAseriesSerialFeed(options)`. It returns a
`MindrayAseriesSerialSession<P>` with `read`,`stats`,`close`,frozen source
attribution and `.api.port()` retaining the exact host port type. External reads
or writes can invalidate managed ordering;the feed itself performs zero writes.
`mindrayAseriesSerialDevice<P>()` provides the common setup/events/stream/disconnect
workflow and `.api.connection()` with that exact session. Only `events` is
advertised:opaque payload bytes are not a decoded respiration/pressure API.

Each reading has `done:false`,`report:{kind:'serial',frame}` and a native receipt.
The same verified frame object appears in `report.frame` and `native.frame`.
Its owned `raw` bytes include boundaries and original CRC hex case;`payload` is
a view into that frame,without CRC or boundaries. The receipt carries frozen
host-owned source attribution,host time of the chunk completing the frame,local
accepted packet index and decoder diagnostics. These are not device/acquisition
timestamps,a native sequence counter,patient association or loss-detection evidence.
No character decoding,synthetic MSH fields or Ethernet normalization occurs.

The canonical byte-session owner provides the exclusive port lease,setup/read
deadlines,abort handling,chunk bounds and confirmed-cleanup quarantine shared
with other integrations. The demand adapter only locates a candidate boundary;
the existing MLLP/CRC decoder validates it. It stops at the first requested frame,
leaving successor bytes in the byte owner's existing bounded chunk. No successor
CRC decode,frame queue or per-byte push allocation occurs. A later corrupt frame
does not invalidate an earlier delivered one. There is no resynchronization,
automatic reconnect,history,background drain or read while a callback is awaited.

| Serial feed option | Default | Allowed range |
| --- | --- | --- |
| `maxMessageBytes` | 1MiB payload | 1..16MiB-4 |
| `maxChunkBytes` | 64KiB host chunk | 1..1MiB |
| `timeoutMs` | 15s setup/whole read | 1..300000ms |
| `closeTimeoutMs` | 2s cleanup | 1..30000ms |

An endless stream of immediate partial chunks still yields to timers and obeys
the whole-read deadline. Unknown options/accessors and invalid attribution/budgets
fail before acquisition. `source` requires host-owned `targetUserId`,`connectionId`,
`deviceId` and `transport` strings;they are copied and are not authorization proof.
The common factory combines its lifecycle signal with an explicitly supplied signal.

The byte-port contract has no clean EOF indication. Serial termination is a
typed transport/closed error,not a manufactured `{done:true}` report. Explicit
close records buffered/unretired `partialBytes`;that diagnostic may include
unrequested complete successor frames as well as incomplete framing. It does
not mean those bytes were verified or delivered. Parser buffers are released on
disconnect,fault or idle cancellation. Close is idempotent and retains the exact
`ByteSessionCloseReport` in both session and common native API.

`forced:false` requires readiness/I/O settlement and native close confirmation.
Unsettled/forced ports remain leased even after late completion. A failed setup
now carries its original non-enumerable `closeResult` on the error,so the common
handle can retain cleanup evidence without a returned session. Existing accessor
receipts are not evaluated or overwritten. Every serial close report keeps
`nativeAcquisitionStopped:false`:no stop/ACK/therapy command is sent.

## Final selected-profile audit and remaining acceptance

| Boundary | Selected software coverage | Acceptance still required |
| --- | --- | --- |
| Guide body03.03.00,PN046-012418-00(3.0) | Explicit profile/source hash;no filename-range inference | Actual deployed firmware/export configuration |
| A3/A4/A5/A7 sending-application identifiers | Guide-listed metadata/optional nomenclature only | Each physical model and optional module combination |
| Serial optimized export | Exact serial CRC/framing,opaque payload,owned read-only common events | Physical UART/cabling/settings and actual export behavior |
| Ethernet R01 | Typed observations/settings/native values/waves;quality/units/clocks retained | Authorized deployed DOC/gateway topology and site attribution |
| Ethernet R40 | Typed report-only alert facets/correlation/unknown states | Clinical alarm/ACK/delivery responsibilities are host/site policy |
| TCP/TLS | Explicit peer connection or authorized socket adoption;verified mutual TLS tested | Native machine TLS support is not inferred from gateway support |
| Catalog | 286functional terms from342pinned source rows;ambiguous candidates retained | No optional hardware/capability detection or clinical trigger rules |
| HTTP/socket service hooks | Trusted factory,host-owned setup/resource keys,awaited callbacks | Authentication,ownership/sharing/retention policy and external deployment |

The final audit adds a65,537-record serial window:local packet order,host clock
reversals,coalesced single-chunk demand and bounded retained decoder storage remain
explicit;no extra port read or write occurs. Final adversarial Node cases cover
hung native close/cursor/read,late completion,immutable forced receipts,idle
cancellation and inert controls. Both Ethernet and raw serial reports traverse
worker HTTP. These are synthetic software tests,not physical or clinical acceptance.

Single-protocol browser bundle checks prove that a serial-only consumer drops the
unused Ethernet catalog and an observation-only consumer drops serial CRC code.
No other device/SDK/backend contributes to either checked bundle. Source tables
and selector initialization remain removable by bundlers;no separate earlier format
or compatibility alias is shipped. Core-only and core/Node offline installations
exercise the selected routes without optional SDKs. Original native close evidence
remains accessible in the single owned cleanup-report structure described above.

16 new focused checks cover exact CRC/ASCII framing, ownership/views, every split,
one-byte/coalesced input, failure ordering, reset, truncation, budgets, explicit
route separation and inert option validation. Independent Python `crc_hqx` plus
bit reversal checks all 65,536 two-byte inputs and 256 synthetic wire frames.
Core/Node/public types, browser module-worker and isolated core-only install
proofs pass without optional backends. All data is synthetic; no physical
A-Series device, firmware, serial endpoint or hospital has been validated.

23 additional checks cover R40 alerts and the catalog,alongside the20observation
checks. Serial adds19new checks plus64focused shared byte-owner/Datex/Nonin regressions:
258core/49Node pass (307total,none skipped),
including real TCP,mutual TLS,adoption,cancellation,EOF and worker HTTP. Strict
public hints,the actual browser module worker and core-only plus core/Node offline
installations exercise codecs,common handles and the native Ethernet feed. No optional backend is installed.

Step 2b is complete for the pinned software/layout:catalog facts and R40 semantics.
All3selected software increments are complete. Optimized serial payload semantics,
other firmware/model exports and physical/site acceptance are not inferred.
Network ACK policy stays explicit;no patient/therapy/time configuration writes
are implemented. Physical/live-account acceptance remains priority1,last.

Evidence: [mindray-a-series-step1-audit.json](../../../evidence/audits/mindray-a-series-step1-audit.json).
Current observation increment: [mindray-a-series-observations-audit.json](../../../evidence/audits/mindray-a-series-observations-audit.json).
Current alert/catalog increment: [mindray-a-series-alerts-audit.json](../../../evidence/audits/mindray-a-series-alerts-audit.json).
Current Ethernet feed increment: [mindray-a-series-feed-audit.json](../../../evidence/audits/mindray-a-series-feed-audit.json).
Current raw serial feed increment: [mindray-a-series-serial-feed-audit.json](../../../evidence/audits/mindray-a-series-serial-feed-audit.json).
Final selected-profile audit: [mindray-a-series-final-audit.json](../../../evidence/audits/mindray-a-series-final-audit.json).
Bedside Mindray/PDS/CMS interfaces remain separately documented in
[MINDRAY.md](../../../docs/clinical/MINDRAY.md); this selected anesthesia export does not close those gaps.
