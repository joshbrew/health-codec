# Sysmex CS-2500 US3.01/OUS3.02 typed ASTM reports

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/SYSMEX-CS2500.md) · [API reference and types](#api-reference-and-types)

**Import CS-2500 analyzer reports.** Select the regional report version and the serial or network interface configured by the lab.

**External resources** · [Analyzer manual](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1178774)

<details>
<summary>Supported formats and testing limits</summary>

Selected US3.01/OUS3.02 reports via serial/TCP

Native fields/regions, ACK/cursor and worker/HTTP source checks. Actual cable, release and site acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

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

### Events · App-supplied data · `sysmexCs2500Device`

#### Setup

[Find the connection settings and examples](../../../docs/clinical/SYSMEX-CS2500.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `mode`. |
| `setup` | The value passed to the connection function when the driver starts. `SysmexCs2500Setup`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { sysmexCs2500Device } from 'health-codec/clinical/sysmex-cs2500';

export async function runSensor({ input, setup }) {
  const sensor = sysmexCs2500Device(input);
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

[API reference and types for `sysmexCs2500Device`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

<img src="../../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

Owned [route manifest](integration.json) · [US/default and transport guide](../../../docs/clinical/SYSMEX-CS2500.md) · [OUS3.02 guide](../../../docs/clinical/SYSMEX-CS2500-OUS.md).

Selected **US3.01 and explicit OUS3.02 / E1394-97** receive-only software profiles are complete3/3. One `sysmexCs2500Device` supplies setup,`getEvents()`,stream and disconnect;`.api.connection().api.port()` retains the exact native port. Serial and accepted plain TCP reuse the canonical ASTM engine with caller-selected source/ACK policy. No backend is required by the core import.

`fields.json` owns125base field mappings. `profiles/ous302.json` pins the OUS source and platelet reference facts. `profiles.ts` owns explicit profile validation;`models.ts`,`field-map.ts`,`ous-reference.ts` are generated by `scripts/generate-sysmex-cs2500-types.mjs`. `parser.ts` owns direction/scope;`results.ts` and `platelets.ts` supply flat native result views without I/O. `client.ts` and `device.ts` bind the shared ASTM report lifecycle and common pull API. Optional Node `ports` owns TCP adoption/acceptance;the IPU is the client.

141focused core/Node checks,strict hints,browser worker,offline installs and a4,097-report OUS window verify the selected software boundary. Native masks,padding,units,unknowns and measurement/calculation/image clocks remain unedited;no result merging,attachment fetch or curve decoding. Physical acceptance is deferred. CN9.03 is next;95-byte and other revisions remain separate.

<!-- generated driver guide -->

## Sysmex CS-2500 laboratory reports

<img src="../../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

**Selected software baseline: 3/3 complete — source/typed codec, owned native/common feed and final resource audit.** Import `health-codec/clinical/sysmex-cs2500`. [Owned folder](README.md) · [factual field inventory](fields.json) · [final audit](../../../evidence/audits/sysmex-cs2500-final-audit.json) · [historical feed audit](../../../evidence/audits/sysmex-cs2500-feed-audit.json) · [historical codec audit](../../../evidence/audits/sysmex-cs2500-audit.json) · [shared ASTM tools](../../../docs/clinical/ASTM.md).

The source is Sysmex's **CS-2500 ASTM Host Interface Specifications for US, Revision3.01, revised March 14, 2020**, retrieved from the [current manufacturer library document](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1178774). The library entry was updated July 7, 2026; that metadata date is not the protocol revision. The 62-page PDF SHA256 is `e6f4e61eceadec1bbe7c1f98217e19df7be6f411dbc92e8f1a3146e871dd9fa6`. Manufacturer PDF, prose and software are not bundled. Only original factual mappings and independent code are shipped.

[Explicit OUS3.02 profile](../../../docs/clinical/SYSMEX-CS2500-OUS.md) is also implemented through the same factory and transport engine. US3.01 remains the default; the header cannot select the region. Its separate source/platelet/type/resource receipt is [here](../../../evidence/audits/sysmex-cs2500-ous-audit.json).

## Decode a report

```js
import {
  parseSysmexCs2500Message,
  sysmexCs2500Results,
  sysmexCs2500Calibrations,
  sysmexCs2500ReagentLots,
} from 'health-codec/clinical/sysmex-cs2500';

const report = parseSysmexCs2500Message(applicationBytes);
for (const result of sysmexCs2500Results(report)) {
  console.log(result.test.code, result.test.parameter);
  console.log(result.native.value.raw, result.native.units.raw);
  console.log(result.native.status.raw, result.native.completedTime.raw);
}
console.log(sysmexCs2500Calibrations(report));
console.log(sysmexCs2500ReagentLots(report));
console.log(report.original.raw); // Complete,checked H...L bytes.
```

`applicationBytes` must contain exactly one complete analyzer-to-host H...L message with **CR after every record**, not ENQ/STX/checksum/EOT bytes or a duplex log. H/L must be uppercase; outside blank CR padding is rejected rather than silently removed. Internal unknown/null records remain native. Source direction and IPU text/record settings are host-selected. The header guard checks `CS-2500` and `E1394-97`; it does not authenticate a physical device, detect firmware, prove US configuration or authorize access. Incoming host orders are rejected by the outgoing O3/O5 boundary. No device or connection opens during import or parsing.

## Common/native feed

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import {
  sysmexCs2500Device,
  sysmexCs2500Results,
} from 'health-codec/clinical/sysmex-cs2500';

const lab = createHealthApi({
  lab: sysmexCs2500Device({
    source: {
      targetUserId: owner,
      connectionId: 'lis-feed',
      deviceId: 'configured-cs2500',
      transport: 'serial',
    },
    mode: 'passive-tap', // An already-authorized sender-side mirror;another receiver owns ACKs.
    openPort: (signal) => openSelectedPort(signal),
  }),
}).device('lab');
await lab.start({});

try {
  await consumeHealthStream(lab.stream('events'), async (reading) => {
    if (reading.status !== 'ok') return false;
    await saveReport(reading.raw); // Caller-supplied business/storage callback;awaited,not bundled.
    for (const result of sysmexCs2500Results(reading.data.events)) {
      console.log(
        result.test.code,
        result.native.value.raw,
        result.native.units.raw,
      );
    }
  });
} finally {
  await lab.disconnect();
}
```

`openSelectedPort` is a host-supplied authorized `AstmPort`, not a chooser or URL supplied by a remote client. `getEvents()` and `stream('events')` share one complete H...L cursor. Each successful payload has `data.events` as the typed message and `raw` as `SysmexCs2500Batch`:the same message, exact `rawMessage`, all contributing checked native frames, source attribution, host receipt time, index and diagnostics. There is no per-assay polling or second cursor. Callback completion requests the next report; returning false stops the consumer and leaves native ownership until `disconnect()`.

`await lab.start({signal})` accepts the optional typed `SysmexCs2500Setup` cancellation signal. The configured factory signal and common operation lifetime also remain active. No other setup fields may replace the pinned source, endpoint, mode or receiver policy. `.start({})` is unchanged. A pre-aborted startup request opens no source; an interrupted startup retains cleanup evidence when available.

`lab.api.connection()` retains concrete `read()/stats()/close()` hints. Its `.api.port()` is the **exact concrete port returned by the host**, including native methods/metadata on its subtype. Do not read it concurrently with the common stream. `lab.api.lastCloseResult` retains the original `SysmexCs2500CloseReport`. Without a coordinator, use `connectSysmexCs2500(options)`, `await feed.read()`, then `await feed.close()`.

For a selected Web Serial port, `openPort:signal=>openSerialBytePort(selected,{baudRate:9600,dataBits:8,stopBits:1,parity:'none',flowControl:'none',signal})` uses `health-codec/local/serial-port`. The host obtains permission/selects the physical port and matches actual UART/IPU/cable settings. This adapter is browser-worker compatible and does not open a chooser implicitly. A passive tap never writes. For a direct receiver, choose `mode:'receiver'` and supply the required **awaited** `acceptFrame(frame,context)` policy before ACK; `onProtocol(event,context)` optionally observes copied native controls, frames, duplicates and rejected bytes. These are the shared ASTM policies, not a second receiver implementation.

## Native TCP: IPU connects to the host

The optional `health-codec-node/ports` module supplies `adoptTcpPort(socket,options)` for an already-connected paused binary **plain TCP** socket and `acceptTcpPort(listener,{peerAddress,signal,...limits})` for one connection on a caller-owned, already-listening `node:net.Server`. The IP literal filter matches exact `socket.remoteAddress`, including any IPv4-mapped IPv6 spelling. It is routing evidence, not device authentication. No DNS, scan, TLS claim, reconnection or patient mapping is added.

```js
import { createServer } from 'node:net';
import { once } from 'node:events';
import { acceptTcpPort } from 'health-codec-node/ports';

const listener = createServer({ pauseOnConnect: true });
listener.listen(5000, hostBindIp);
await once(listener, 'listening');
const lab = createHealthApi({
  lab: sysmexCs2500Device({
    source: {
      targetUserId: owner,
      connectionId: 'lis-feed',
      deviceId: 'configured-cs2500',
      transport: 'tcp',
    },
    mode: 'receiver',
    openPort: (signal) =>
      acceptTcpPort(listener, {
        peerAddress: configuredIpuIp,
        signal,
        readTimeoutMs: null,
      }),
    acceptFrame: async (frame, context) => {
      await journal.append(frame.raw, {
        source: context.source,
        signal: context.signal,
      });
      return true;
    },
  }),
}).device('lab');

try {
  await lab.start({}); // Waits for the selected IPU client;configure its host address/port first.
  listener.close(); // Stops new connections;does not close the adopted active socket.
  const report = await lab.getEvents();
} finally {
  if (listener.listening) listener.close();
  await lab.disconnect();
}
```

The listener belongs to the host and is never closed implicitly by `acceptTcpPort`. One waiter is allowed per listener; competing connection consumers, flowing/text sockets and second socket adoption reject before ownership transfer. Rejected peer sockets are closed; acceptance stops after 4rejections by default (max 256). Acceptance has a bounded `timeoutMs`; cancellation removes the waiter and remains the accepted port's lifetime signal. Own any later listener connections or close it as above.

The port keeps paused native buffering (default 1 MiB, max 64 MiB), bounded packet reads (default 64 KiB, max 16 MiB), read/write deadlines and immutable close receipts. Adoption additionally requires native readable high-water mark plus 64 KiB to fit the configured buffer. `readTimeoutMs:null` leaves idle raw reads untimed; the ASTM whole-report deadline still applies while a report is demanded. TCP write completion means local socket I/O, not peer receipt. Native EOF drains buffered bytes, then reports closure; it does not invent an empty laboratory sample. The exact socket is available at `lab.api.connection().api.port().api.socket()`; an explicitly adopted Socket subtype retains its concrete hints.

[Runnable trusted worker registration](../../../../health-codec-node/examples/sysmex-cs2500-devices.mjs) reads only `HEALTH_CODEC_LAB_BIND`, `HEALTH_CODEC_LAB_PORT`, `HEALTH_CODEC_LAB_PEER`. Start it with `startHealthDemoWorker({moduleUrl,ownerId,deviceIds:['lab'],allowedOrigins:[],sockets:false})`; the existing `connectHealthServer(url,{token})` client then starts `lab` and calls the same `getEvents()`. The example explicitly ACKs **memory receipt only**; replace its `acceptFrame` with your host journal/capacity policy. Authentication grants own source attribution; remote setup cannot retarget the listener, peer, owner, ACK policy or source profile. The listener/receiver/HTTP work runs in the existing workers. See [SERVER.md](../../../docs/api/SERVER.md) for grants and request/cleanup budgets.

No background ACK service is installed. Advance reads/stream promptly enough for the IPU's own timing, including consumer callback pauses. Frame ACK precedes application projection and confirms the host policy at that layer; it does not confirm a clinical result or attachment acquisition.

The parser returns a discriminated **10-kind record tree with 125 named field mappings** (115 distinct table positions plus the shared C layout exposed for 3comment kinds). Each `record.native` field is an `AstmField`:exact `raw` string, `state` (`absent`, `empty`, `delete`, `value`) and structural `repetitions`/components. Original record bytes, unknown extra fields and unrecognized records remain at `record.record`; complete message data remains at `report.original`. The `profile` literal is `sysmex-cs2500-us-3.01-e1394-97`.

| Native records | Typed content and boundary |
| --- | --- |
| H | Seven sender components and ASTM version. Serial/PS labels are source data, not authenticated identity. |
| P | Record sequence and source name; all outgoing-unused fields remain accessible. No patient/account binding. |
| Q | Padded rack/tube/sample ID, entry attribute, repeated configured test IDs, native request date and optional first/re-analysis inquiry. Observed only. |
| O | Native instrument specimen components, priority and N sample/Q quality-control action. Download specimen/test layouts are rejected. |
| R | Test components, value, units, flags/diagnostics, optional partial/all-sample status and native completion date. Includes image/CSV references and sample-information flags. |
| CAL C | Calibration comment linked structurally to the preceding result. Calibration ID kept as text; unused date/lot and extensions retained. |
| LOT C | Reagent-lot comment linked to the order:the first repetition is `LOT^group^name^lot`; subsequent repetitions are `name^lot`. All pairs remain. |
| Unknown C/record | Raw source preserved as a scope barrier. Following R cannot inherit a preceding patient/order across an unrecognized record. |
| L | Native message termination; not a native acquisition-stop receipt or semantic/clinical acceptance. |

`sysmexCs2500Results()` selects **every R**, including QC, partial reports, masks, unknown/reserved codes, HIL/volume flags and attachment references. It never picks a final result, merges groups/reports, filters failures or maps a configured assay to a generic glucose/INR getter. R3's components4–11 are exposed as `code`, `parameter`, `dilutionRatio`, `analysisResultType`, `extendedRequest`, `extendedResult`, `reflexRequest`, `replication`, with all additional components retained. Repeated R3 identifiers reject selection rather than silently selecting one; the typed native message remains readable.

R3 result types1–A and R9 S/F have separate meanings. S/F reports depend on the IPU's assay-group settings; S completion time may be blank. Numeric-looking text can still have quality errors. Value masks `*`, `/`, `+`, `-`, `X`, padding, large integers, configured units and unzoned civil times are preserved. Empty ratio/INR units do not imply a normalized unit. Selection makes no clinical validity claim.

`sysmexCs2500Calibrations()` returns all CAL metadata and its result index. `sysmexCs2500ReagentLots()` returns all LOT metadata and its order index. LOT describes an assay group; it is not assigned solely to the immediately preceding assay. Optional comments depend on IPU settings. Consecutive CAL→LOT comments are supported by the later AppendixE and p53 example even though the older general Table4 says consecutive comments are disallowed.

PNG/CSV reference values keep their escaped source strings. The library does not resolve a file share, open paths, fetch images, parse CSV contents or infer a waveform from a path. In particular, attachment references are not raw coagulation curves. Callers must explicitly authorize and implement any separate file acquisition.

## Source and setup boundaries

| Route/version | Current state |
| --- | --- |
| CS-2500 US3.01, E1394-97, CR-terminated, ISO8859-1 | Selected software baseline 3/3 complete:typed codec, owned authorized serial/native TCP feed, common/native cursor, worker HTTP and final resource audit with synthetic sources. |
| CS-2500 OUS3.02 | [Explicit separately audited OUS3.02 profile](../../../docs/clinical/SYSMEX-CS2500-OUS.md) implemented3/3 through the shared engine. |
| CN-3000/6000/3500/6500 Rev9.03 | [Separate CN codec step 1/3](../../../docs/clinical/SYSMEX-CN.md) implemented; its own130 field inventory and native result/comment views. Live feed/reference/final audit next. |
| CS-2500 E1394-95/version 1 or no record CR | Not implemented. Do not reuse this application decoder without the selected record contract. |
| Shift-JIS, GB2312-80, Windows 1251 IPU text | Outside selected text contract. Byte preservation is not text-encoding compatibility; Shift-JIS can include delimiter-valued bytes. |
| Order/re-analysis downloads, commands, calibration/assay changes | Not implemented. The parser only observes native inquiry/request fields. |

The old indexed CS document IDs372255/372267 and CN805108 returned404. The public library's current search provided replacement IDs1178774, 777341, 1178778; this resolves retrieval rather than an approval gate. The new documents are distinct revisions, not substitutes for old field contracts. PDF title/body date and region take precedence over search snippets.

The source pp7–14, 54 distinguishes RS-232C from native Ethernet and E1381-02 from 95. In TCP mode the **IPU is the client and host/LIS is the server**; calling a TCP dialer toward the analyzer is not the documented native topology. The IPU sends ENQ/frame/EOT. An actual receiver must satisfy the explicit host acceptance policy before ACK and keep receiving within source timing. Serial setup is explicit (source lists9600/8N1 among options); cable/pins/IPU settings remain operator/site responsibilities. Importing generic ASTM or serial tools does not establish CS hardware compatibility.

## Limits and validation

`parseSysmexCs2500Message(bytes,limits)` uses canonical `AstmApplicationLimits`:record bytes default 65536, max 1 MiB; message bytes default 4 MiB, max 16 MiB; records default 8192, max 65536; fields default 256, max 4096. Message cap must be at least the record cap. A successful call is structural projection, not a full normative/vendor conformance certificate. No recording history cache, backend, network access, SDK dependency or auto-install is added.

Focused checks cover source direction, hierarchy/unknown barriers, all result types, masks, partial reports, exact ISO octets, comments/lots/padding/raw identity, queries and truncation/budgets. Strict public consumers check concrete field and selector hints. A real browser module worker and isolated parser bundle check the browser/optional-backend boundary. Physical analyzer, firmware, site acceptance and sustained live-link behavior remain unverified.

Feed options preserve shared ASTM message/native budgets, with default/max frame-text63993 bytes for the selected64,000-byte wire envelope. Source strings are own-data fields capped at 256characters; only `serial`/`tcp` source transport labels are accepted. Accessors, symbol/unknown controls and setup retargeting reject. Host configuration is snapshotted; both configured and common lifecycle signals remain active. Whole setup/report deadline defaults 15s, max 300s; cleanup defaults 2s, max 30s. Abort/fault closes the native source. `forced:true` is unconfirmed cleanup and retains the canonical lease; late completion never changes the delivered receipt. Startup errors retain their own `closeResult` when an acquired resource can be accounted for, and the common `.api.lastCloseResult` preserves it even if setup never returned a connection. Absence is unknown cleanup, not confirmation. `nativeAcquisitionStopped:false` always remains explicit; disconnect closes the host transport without an acquisition-stop command.

## Final audit and model boundary

The selected software baseline is complete. **127 focused checks** (104 core, 23 Node), strict public/native hints, an actual browser module worker and fresh offline core-only/core+Node installs pass without optional SDKs. The parser-only browser bundle contains only this profile and canonical ASTM code. An 8,193-report demand run carries 73,737 native frames, including sequence 7→0 wraps and host wire-event indices beyond 65,535. It preserves decreasing host receipt times without reordering, uses 265 host chunk reads, and retains only the active report/chunk state. This is a synthetic resource/ordering proof, not a physical throughput benchmark or a measurement of total JavaScript heap. `wireEventIndex` is a host decoder counter, not a device identifier or a 16-bit protocol sequence.

Closed sessions release framing and record scratch storage. Inspect `feed.stats().transport.wire.capacityBytes` and `feed.stats().application.capacityBytes`; both are 0after close. Previously delivered source reports remain intact. `partialBytes` counts all unretired transport bytes, including a complete unread EOT; it is not a count of lost results. `applicationPartialBytes` describes separately retained incomplete application/suffix data.

Unavailable native `closed` state cannot leave cleanup unsettled or become positive confirmation:the bounded immutable report is forced with `portClosed:false`. A source acquired after its setup deadline is retired and remains quarantined; late cleanup never revises the earlier forced receipt. The runnable listener registration is checked for failed-bind recovery, cancellation and port rebind; an error before an `AstmPort` was returned can still report unknown native cleanup even when the example's listener was released. Native socket close evidence stays forced after late closure.

| Boundary | What this baseline establishes |
| --- | --- |
| Source revision/region | The 62-page US3.01 document/body date, with 125 named mappings and explicit direction. OUS3.02 is separately implemented; CN9.03 is active. |
| Runtime model/firmware | Exact source header labels/version guards and raw software/serial fields; no firmware autodetection, US-region detection or all-model assurance. The operator selects matching IPU settings. |
| Device access | Selected owned host serial or plain accepted TCP port. Real permission, cable/UART/IPU/model/site acceptance remains deferred. |
| Data offered | Native numeric/qualitative/masked results, QC, queries, comments, diagnostics and raw image/CSV references. No file-share acquisition, curve decoder, order execution or clinical validity inference. |
| Resource proof | Bounded demand/native frames, awaited policies/callbacks, source/consumer ownership, cancellation, released scratch storage and conservative cleanup receipts. Arbitrary host native methods remain the host's responsibility. |

Next within priority 9:independently audit **CN-series9.03**. The explicit OUS3.02 selected software profile is complete. Additional analyzer contracts retain their own source/setup requirements. Physical/site/live-account acceptance remains priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · App-supplied data · Core · sysmexCs2500Device

`health-codec/clinical/sysmex-cs2500` · [Type declarations](../../../dist/clinical/sysmex-cs2500.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `sysmexCs2500Device(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `SysmexCs2500Setup`. Catch setup errors here. |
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
type Definition = ReturnType<typeof sysmexCs2500Device>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof sysmexCs2500Device>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof sysmexCs2500Device>;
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

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
