# Laboratory ASTM link and application records

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/ASTM.md) · [API reference and types](#api-reference-and-types)

**Decode messages exchanged by a laboratory instrument.** Start with captured frames. For a live connection, supply a serial or network reader and the site’s reply rules.

**External resources** · [Siemens interface manual](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1086358)

<details>
<summary>Supported formats and testing limits</summary>

ASTM frames and H/L records over serial/TCP

Protocol toolbox and synthetic ACK/NAK/worker proof. Analyzer/site profile must be selected explicitly.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

**Read a saved lab message**
1. Start with a test capture. Pass its incoming bytes as a Uint8Array named `capturedIncomingBytes`. The example processes the message locally and sends no replies.
2. Open the [code example](../../../docs/clinical/ASTM.md#three-independent-boundaries) and supply those inputs.
3. Check the result. Decoded records when the last frame arrives.

## Setup

### Open the protocol session

Use the typed link/application session for reports and ACK/NAK; bind a selected analyzer profile such as Atellica/cobas for common getters.

[Requirements and supported operations](../../../docs/clinical/ASTM.md)

Entry points · `health-codec/clinical/astm` · `health-codec/local/serial-port` · `health-codec-node/ports`

<!-- end overview -->

Owned protocol implementation and explicit byte-source adapter. [integration.json](integration.json) lists codec/serial/native routes; [the full guide](../../../docs/clinical/ASTM.md) covers framing, application boundaries, receiver policy, raw data, clocks, budgets and acceptance limits.

- `types.ts`: source-native frames, controls, fields, records and message/receiver types.
- `codec.ts`: independent frame encoder/decoder, bounded wire framer and receive-side stop-and-wait state.
- `application.ts`: exact one-byte text, escaped structural fields and bounded H-through-L assembly.
- `message-client.ts`: shared bounded whole-report acquisition,retained-frame ownership and deadline/abort cleanup.
- `client.ts`: owned passive tap or explicit policy-driven ACK/NAK receiver; no sender/order engine.

The [Atellica folder](../atellica/README.md),[c311 folder](../cobas-c311/README.md) and selected [CS-2500 folder](../sysmex-cs2500/README.md) supply independent vendor profiles. Other analyzers require their own application mapping and acceptance. Typed native sessions retain the selected host port on `.api.port()`;common vendor handles retain that connection on `.api.connection()`. Optional Node `acceptTcpPort`/`adoptTcpPort` support host-server analyzer routes without changing the canonical receiver. Core has no backend/SDK runtime dependency.

<!-- generated driver guide -->

## Laboratory ASTM boundary codecs

<img src="../../../assets/icons/astm.svg" width="28" height="28" alt="Laboratory data"> Independent byte framing, receive-side state, application-record parsing and optional owned-port acquisition. Public import: `health-codec/clinical/astm`. [Atellica's source-specific fields and familiar device handle](../../../docs/clinical/ATELLICA.md) build on this same runtime. [Scope and source pins](../../../evidence/coverage/astm-coverage.json).

The audited vendor reference is Siemens **Atellica Solution LIS Interface Guide, 11312743 Rev.12, 2024-11**, particularly pages 21, 32–49 and 55–56. [Manufacturer document](https://doclib.siemens-healthineers.com/rest/v1/view?document-id=1086358). This is a protocol foundation based on published wire facts, not a claim of universal ASTM/LIS01/LIS02 conformance or compatibility with every laboratory analyzer. Normative standards, the vendor PDF and reference software are not redistributed.

## Three independent boundaries

| Boundary | API | Completion |
| ---------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Raw wire frame/control | `createAstmWireDecoder`, `decodeAstmFrame`, `encodeAstmFrame` | Checked STX/sequence/text/ETB-or-ETX/checksum/CR/LF, or a visible control/invalid event |
| Receive-side link | `createAstmReceiver`, `connectAstmStream` | ENQ grants a session; EOT releases it; new frame sequence starts at 1 and wraps 7→0 |
| Application message | `createAstmMessageDecoder`, `parseAstmMessage` | H header through L termination, each record ending in CR |

**EOT and ETX are not application-message terminators.** A vendor link can release midway through an application message, and one link/frame can carry multiple application messages. The application assembler carries incomplete records across link releases and resets only on a checked H…L boundary. Frame retransmission handling is separate from repeated/corrected result records.

```js
import {
  createAstmWireDecoder,
  createAstmReceiver,
  createAstmMessageDecoder,
} from 'health-codec/clinical/astm';

const wire = createAstmWireDecoder({ maxFrameTextBytes: 240 });
const link = createAstmReceiver();
const application = createAstmMessageDecoder();
wire.feed(capturedIncomingBytes, (event) => {
  const action = link.receive(event);
  // Offline/passive decoding: suggested action.reply is deliberately not sent.
  if (action.frame)
    application.feed(action.frame.text, (message) => {
      console.log(message.records, message.raw);
    });
});
application.finish(); // Explicit EOF check; rejects unfinished record/message.
```

For live receivers, use the bounded client below instead of acknowledging frames inside this synchronous offline callback. `encodeAstmFrame` is an external framing utility; it does not submit orders or initiate an analyzer workflow.

## Byte correctness

A frame is `[STX, ASCII sequence0..7, nonempty text, ETB/ETX, two hex digits, CR, LF]`. The checksum is the modulo-256 sum from the sequence digit through ETB/ETX inclusive. Both hex cases are accepted without altering source bytes. Control events identify ENQ, ACK, NAK and EOT. Invalid framing/checksums are visible events; capacity violations are terminal. An STX interrupting unfinished text reports that partial frame before starting the replacement frame. There is no silent corruption-to-measurement conversion.

`maxFrameTextBytes` explicitly budgets **text bytes**, excluding the seven framing bytes. Default 240, maximum 64000. The vendor guide's older diagram says 240 while newer configuration sections allow larger frames and use ambiguous total/text size wording. Select a budget compatible with the actual host/analyzer configuration; the library does not guess it. Parser assembly is bounded by `maxFrameTextBytes + 7`, with at most 1 MiB in a `feed` call. Returning `false` from a callback stops at that event/message, and `feed` returns the exact consumed input count for suffix backpressure. No packet array or input queue is accumulated by the pure decoders.

The codec preserves every byte. `astmByteText` maps byte values directly to equal Unicode code points; unlike `TextDecoder('latin1')`, it does not substitute Windows-1252 glyphs in bytes 128–159. `astmTextBytes` refuses characters above 255 instead of truncating them. Neither function infers UTF-8 or emulates the analyzer's database character substitutions. Null bytes and the documented restricted transport controls are rejected in frame text. CR is an application record boundary; LF belongs to the frame trailer, not a record.

## Records, delimiters and empty fields

The header declares the field/repeat/component/escape delimiters, normally `|`, `\`, `^`, `&`. Explicit alternative sets are supported. Field and component splitting respects escape boundaries; splitting always precedes optional escape expansion. Every `AstmRecord` retains `raw` including CR, one-byte `text`, all `fields` and its `delimiters`. `fields[0]` is field 1, the original record type; trailing empty fields are retained. Null records within a message are retained as records with an empty type.

```js
import { astmField, decodeAstmEscapes } from 'health-codec/clinical/astm';

const value = astmField(record, 4); // Specification field numbers are one-based.
console.log(value.raw, value.state, value.repetitions);
// state: absent | empty | delete | value
const text = decodeAstmEscapes(value.repetitions[0][0], record.delimiters, {
  oddHex: 'last-nibble',
  unknown: 'preserve',
});
```

Missing trailing fields, a present empty field and the whole-field literal `""` remain distinct. Quote pairs in a component do not mean whole-field deletion. This is descriptive metadata; the library performs no database deletion or update.

Escape decoding is opt-in. F/S/R/E expand to the declared delimiters; X expands hexadecimal byte pairs. Atellica's odd final hex nibble requires explicit `oddHex: 'last-nibble'`: `&XABC&` yields AB, 0C. Unknown escapes default to literal preservation; `unknown: 'reject'` makes them errors. Unbalanced escapes fail structurally. Unsupported highlight/local sequences are not silently removed, and a decoded delimiter is never reinterpreted as structure. Native encoded fields remain unchanged alongside any caller-created display text.

## Owned source, passive or receiver

```js
import { connectAstmStream } from 'health-codec/clinical/astm';

const stream = await connectAstmStream({
  source,
  openPort,
  mode: 'receiver',
  acceptFrame: async (frame, context) => {
    await journal.append({
      source: context.source,
      receivedTimeMs: context.receivedTimeMs,
      bytes: frame.raw,
    });
    return true;
  },
});

try {
  const batch = await stream.readFrame();
  // Checked newly accepted frame; exact retransmissions do not produce payload again.
} finally {
  await stream.close();
}
```

`source` is the host-owned `SourceIdentity`. A structural `AstmPort` supplies `ready`, `closed`, `read()` → `{bytes, receivedTimeMs}`, and `close()` → `{forced}`. Receiver mode additionally requires `write(bytes)` and an explicit `acceptFrame` function. Existing Web Serial/OS serial/native/mobile byte bridges or the optional Node `openTcpPort` can supply the transport. Protocol support does not establish that a given vendor exposes those physical interfaces; the audited Atellica route is TCP/IP.

`mode: 'passive-tap'` performs no writes and accepts no acceptance policy. It expects a complete incoming-direction capture/middleware mirror containing ENQ, frames and EOT. It is **not** a direct active analyzer receiver: another host must own the handshake. If middleware supplies application H…L bytes only, feed the application decoder directly instead.

In `mode: 'receiver'`, only ACK/NAK bytes can be sent. ENQ is ACKed when the host is able to receive; `allowSession()` can deny it with NAK. A newly expected frame is offered to `acceptFrame` before sequence advancement or ACK. Returning false sends NAK and preserves the expected sequence for retry. An exact byte-for-byte prior-frame retransmission gets another ACK without re-running the acceptance policy or appending payload. A changed payload using the previous sequence is rejected. Wrong sequences and checked invalid frames get NAK without exposing data. EOT releases only the link. This is receive-side logic; there is no sending/order/worklist engine, query response, contention bidder, device configuration or medical control API.

**A transport ACK does not establish application validity, durable storage or clinical acceptance.** A later H…L parse or downstream save can still fail. Provide the appropriate durable frame journal before returning true when required, and implement host recovery/idempotence. A `() => true` policy explicitly accepts into memory only. `onProtocol(event, context)` optionally journals copied incoming events, including rejected bytes, control messages and duplicates, before further handling. The library creates no journal/database by default. Callback errors/timeouts close the source; an aborted or late callback cannot send an ACK afterward.

## Demand, workers and limits

Reads, journals, replies and handshakes happen only during demanded reads. There is no background drain or keepalive. In receiver mode, a consumer paused between frames/messages may exceed the peer's timeout and trigger retries/standby; continuously advance a worker-owned stream within site-configured protocol budgets. The caller owns this operational policy. Callback/consumer latency limits must match the actual analyzer settings. The library timeout is not a declaration of normative ASTM timing.

One reader owns one port object; no unbounded request or packet queue exists. Host remainder defaults to 64 KiB (`maxChunkBytes`, maximum 1 MiB). A frame read/open has a whole-operation `timeoutMs` of 15s by default (maximum 5min); fragments do not reset it. Rejected/invalid events per read default to 6 (`maxRejectedEvents`, maximum 256). Hot immediate sources yield periodically while active, not on a per-sample timer. No timers remain while idle except those the host transport itself requires.

Application assembly defaults: 64 KiB per record, 4 MiB wire bytes per message, 8192 records including null records, 256 fields per record. Explicit maxima are 1 MiB/16 MiB/65536/4096. These bound source bytes/objects; they are not total JavaScript heap or HTTP reply-size guarantees. Application strings, field projections and downstream wire transport have their own overhead/budgets. No partial H-without-L becomes a report.

Abort/deadline/fault closes the owned link. Close defaults to a 2s cleanup budget (maximum 30s), reports `forced`, `portClosed`, `partialBytes`, `nativeAcquisitionStopped: false`, and releases only settled clean ownership. Forced or unsettled native closes quarantine the object. Late-opening owned ports are closed on arrival. Incomplete buffers and previous-frame copies are released/cleared on close; previously returned messages are untouched. Closing sends no analyzer stop command.

The core import is dependency-free and DOM/Node-free. For TCP and HTTP, select `health-codec-node/ports` and `health-codec-node/server`; both use built-ins for this route. [Atellica's example](../../../docs/clinical/ATELLICA.md) runs acquisition/parsing in a module worker and uses the existing common HTTP/socket client. No vendor, Python, FFI or serial SDK is installed or imported by these modules.

## Validation boundary

Synthetic Python stdlib vectors independently generate frame checksums and multi-patient/QC/calibration application data. A separately downloaded pinned [python-astm reference](https://github.com/kxepal/python-astm/tree/4170ce0c56567298e55b797d22357d9437087f94) agrees on 2048 checksum vectors, all 256 residues, ordinary frame sequence/checksum decoding and exact rejoined payload bytes. Its record normalization, escape policy and sender/receiver timing are not asserted equivalent. It is development evidence only; no reference code or Python runtime is redistributed or used by the package.

Focused tests cover full split boundaries, corruption, case-equivalent hex checksums, native bytes, configurable frame/record/message limits, raw duplicates, sequence wrap/reset, cross-session application assembly, explicit acceptance/rejection and no late ACK, ownership/cancellation/cleanup, common typed data and worker HTTP. Physical analyzer/adapter/site approval, end-to-end durability, normative conformance and clinical deployment remain unvalidated. Other analyzer vendors require their own application profile and acceptance.

## Shared complete-message acquisition

`connectAstmMessages(options)` reads one bounded H-through-L application report and retains exact native frames, source and receipt diagnostics. It owns the same port lease and acceptance policy as `connectAstmStream`, with a whole-message deadline that intermediate frames cannot reset, explicit retained-frame/byte budgets and no background reads. Returned full frames have independent byte copies so consumers cannot alter an unread suffix. [Atellica](../../../docs/clinical/ATELLICA.md) and [cobas c311](../../../docs/clinical/COBAS-C311.md) use this single lifecycle and keep their vendor field projections in their own folders.

## Cleanup

Finish or cancel pending reads. Release any session, listener or transport your app opened. A standalone message parser has no connection to close.

<!-- generated API reference -->

## API reference and types

`health-codec/clinical/astm` · [Type declarations](../../../dist/clinical/astm.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `createAstmWireDecoder` | Frame limits | Feed bytes to receive control events or frames. |
| `createAstmReceiver` | Receiver settings | Pass a wire event to receive to get the next action. |
| `createAstmMessageDecoder` | Message limits | Feed frame text to get messages with records and raw text. |
| `connectAstmStream` | Transport and receiver settings | Read a batch with readFrame and close the link when finished. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  createAstmWireDecoder,
  createAstmReceiver,
  createAstmMessageDecoder,
  connectAstmStream,
} from 'health-codec/clinical/astm';

type WireArgs = Parameters<typeof createAstmWireDecoder>;
type Wire = Awaited<ReturnType<typeof createAstmWireDecoder>>;

type ReceiverArgs = Parameters<typeof createAstmReceiver>;
type Receiver = Awaited<ReturnType<typeof createAstmReceiver>>;

type MessagesArgs = Parameters<typeof createAstmMessageDecoder>;
type Messages = Awaited<ReturnType<typeof createAstmMessageDecoder>>;

type LinkArgs = Parameters<typeof connectAstmStream>;
type Link = Awaited<ReturnType<typeof connectAstmStream>>;

type Batch = Awaited<ReturnType<Link['readFrame']>>;
~~~

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
