# Neuroelectrics NIC live TCP

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal common workflow](#minimal-common-workflow)
- [Exact native and common output](#exact-native-and-common-output)
- [Marker write contract](#marker-write-contract)
- [Ownership, limits and threading](#ownership-limits-and-threading)
- [Server and browser use](#server-and-browser-use)
- [Evidence and next steps](#evidence-and-next-steps)

</details>
<!-- end guide navigation -->

The selected direct Neuroelectrics baseline is **3/3 steps complete**; see the
[final scope audit](NEUROELECTRICS-AUDIT.md) for control/SDK and variant exclusions.
This route implements independent live NIC TCP EEG/optional markers and explicit
marker writes. [EASY/INFO](NEUROELECTRICS.md), [LSL](NEUROELECTRICS-LSL.md) and
[NEDF](NEUROELECTRICS-NEDF.md) remain separate routes. A working TCP socket does
not establish physical device or current NIC-version acceptance.

## Minimal common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { neuroelectricsTcpDevice } from 'health-codec-node/neuroelectrics/tcp';
import { neuroelectricsTcpEvents } from 'health-codec/local/neuroelectrics/tcp';

const board = createHealthApi({
  board: neuroelectricsTcpDevice(
    {
      eeg: actualOrderedElectrodeLabels.map((label) => ({ label })),
      markers: true, // Must match the trailing marker-word setting in NIC.
      sampleRateHz: 500, // Explicit host-declared nominal rate.
    },
    {
      host: '127.0.0.1',
      port: 1234,
      source: hostSourceIdentity,
      markerWrites: true, // Omit for a read-only handle.
    },
  ),
}).device('board');

await board.start({});

try {
  const result = await board.getEeg();
  if (result.status === 'ok') {
    consume(result.data.eeg, result.raw);
    consumeEvents(neuroelectricsTcpEvents(result.raw));
  }
  const receipt = await board.api.connection().writeMarker(42);
} finally {
  await board.disconnect();
}
```

The endpoint, source identity and layout are host configuration. Neither a
hostname nor a default port is selected by the implementation. NIC must already
be configured to stream, with its actual channel order and marker setting.
Construction/import is inert; starting opens the selected socket. Readiness
means transport connection only, without a device identity/layout handshake,
first-data verification, or a recording/stimulation start command.

EEG and events share **one continuous cursor**. Separate `getEeg()` and
`getEvents()` calls consume successive blocks. Use `neuroelectricsTcpEvents(raw)`
for markers from the exact EEG block. Normal getter/iterator completion leaves
the socket open until disconnect/abort/failure. Reopening creates a new local
sample count; supply a fresh `source.connectionId` for each connection.

## Exact native and common output

The [archived vendor NIC interaction reference](https://ne-wiki.netlify.app/index.php/interacting_with_nic)
specifies channel-ordered signed 32-bit big-endian EEG values in nanovolts,
optionally followed by one 32-bit marker per sample. No packet header, checksum,
source counter, sample timestamp, motion row, or metadata handshake is defined
for this stream. The decoder retains the complete signed range without clipping
to the advertised physiological range. A wrong configured frame width cannot be
detected or resynchronized reliably from these bytes.

| API/field | Expected data and semantics |
| --- | --- |
| `createNeuroelectricsTcp(layout, options)` | Explicit Node socket/native session; opens only when called. No vendor SDK. |
| `openNeuroelectricsTcp(layout, options)` | Browser/worker-compatible owner for a host-provided `openPort(signal)` byte source. No raw browser TCP is implied. |
| `createNeuroelectricsTcpDecoder(layout, { batchSamples? })` | Synchronous incremental decoder; `feed` returns consumed bytes, and `emit: false` leaves the unconsumed suffix with the caller. `finish` rejects a partial final frame. |
| `getEeg()` / `stream('eeg')` | Complete native EEG rows: `Int32Array`, explicit labels/order, `unit: 'nV'`, declared nominal rate, local `firstSample`/`sampleCount`. Raw and common rows share owned arrays. |
| `getEvents()` / `stream('events')` | Available only for literal `markers: true`. Canonical nonzero signed markers, including repeated held levels, at connection-local sample indices. |
| `raw.packet` | `format: 'neuroelectrics-nic-tcp-int32be'`, immutable layout, complete owned frame `bytes`, channel arrays and optional original signed `markers`. No framing bytes are dropped. |
| `raw.source` | Immutable host-attested `targetUserId`, `connectionId`, `deviceId`, `transport`; not NIC authentication or proof of the wearer. |
| `raw.clock`, `clockId` | `connection-local-count-no-source-timestamp`; ID includes the JSON-encoded user/connection/device tuple without separator ambiguity. Use a fresh connection ID for restarted acquisition. No UTC, shared clock or hardware clock is reconstructed. |
| `raw.receivedTimeMs` | Host receipt time of the last contributing byte chunk; separate from the sample index. Not acquisition time. |
| `raw.sourceLoss` | `not-observable`; TCP delivery does not expose loss before NIC's output. |
| `raw.receivedPacketIndex`, `diagnostics` | Local emitted-block index and decoder frame/partial/workspace counters. TCP chunk boundaries can change block sizes without changing values/order. |
| `.api.connection()` | Concrete native `read`, `layout`, `ready`, `stats`, `closed`, `close`, and explicitly granted `writeMarker`; no `.specific` alias. |

Native packet blocks contain only complete frames. `batchSamples` is a maximum;
the decoder also emits available complete frames at the end of each supplied
chunk for low latency. All consumed input bytes are copied before returning.
Published arrays are owned by their recipient, mutable, and never reused for
later blocks. Labels can repeat because channels remain positional.

## Marker write contract

`markerWrites: true` enables `writeMarker(code)` in both runtime and type hints.
No grant leaves the method absent. `encodeNeuroelectricsTcpMarker(code)` supplies
the independent exact ASCII encoder. The documented outbound range is nonzero
integers from -2147483647 through 2147483647, formatted as
`<TRIGGER>code</TRIGGER>` with no added terminator. Incoming signed minimum/zero
words remain valid raw words; zero produces no event.

Receipts retain `{ code, bytes, transportWritten: true, nicAcknowledged: false }`.
They confirm local transport completion only; the protocol supplies no response
that proves NIC recorded, displayed, or synchronized the marker. One marker
write is permitted at a time, independently of one active reader. Invalid local
input and competing reads/writes do not send bytes; transport failure closes the
owned source. No arbitrary command string, recording control, MatNIC control
port or stimulation function is exposed.

## Ownership, limits and threading

The core uses the existing shared byte-session owner, deadline/abort handling,
port-object lease and duplex fence. `neuroelectricsTcpSourceDevice` accepts only
sessions created by `openNeuroelectricsTcp`; other transports enter through that
function's `openPort`, preserving the same decoder and ownership contract. A
borrowed session/port is rejected without closing the original owner's source.
The host byte port must honor cancellation/close for pending I/O. A bounded
caller wait cannot forcibly terminate an arbitrary host promise.

| Limit | Default / maximum |
| --- | --- |
| Explicit EEG channels | 1..256 parser bound; no model inferred from count |
| Batch frames | 128 / 4096 |
| Output raw frame bytes plus decoded words | 4 MiB combined cap, checked before workspace allocation |
| Reusable decoder workspace | One batch of frame bytes, at most 2 MiB |
| Copied source chunk | 64 KiB / 1 MiB; at most one pending chunk, no sample queue |
| Node paused-mode socket buffering | 1 MiB / 64 MiB; over-cap source closes visibly |
| Open/read/write deadline | 15s / 300s core deadline; no timer or reads while the owner is idle |
| Close wait | 2s / 30s; native stop is never inferred from socket closure |

The decoder copies bulk bytes into one reusable workspace, then decodes bounded
blocks without per-sample worker messages, float32 conversion, DSP or a polling
loop. The existing acquisition-worker server keeps socket decoding off the UI
thread. No extra backend, child process or native dependency is installed.

An interrupted/disconnected read fails visibly; it is not a successful finite
recording EOF. Close returns the shared byte-session receipt, including
`partialBytes` (unconsumed host bytes), `portClosed`, `forced`, and
`nativeAcquisitionStopped: false`. Port leases release only after acknowledged
close and outstanding I/O settle. Abort releases decoder storage even when idle.
OS/driver/NIC buffers, caller-retained history and network/device resources are
outside the per-block bounds. Closing a TCP client does not stop NIC or another
client's recording.

## Server and browser use

In a trusted module used by `startHealthDemoWorker`, register the same definition
with `setup: {}`. Use `context.source('board', 'tcp')` for owner/session attribution.
Remote setup cannot select a new IP, port, layout or user. Native methods remain
local unless the host separately registers an explicit command allowlist; the
test/demo fixture grants only `writeMarker`. Existing authenticated HTTP/socket
transports carry the unchanged canonical health wire v1, with exact Int32 and
byte arrays. Raw NIC TCP has no TLS or device authentication; endpoint selection
and network access belong to trusted host configuration.

Browsers can import `health-codec/local/neuroelectrics/tcp` inside their own
module worker and supply an authorized gateway byte port. The Node subpath
`health-codec-node/neuroelectrics/tcp` supplies actual sockets. Neither entry
loads LSL, BrainFlow or a vendor library.

## Evidence and next steps

[TCP audit](../../evidence/audits/neuroelectrics-tcp-audit.json) records source facts, route limits,
types and focused evidence. Tests cover the documented negative C example,
signed extremes and float32-inexact integers, every split boundary, both frame
layouts, backpressure, raw-byte ownership, 32-channel/4096-frame resources,
marker grants, sample-index events, competing readers, partial disconnect,
abort, write failure and deadlines. Actual loopback sockets and authenticated
acquisition-worker HTTP verify the native path. The offline two-tarball proof
installs only core/Node without optional backends, scripts or workspace links.
It uses an original synthetic NIC source, not physical hardware or NIC software.

Focused checks: core `tests/neuroelectrics-tcp.test.mjs`, Node
`tests/neuroelectrics-tcp.test.mjs`/`neuroelectrics-tcp-http.test.mjs`, and strict
consumer hints. `node scripts/check-neuroelectrics-tcp.mjs <report.json>` in the
Node package runs the isolated offline proof; Python is not needed.

The published protocol is a historical NIC contract; the page itself references
NIC1.3.12 outlet changes. Current NIC2/model/firmware/platform/throughput and
real marker timing remain physical acceptance work at priority 1, last. The
[current vendor integration overview](https://www.neuroelectrics.com/products/research/software-integrations)
still lists LSL/TCP/SDK routes; it is not an exact current binary ABI or packet
fixture. LSL outlets, NEDF/SDEEG, SDK/MatNIC and richer native logs require their
own verified contracts before implementation or an explicit access gate.
