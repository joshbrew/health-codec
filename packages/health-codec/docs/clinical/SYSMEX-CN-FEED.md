# CN9.03 common/native feed and result references

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Common workflow](#common-workflow)
- [Authorized serial or direct receiver](#authorized-serial-or-direct-receiver)
- [TCP and worker HTTP](#tcp-and-worker-http)
- [Result-reference views](#result-reference-views)
- [Source and focused verification](#source-and-focused-verification)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/astm.svg" width="28" height="28" alt="ASTM laboratory protocol">

Selected CN9.03 software **3/3 complete**; the step 2 implementation adds familiar device handles, owned serial/accepted TCP reception and typed result-reference views. [Source/field guide](SYSMEX-CN.md) · [feed audit](../../evidence/audits/sysmex-cn-feed-audit.json) · [reference facts](../../src/integrations/sysmex-cn/references.json) · [shared ASTM lifecycle](ASTM.md). [Final model/resource review](SYSMEX-CN-AUDIT.md) is complete; physical/site acceptance remains priority 1, last.

## Common workflow

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import {
  sysmexCnDevice,
  sysmexCnResultViews,
} from 'health-codec/clinical/sysmex-cn';

const lab = createHealthApi({
  lab: sysmexCnDevice({
    model: 'CN-6500',
    source: {
      targetUserId: owner,
      connectionId: 'cn-feed',
      deviceId: 'configured-cn6500',
      transport: 'serial',
    },
    mode: 'passive-tap', // Authorized sender mirror; another receiver owns ACKs.
    openPort: (signal) => openSelectedPort(signal),
  }),
}).device('lab');

await lab.start({});

try {
  await consumeHealthStream(lab.stream('events'), async (reading) => {
    if (reading.status !== 'ok') return false;
    await saveReport(reading.raw); // Host-supplied storage/business callback.
    for (const view of sysmexCnResultViews(reading.data.events)) {
      console.log(view.kind, view.result.native.value.raw);
    }
  });
} finally {
  await lab.disconnect();
}
```

`owner`, `openSelectedPort` and `saveReport` are supplied by the host. `getEvents()` and `stream('events')` consume the same complete-report cursor. `reading.data.events` is the typed `SysmexCnMessage`; `reading.raw` is `SysmexCnBatch`, with the same message, original checked application bytes, contributing native frames, source attribution, host receipt time/event index and diagnostics. One source frame can retain bytes belonging to neighboring reports; raw frames are not a patient-filtered export.

Callbacks are awaited before requesting another report. Returning false stops the stream consumer; `disconnect()` releases the native connection. There is no background drain, assay poller, reconnect, history cache or second result cursor. `sysmexCnResults()`, `sysmexCnComments()` and `sysmexCnResultViews()` are pure views over the received message, so every native field stays accessible through one acquisition path.

`start({signal})` optionally adds startup cancellation. Configured source/model/port/mode/ACK policy remain snapshotted at factory construction and cannot be replaced by setup. The factory's signal and common operation lifetime also apply. All four selected model literals retain exact hints. Native methods stay on `.api.connection()`, including `.api.port()` with the exact concrete host port subtype; for Node, `.api.port().api.socket()` retains the native socket subtype. Do not read that port concurrently with the common cursor. `.api.lastCloseResult` retains the original cleanup receipt; a forced receipt does not become confirmed after a late closure. No acquisition-stop acknowledgment is inferred.

Without the coordinator, use `connectSysmexCn(options)`, `await connection.read()`, and `await connection.close()`. This uses the same receiver and typed batch. Importing the entry point opens nothing and installs no backend.

## Authorized serial or direct receiver

For an already selected Web Serial port:

```js
import { openSerialBytePort } from 'health-codec/local/serial-port';

// In the factory above:
// openPort: signal => openSerialBytePort(selectedPort, {
//   baudRate: 9600, dataBits: 8, stopBits: 1,
//   parity: 'none', flowControl: 'none', signal,
// })
```

The host obtains permissions and selects the port. Match actual site UART/IPU/cable settings; 9600/8N1 is one documented choice, not automatic discovery. A passive mirror never writes. A direct host receiver uses `mode: 'receiver'` and the required awaited `acceptFrame(frame, context)` callback. Returning true explicitly authorizes ACK after the host's chosen storage/capacity policy; it does not mean durable or clinical acceptance unless that policy establishes it. `allowSession` and `onProtocol` expose the canonical session decision and protocol observation callbacks. Frame duplication/rejection, raw bytes and cancellation stay on the shared ASTM engine.

The selected frame-text ceiling is 63,993 bytes (64,000 including seven framing bytes), from PDF19. The IPU documents one record per final/intermediate frame series; the shared software parser also tolerates coalesced application records without inferring that they are device-conformant output. Whole setup/read time defaults to 15,000 ms (maximum 300,000); cleanup defaults to 2,000 ms (maximum 30,000). These are bounded host-operation budgets, not an assertion of all native timing behavior. Shared frame/message/record/native-byte limits can be narrowed explicitly. No report or transport queue is created per assay.

Native unexpected octets and fields remain available. In particular, the source lists forbidden text octets, including 0xFF; preserving an unexpected byte for inspection does not certify that a packet conforms to the manufacturer's specification. No encoding, unit, numeric or source-clock normalization is performed.

## TCP and worker HTTP

The **IPU is the client; LIS host is the server** (PDF17/157). Use optional `health-codec-node/ports`, with a caller-owned paused plain TCP listener and an explicit peer address:

```js
import { acceptTcpPort } from 'health-codec-node/ports';
// Host creates/listens on `listener` before starting the device.
const options = {
  model: 'CN-6500',
  source: {
    targetUserId: owner,
    connectionId: 'cn-feed',
    deviceId: 'configured-cn6500',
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
};
```

The IP filter is routing evidence, not authentication. No DNS lookup, scanning, TLS claim, patient association or automatic source reconfiguration is added. The caller owns the listener; stopping acceptance does not close an already adopted socket. `adoptTcpPort(socket, options)` can instead adopt a host-authorized paused plain TCP socket.

The existing optional Node server can host this definition in an acquisition worker and expose its standard authenticated HTTP/socket request handles. The shipped [trusted registration example](../../../health-codec-node/examples/sysmex-cn-devices.mjs) reads `HEALTH_CODEC_LAB_MODEL`, `HEALTH_CODEC_LAB_BIND`, `HEALTH_CODEC_LAB_PORT`, `HEALTH_CODEC_LAB_PEER`; registers `lab`; and opens its listener only when started. Pass that module as `moduleUrl` to `startHealthDemoWorker()` from `health-codec-node/server`, with host-chosen owner/device IDs. Its demo `acceptFrame` explicitly accepts memory receipt; replace it with your awaited journal/capacity callback. Remote setup cannot supply peers, paths, models, source ownership or policies. [General server setup](../api/SERVER.md) describes the common client/session integration.

This requires only core plus the optional Node package and built-in network/worker support. Vendor SDKs, BrainFlow, LSL and other device backends are not imported or downloaded. A browser/serial application can use core alone.

## Result-reference views

`sysmexCnResultViews(message)` returns flat discriminated views, each holding the original `result` and its native fields. Reference objects/arrays are frozen. It neither merges repeated identifiers nor chooses clinical finality. Unknown/unmatched results remain in `sysmexCnResults()`; future `~` labels get `unknown-evaluation` views. Native values/units/clocks always take precedence over advisory table metadata.

| Kind | Coverage and selection |
| --- | --- |
| `default-assay` | 146 default code/name pairs:134 coagulation and 12 immuno. **Both** code and name must match. Immuno references require CN-3500/CN-6500; concrete model types exclude these for CN-3000/CN-6000. |
| `platelet-evaluation` | Twenty exact `~` labels, with literal unit/format/scope metadata. APAL/CPAL codes may be present or absent. |
| `mda-reference` | `Testr`, `SCr`, `SR`. Native masks, validation/completion times remain unchanged. SR's US-destination omission is documented, not inferred or enforced from a header. |
| `image-reference` | Normal, Average, MDA, Mixing, Delayed Mixing, Platelet, Superimpose. Exact escaped R4 string; no fetch or curve samples. |
| `mixing-reference` | `ICA(Rosner Index)`, `ICA D`, `ICA D / ICA`, `ICA D - ICA`, retaining native validation times. |
| `mixing-point` | R9 `I`/`D` marks immediate/delayed points. Native mixing ratio stays in R3 dilution text; manual points may omit times. No graph reconstruction. |

The view names describe source labels; they are not a global assay registry or assurance of installed device capabilities. Host IDs, display names and output settings can change. A name/code mismatch stays in the ordinary results. Default units marked configurable by the source remain advisory; the native unit is never overwritten. Source PT ratio043, DFbg045, XII221/222 and alphanumeric immuno codes illustrate why the CS-2500 table is not reused.

| Platelet evaluation | Reference unit | Reference format |
| --- | --- | --- |
| `~Abs PPP`, `~Abs PRP_s`, `~Abs PRP_e`, `~Abs PRP_min` | mOD | ` #####` |
| `~Max`, `~Fin`, `~Deaggr`, `~1min`, `~3min`, `~5min`, `~10min` | % | `####.#` |
| `~Max Time`, `~Lag Phase` | sec | `####.#` |
| `~AUC` | %*sec | `######` |
| `~AUC/sec` | % | `####.#` |
| `~VMax` | %/sec | ` #####` |
| `~VMax Time` | sec | `  ####` |
| `~VMax Angle` | deg | `###.##` |
| `~APAL`, `~CPAL` | none | `  ##.#` |

These six-character formats preserve spaces and decimal position when masked. `~APAL`/`~CPAL` carry calculation scope; other evaluation values carry measurement scope. Actual clocks remain unzoned native strings. Graph-MDA final output can use validation time, and Superimpose/image filenames can encode creation time; the view does not derive a clock from a filename. Image and delayed cross-mixing CSV references remain unedited strings. No file/share access, PNG decoder, CSV parser, derived aggregation or clinical interpretation is implied.

## Source and focused verification

The source pin is the [CN9.03 manual](SYSMEX-CN.md#source-and-checks), SHA256 `57675720a29025d367a4296998fd8c429bd4974e63d5c1960fe52279b74f904f`. Evaluation tables are PDF58–62; MDA56–58; image/mixing65–74; default result tables153–154/156. Ninety native-text assay rows and all twenty evaluation units are independently compared against PDF coordinates; 56 scanned table rows were transcribed and visually reviewed. The factual JSON and generated literal types are shipped; the manufacturer PDF/vendor runtime is not.

Focused validation covers14 new core tests, 2 new Node tests, the previous133 core and 24 Node checks, strict core/native socket types, authorized Web Serial simulation, actual stop-and-wait TCP/IPU→worker→authenticated HTTP, an actual browser module worker, and fresh offline core-only/core+Node installs. The parser-only browser bundle drops reference catalogs, live transports, other profiles and backends. The [final resource/long-window/model audit](SYSMEX-CN-AUDIT.md) is complete. Physical matching firmware, radio/serial/network/site and clinical acceptance remain deferred.
