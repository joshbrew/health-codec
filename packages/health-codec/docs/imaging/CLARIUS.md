# Clarius native recordings and SDK routes

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal native and common use](#minimal-native-and-common-use)
- [Native wire/file layout](#native-wirefile-layout)
- [Resources,errors and cleanup](#resourceserrors-and-cleanup)
- [Separate products and remaining work](#separate-products-and-remaining-work)
- [Validation and package selection](#validation-and-package-selection)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/serial.svg" width="28" height="28" alt="Native recording protocol">

**Priority 9 / ultrasound / Clarius: selected baseline 3/3 complete.** This guide covers already-decompressed native Research `.raw` files. The [sidecar guide](CLARIUS-SIDECARS.md) covers metadata/geometry, complete recorded IMU and per-frame TGC. [Cast callbacks](CLARIUS-CAST.md) and the [optional native SDK host/final audit](CLARIUS-NATIVE.md) are separate selections; Solum OEM remains a separate access-gated contract. [Owned folder](../../src/integrations/clarius/README.md) · [manifest](../../src/integrations/clarius/integration.json) · [source pins](../../src/integrations/clarius/source.json) · [raw evidence](../../evidence/audits/clarius-step1-audit.json) · [sidecar evidence](../../evidence/audits/clarius-step2-audit.json) · [candidate queue](ULTRASOUND.md).

## Minimal native and common use

```js
import { openClariusRaw } from 'health-codec/files/clarius';

const recording = await openClariusRaw(selectedFile, { kind: 'iq' });
const reading = await recording.read();
if (reading.frame) {
  console.log(reading.frame.timestampNs, reading.frame.shape);
  console.log(reading.frame.samples); // Int16Array,I/Q interleaved;no conversion.
  console.log(reading.frame.rawHeader, reading.frame.raw);
}
await recording.seek(100);
const frame = await recording.readFrame(10); // Does not move the playback cursor.
await recording.close();
```

`selectedFile` is a caller-selected Blob/File, Uint8Array or structural `BinaryFileSource`. Index examples require a recording containing those frames. A Blob/custom source reads only 20 header bytes during setup, then one complete frame per demand. Uint8Array/Buffer input is snapshotted once for input ownership; use Blob or a range source for large recordings. No path, URL, archive, probe chooser or SDK is implicitly opened.

```js
import { createHealthApi } from 'health-codec/api';
import { clariusRawDevice } from 'health-codec/files/clarius';

const api = createHealthApi({
  scan: clariusRawDevice({
    kind: 'rf',
    open: ({ file }, signal) => ({ input: file }),
  }),
});
const scan = await api.device('scan').start({ file: selectedFile });
const image = await scan.getImaging();
if (image.status === 'ok' && image.data.imaging) {
  console.log(image.data.imaging.samples); // Native signed16 digital counts.
  console.log(image.raw.header, image.raw.frame.raw);
}
const native = scan.api.connection(); // readFrame,seek,headerBytes and concrete source tools.
await scan.disconnect();
```

The host opener owns any external file handle and can return `{input,close}` with its native close receipt. The core parser never interprets host setup as a filesystem path. Custom source types retain their extra methods on `native.api.source()`; Blob/array inputs use the standard range adapter. `getProfile()` returns the header without consuming a frame. `getImaging()` returns a native frame or null at EOF, with the complete reading in `raw`. No PPG, patient measurement or scan-converted image is advertised.

Common streams advance on consumer demand without playback timers or prefetch. The last frame has `done:true`; a zero-frame recording produces an explicit null/done reading and finishes. Repeated native EOF reads do not read the source. Seeking changes only the cursor; positional reads do not change it. Returned frames are caller-owned and are not cached by the recording.

## Native wire/file layout

The [pinned Research documentation](https://github.com/clariusdev/research/blob/f6b475cd66c987fc918e86f0f8f496e920e30222/docs/raw-data-format.md) and manufacturer NumPy/MATLAB readers describe a20-byte header:

| Offset | uint32 little-endian field |
| --- | --- |
| 0 | `id` |
| 4 | `numFrames` |
| 8 | `numScanLines` |
| 12 | `numSamplesPerLine` |
| 16 | `sampleSizeInBytes` |

Each frame is an8-byte little-endian **uint64 nanosecond timestamp**, followed by exactly `numScanLines * numSamplesPerLine * sampleSizeInBytes` payload bytes. The complete source length must equal `20 + numFrames * (8 + payloadBytes)`; truncation and trailing bytes are rejected before playback. BigInt arithmetic checks products before numeric offsets or frame allocation. Zero-frame/zero-axis layouts are preserved explicitly.

| Caller kind | Width | Native representation |
| --- | --- | --- |
| `envelope` | 1 | Unsigned 8 digital values |
| `rf` | 2 | Signed 16 little-endian beamformed-file hint |
| `iq` | 4 | Signed 16 I/Q pairs, component-fast interleaving |
| `channel-rf` | 2 | Explicit per-channel-file hint; native axis labels remain unchanged |
| `native` (default) | 1/2/4 | Representation only; four-byte samples have unnamed component0/component1 pairs |

`shape` is `[nativeScanLines,nativeSamplesPerLine,components]` and samples are line-major. Typed arrays retain source order with no transpose, scaling, filter, downsample or envelope detection. On little-endian hosts they are views into the frame's owned raw buffer; the big-endian fallback decodes signed 16 into a separate array. Each frame/header snapshot is independent of source buffers and later frames.

IDs are retained verbatim. RF is numbered2 in older documentation and 4 in 13.1; per-channel RF is 5 in 13.1. The parser does not use these numbers to guess firmware, probe, recording meaning or feature entitlement. An explicit kind validates sample width. The default does not label arbitrary pairs as IQ. Header shape/sample width alone does not establish channel/line geometry, RF sampling rate, physical calibration or scan conversion; the sidecar is a separate contract.

Timestamps remain bigint across the full unsigned 64-bit range, including zero, repeated/reversed values and values above JavaScript's safe integer range. Their epoch/origin is not inferred. The reference Python reader stores them in signed int64; reference comparison vectors stay within that container's range, while focused native tests cover the full documented unsigned range. Generic API host receipt time remains separate from native timestamps.

## Resources,errors and cleanup

Defaults are 8 GiB source size, 64 MiB per-frame payload and 1,000,000 frames. Configurable maxima are 1TiB, 256 MiB and uint32 frame count. Source size is checked before array snapshots or reads. Header products/expected length are checked before allocating a frame. `sampleSizeInBytes` must be1, 2 or 4; an unknown size is unsupported rather than guessed. Only one native range read operates at a time. There is no recording-sized decoded tensor, background reader, frame history or automatic SDK installation.

The shared owned-file lifecycle supplies whole-operation deadlines (default 15 seconds, max 300 seconds), abort and late-open cleanup. Concurrent reads reject `busy` without closing the first reader. Invalid positional indices reject before I/O. Source failures, short reads and cancellation fail visibly; late source completion cannot advance the cursor after cancellation. `close()` is idempotent. Its default 2-second confirmation budget (max 30 seconds) reports `forced:true` when owned I/O/cleanup has not settled; the receipt is retained on `.api.lastCloseResult`. Native counters remain available after close.

The direct `openClariusRaw` function leaves an already supplied custom source host-owned. The common opener can explicitly provide a close function for ownership. Neither pathway silently closes unrelated host handles. Caller-retained frame buffers remain usable after recording close. Shared `HealthImportError` and `LocalDeviceError` codes expose format/capacity/truncated/unsupported/deadline/aborted/busy/closed failures without embedding clinical bytes or file names in messages.

## Separate products and remaining work

| Route | Source boundary / current state |
| --- | --- |
| Research recordings | Native decompressed `.raw` reading and [metadata/geometry, IMU and per-frame TGC](CLARIUS-SIDECARS.md) are implemented. |
| Cast | Pinned prose tracks v12 while headers declare 13.1. The [full supplied-host receive adapter](CLARIUS-CAST.md) and [optional native SDK host](CLARIUS-NATIVE.md) preserve image/raw/spectral/IMU callbacks. App/SDK versions and feature entitlements remain explicit. |
| Solum OEM | Separate direct-probe API requiring an OEM partnership, per-probe license/certificate and exact platform/runtime. No Solum connection, firmware download or control is performed. |
| Archives | 13.1 documents ZIP with Zstandard method93; older packages use TAR/LZO. Decompression stays caller-selected and outside this entry. |
| IMU units | The pinned IMU README describes magnetometer Gauss; the Cast header describes normalized earth field (T/T). This conflict remains explicit. No unit conversion/projection is chosen before path/version validation. |

Current Cast/Solum docs and Research13.1 packaging do not establish cross-version ABI compatibility. Probe model/licensed modes, processed image callbacks, raw callback layouts, spectral data and IMU tuples must remain distinct. No SDK is executed or redistributed by importing a recording reader. Clinical/operator/site acceptance stays deferred; there are no implicit imaging-control, freeze, transmit, calibration or firmware operations.

The selected three increments are:

1. **Complete:** source/product audit, native raw framing, typed lazy playback/common access and source-reference checks.
2. **Complete:** native sidecar metadata, geometry, IMU/TGC and their exact units/clocks/unknowns; see the [sidecar guide](CLARIUS-SIDECARS.md).
3. **Complete selected baseline:** pinned Cast receive/native host and gateway composition, Solum separation and final resource/type/package audit. Actual probe/App/firmware acceptance remains priority 1, last; direct Solum is access-gated.

## Validation and package selection

Sixteen focused tests cover all 65536 signed 16 bit patterns, layout/timestamps, input ownership, seeking, empty files, bounds, abort/deadline/late-open/forced cleanup and a32,769-frame demand window with 16-byte range reads and zero cached frames. Ninety-six original synthetic recordings (144 frames, 6878 sample values) agree with the separately fetched, hash-checked manufacturer NumPy reader. The reference uses development-only NumPy; no manufacturer recording or source is bundled. Strict consumers retain concrete setup, sample and source-tool hints.

The same code runs in an actual browser module worker and an isolated offline core-only install. The selected browser bundle contains this integration and shared byte helpers only, no other device profile, Clarius SDK, Python runtime, archive decoder or optional backend. An explicitly selected server can wrap the common definition using the existing worker request/response tools; this does not make a live Clarius network protocol implementation. Physical probes, App/SDK/firmware compatibility, live callback timing and calibration are not validated by synthetic file tests.

An authenticated acquisition-worker HTTP check preserves bigint timestamps, typed sample values and raw bytes against a host-selected recording. The generic wire format serializes sample views and raw views separately; their buffers do not alias remotely. Its payload/node limits also apply independently of the local file/frame limits. For large RF data choose a suitable binary transport/limit policy explicitly; local native playback keeps the shared frame-buffer views without that serialization cost.
