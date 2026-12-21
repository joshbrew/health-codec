# FIT file imports

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [API and preserved data](#api-and-preserved-data)
- [Clocks and interpretation](#clocks-and-interpretation)
- [Integrity and transactional imports](#integrity-and-transactional-imports)
- [Worker imports and backpressure](#worker-imports-and-backpressure)
- [Validation and references](#validation-and-references)

</details>
<!-- end guide navigation -->

Independent, dependency-free FIT **wire** decoding for browser and Node. This
branch reads files already provided by the host. It makes no network requests,
connects no account and writes to no device. Garmin cloud access and native SDKs
have separate requirements in [GARMIN.md](../wearables/GARMIN.md).

## API and preserved data

```js
import { readFit } from 'health-codec/files/fit';

// Apply the host's owner/participant and file-size policy before reading a file.
const events = readFit(bytes, {
  maxBytes: 16 * 1024 * 1024,
  maxRecords: 250_000,
});
for (const event of events) {
  if (event.kind === 'message') {
    console.log(event.fileIndex, event.globalMessage, event.timestamp);
    for (const field of event.fields) {
      console.log(field.number, field.baseType, field.value, field.raw);
    }
  }
}
```

`readFit(Uint8Array, options?)` snapshots exactly the supplied view at call time,
including Node Buffer offsets. Subsequent source mutation cannot alter decoding.
SharedArrayBuffer input is rejected. Results own their bytes; consumer mutation
cannot alter future field definitions or developer metadata.

The iterator emits four event kinds in file order:

| Kind | Content |
| --- | --- |
| `header` | Chain index, absolute byte offset, raw complete header, encoded protocol/profile versions, data size, header CRC state |
| `definition` | Local/global message IDs, endianness, ordered field definitions, developer field definitions, raw definition |
| `message` | IDs/header byte/offset, every declared field and raw bytes, every developer field and optional description/typed decode, explicit or reconstructed timestamp when available |
| `end` | File CRC and number of definition/data records in this file |

All 17 published base types are decoded, including both architectures, numeric
arrays, UTF-8, bytes and exact signed/unsigned 64-bit `bigint`. Invalid sentinels
become `null`; arrays preserve each invalid element. Byte arrays are invalid only
when every byte is invalid. Malformed UTF-8 has `encoding: 'invalid-utf8'`, a null
value and original bytes. Unknown base types have `encoding: 'unknown'` and raw
bytes as their value. Unknown global messages/field IDs are retained.

Float invalid bit patterns become null. Other IEEE NaN/Infinity payloads remain
numbers with their raw bits retained. Do not silently serialize them or bigint
through JSON: use the host's explicit tagged representation and retain raw bytes.

Developer `field_description` message 206 is retained like any other message.
Its values are also exposed on subsequent matching developer fields as
`description`, keyed by original numeric field ID. This includes declared names,
units, scales, offsets, components and native references whenever present. A known
base type permits `decoded`; missing metadata leaves the field as raw bytes.
Message 207 redefining a developer application clears its stale descriptions.
Names never become object property names, and native override metadata never
overwrites native fields. No undocumented calibration or component expansion is
applied.

## Clocks and interpretation

Common field 253, when a scalar uint32, provides the FIT timestamp reference.
Compressed headers reconstruct its five-bit offset with rollover. A missing
reference or overflow fails rather than inventing a time. Equal offsets retain
the same second. A compressed header omits declared timestamp bytes; no synthetic
raw field is inserted. `timestampSource` distinguishes `field` and `compressed`.
Other normal records do not inherit a timestamp merely because one was seen.

`timestamp` remains the FIT seconds value. Its epoch/date-time interpretation
belongs to the applicable profile; it is not a JavaScript Unix millisecond value.
No sample rate, timezone, missing sensor or local time is inferred. Chained files
reset message definitions, developer metadata and compressed-clock references.

This is a wire layer, **not a bundled Global FIT Profile**. It does not assign
names/units to every standard numeric field, apply profile scale/offset, resolve
subfields, expand packed components/accumulators, merge separate HR records,
interpret memo blobs or reconstruct clinical measurements. Full raw fields are
available for a separately versioned profile layer. In particular, raw speed,
distance, position, HRV and power counts must not be presented as calibrated
measurements without their profile definition. No Garmin proprietary profile or
generated SDK source is bundled.

## Integrity and transactional imports

All chained file headers and file CRCs are checked **before** the iterator is
returned. Header CRC may be absent (12-byte earlier header), explicitly omitted
(zero), or valid. Header length governs parsing; extended header bytes survive.
Unsupported protocol major versions, incomplete files, bad signatures, CRC errors,
malformed definitions and unexplained trailing bytes fail with `FitError`.

Record validation is lazy. A valid CRC does not prove valid record structure.
Stage imported records and commit only after the iterator is exhausted
successfully; roll back staged results on any error/cancellation. If you stop
iteration early, later records have not been validated. A file CRC is an integrity
check, not proof of authenticity or participant identity.

Defaults: 16 MiB total input, 250,000 definition/data records across the chain,
32 files, 1,024 distinct developer field descriptions per file. Options
`maxBytes`, `maxRecords`, `maxFiles`, `maxDeveloperFields` accept positive safe
integers. Exceeding a limit fails; no silent truncation. `signal` supports explicit
cancellation between records. The synchronous integrity pass cannot observe a
new UI-thread abort until that thread runs again; use the worker for large files.

`FitError.code` is one of `input`, `limit`, `header`, `crc`, `truncated`,
`definition`, `timestamp`, `aborted`. `offset` is the absolute input byte offset.
Errors contain no raw values or health payloads. Iterator early return releases
its work; do not retain every event unless your host has budgeted for it.

## Worker imports and backpressure

```js
import { readFitInWorker } from 'health-codec/files/fit/worker';

await readFitInWorker(bytes, {
  batchSize: 128,
  signal: abortController.signal,
  async onBatch(events) {
    await stagingStore.append({ ownerId, participantId, sourceId, events });
  },
});
await stagingStore.commit(); // catch errors above and roll back instead
```

Each import gets one dedicated module worker. Input is copied into an owned
snapshot and transferred; the caller's buffer stays attached. The worker takes
its own validated reader snapshot. Output raw buffers are transferred in bounded
batches. At most one batch is outstanding; the next batch waits for the awaited
consumer acknowledgement. Default batch size is 128, range 1–1,024. Consumer
rejection, reader error, transport error, cancellation or deadline failure
terminates the worker and removes listeners. Late consumer completion sends no
acknowledgement. The host must separately cancel/roll back its own pending storage
operation; terminating a worker cannot undo host side effects.

`timeoutMs` defaults to 30,000 (range 1–120,000), covering startup, processing and
each pending batch/consumer acknowledgement. Long host storage work may need an
explicit larger deadline. The worker has no idle polling, persistent device scan,
network access or unbounded input/output queues. Parsing cost is linear in file
bytes and decoded fields; the iterator does not collect an activity tree.

Browsers must serve emitted ESM/worker assets from a CSP-permitted module-worker
origin. Node supplies an explicit `workerFactory` implementing `FitWorkerLike`
using `node:worker_threads`. In the Node worker entry:

```js
import { parentPort } from 'node:worker_threads';
import { startFitWorker } from 'health-codec/files/fit/worker';

startFitWorker({
  postMessage: (message, transfer = []) =>
    parentPort.postMessage(message, transfer),
  onMessage: (listener) => parentPort.on('message', listener),
});
```

The main-thread factory adapts message events to `{ data }` and provides listener
removal/termination; see `tests/fit.test.mjs` for an exercised adapter. The worker
is trusted host code, not an authentication boundary. `startFitWorker` accepts
one start and sequenced acknowledgements for that import, then closes logically;
the parent owns final termination.

## Validation and references

27 dedicated tests cover all base types/both architectures, CRC oracle and known
check vector, ownership, invalid values, unknowns, compressed timing, developer
metadata, malformed inputs/budgets, real Node workers, cancellation/deadlines,
consumer failures and acknowledgement flow. Public consumer types compile.
Actual browser-worker execution and physical-device exports remain unverified.

An official 94,096-byte Garmin Activity.fit was separately decoded locally:
3,611 messages, 32,461 native fields and 3,602 developer fields, zero unknown base
types, valid CRCs. That fixture is retained only as temporary research input,
not distributed in this package or required by the tests. Its URL/checksum are in
[garmin-coverage.json](../../evidence/coverage/garmin-coverage.json). This does not validate all firmware,
compressed records or every FIT file type. No vendor SDK implementation ran.

Two other official repository fixtures (`HrmPluginTestActivity.fit` and
`WithGearChangeData.fit`) have valid whole-file CRCs but advertise header protocol
byte `0x02` (major nibble zero). This strict protocol-1/2 reader rejects them at
the header. The audit records both checksums and the rejection; no header repair
or undocumented version reinterpretation is performed. Their contents have not
been validated by this reader.

Run `node examples/fit.mjs` for synthetic data or pass a local FIT path. The
optional `node scripts/check-fit-sample.mjs path/to/Activity.fit` reproduces the
official sample counts and verifies its pinned checksum without downloading it.

Protocol facts: [Garmin FIT protocol](https://developer.garmin.com/fit/articles/fit-protocol/fit_protocol.html).
The upstream SDK has its own [FIT Protocol License](https://github.com/garmin/fit-javascript-sdk/blob/main/LICENSE.txt).
This is original implementation code; no claim is made that upstream materials
are freely redistributable or that this private package already has a public
release license.
