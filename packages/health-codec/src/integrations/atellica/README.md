# Siemens Atellica Rev12 ASTM laboratory reports

<!-- generated overview -->

[Driver directory](../README.md#clinical-and-laboratory) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/clinical/ATELLICA.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Read analyzer reports from an Atellica feed.** Pass incoming bytes from the supported ASTM report interface to the reader.

<details>
<summary>Supported formats and testing limits</summary>

Rev12 ASTM reports over host byte port/TCP

Selected native records and synthetic worker/HTTP checked. Physical analyzer/site acceptance pending.

</details>

## Quick start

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

### Events · App-supplied data · `atellicaDevice`

#### Setup

[Find the connection settings and examples](../../../docs/clinical/ATELLICA.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `mode`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { atellicaDevice } from 'health-codec/clinical/atellica';

export async function runSensor({ input }) {
  const sensor = atellicaDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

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

**What you should see** · The console shows the reading under `events`. Look for `records`, `profile`, `original`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `records`, `profile`, `original` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.records, data?.profile);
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

[API reference and types for `atellicaDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Vendor-owned native record profile and familiar report handle. [integration.json](integration.json) identifies codec/native routes; [the full guide](../../../docs/clinical/ATELLICA.md) documents all fields, source semantics, minimal setup, raw-frame scope and acceptance gates.

- `fields.json`: original factual position inventory from 11312743 Rev12; one authority for generated field interfaces and runtime mapping.
- `models.ts` / `field-map.ts`: generated 13-kind/73-field expected output types and JSDoc.
- `parser.ts`: native field/context projection and result selection; no numeric/unit/time/patient inference.
- `client.ts`: bounded H/L message reader using the shared ASTM runtime.
- `device.ts`: canonical `atellicaDevice`, `getEvents`, `stream('events')`, `.api.connection()`.

TCP/IP is the audited physical route. Shared ASTM serial support does not establish an Atellica serial interface. Order downloads, query execution, assay changes, full vendor HL7/IHE-LAW and physical/site/clinical acceptance remain separate.

<!-- generated driver guide -->

## Atellica laboratory reports

Independent **receive-only ASTM** projection from Siemens **Atellica Solution LIS Interface Guide, 11312743 Rev.12, 2024-11**. [Manufacturer document](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1086358). Public import: `health-codec/clinical/atellica`. [Field inventory](fields.json) · [Coverage/source evidence](../../../evidence/coverage/atellica-coverage.json) · [Shared ASTM transport and records](../../../docs/clinical/ASTM.md).

This supplies 13 native record kinds and 73 named field mappings with editor hints, complete original records/bytes and a single `getEvents()`/`stream('events')` cursor. Source-specific result values and timestamps remain native text. It does not implement order downloads, queries, assay controls, calibration commands or the guide's separate HL7/IHE-LAW vendor profile. Existing generic HL7 support remains a separate boundary. Physical Atellica Solution/CI, configured LIS and site/clinical acceptance remain pending.

The profile expects **analyzer-to-LIS** data. Select the analyzer's outgoing direction when supplying a mirror/capture; a duplex log or LIS-to-analyzer order stream is not interchangeable. In particular, the outgoing O12 C code denotes calibration, while incoming host orders can use C for cancellation. Source direction/device identity is host-selected, not inferred from the byte stream.

## Few-line common workflow

```js
import { createHealthApi } from 'health-codec/api';
import {
  atellicaDevice,
  atellicaResults,
} from 'health-codec/clinical/atellica';
import { openTcpPort } from 'health-codec-node/ports';

const lab = createHealthApi({
  lab: atellicaDevice({
    source: {
      targetUserId: 'authorized-lab-operator',
      connectionId: 'lis-feed',
      deviceId: 'configured-analyzer',
      transport: 'tcp',
    },
    openPort: (signal) =>
      openTcpPort({
        host: '127.0.0.1',
        port: 5000,
        signal,
        readTimeoutMs: null,
      }),
    mode: 'receiver',
    acceptFrame: async (frame, context) => {
      await journal.append({
        source: context.source,
        bytes: frame.raw,
        receivedTimeMs: context.receivedTimeMs,
      });
      return true;
    },
  }),
}).device('lab');

await lab.start({});

try {
  const report = await lab.getEvents();
  if (report.status === 'ok') {
    for (const result of atellicaResults(report.data.events)) {
      console.log(
        result.sampleKind,
        result.test.manufacturerCode,
        result.native.value.raw,
        result.native.units.raw,
        result.native.status.repetitions,
      );
    }
    console.log(report.raw.rawMessage.raw); // Exact H...L application bytes.
    console.log(report.raw.frames); // Original full source frames/checksums.
  }
} finally {
  await lab.disconnect();
}
```

`journal` is a caller-supplied, appropriately durable frame sink; no storage/database/backend is bundled. For a synthetic in-memory demo, `acceptFrame: () => true` explicitly acknowledges memory receipt only. [The shared guide](../../../docs/clinical/ASTM.md#owned-source-passive-or-receiver) explains ACK timing, retries, bounds and operational ownership. Host setup pins the source, endpoint, protocol mode and acceptance policy; common `start({})` cannot retarget them. Source `targetUserId` identifies the authorized feed owner/operator, not a patient automatically derived from an incoming record.

Each call returns the next complete H…L application message once. It may contain multiple patients, orders, result aspects, QC/calibration data, comments or diagnostics. Read it once, then select every relevant result with `atellicaResults`. There is no separate per-assay polling, silent status filtering, global SetID merge, replay cache or automatic `getGlucose()` mapping. All source instruments/units/status/subject context must be mapped explicitly by the host.

For continuous active receiving, advance `lab.stream('events')` promptly in a worker. Protocol work is demand-driven; an idle consumer can cause the analyzer's own retry/timeout/standby behavior. There is no automatic background ACK service or sender/order engine.

Without the common coordinator:

```js
import { connectAtellica } from 'health-codec/clinical/atellica';

const feed = await connectAtellica(options);

try {
  const batch = await feed.read(); /* batch.message, rawMessage, frames */
} finally {
  await feed.close();
}
```

## Browser, mirror and worker use

The parser is browser-compatible and dependency-free:

```js
import {
  parseAtellicaMessage,
  atellicaResults,
} from 'health-codec/clinical/atellica';

const message = parseAtellicaMessage(applicationBytes);
const results = atellicaResults(message);
```

`applicationBytes` must be complete H…L records, not a raw wire log containing control bytes. Raw logs use the shared ASTM decoder/state machine before application parsing. A browser does not gain arbitrary native TCP access through this parser. A host byte bridge or the optional Node worker/server owns that transport.

For an existing middleware mirror, select `mode: 'passive-tap'` and omit `acceptFrame`. It never writes and expects the incoming sender's ENQ/frame/EOT stream. Another host must own the actual analyzer handshake. [Runnable passive registration](../../../../health-codec-node/examples/atellica-devices.mjs) reads only trusted `HEALTH_CODEC_LAB_HOST`, `HEALTH_CODEC_LAB_PORT` and `HEALTH_CODEC_LAB_OWNER` environment settings. Start it with `startHealthDemoWorker({moduleUrl, ownerId, deviceIds:['lab'], allowedOrigins:[], sockets:false})`; the browser uses the existing `connectHealthServer(url,{token})`. See [SERVER.md](../../../docs/api/SERVER.md) for authentication, TLS mounting, explicit origins, session teardown and HTTP/socket budgets.

This route uses Node built-ins only. No Siemens/vendor SDK, Python, FFI, database, serial package or WebSocket dependency is installed implicitly. The source guide describes TCP/IP; generic ASTM/Web Serial capability does not establish a physical serial route on Atellica. Native diagnostics are under `lab.api.connection().stats()` and the full session is available through `lab.api.connection()`. `.api` is the only native-tools property.

## Typed native records

Every record has a discriminating `kind`, concrete `native` fields, its original `record` and a message-local `parentRecordIndex`. Each named field is an `AstmField` with exact `raw`, `state` and escaped `repetitions`/components. Null/empty/delete/absent states and every unknown extra field remain available. The [original factual mapping](fields.json) is the authority; `scripts/generate-atellica-types.mjs` generates interfaces and the runtime position map from it. Native protocol field numbering is one-based.

| Kind                       | Native positions retained with named hints                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `header`                   | H2 delimiters; H5/H10 sender/receiver; H12 processing; H13 native version; H14 message date                                                                                          |
| `patient`                  | P2 sequence; P3/P4 identifiers; P6 name; P8 birth date; P9 sex; P14 physician; P15 species; P25 status; P26 location                                                                 |
| `order`                    | O2 sequence; O3 sample/rack/position; O5 repeated tests/dilutions/replicates; O6 priority; O7/O8 dates; O12 action; O15 received date; O16 specimen; O25 instrument; O26 report type |
| `result`                   | R2 sequence; R3 test/aspect/SetID; R4 exact value; R5 units; R6 reference range; R7 flags; R9 status; R11 operators; R13 completed date; R14 system/module                           |
| `comment`                  | C2 sequence; C3 source; C4 code/text including QCINFO/CALINFO/flags; C5 type                                                                                                         |
| `query`                    | Q2 sequence; Q3/Q4 criteria; Q5 tests; Q6 time-limit nature; Q7/Q8 date criteria; Q13 request status                                                                                 |
| `manufacturer-order`       | M2 sequence; M3 SHD/CEN:NG/V1/O; M4 QC control name; M5 QC control lot                                                                                                               |
| `manufacturer-calibration` | Same M3 signature under a calibration order; M4 calibration lot; M5 calibrator; M6 reagent lot; M7 reagent pack; M8 expiry                                                           |
| `manufacturer-assay`       | SHD/CEN:NG/V1/S; M4 test; M5 specimen; M6 observed ENABLE/DISABLE; M7 instrument                                                                                                     |
| `manufacturer-diagnostic`  | SHD/CEN:NG/V1/T; M4 native escaped diagnostic bytes                                                                                                                                  |
| `manufacturer-unknown`     | Sequence/identifier plus every original field; no guessed vendor extension meaning                                                                                                   |
| `termination`              | L2 sequence; L3 native completion/error/query status                                                                                                                                 |
| `unknown`                  | Original record/type/fields/bytes, including null records                                                                                                                            |

Manufacturer O records are ambiguous without order context: Q in outgoing O12 selects QC, C selects calibration. Both or neither leave the manufacturer record unclassified rather than relabeling reagent lots as QC names. Unknown vendor signatures remain opaque. Recognized assay/diagnostic records reset patient/order context. An unknown non-null record is a scope barrier; a later result cannot be silently attached to the preceding specimen. Result records without a known patient/order context fail, while native unknown records remain inspectable when no unsafe result follows.

This reader validates byte framing, H/L completeness and structural result-parent scope. It retains native record sequence strings, field lengths and vocabulary without claiming a full application-conformance validator. Unknown general manufacturer records preserve the existing ASTM scope; an unknown record type outside the known families creates the scope barrier described above.

`atellicaResults(message)` returns **every** result with record indices for its structural patient/order, `sampleKind`, all native result fields, direct comment indices and unmodified test components. A repeated R3 test field is refused by this single-test convenience projection instead of silently selecting only its first item; the native message still retains it. The helper does not filter preliminary/corrected/previously-transmitted results or strip QC/calibration results. These are native record references, not authenticated patient associations.

## Native semantics

R4 can contain numeric text, `<`/`>` comparators, qualitative text, interpretation or large integer values. Values such as `<0.050`, `Negative`, `Valid` and `9007199254740993` remain strings. R3 includes source dilution, replicate, aspect and SetID; an identical SetID in another message/instrument is not merged. Source statuses such as F/P/Q/C/R/V and range flags remain independent repeated values. Reference ranges/comments are not diagnostic decisions. No unit conversion, automatic result acceptance or computed clinical interpretation is provided.

R13/H14 and order/calibration dates retain source text with **no timezone inference**. Source date-of-birth descriptions contain inconsistent example lengths; the reader preserves those bytes rather than silently padding or rejecting by an invented rule. Host receipt time is separately named `receivedTimeMs`, taken from the frame completing L's CR, and is not a specimen acquisition clock or a UTC conversion of R13. No automatic FHIR resource, patient identity or clinical event timestamp is fabricated.

The source's older diagrams, newer frame-size sections and diagnostic examples have inconsistencies. The codec checks actual wire bytes and declared limits, retains unknown/reserved data, and does not copy malformed printed examples as valid vectors. Native version fields are external device metadata, not an internal alternate health-codec format. Applications still use the one authoritative `data`/`raw` payload and existing `health-codec/rpc/wire` transport/persistence.

## Bounds, raw access and acceptance

Shared frame/record/message/transport limits are documented in [ASTM.md](../../../docs/clinical/ASTM.md#demand-workers-and-limits). Atellica adds one complete-message deadline (default 15s, maximum 5min) that intermediate frames cannot reset, at most 4096 retained frame references (maximum 65536) and an 8MiB full-native-frame byte budget (maximum 32MiB). Coalesced following messages remain as a bounded accepted-frame suffix until the next pull. No following application message is prefetched into a result queue. Hot buffered streams periodically yield while active.

`rawMessage.raw` is the exact H…L application message. `frames` contains complete checked native frames that contributed to it; **a shared frame may also contain neighboring messages or subjects**. These raw frames are for an authorized whole-feed consumer, not a patient-filtered export. Structural patient/order indices do not create row-level authorization. Use explicitly authorized upstream middleware/filtering when the application must expose narrower data.

On close, `partialBytes` counts pending transport/decoder bytes and `applicationPartialBytes` separately counts incomplete application bytes plus any accepted-frame suffix. They are distinct scopes. Incomplete buffers are released, emitted reports stay intact, forced/unsettled cleanup is reported, and no stop/control command is sent. Ending an iterator releases the common reader; disconnect closes the owned feed. A frame-level ACK may precede discovery of a malformed application message or a failed downstream save; durability, recovery and clinical acceptance remain host responsibilities.

Synthetic acceptance covers multi-patient/QC/calibration data, native comparisons/large integers/statuses, every frame and application split boundary, cross-session assembly, exact duplicate suppression, unknown scope barriers, forced/aborted ownership, typed common getters and actual stop-and-wait TCP→module-worker→authenticated HTTP. The public Python ASTM implementation cross-checks checksum/ordinary framing only. Strict consumers verify all source-specific record fields and that receiver mode requires a policy. These tests do not establish physical hardware/firmware, vendor approval, site conformance, clinical deployment or complete HL7 profile support.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · App-supplied data · Core · atellicaDevice

`health-codec/clinical/atellica` · [Type declarations](../../../dist/clinical/atellica.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `atellicaDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof atellicaDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof atellicaDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~
