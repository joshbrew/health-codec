# HL7 v2 ER7 / MLLP / explicit ACK

<!-- generated overview -->

[All drivers](../README.md) / [Clinical and laboratory](../README.md#clinical-and-laboratory) · [Detailed guide](../../../docs/clinical/HL7-V2.md) · [API reference and types](#api-reference-and-types)

**Extract a value from a hospital or lab message.** Start with a test message. Use the network reader when the site sends a continuous stream of framed messages.

**External resources** · [HL7 v2 reference](https://hl7.eu/HL7v2x/v251/std251/ch02.html)

<details>
<summary>Supported formats and testing limits</summary>

ER7/MLLP with selected encodings and explicit ACK over TCP/TLS

Independent bounded codecs and socket/worker proof. Vendor/site profiles and semantic conformance require acceptance.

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

**Read a test message**
1. Use a test MLLP capture. Replace `hostQueue` with `console.log` for synthetic data and pass each chunk of bytes to `receive` in order.
2. Open the [code example](../../../docs/clinical/HL7-V2.md#minimal-receive-path) and supply those inputs.
3. Check the result. One parsed message per complete frame and the value in field 5 of the OBX segment, if present.

## Setup

### Open the protocol session

Use native messages and explicit ACK/site policies; IHE PCD supplies observation-specific common handles.

[Requirements and supported operations](../../../docs/clinical/HL7-V2.md)

Entry points · `health-codec/clinical/hl7-v2` · `health-codec-node/hl7-v2`

<!-- end overview -->

See [the guide](../../../docs/clinical/HL7-V2.md) and [route manifest](integration.json). `codec.ts` owns bounded lossless structural parsing, literal fields and explicit escape tokens; `mllp.ts` owns incremental byte framing; `ack.ts` owns explicit policy, audited v2.5.1/v2.6 general ACK generation and native MSA/ERR correlation. Public import: `health-codec/clinical/hl7-v2`. The separate [Node route](../../../../health-codec-node/src/integrations/hl7-v2/README.md) owns TCP/verified TLS and socket adoption without optional backend dependencies.

The core imports open no transport or listener. No patient mapping, EHR write, automatic ACK or hospital deployment is implied. Host interface validation, peer/clinical authorization, actual durability and replay policy remain explicit. The guide and machine coverage file record default limits, ownership, real synthetic socket/worker validation and per-interface work remaining.

<!-- generated driver guide -->

## HL7 v2 / MLLP

`health-codec/clinical/hl7-v2` provides independent, dependency-free ER7 parsing, incremental MLLP framing and explicit acknowledgement helpers for host-managed hospital, clinic, laboratory and device-gateway feeds. The core remains usable in browsers, Node and workers. The separate `health-codec-node/hl7-v2` route adds owned TCP/verified TLS connections and adoption of host-authorized sockets. It requires no optional runtime package or SDK. Site interface profiles, clinical interpretation, durable storage and patient/device associations remain host-owned.

## Minimal receive path

```js
import {
  createMllpDecoder,
  parseHl7V2,
  hl7Field,
} from 'health-codec/clinical/hl7-v2';

const frames = createMllpDecoder(); // one instance per ordered connection
function receive(bytes) {
  const batch = frames.push(bytes);
  for (const frame of batch.frames) {
    const message = parseHl7V2(frame.payload); // strict ASCII by default
    const nativeValue = hl7Field(message, { segment: 'OBX', field: 5 });
    hostQueue(message, nativeValue); // host-owned bounded validation/persistence
  }
  if (batch.status === 'error') hostClose(batch.error);
}
// On EOF: inspect frames.finish(); a pending frame is an explicit truncation error.
```

`hostQueue` and `hostClose` are application hooks, not package methods. Await or otherwise bound host work before pulling another transport chunk. An error batch can contain complete earlier frames: process those explicitly, then handle the error. Neither receipt nor successful parsing means that a message was persisted, clinically accepted, or acknowledged. Do not send an ACK automatically after parsing.

For a message-oriented interface that already supplies one complete ER7 body, call `parseHl7V2(bytes)` directly. Do not add MLLP to HTTP, WebSocket or other transports unless their actual interface contract calls for it.

## Expected native output and addressing

`parseHl7V2(input, options?)` returns `Hl7Message` with owned `raw` bytes, exact decoded `text`, selected `encoding`, discovered `delimiters`, ordered `segments`, and a native string `header`. Every segment retains its original line and fields. Structural objects and arrays are frozen; byte arrays remain mutable and should be treated as owned message data. Input `Buffer` views copy only their visible bytes, not adjacent slab storage. Shared memory inputs are rejected.

Field arrays use `fields[0]` for HL7 field 1. MSH includes its separator as MSH-1 and encoding declaration as MSH-2. Header projections cover sending/receiving application/facility, timestamp, message type, control ID, processing ID, version, charset and accept/application acknowledgement types. They do not resolve patient identifiers, infer time zones, or interpret message profiles.

`hl7Field(message, { segment, occurrence?, field, repetition?, component?, subcomponent? })` returns a discriminated `Hl7FieldValue`:

| `presence` | `raw` | Meaning |
| --- | --- | --- |
| `absent` | `undefined` | Segment, field or selected nested member is missing |
| `empty` | `''` | Present but empty |
| `null` | `'""'` | Explicit HL7 null marker |
| `value` | original string | Populated source value; no coercion |

Segment occurrence and repetition are **zero-based**; field, component and subcomponent are **one-based**. A component address defaults to repetition 0; a subcomponent address also defaults to component 1. Without nested addressing the full original field, including repetitions, is returned. MSH-1/2 are literal declarations; read them directly without nested splitting.

Unknown Z segments, trailing empty fields, repeated OBX segments, numeric lexemes such as `071.00`, original timestamps, composite identifiers, coded units and escape sequences survive. There is no universal `getHeartRate` mapping for arbitrary ORU messages: host mappings must establish the interface profile, patient/device association, code system, units, clocks, quality and correction/deletion rules first. Fields such as OBX-2/3/5/6/8/11/14/18/19 remain accessible without pretending all HL7 versions assign identical semantics.

## Escapes, encodings and syntax boundary

The parser accepts one MSH-led v2.x message with **CR** segment terminators and a final CR. Four or five unique printable encoding characters and custom delimiters are supported. A fifth truncation character is retained, not interpreted as a complete/partial-value assertion. Literal CRLF/LF framing, batches/FHS/BHS envelopes, nested MSH messages and unbalanced escape delimiters are rejected. Mandatory MSH-9/10/11/12 must be present; this does not validate the full version-specific message grammar or required segments.

ASCII is strict by default. For UTF-8, explicitly pass `{ encoding: 'utf-8' }`; MSH-18 must be blank or exactly `UNICODE UTF-8`. Default ASCII accepts blank or `ASCII`. Explicit `{ encoding: 'iso-8859-1' }` accepts blank, `8859/1`, or `ISO8859_1`, preserving the native declaration. This is exact byte-to-codepoint ISO-8859-1, including C1 values; it does not use the WHATWG Windows-1252 substitution. Invalid UTF-8, a BOM, unsupported/repeated or conflicting charsets reject. UTF-16/32, other ISO-8859 sets, GB2312 and charset-switch escapes remain unsupported. Choose the setting from the agreed sender configuration; no silent retry or automatic detection occurs.

The canonical public `Hl7Encoding` type is shared by messages and parser options. The separate Node link and IHE PCD configuration accept the same explicit encoding. Supported general ACK generation preserves it and rejects characters that cannot be represented in the selected single-byte encoding. ACK version/policy support is unchanged; successful parsing still sends no reply. [Mindray's source audit](../../../docs/clinical/MINDRAY.md) documents why transport/charset support must remain separate from a vendor-specific device profile.

`hl7EscapeTokens(value, message.delimiters)` preserves exact text/escape tokens. Known `F/S/R/T/E` tokens expose their declared delimiter as an explicit `delimiter` property. Hex, formatting, local and unknown escapes retain their native code and raw bytes-as-text; they are not executed, guessed or decoded. Reconstruction by joining token `raw` strings is exact. Escape-aware nested splitting leaves raw fields untouched.

## Framing, errors and bounded memory

`createMllpDecoder(options?)` returns `push`, `finish`, `reset` and `stats`. MLLP is `0x0b + payload + 0x1c 0x0d`. Arbitrarily split terminators, one-byte chunks and coalesced frames are accepted. Empty bodies, nested start markers, stray bytes outside frames and malformed terminators fail explicitly. `encodeMllp(payload, maxMessageBytes?)` supplies framing only, rejecting ambiguous start/end-marker bytes inside the body.

`push` returns `{ status: 'ok', frames, pendingBytes }` or `{ status: 'error', frames, pendingBytes: 0, error }`. Completed frames preceding an error survive in that batch; incomplete bytes are discarded. Failure latches until explicit `reset`, with no guessed resynchronization. `finish()` reports an incomplete final frame as `truncated`. Use a fresh/reset decoder at an actual connection boundary, not to hide damaged messages.

| Limit | Default | Allowed range |
| --- | --- | --- |
| ER7 message bytes | 1 MiB | 16 bytes–16 MiB |
| ER7 segments | 4096 | 1–16384 |
| ER7 total fields | 65536 | 12–1048576 |
| ER7 fields per segment | 1024 | 12–4096 |
| Addressed nested members per level | 1024 | fixed |
| Escape tokens | 65536 | fixed; input capped at 16 MiB characters |
| MLLP payload bytes | 1 MiB | 1 byte–16 MiB |
| MLLP input chunk bytes | 64 KiB | 1 byte–1 MiB |
| MLLP completed frames per chunk | 64 | 1–4096 |

The framer grows one bounded reusable buffer geometrically and copies each completed frame into owned storage. Its `payload` is a view into that frame's owned `raw` buffer. There are no timers, hidden queues, polling loops or background tasks. `stats()` reports pending bytes, allocated capacity and failure state. ER7 parsing performs bounded structural allocation; nested fields are split only when requested. Use a worker for sustained feeds; transfer each owned buffer once and stop retaining messages downstream when no longer needed.

`Hl7V2Error` exposes `code: input | format | capacity | unsupported | truncated | failed` with a fixed data-free message. MLLP returns these codes in error batches. Parser errors throw. Source messages contain patient information even though errors do not embed it; host retention/logging and access policies still apply.

## Explicit acknowledgement policy and native diagnostics

`hl7AckPolicy(message)` returns `{mode, accept, application}` using Table0155: `AL` always, `NE` never, `SU` success only, `ER` error/reject only. Both empty/absent/explicit-null MSH-15/16 select original mode (`accept: 'NE', application: 'AL'`). Enhanced mode requires both fields explicitly set to a supported condition; partial declarations fail instead of guessing a default. `hl7AckRequired(message, code)` checks a completed outcome against those conditions. Commit codes in original mode are unsupported.

`buildHl7Ack(original, {decision, controlId, timestamp, errorSegments?})` generates only the audited **v2.5.1 or v2.6 general ACK envelope**. It preserves custom delimiters, explicit charset, processing/version fields and reciprocal application/facility routing. MSA-2 echoes the initiating control ID; the ACK's own MSH-10 and MSH-7 are new host-supplied values. No ID or acquisition timestamp is silently reused.

| Decision | Required explicit host assertion | Meaning |
| --- | --- | --- |
| `{code:'CA', responsibility:'durably-accepted'}` | Actual durable acceptance completed before the call | Commit accept |
| `{code:'AA', responsibility:'application-accepted'}` | Actual receiving application accepted the message | Application accept |
| `{code:'CE'}` / `{code:'CR'}` | Host-selected commit error / reject outcome | Negative accept-stage result |
| `{code:'AE'}` / `{code:'AR'}` | Host-selected application error / reject outcome | Negative application-stage result |

These assertions are not a persistence implementation or proof that storage occurred. Successful parsing, receipt into RAM and a local socket write are insufficient reasons to send CA. No function sends an ACK automatically. The builder refuses a suppressed outcome, ACK-to-ACK generation, unreviewed generation versions, reused control ID and unsafe new fields. The supplied control ID is 1–20 ASCII letters/digits/`._:-`, and the original ID must fit the v2.5.1 MSA-2 length 20. The timestamp uses `YYYYMMDDHHmmss[.ffff]+/-HHmm`; it is a literal host clock value, not a calendar/clock-synchronization service.

Optional `errorSegments` contains up to 16 complete serialized native `ERR` strings, each at most 8192 characters, without CR terminators. Segment/escape/charset syntax is checked by the same parser. No error dictionary, severity mapping or free-text interpolation is invented. Site-specific required ERR fields and warnings remain the host's responsibility.

`readHl7Ack(message)` requires a general ACK with exactly one MSA and returns `{code, stage, successful, controlId, msa, errors, message}`. All native MSA fields, including deprecated text/sequence/condition fields, and every ERR segment survive. Negative codes are returned as negative results, not discarded exceptions. `matchHl7Ack(original, ack)` additionally checks exact MSA-2, distinct ACK MSH-10, reciprocal routing, processing/version, trigger and the original policy. Routing aliases, semantically equivalent alternate escaping and message-specific responses need an approved profile rather than this exact matcher. Correlation does not establish peer identity, durable storage, deduplication or replay safety.

Enhanced application acknowledgements may require an application-specific response and later exchange. This envelope helper does not implement that choreography or assume that every query/transaction accepts a generic ACK. The generation limit does not restrict the existing parser's broader structural v2.x support.

## Optional Node connection: a few lines

```js
import { connectHl7V2 } from 'health-codec-node/hl7-v2';

const link = await connectHl7V2({
  endpoint: {
    security: 'tls',
    host: authorizedHost,
    port: configuredPort,
    ca: trustedCa,
  },
  signal: shutdown.signal,
});

try {
  for await (const { message, frame, readTimeMs } of link.messages) {
    await yourAuthorizedInterfaceProcessor(message, { frame, readTimeMs });
  }
} finally {
  await link.close();
}
```

`yourAuthorizedInterfaceProcessor`, `authorizedHost`, `configuredPort`, `trustedCa` and `shutdown` are host-owned application values. A processor must establish its interface/version, association, validation and storage boundary. For an agreed enhanced accept-stage profile, the explicit reply path can be:

```js
import {
  hl7AckPolicy,
  hl7AckRequired,
  buildHl7Ack,
} from 'health-codec/clinical/hl7-v2';

await commitToYourDurableInbox(message); // Actual host storage, not a library method.
if (
  hl7AckPolicy(message).mode === 'enhanced' &&
  hl7AckRequired(message, 'CA')
) {
  const reply = buildHl7Ack(message, {
    decision: { code: 'CA', responsibility: 'durably-accepted' },
    controlId: freshHostControlId,
    timestamp: hostHl7Timestamp,
  });
  await link.send(reply.raw);
}
```

`connectHl7V2` opens exactly one explicitly configured `plain` or `tls` peer. Plain is unencrypted TCP. TLS requires certificate/hostname verification, minimum TLS1.2 and optional host-supplied CA/client certificate/key material; a separate `servername` supports an explicitly configured TLS identity/SNI. The library reads no certificate files and exposes no trust-disable option. Ports are explicit1–65535. No discovery, listener, proxy, package/SDK download or connection retry starts implicitly.

Existing authorized servers use `adoptHl7V2Socket(socket, {security:'plain'|'tls', ...limits})` after their own peer authorization. It claims one connected binary socket with no existing `data`/`readable` consumers, retains its exact concrete type on `.api.socket`, and rejects second ownership. TLS adoption requires native `encrypted === true` and `authorized === true`; a server therefore needs its actual authenticated-client TLS policy. Network/TLS authentication alone does not establish a clinical patient or authorized data owner. The host controls listen address, connection limits, subject authorization and per-session routing.

The connection exposes one owned `messages` async cursor, `send`, `stats`, `closed`, `close` and native `.api.socket`. Each reading has separately owned parsed message bytes and its complete native MLLP `frame`. `readTimeMs` is host time when the final bytes were read from Node's buffer, not device measurement time or first network arrival. Raw Node reads, data listeners, writes or encoding changes through `.api.socket` can invalidate managed guarantees. Generic `getHeartRate`/`getSleep` mappings are not inferred from arbitrary clinical messages; approved host profile mappings can feed the existing [common device server](../../../docs/api/SERVER.md).

## Transport bounds, cancellation and delivery

| Option | Default | Allowed range / boundary |
| --- | --- | --- |
| `maxMessageBytes` | 1 MiB | 16 bytes–16 MiB; same ER7/MLLP/send ceiling |
| `maxChunkBytes` | 64 KiB | 1 byte–1 MiB; demand-driven Node reads |
| `maxBufferedBytes` | 256 KiB | 128 KiB–16 MiB; adopted readable high-water mark must leave64 KiB headroom |
| `maxFramesPerChunk` | 64 | 1–4096; oversized coalesced bursts fail visibly |
| `connectTimeoutMs` | 10s | 1 ms–300s; connection/handshake only |
| `readTimeoutMs` | 30s | 1 ms–300s; active read inactivity |
| `frameTimeoutMs` | 30s | 1 ms–300s; cumulative active network wait for a partial frame |
| `writeTimeoutMs` | 10s | 1 ms–300s; local write completion |
| `closeTimeoutMs` | 2s | 1 ms–30s; confirmation of native socket close |
| `parse` | strict ASCII/default codec limits | Explicit encoding and segment/field limits; top-level message ceiling wins |

Only one `next()` and one `send()` may be pending; concurrent attempts reject `busy` rather than building an unbounded queue. Reads stop at each yielded message; Node's bounded readable buffer supplies transport backpressure while downstream processing is awaited. Source overflow fails `capacity`. Consumer pauses do not run read/frame timers. A slowly trickling partial frame cannot reset its cumulative network-wait deadline. One framer, one read chunk and the bounded completed-frame batch are retained; parsed messages add their owned byte/string structures. Caller-retained outputs, kernel/TLS buffers and vendor-side queues are outside this bound.

`send(unframedEr7Bytes)` validates one full native message and adds MLLP. `{status:'written', bytes}` reports local I/O only. Failures before submission carry `delivery:'not-sent'`; once submitted, cancellation/error/deadline carries `delivery:'unknown'`. A successful local write is also not proof of peer receipt, acceptance or durable storage. There is no automatic retransmission, retry queue, deduplication or ACK wait loop. The host must correlate and record outcomes before deciding any safe replay policy.

`AbortSignal`, explicit close, iterator return/break, EOF and fatal errors stop the owned connection. `close()` is idempotent and returns `{forced:false}` only after native close confirmation; `{forced:true}` records an unconfirmed deadline. Clean EOF is finite; incomplete final frames fail `truncated`. Valid frames before later framing damage remain readable, with the damaged connection already closed. `Hl7LinkError` messages are fixed and data-free, with codes `input`, `ownership`, `tls`, `transport`, `closed`, `aborted`, `busy`, `deadline`, `capacity`, `frame`, `message`, `truncated`. Native MSA/ERR clinical diagnostics stay in the actual message, separate from transport errors. Owned output data is not erased when a link closes.

Run the finite synthetic demo with `node packages/health-codec-node/examples/hl7-demo.mjs`. A single owned Node worker runs the loopback receiver, parsing and explicit application decision; the parent sends only the exact synthetic fixture and validates its AA response. It opens no hospital connection, stores no patient data and downloads no backend. It exits after cleanup. Use the same module-in-a-worker pattern for sustained parsing/validation; keep storage and actual peer/clinical authorization in your host workflow.

## Per-interface work remaining

Full version/message/profile/terminology validation; application-specific response choreography; patient/encounter/specimen/order/device identity; clock/unit/quality provenance; corrected/deleted observations; durability, deduplication, sequence/continuation and replay policy remain host work. No EHR write mapping, medical-device control, clinical routing engine, batch-envelope support or deployment is inferred. Physical bedside/lab devices, actual hospital feeds and vendor interface engines have not been tested.

## Evidence and sources

The existing16 codec checks and 11 new ACK checks cover raw/header preservation, original/enhanced condition combinations, explicit positive responsibility, suppression, native ERR retention, correlation, custom encodings and injection/ACK-loop rejection. The separate19 Node checks exercise actual TCP/TLS/mutual TLS, peer trust rejection, cancellation of pending/buffered results, ownership, active deadlines, bounded native buffering, explicit writes/unknown delivery and transferable worker results. Strict core/Node declaration consumers use `skipLibCheck: false`; the finite worker-hosted demo also passes. No real patient data, hospital connection, proprietary message dictionary or native SDK was used.

Reviewed 2026-10-23 against [HL7 v2.5.1 chapter2](https://hl7.eu/HL7v2x/v251/std251/ch02.html) sections2.9.2/2.9.3 and tables0008/0155, [Node 22.18 TLS](https://nodejs.org/download/release/v22.18.0/docs/api/tls.html) / [net](https://nodejs.org/download/release/v22.18.0/docs/api/net.html), [HAPI's MLLP reference](https://hapifhir.github.io/hapi-hl7v2/xref/ca/uhn/hl7v2/llp/MinLowerLayerProtocol.html), [HL7 over HTTP background](https://hapifhir.github.io/hapi-hl7v2/hapi-hl7overhttp/specification.html), and public HL7 Germany [v2.4 chapter7](https://www.hl7.eu/HL7v2x/v24/std24/ch07.htm) / [v2.5.1 OBX reference](https://www.hl7.eu/HL7v2x/v251/hl7v251segmOBX.htm). These are references, not bundled conformance dictionaries or a claim to implement every v2 edition/profile. No HAPI runtime/source implementation was copied. [Machine evidence](../../../evidence/coverage/hl7-v2-coverage.json), [source manifest](integration.json) and [clinical inventory](../../../docs/clinical/CLINICAL.md) identify current boundaries and subsequent work.

The [IHE PCD/WCM decoder](../../../docs/clinical/IHE-PCD.md) adds explicit device/channel grouping and waveform metadata on this transport. General ACK generation now also accepts literal version 2.6, source-audited against DEV TF10 Appendices B.1–B.3/G.1 and synthetically tested; application acceptance/durability and site-specific ERR/choreography remain explicit.

## Cleanup

Finish or cancel pending reads. Release any session, listener or transport your app opened. A standalone message parser has no connection to close.

<!-- generated API reference -->

## API reference and types

`health-codec/clinical/hl7-v2` · [Type declarations](../../../dist/clinical/hl7-v2.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `createMllpDecoder` | Framing options | Call push with bytes to get frames. Check finish for a truncated frame. |
| `parseHl7V2` | Message payload | A parsed message with its original fields. |
| `hl7Field` | Message, segment and field position | The selected field. |

`health-codec-node/hl7-v2` · [Type declarations](../../../../health-codec-node/src/hl7-v2.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `connectHl7V2` | Connection settings | Read messages and close the connection when finished. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  createMllpDecoder,
  parseHl7V2,
  hl7Field,
} from 'health-codec/clinical/hl7-v2';
import type {
  connectHl7V2,
} from 'health-codec-node/hl7-v2';

type DecoderArgs = Parameters<typeof createMllpDecoder>;
type Decoder = Awaited<ReturnType<typeof createMllpDecoder>>;

type MessageArgs = Parameters<typeof parseHl7V2>;
type Message = Awaited<ReturnType<typeof parseHl7V2>>;

type FieldArgs = Parameters<typeof hl7Field>;
type Field = Awaited<ReturnType<typeof hl7Field>>;

type LinkArgs = Parameters<typeof connectHl7V2>;
type Link = Awaited<ReturnType<typeof connectHl7V2>>;

type Batch = ReturnType<Decoder['push']>;
~~~

[Back to Clinical and laboratory](../README.md#clinical-and-laboratory) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
