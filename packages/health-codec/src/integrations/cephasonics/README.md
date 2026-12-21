# Cephasonics observed CHCAP12 decoder; CuSDK/US-Server access gated

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/CEPHASONICS.md) · [API reference and types](#api-reference-and-types)

**Unpack ultrasound samples from a CHCAP12 capture.** Supply a supported packed 12-bit payload. Direct scanner access requires a separate SDK.

**External resources** · [SUPRA reader](https://github.com/IFL-CAMP/supra/blob/d960f9d344a60430ef2c24e62f67ac7331e092e1/src/SupraLib/InputOutput/UsIntCephasonicsCc.cu)

<details>
<summary>Supported formats and testing limits</summary>

Observed CHCAP12 payload decoder

Selected packed12 decoder checked. Direct CuSDK/US-Server ABI, connection and schema remain access-gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Try the example with the included test bytes first. Run it in a JavaScript module. The console shows how the decoder groups the fields. Use real device bytes for actual readings.

## Setup

### Supply the bytes to decode

Pure pinned SUPRA-observed64-channel CHCAP12 payload decode only. Direct CuSDK/US-Server connection requires exact approved SDK headers/server schema;no device lifecycle or network ABI is guessed.

[Requirements and supported operations](../../../docs/imaging/CEPHASONICS.md)

Try one beam with one sample on each of 64 channels. The console should show the dimensions and 64 values. Use the beam and sample counts from your capture when replacing the test bytes.

~~~js
import { decodeCephasonicsChcap12 } from 'health-codec/local/cephasonics';

const bytes = new Uint8Array(96);
const frame = decodeCephasonicsChcap12(bytes, { beams: 1, samples: 1 });

console.log(frame.shape, frame.samples);
~~~

## Cleanup

Decoding a frame opens no connection. Stop your input loop and close the port or device you used to supply bytes.

Entry points · `health-codec/local/cephasonics`

<!-- end overview -->

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Native packed capture protocol">

[Guide and access boundaries](../../../docs/imaging/CEPHASONICS.md) · [route manifest](integration.json) · [source pins](source.json) · [provenance](NOTICE.md).

`types.ts` and `packed12.ts` own the independent SUPRA-observed64-channel CHCAP12 decoder. The selected public entry is `health-codec/local/cephasonics`. It does not connect to a system, assemble platforms/subframes, import CUDA/CuSDK/SUPRA or infer native headers/clock/units. It preserves owned raw bytes and supports explicit decoded-output reuse.

Direct CuSDK requires exact approved vendor C++ declarations/libraries and data ownership/release semantics. US-Server requires its versioned transport/auth/framing/schema contract. The reviewed public sources establish architecture and an older observed packing,not a current device/server ABI. Those routes stay gated rather than advertising empty device handles.

<!-- generated driver guide -->

## Cephasonics observed CHCAP12 and direct-access boundaries

**Priority 9 / ultrasound / Cephasonics: source review, selected decoder and final audit complete; direct CuSDK/US-Server access remains gated.** `health-codec/local/cephasonics` independently decodes one specifically observed64-channel packed12-bit CHCAP payload. It is not a current CuSDK C++ ABI, a server client or brand-wide device support. No SDK, SUPRA, CUDA, Node/Python backend or other profile is loaded. [Owned folder](README.md) · [source pins](source.json) · [audit](../../../evidence/audits/cephasonics-audit.json) · [ultrasound queue](../../../docs/imaging/ULTRASOUND.md).

```js
import { decodeCephasonicsChcap12 } from 'health-codec/local/cephasonics';

// Use dimensions established by your exact capture source, not a guessed header.
const frame = decodeCephasonicsChcap12(packedPayload, { beams, samples });
console.log(frame.shape); // [beams,64,samples], sample-fast channel rows.
console.log(frame.samples); // Int16Array of signed12 native digital counts.
console.log(frame.raw); // Independent exact packed-byte snapshot.
```

This selected format is based on [SUPRA's pinned Cephasonics input kernel](https://github.com/IFL-CAMP/supra/blob/d960f9d344a60430ef2c24e62f67ac7331e092e1/src/SupraLib/InputOutput/UsIntCephasonicsCc.cu) and its [CHCAP processor](https://github.com/IFL-CAMP/supra/blob/d960f9d344a60430ef2c24e62f67ac7331e092e1/src/SupraLib/InputOutput/UsIntCephasonicsCcProc.cpp). They show a64-channel packed capture and platform/subframe callbacks, not a public SDK struct declaration package or US-Server schema. A current firmware/model cannot be identified from payload length or these older source paths. Only select this decoder after establishing that your capture uses exactly this packing. Do not pass an arbitrary TCP chunk, a SUPRA decoded int16 recording, an already-unscrambled payload or a modern capture with a different ADC format.

## Exact input/output contract

For each beam, each sample contains96 bytes:16 consecutive6-byte groups, with four little-endian signed two's-complement12-bit values per group. Input order is beam, sample, packed channel group. Physical16-channel blocks arrive in order0..15, 32..47, 16..31, 48..63. The decoder sign-extends and restores physical channel rows without voltage scaling or bit shifts that change amplitude. Output index is `(beam*64 + channel)*samples + sample`; contiguous per-channel views are available with ordinary `subarray`.

The source must contain exactly `beams*samples*96` bytes. There is no implicit header/trailer, row padding or partial-packet carry. Input dimensions are nonnegative safe integers up to signed 31-bit maximum, with bigint products checked before allocation. Empty axes preserve shape and return immediately; they cannot create huge empty loops. Wrong byte length rejects, including trailing bytes. Shared producer/output buffers reject rather than racing a snapshot. Options are plain own data properties; accessors and unknown fields reject without being evaluated.

| Returned field | Meaning |
| --- | --- |
| `format` | Fixed `supra-cephasonics-chcap64-packed12`, an explicit observed contract, not firmware detection |
| `beams`, `channels:64`, `samplesPerChannel` | This one payload's shape |
| `shape`, `order` | `[beams,64,samples]`, `beam-channel-sample` |
| `unit` | `native-adc-counts`; no physical calibration is inferred |
| `samples` | Signed 16 storage containing native 12-bit values [-2048, 2047] |
| `raw` | Owned exact packed bytes; does not retain unrelated source backing bytes |
| `retainedBytes` | Raw snapshot plus full decoded backing buffer, not an exact engine heap estimate |
| `reusedOutput` | Whether caller-owned output was supplied |

Frame/shape descriptors are frozen; sample/raw arrays remain caller-owned and mutable. No source timestamp, epoch, sample rate, probe element mapping, frame/subframe number, platform ID, TGC, trigger/encoder data or calibration is invented. Retain actual source metadata alongside the result in your acquisition callback. One decoder call handles one platform payload; it does not guess when multiple platforms/subframes form a complete frame, reorder their arrival, fill missing data or repeat previous samples.

## Output reuse and compute limits

```js
const output = new Int16Array(beams * 64 * samples);
// For each subsequent complete payload with the same shape:
const frame = decodeCephasonicsChcap12(nextPayload, {
  beams,
  samples,
  output,
});
// Consume/copy what you need before reusing output again.
```

Supplying output avoids decoded-array allocation and exposes that exact array in `samples`. Earlier frames using the same array observe subsequent writes. There is no implicit cache/pool/history. Input/output overlap is supported because the packed bytes are snapshotted before decoded writes. Source ownership still requires one packed-byte copy; reuse is not a claim of zero-copy transport. Run large decodes on your selected acquisition worker. This module starts no worker/thread, timer, GPU task or background poller itself.

`maxValues` defaults 4,194,304 and allows0..67,108,864 decoded values. `maxRetainedBytes` defaults 64 MiB and allows0..256 MiB. Both are checked before copying/allocating/writing. A supplied output must be exactly the requested signed 16 length; its **entire backing buffer** counts against retention, including unrelated bytes behind a subview. A fresh result retains3.5 bytes per decoded value (1.5 raw+2 decoded), plus small bounded descriptor/offset storage. Caller-retained histories and the caller's original source allocation remain under host control. `CephasonicsCodecError.code` distinguishes input, format and capacity failures. No credentials or clinical byte dumps appear in its messages.

## Why direct access is still gated

The [manufacturer software page](https://www.cephasonics.com/software.html) describes raw-channel through image acquisition, C++/Python integration, xScan and scheduling interfaces, and links SUPRA as a third-party tool. The [US-Server page](https://www.cephasonics.com/dataserver.html) describes RPC/stream separation around CuSDK. These reviewed pages provide architectural scope, not a versioned protocol/ABI contract sufficient to implement a compatible client.

The pinned SUPRA build expects a separately installed CuSDK tree and vendor C++ headers/libraries. Its references to `ScanData`, `DataProcessor` and platform handles do not define their binary layout, lifetime, current release compatibility or a C-callable ABI. Historical commented cqlink/protobuf library names do not establish a current server protocol. No guessed REST routes, WebSocket messages, symbol offsets, startup defaults or native SDK controls are shipped. Consequently this entry exposes a decoder, not empty `getImaging`/login/device handles pretending to connect.

To implement direct access, the next source package needs:

- Exact CuSDK/platform/firmware versions, authorized headers/libraries and examples, receive callback/record definitions, pointer release/threading semantics, error/status logs and supported process/OS requirements.
- For US-Server: transport and framing, authentication/owner/device targeting, message/schema versions, data/measurement units, flow control, disconnect/recovery behavior and representative unmodified responses.
- For platform/subframe assembly: exact IDs, sequence boundaries, loss/duplicate policy, sample representation and native clocks; for physical meaning: calibration, element/probe mapping and source unit definitions.
- For external events: the [manufacturer describes synchronization and optional encoder observations](https://www.cephasonics.com/remote.html), but their concrete versioned payload/clock schema is also needed. They must not be fabricated from host receipt time.

No vendor messages or permissions are requested automatically. The user's approved workflow is to record missing access/contracts and continue to the next candidate. Direct acquisition/transmit/trigger controls remain separate from this read-only payload decoder. Physical/current firmware acceptance remains priority 1, last.

## Validation and next candidate

Ten focused tests cover all 4096 signed 12 patterns in all four positions across 64 channels, multibeam ordering, source subviews, raw ownership, reusable/overlapping output, huge empty shapes, product/retention bounds, malformed inputs/shared memory and 4097 packets through one reused output. Strict consumer hints expose the complete selected data shape and reject invented timestamps/connect methods/unsigned output.

An independently compiled, hash-checked SUPRA kernel agrees on 312,896 values across eight inputs. A temporary scalar C++ harness supplies CUDA thread indices without changing its packing expressions; no CUDA runtime or vendor SDK is used. The upstream source/generated C++/executable/data are not redistributed. Actual browser module-worker and isolated offline core-only installation proofs pass. The selected unminified browser module is 3,468 bytes with no other profiles/backends. This validates the observed byte contract, not live CuSDK/US-Server interoperability or physical calibration.

Cephasonics is **partial/gated** overall: source audit and selected decoder are complete, direct access is pending the contracts above. Priority 9 continues with **TELEMED's public SDK/data access review**. SUPRA decoded-file playback is a separate feasible future format route, not the packed native payload implemented here.

<!-- generated API reference -->

## API reference and types

`health-codec/local/cephasonics` · [Type declarations](../../../dist/local/cephasonics.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `decodeCephasonicsChcap12` | Capture bytes and the beam and sample counts | The decoded shape and samples. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  decodeCephasonicsChcap12,
} from 'health-codec/local/cephasonics';

type FrameArgs = Parameters<typeof decodeCephasonicsChcap12>;
type Frame = Awaited<ReturnType<typeof decodeCephasonicsChcap12>>;
~~~

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
