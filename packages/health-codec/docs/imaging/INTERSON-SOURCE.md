# Interson supplied-source and OpenIGTLink receive handles

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Use an existing gateway in a few lines](#use-an-existing-gateway-in-a-few-lines)
- [Plug in a native host or another application's pipeline](#plug-in-a-native-host-or-another-applications-pipeline)
- [Handles and expected data](#handles-and-expected-data)
- [Metadata snapshots, memory and compute](#metadata-snapshots-memory-and-compute)
- [Exact OpenIGTLink selection and raw preservation](#exact-openigtlink-selection-and-raw-preservation)
- [Validation and remaining work](#validation-and-remaining-work)
- [Final audit and supported boundary](#final-audit-and-supported-boundary)

</details>
<!-- end guide navigation -->

**Priority 9 / ultrasound / Interson: step 2/3 complete.** Familiar imaging/events/profile handles now wrap one explicit supplied RF source. A separate optional Node entry receives the exact selected RF channel from an existing OpenIGTLink server. [RF/source audit](INTERSON.md) · [owned files](../../src/integrations/interson/README.md) · [step 2 audit](../../evidence/audits/interson-step2-audit.json).

## Use an existing gateway in a few lines

```js
import { createHealthApi } from 'health-codec/api';
import { intersonOpenIgtLinkDevice } from 'health-codec-node/interson';

const scan = createHealthApi({
  scan: intersonOpenIgtLinkDevice({
    host: '127.0.0.1',
    port: 18944,
    deviceName: 'IntersonRF',
    format: 'simpli-array-sdk2-rf',
  }),
}).device('scan');
await scan.start({});
const profile = await scan.getProfile();
const image = await scan.getImaging();
if (image.status === 'ok' && image.data.imaging) {
  console.log(image.data.imaging.samples, image.raw.native.message);
}
await scan.disconnect();
```

Use your authorized gateway's actual IP, port, IMAGE name and explicit native contract. These are **host configuration**. Generic setup is empty and cannot retarget the peer. Construction/import opens nothing. The route does not install or launch PLUS,.NET, USB drivers, an SDK or a scanner; it sends no GET/STT/STP/control messages. It receives a stream the host already configured. The source audit still distinguishes old SeeMore, SDK1 and Array SDK2 and the known PLUS Array RF byte-width mismatch.

For a worker-hosted HTTP demo, set `HEALTH_CODEC_INTERSON_HOST`, `HEALTH_CODEC_INTERSON_PORT`, `HEALTH_CODEC_INTERSON_IMAGE` and `HEALTH_CODEC_INTERSON_FORMAT`, then run `node node_modules/health-codec-node/examples/interson-server.mjs`. It prints a local URL and ephemeral token; an authorized client uses `connectHealthServer` then `client.start('scan',{})`. Set `HEALTH_CODEC_INTERSON_ORIGIN` explicitly for a browser origin and `HEALTH_CODEC_INTERSON_OWNER` for the demo owner. The trusted `interson-devices.mjs` registry keeps endpoint settings on the host and one physical-resource lease; no source opens until setup. The existing gateway must already be running.

For a sustained stream, use `scan.stream('events')` to retain every correlated RF frame, opaque message and native log/response. `stream('imaging')` selects RF and counts unrelated readings as ignored, using the canonical pull layer's bounded skip policy. There is one physical reader; two getters do not independently receive the same frame. No latest-value cache, background drain, reconnect, frame drop or native queue is added.

The packaged Node example is `node node_modules/health-codec-node/examples/interson-openigtlink.mjs <IP> <port> <IMAGE-name> <format>`. Keep sustained TCP/CRC/decoding work in an acquisition worker. The existing authenticated HTTP/socket server accepts the same device definition and host-owned setup; its worker receives native data without loading a scanner SDK. [Server guide](../api/SERVER.md).

## Plug in a native host or another application's pipeline

```js
import { createHealthApi } from 'health-codec/api';
import { intersonRfDevice } from 'health-codec/local/interson';

const scan = createHealthApi({
  scan: intersonRfDevice({
    format: 'simpli-array-sdk2-rf',
    open: ({ owner }, signal) => openYourAuthorizedSource(owner, signal),
  }),
}).device('scan');
await scan.start({ owner: selectedOwner });
for await (const reading of scan.stream('imaging')) {
  if (reading.status === 'ok')
    consume(reading.data.imaging, reading.raw.native);
}
await scan.disconnect();
```

`openYourAuthorizedSource` is the host's protocol/backend implementation, not an installed SDK supplied by this library. It returns this small structural contract:

```ts
interface Source<Native> {
  readonly format: 'simpli-array-sdk2-rf';
  read(
    signal: AbortSignal,
  ): Promise<
    | { kind: 'rf'; data: Uint8Array; native?: Native; done?: boolean }
    | { kind: 'event'; native: Native }
    | { kind: 'end' }
    | null
  >;
  close(): unknown | Promise<unknown>;
  // Any additional source methods keep their concrete types and JSDoc.
}
```

One read performs one native dequeue or receive. `null` is temporarily empty; `kind:'end'` is checked finite EOF. A final RF packet may set `done:true`; omitted `done` means more/live data. A successful end is retained, so repeated managed reads at EOF add no native I/O. An empty source never invents an all-zero RF frame. Common TCP playback may expose one null/done terminal reading because TCP cannot identify its final frame until the next receive.

RF `data` must be the complete selected callback, already valid in JS memory. The native host must copy pointers while valid and honor the abort signal; this wrapper cannot stop C++ code or synchronize a native producer writing asynchronously into its borrowed storage. Source format is checked at setup and before each read; switching a source to a different layout requires a new setup. Source close owns its detach/drain/resource lifecycle and may return `{forced:true}` when confirmation fails.

`openIntersonRfSource(setup,options,signal?)` provides the same bounded managed connection without a common API coordinator. It is useful when another server already owns request routing. The common factory adds familiar handles without taking away the native source's tools.

## Handles and expected data

| Handle | Result / behavior |
| --- | --- |
| `getProfile()` | Static selected format, storage dimensions, little-endian/native-count units and `route:'supplied-source'`; consumes no source reading and claims no model/firmware identity |
| `getImaging()` | One decoded RF frame with literal source-specific shape; opaque event packets are skipped/count as ignored |
| `getEvents()` | One complete correlated reading including RF/native DTO or a native event; preserves messages unrelated to the selected RF image |
| `stream('imaging' / 'events')` | Demand-driven same-cursor stream; finite done/end terminates it |
| `scan.api.connection()` | Managed `profile`, `read()`, `stats()`, `close()` and cleanup receipt |
| `scan.api.connection().api.source()` | The original concrete host source, including all additional methods and their JSDoc |
| `scan.api.lastCloseResult` | Original managed cleanup confirmation after disconnect or failed setup |

A native managed reading has `{kind,profile,frame,native,nativeRetainedBytes,done}`. `kind` is `rf`, `event`, `end` or `profile`; non-RF readings have `frame:null`. Common `raw` retains this whole reading. `data.imaging` is the existing complete RF frame with its exact `raw` and signed samples; `data.events` is the correlated reading itself. There is no unsupported sleep getter or guessed scanner-control method.

Concrete setup types, source methods and provider DTO fields survive inference. For example, a source returning `{native:{ticks:bigint,status:Uint16Array}}` gives those hints on `reading.raw.native`, while a literal Array format gives `lines:127` and `shape:readonly[127,2048]`. Host-origin clocks/units are copied as supplied; no acquisition timestamp is invented. Common receipt time remains a separate coordinator value.

Native raw source/protocol tools can read or write outside the managed workflow. Mixing those operations with a managed reader invalidates ordering or receive-only guarantees; they remain available for explicitly owned advanced workflows rather than being hidden. A source may expose a nonreading status/configuration tool without consuming frames.

## Metadata snapshots, memory and compute

RF bytes use the original decoder's independent owned snapshot. Native DTO values are snapshotted separately, so reused metadata arrays cannot silently change a delivered reading. Accepted values are plain own-data records, dense ordinary arrays, strings, booleans, numbers, bigints, null/undefined, ArrayBuffer, DataView and the standard numeric/bigint typed arrays. Native pointers, functions, class instances, custom typed-array subclasses, cycles, accessors, symbol/hidden fields and shared buffers reject. Convert unsupported backend classes into explicit DTO values at the host boundary; source tools retain the originals.

NaN, Infinity,-0, bigint clock words, undefined fields, string contents, ordered entries, typed-array scalar type and byte offsets remain intact. ArrayBuffer aliases are preserved: a full native wire message, body, pixel view and metadata view backed by one buffer require **one** buffer snapshot, not one copy per view. Full backing bytes count against the budget, including unrelated bytes behind subviews. Object identity is not a data contract; repeated record references are copied by value. Descriptors are frozen; returned binary views remain mutable. Changing one aliased returned view can change another.

| Source option | Default | Maximum / treatment |
| --- | --- | --- |
| `maxRetainedBytes` | 2 MiB RF result | 4 MiB; decoder raw/native-endian storage bound |
| `maxNativeBytes` | 64 KiB supplied source; 2 MiB Node gateway | 16 MiB; unique metadata backing/string allocations plus descriptor estimates |
| `maxNativeNodes` | 1,024 | 16,384 property/element/value visits; typed payload bytes are not per-sample nodes |
| `maxNativeDepth` | 8 | 16; cycles reject |
| `timeoutMs` | 15s | 300s per whole open/read operation |
| `closeTimeoutMs` | 2s | 30s confirmation budget |

Common factories also expose `emptyPollMs` (default 10 ms, max 1000), `maxEmptyPollMs` (default 250 ms, max 5000 and at least the initial wait), and `maxSkippedReadings` (default 64, max 4096) for empty-pull backoff and filtered native events. These do not apply to standalone managed `read()`, which performs one source pull. Use `events` for all correlated packets.

These are explicit buffer/tree bounds, not exact heap measurements. Input/native queue, temporary decode/copy buffers, consumer-held histories, protocol buffers and transport serialization are additional costs. Undefined/absent native metadata retains no metadata payload bytes. No metadata getter, toJSON or custom iterator is called. Synchronous copying/validation is bounded but not preempted midway by AbortSignal; choose worker ownership and budgets for sustained work.

The canonical structural owner now supplies the same late-open fencing, one-operation lease, deadlines, abort and idempotent bounded-close logic to file readers and supplied sources, with each retaining its own error policy. Busy reads reject without faulting the active read. Late results cannot increment frame counters or deliver a frame after cancellation. A noncooperative source remains fenced and returns `forced:true` when cleanup cannot be confirmed; cleanup still follows its late completion. An opener's existing unconfirmed native cleanup receipt survives exception sanitization rather than being overwritten by a clean wrapper close.

`connection.api.cleanupConfirmed` becomes true only after actual clean release, including late acknowledgement after an earlier forced receipt. The original receipt stays unchanged. Reusing the same common device definition is blocked while previous ownership is unconfirmed; this also applies after failed setup. A new definition is not a global resource lock: hosts must not bypass uncertain ownership by creating another definition for the same hardware.

`IntersonRfError.code` includes input/format/capacity/invalid-output, busy/closed/aborted/deadline/source-error and sanitized gateway checksum/truncated/unsupported/transport codes. Failed setup carries `closeResult`; source errors do not expose arbitrary native exception strings. Common handles report native faults as `source-error`; low-level calls retain their concrete error codes and cleanup details. A cleanup receipt describes confirmation, not proof that hardware has stopped emitting energy.

## Exact OpenIGTLink selection and raw preservation

`health-codec-node/interson` is optional. `connectIntersonOpenIgtLink(options)` exposes a low-level source with `api.connection()` returning the full existing protocol connection/byte-port tools. `intersonOpenIgtLinkDevice(options)` pins those settings in the common definition. Both use the existing [OpenIGTLink codec/TCP owner](OPENIGTLINK.md), including CRC, metadata bounds, active partial-message deadlines and native socket cleanup.

Low-level `read(signal)` enforces one pending receive. Competing reads reject `busy` without closing or cancelling the active reader. Abort listeners live for one read only; cancelling a completed call cannot terminate a later call. Aborting an active receive closes that source rather than leaving a competing background reader.

Only the exact selected IMAGE name is treated as RF, with **INT16, one component, full2048×241×1 or 2048×127×1** payload and zero subvolume offset. Partial/cropped updates, byte-wide PLUS Array RF, other scalar types and wrong dimensions fail instead of being relabeled, assembled or truncated. A device name alone never establishes scanner provenance or firmware compatibility; the host must establish the selected server's output contract.

Little-endian pixels pass directly to the callback decoder. Big-endian pixels are explicitly byte-swapped into callback order. In both cases `native:{message,readTimeMs}` retains the **full original** decoded message and wire bytes, including original pixel endian, all native metadata entries, geometry and exact timestamp words. No source-clock synchronization, geometry normalization, scan conversion, RF-to-brightness, filtering or sample-rate inference occurs. The provider's host read time remains separate.

Unselected images, transforms and opaque messages become event packets; they are available through `getEvents` rather than silently discarded. Their complete native messages still need to fit the configured metadata budget. The underlying protocol has independent body/chunk/message/metadata/buffer and socket timeout limits. `maxBodyBytes` is not the same as `maxNativeBytes`, the RF result bound or a network-server response allowance.

The TCP link is an explicit IP/port receive transport; it supplies no TLS, user authentication or scanner/owner consent. Put any authorization/encryption in the host's selected deployment path. The authenticated worker/HTTP wrapper is a separate application boundary. Its common wire format can serialize overlapping raw/sample/native views separately, so this is not a zero-copy network claim. Default RPC budgets apply even when a larger source buffer is valid locally; do not pass invented response-limit options or assume a large local RF result guarantees it fits a remote response.

## Validation and remaining work

Sixteen new core-source checks cover exact setup/hints, profile-without-read, owned native metadata/buffer aliases, all standard typed scalars, opaque events, finite/empty states, bounds, malformed metadata, one-reader leases, deadline/abort/late setup, forced cleanup, blocked restarts until late cleanup confirmation and 129 demanded RF frames with zero decoded history. Eight actual loopback TCP checks cover fragmented/native/big-endian RF, unselected/opaque events, malformed selected scalar/subvolume, host-pinned setup, abort/cleanup and integrity codes. Ninety-six affected file/pull/RF and OpenIGTLink regressions pass; the full suite was not rerun.

Strict consumers retain native DTO and source/port tools. Actual browser module-worker, authenticated acquisition-worker HTTP with a real loopback TCP source, core-only offline installation and core+Node gateway offline installation pass without optional backends. Decoder-only selection remains2,083 bytes; the common source selection is 28,826 bytes before minification, with no other profile/Node/vendor backend imported. Package checks exclude vendor binaries and reference sources.

## Final audit and supported boundary

The selected software scope is **3/3 complete**, with direct USB/managed-SDK acquisition still partial/access-gated. The two final reader-ownership checks and 120 existing affected checks pass. Independent Python standard-library header-v2 fixtures traverse actual TCP and the common getter: all 753,664 signed RF samples, 22 native metadata entries, full wire/pixel hashes, duplicate keys, opaque encodings, extension bytes, non-unit geometry and the maximum unsigned 64 clock agree. The fixture verifies all 38 pinned source snapshots; it never runs a vendor implementation.

| Layer | Implemented contract | Host responsibilities and limits |
| --- | --- | --- |
| Native callback | Explicit241×2048 SDK1 or 127×2048 Array signed 16 little-endian snapshot | Copy while the native pointer is valid; pin SDK/model/firmware and actual active beams. No direct USB/.NET binding is supplied. |
| Supplied source | One demanded read, finite EOF, empty/event delivery, concrete native `.api` and bounded snapshots | Keep callback bytes stable until snapshot completion; own native queues/threads and report overflow in native metadata. No wrapper prefetch, history or hidden acquisition loop. |
| Metadata | Whole unique backing allocations copied once, aliases/offsets preserved, plain value trees bounded | Full source allocations count even for tiny views. Object graphs freeze; typed bytes remain consumer-owned and mutable. These are allocation estimates, not an exact heap cap. |
| TCP gateway | Explicit peer/name/format, receive-only full INT16 RF, original header1/2 data and all metadata retained | Run an authorized compatible producer separately. A channel name cannot establish SDK identity, device ownership, patient identity, calibration or TLS. Use trusted transport/tunnelling as needed. |
| Clocks/geometry | Full native header clock, message ID, metadata timestamps, geometry and host `readTimeMs` retained separately | Header time and metadata can disagree or contain zero placeholders. No acquisition-clock calibration, device synchronisation, axis normalisation or physical scaling is inferred. |
| Cancellation | Per-read aborts, bounded managed cleanup, late-open/read fencing, stable original receipts and late clean confirmation | `forced:true` means cleanup remains unconfirmed. Same-definition restart stays blocked until actual clean release; separate definitions/processes need host resource ownership. A receipt does not prove a scanner stopped transmitting. |
| Browser/worker | Pure browser callback/source entry; optional worker-owned TCP/demo server | Browser JavaScript cannot open a raw TCP socket. The Node route uses only built-ins and selected core modules; no import installs or launches a scanner backend. |
| HTTP/socket bridge | Existing authenticated owner/device registry and request/stream tools | Local RF/native budgets and RPC message budgets are separate. The demo defaults to 8 MiB RPC; overlapping typed views can serialize separately. A16 MiB local metadata allowance does not promise remote delivery. |

Direct SeeMore/SDK1/Array acquisition requires the exact approved vendor assemblies, drivers, model/firmware and a validated host lifecycle. Ambiguous Array B-mode and PLUS byte-wide RF output remain separate contracts; they are not silently promoted to full signed RF. No C++/CLI class is treated as a C ABI, no SDK is redistributed, and no import/connect call issues scan controls. Current physical models, platform builds and live deployments remain priority 1, last.

Machine-readable evidence: [final audit](../../evidence/audits/interson-final-audit.json). The step 1 and step 2 audits retain their original evidence rather than being rewritten as broader coverage. Remaining ultrasound candidates require vendor/site contracts; the numbered queue advances to priority 10.

**Step 3 remains:** final resource/clock/ownership/package/gateway audit and explicit native/model access follow-ups. Direct USB/.NET/vendor runtime acquisition, older SeeMore layouts and ambiguous Array B-mode transformations remain unimplemented. Physical/current firmware/clinical calibration/platform acceptance stays priority 1, last.
