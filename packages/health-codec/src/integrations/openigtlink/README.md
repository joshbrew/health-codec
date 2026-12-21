# OpenIGTLink image/volume/transform streams

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/OPENIGTLINK.md) · [API reference and types](#api-reference-and-types)

**Receive images and position updates from imaging software.** Start the sender and give the Node reader its network address and port.

**External resources** · [OpenIGTLink source](https://github.com/openigtlink/OpenIGTLink/blob/94244fed7051e00cbcd4c341a7d7656be8ac404a/Documents/Protocol/header.md)

<details>
<summary>Supported formats and testing limits</summary>

Read-only IMAGE/TRANSFORM/opaque messages over TCP

Independent CRC/metadata/scalars and owned worker framing. Actual PLUS/Slicer/scanner and encrypted deployment acceptance pending.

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

**Receive an image**
1. Run the Node example on a computer that can reach the approved image sender. Set its address and port. Supply `consumeImage` to handle incoming image bytes.
2. Open the [code example](../../../docs/imaging/OPENIGTLINK.md#minimal-image-workflow) and supply those inputs.
3. Check the result. Image bytes and dimensions as the sender produces frames.

## Setup

### Open the protocol session

Use the native demand-driven message session for image/transform/unknown messages; supply an explicit pullDevice projection when a semantic getter is needed.

[Requirements and supported operations](../../../docs/imaging/OPENIGTLINK.md)

Entry points · `health-codec/clinical/openigtlink` · `health-codec-node/openigtlink`

<!-- end overview -->

See [the guide](../../../docs/imaging/OPENIGTLINK.md), [MRI/ultrasound coverage](../../../docs/imaging/IMAGING.md) and [route manifest](integration.json). `codec.ts` owns header1/2 framing,CRC64,protocol3 metadata,IMAGE scalar/subvolume bytes,TRANSFORM matrices and explicit pixel conversion. Public import: `health-codec/clinical/openigtlink`. No connection/backend starts on import.

The matching [optional Node folder](../../../../health-codec-node/src/integrations/openigtlink/README.md) owns the TCP reader and native `.api.port`; no external backend dependency is added. Vendor/model access,source clocks,geometry/calibration,clinical identity and actual device acceptance remain explicit host work. The protocol does not classify a stream as MRI or ultrasound.

<!-- generated driver guide -->

## OpenIGTLink image, volume and transform streams

`health-codec/clinical/openigtlink` is an independent browser/Node/worker codec. `health-codec-node/openigtlink` adds an optional read-only TCP reader using the existing owned byte port. Neither installs an imaging SDK, PLUS, Slicer, Python, a renderer or reconstruction backend. The [MRI/ultrasound map](../../../docs/imaging/IMAGING.md) distinguishes this protocol coverage from actual scanner/model access.

## Minimal image workflow

```js
import { connectOpenIgtLink } from 'health-codec-node/openigtlink';
import { openIgtPixelValues } from 'health-codec/clinical/openigtlink';

const imaging = await connectOpenIgtLink({
  host: approvedGatewayIp,
  port: configuredPort,
});

try {
  for await (const { message, readTimeMs } of imaging.messages) {
    if (message.kind === 'image') {
      await consumeImage(message.pixelBytes, {
        size: message.size,
        subvolume: message.subvolume,
        components: message.components,
        scalar: message.scalarName,
        endian: message.endian,
        coordinates: message.coordinateSystem,
        matrix: message.matrixColumnTriplets,
        clock: message.header.timestamp,
        readTimeMs,
      });
      // Optional allocation only when numeric processing needs it:
      // const values = openIgtPixelValues(message);
    }
  }
} finally {
  await imaging.close();
}
```

The gateway address, port, authorization and consumer are host configuration. The protocol does not establish a patient, clinical owner, scanner model or modality from `deviceName`. IMAGE can carry ultrasound-like frames, MR-like volumes or other imaging data; no `MR`/`US` label is inferred. Configure the actual sender's authorized push stream. The reader sends no GET/STT/STP/control messages and does not start a scan.

Browsers/workers that already receive ordered bytes use `createOpenIgtLinkDecoder(options?)` and `push(bytes)`. A batch returns `{status:'ok', messages, pendingBytes}` or `{status:'error', messages, pendingBytes:0, error}`. Earlier complete messages survive later damage. Handle them and then the error; no resynchronization or hidden dropping occurs. `finish()` checks EOF, `reset()` explicitly starts a new stream boundary, and `stats()` reports pending/allocated/expected bytes and failure. `decodeOpenIgtLink(bytes, options?)` handles exactly one full message and rejects trailing bytes. Browsers still need a host-provided authorized transport; the codec does not open TCP from a browser.

## Typed native output

All messages expose `header`, exact owned `raw`, `body`, type-specific `content` and optional `extended`. Structural objects/arrays are frozen; byte arrays remain owned mutable data and should be treated as immutable. Public single-message decode copies only the visible input bytes. The streaming decoder allocates one bounded exact frame after validating its58-byte header, fills it once, then hands its storage to the output. Body/content/pixel/metadata byte views share that raw buffer.

| Form | Expected fields / interpretation |
| --- | --- |
| Header | Version 1 or 2, native ASCII type/device name, exact body size and CRC64 |
| Timestamp | `{raw:bigint, seconds:number, fraction:number, used:boolean}`; 32-bit seconds/fraction retained; zero marks unused. No Date conversion, clock correction or synchronization claim |
| Header1 | Protocol1/2 body content, without an extended header |
| Header2 | Protocol3 extended header, content, metadata header and key/value payload; header and protocol version are distinct concepts |
| Extended header | Declared size, metadata sizes, message ID, full original extended-header bytes (including extra bytes), metadata-header bytes |
| Metadata | Ordered `{key, encoding, keyBytes, valueBytes}` entries; duplicate keys and unknown MIBenum value encodings survive. No implicit text decoding or map collapse |
| IMAGE | `kind:'image'`, image-body version 1, scalar code/name, component count, pixel endian, RAS/LPS, full dimensions, 12 native matrix floats, subvolume offset/size, raw pixel view and scalar value count |
| TRANSFORM | `kind:'transform'`, exact48-byte body and 12 native network-order matrix floats. No coordinate-system flag, tool frame, registration or patient association is invented |
| Other types | `kind:'unknown'`, validated envelope/CRC/metadata plus exact opaque content. No guessed status/control/tracking decoder or command execution |

IMAGE supports all eight declared scalar codes:2/int8, 3/uint8, 4/int16, 5/uint16, 6/int32, 7/uint32, 10/float32, 11/float64. Header numerics are big-endian; pixel endian is separately1/big or 2/little. Components remain fully interleaved. Two components are not automatically a complex MRI sample, and three/four components are not automatically RGB/RGBA. Raw pixel count must exactly match subvolume dimensions × components × scalar width. Dimensions are positive, and subvolume bounds must fit the full declared size. No full-volume allocation or assembly occurs for partial updates.

`matrixColumnTriplets` preserves the 12 floats in wire order: three axis triplets followed by the native position triplet. The IMAGE documentation describes the position as image center; source helper terminology also uses origin. No voxel-corner origin, DICOM orientation transform, RAS/LPS flip, orthonormalization, spacing normalization, calibration or registration is derived. Native NaN/Infinity geometry survives and is not asserted to be usable geometry. TRANSFORM likewise retains its column triplets without assigning an unstated coordinate convention. A host must audit the actual sender's geometry contract.

`openIgtPixelValues(image)` is an explicit conversion to a **new** native-order typed array. Matching byte order uses one bulk byte copy; other byte order uses a bounded byte swap, preserving exceptional float bit patterns. It does not modify the wire pixels, rescale intensities, calculate MRI magnitude/phase, beamform ultrasound RF/IQ, interpolate volumes or render images. Keeping raw pixels avoids this allocation entirely.

## Integrity, memory and compute boundaries

CRC64/ECMA-182 is always checked across the entire declared body, including protocol3 extended/metadata bytes. `openIgtCrc64(body)` exposes the same checksum (maximum 256 MiB). It uses a lazily built2 KiB table and two32-bit lanes, with no per-byte BigInt allocation. A checksum verifies transport integrity, not sender authentication. Unsupported header/body versions, inconsistent metadata layouts and native scalar/geometry flags fail explicitly.

| Limit | Default | Range / behavior |
| --- | --- | --- |
| Body | 64 MiB | 0–256 MiB; uint64 checked before allocation/Number conversion |
| Input chunk | 1 MiB core /64 KiB Node | 1 byte–16 MiB |
| Completed messages per push | 64 | 1–4096; further bytes after the quota fail capacity |
| Metadata entries | 256 | 0–4096 |
| Metadata header + data | 1 MiB | 0–16 MiB |
| Node native buffering | 1 MiB | 64 KiB–16 MiB; inherited byte-port backpressure/overflow checks |
| Connect deadline | 10s | 1 ms–300s |
| Active read inactivity | 30s | 1 ms–300s |
| Partial-frame active network wait | 30s | 1 ms–300s, cumulative; trickling bytes do not restart it |
| Close confirmation | 2s | 1 ms–30s; `forced:true` means unconfirmed native cleanup |

The framer reserves the bounded whole frame after its valid header arrives; a peer can therefore reserve its configured body ceiling before sending the full body. Choose per-peer budgets and connection counts for your workload. Only one frame is assembled at a time; completed batches are bounded by input size/prior partial frame and message quota. Outputs retained by your application, parsed geometry, optional converted pixels, native/kernel buffers and worker-transfer ownership add their own memory costs. This is not arbitrary-size image streaming with constant memory.

The Node reader has one pending `next()` and no internal message-request queue. Await downstream processing before pulling again. Consumer pauses do not run read/frame timers. Breaking/returning the iterator, explicit close, source errors, abort or EOF releases its owned port. Explicit close/abort fences buffered output; abort also releases an allocated partial frame immediately while the consumer is paused. Fatal checksum/format/capacity failures close the source, retain earlier complete messages for inspection and then throw. Synchronous CRC/parsing is not preempted mid-call by AbortSignal: use an owning worker and explicit frame budgets for large images. There is no automatic reconnect, retry, latest-frame dropping or frame-time synchronization.

The TCP route takes an explicit IP literal and port. It is unencrypted and performs no clinical/user authentication. A trusted local gateway or a separately authenticated/encrypted host transport is required by your deployment contract; no TLS, scanner SDK or hospital trust is inferred. The codec can be used with other authorized transports supplied by the host. Native `.api.port` retains exact raw byte-port methods; its explicit writes can issue controls and are outside the managed read-only workflow. Direct native reads/writes can invalidate ordering/ownership guarantees.

`OpenIgtLinkError` exposes fixed data-free messages and typed codes `input`, `format`, `unsupported`, `capacity`, `checksum`, `truncated`, `failed`, `closed`, `busy`, `aborted`, `deadline`, `transport`. Device names, image data and metadata are retained only in actual outputs, not exception strings. Closing does not erase caller-owned data.

## Workers, demo and evidence

Run `node packages/health-codec-node/examples/openigtlink-demo.mjs`. A finite loopback sender supplies an8×8 uint8 ultrasound-like image and a4×3×2 int16 MR-like volume. One worker owns TCP, CRC, parsing and optional pixel conversion. It reports only synthetic sizes/types and exits after cleanup. No vendor, scanner, patient data or backend install is involved. It is a protocol demo, not a scanner simulator or actual modality validation.

Use the same ownership pattern for a sustained gateway. Transfer `message.raw.buffer` once when sending a decoded message to another worker/UI: raw/body/content/pixels/metadata share that storage. Geometry arrays are small separate buffers; do not transfer the same raw buffer multiple times or use the detached sender's views. Pixel conversion/filtering/reconstruction should be selected explicitly in the worker that owns the buffers. No image renderer or GPU backend is imported by this codec.

Validation uses 37 independently generated Python-stdlib packets, a known CRC check vector and independent bit-at-a-time CRC fixture, 22 codec tests and 12 actual TCP/worker tests. All scalar/endian/header variants, raw/metadata ownership (including >64 KiB metadata), malformed/bounded frames, every split position, truncation, deadlines and cancellation are checked. Strict public consumers check image/transform/opaque discrimination. Physical PLUS/Slicer/scanner compatibility, RF/IQ/k-space access, clinical calibration and maximum sustainable frame rate remain unvalidated.

Audited OpenIGTLink commit `94244fed7051e00cbcd4c341a7d7656be8ac404a`: [header/metadata specification](https://github.com/openigtlink/OpenIGTLink/blob/94244fed7051e00cbcd4c341a7d7656be8ac404a/Documents/Protocol/header.md), [IMAGE](https://github.com/openigtlink/OpenIGTLink/blob/94244fed7051e00cbcd4c341a7d7656be8ac404a/Documents/Protocol/image.md), [TRANSFORM](https://github.com/openigtlink/OpenIGTLink/blob/94244fed7051e00cbcd4c341a7d7656be8ac404a/Documents/Protocol/transform.md) and [reference envelope packing](https://github.com/openigtlink/OpenIGTLink/blob/94244fed7051e00cbcd4c341a7d7656be8ac404a/Source/igtlMessageBase.cxx). Runtime implementation/artwork are independent; no reference source, PLUS/Slicer runtime or vendor binary is bundled. [Machine evidence](../../../evidence/coverage/openigtlink-coverage.json), [route manifest](integration.json).

### Independent pyigtl preflight

From the repository root after building Health Codec, install `pyigtl` in a Python virtual environment and pass that interpreter to the example. For an installed Node package, the two scripts are also available in its `examples` directory.

```powershell
python -m venv .venv-igtl
& .venv-igtl/Scripts/python.exe -m pip install pyigtl==0.3.4
node packages/health-codec-node/examples/openigtlink-pyigtl-preflight.mjs .venv-igtl/Scripts/python.exe
```

On macOS or Linux, use `.venv-igtl/bin/python` for the interpreter. Python is only needed for this opt-in example. The Node receiver uses the public package entry point and has no Python dependency.

The independent sender builds four synthetic packets on a temporary localhost port. The receiver checks exact pixels for a header-v1 2D frame and a header-v2 3D volume, native geometry and fixed-point timestamps, message ID and metadata bytes, a TRANSFORM matrix, an opaque STRING, and orderly EOF. The pyigtl 0.3.4 sender raises an encoding error on non-ASCII metadata values, so this preflight uses ASCII. The codec tests separately verify preservation of UTF-8 metadata bytes. PLUS, 3D Slicer, real scanners, and sustained imaging rates remain separate acceptance checks. [pyigtl 0.3.4](https://pypi.org/project/pyigtl/0.3.4/).

## Cleanup

Finish or cancel pending reads. Release any session, listener or transport your app opened. A standalone message parser has no connection to close.

<!-- generated API reference -->

## API reference and types

`health-codec-node/openigtlink` · [Type declarations](../../../../health-codec-node/src/openigtlink.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `connectOpenIgtLink` | Host and port | Iterate over messages with their read times. Close the link when finished. |

`health-codec/clinical/openigtlink` · [Type declarations](../../../dist/clinical/openigtlink.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `openIgtPixelValues` | A message whose kind is image | A numeric copy of the pixel values. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  connectOpenIgtLink,
} from 'health-codec-node/openigtlink';
import type {
  openIgtPixelValues,
} from 'health-codec/clinical/openigtlink';

type LinkArgs = Parameters<typeof connectOpenIgtLink>;
type Link = Awaited<ReturnType<typeof connectOpenIgtLink>>;

type PixelsArgs = Parameters<typeof openIgtPixelValues>;
type Pixels = Awaited<ReturnType<typeof openIgtPixelValues>>;

type Messages = Link['messages'];
~~~

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
