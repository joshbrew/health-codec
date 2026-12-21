# TELEMED channel-RF files and separate SDK routes

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [TELEMED native channel/RF/IQ playback and optional DLL file inspection](../../src/integrations/telemed/README.md)

**External resources** · [Telemed research tools](https://pcultrasound.com/research/research_tools/)

<details>
<summary>On this page</summary>

- [Familiar handles and concrete native hints](#familiar-handles-and-concrete-native-hints)
- [Exact CH0001 metadata and storage](#exact-ch0001-metadata-and-storage)
- [Bounds, ownership and cleanup](#bounds-ownership-and-cleanup)
- [Product/version boundaries and remaining work](#productversion-boundaries-and-remaining-work)
- [Verification](#verification)

</details>
<!-- end guide navigation -->

**Priority 9 / ultrasound / TELEMED: selected recording/inspection baseline 3/3 complete; overall partial.** The channel route in `health-codec/files/telemed` reads native `CH0001` channel-RF recordings with their complete header, geometry/channel/pulse tables and signed 16 sample payloads. It is independent browser JavaScript with no SDK, DLL, COM, MATLAB, Python or GPU runtime. [Owned folder](../../src/integrations/telemed/README.md) · [source/version pins](../../src/integrations/telemed/source.json) · [step 1 audit](../../evidence/audits/telemed-channel-audit.json) · [candidate queue](ULTRASOUND.md).

```js
import { openTelemedChannel } from 'health-codec/files/telemed';

const recording = await openTelemedChannel(selectedFile);
const r = await recording.read();
if (r.frame) {
  console.log(r.header.native, r.frame.shape);
  console.log(r.frame.samples); // Int16Array,native counts,beam/channel/sample-fast.
  console.log(r.frame.raw); // Complete independently owned frame bytes.
}
await recording.close();
```

`selectedFile` is an explicit Blob/File, Uint8Array or structural `BinaryFileSource`; a path, URL or scanner identifier is never inferred. Blob/custom range sources read the 54-byte prefix and the remaining bounded metadata during setup, then exactly one payload per demand. Array input is snapshotted once after its file size is checked; use Blob/range input for large recordings. No decoded recording, playback timer, background poller or frame history is created.

[Beamformed RF/IQ recordings](TELEMED-RF.md) are also implemented: RF0001/2/3/4 and explicit untagged RF, with changing per-frame metadata, planar I/Q and preserved unsigned native times. This page describes the separate CH0001 contract. [RF step 2 audit](../../evidence/audits/telemed-rf-audit.json).

[Native-wrapper workflow and inspection audit](TELEMED-NATIVE-AUDIT.md) closes step 3. Live DLL/COM/Android acquisition remains unimplemented; the optional Node tool inspects bytes without loading the DLL. [Final audit](../../evidence/audits/telemed-final-audit.json).

## Familiar handles and concrete native hints

```js
import { createHealthApi } from 'health-codec/api';
import { telemedChannelDevice } from 'health-codec/files/telemed';

const api = createHealthApi({
  scan: telemedChannelDevice({
    open: ({ file }, signal) => ({ input: file }),
  }),
});
const scan = await api.device('scan').start({ file: selectedFile });
const profile = await scan.getProfile(); // Header only;does not consume a frame.
const image = await scan.getImaging(); // One next channel-RF frame.
if (image.status === 'ok' && image.data.imaging) {
  console.log(image.data.imaging.samples, image.raw.header.native.pulseIndices);
}
await scan.disconnect();
```

`stream('imaging')` advances only on consumer demand and finishes after the checked last frame; zero-frame recordings produce an explicit null/done reading. Common `raw` retains the complete native reading with header, frame payload and done status. There are no unsupported heart-rate/sleep/scanner-control methods. Concrete opener/setup and custom source tools remain typed: `scan.api.connection().api.source().yourTool()` retains the selected source's extra methods.

Native `.api.connection()` offers `read`, `readFrame(index)`, `seek(index)`, `header`, `stats` and `close`. Positional reads do not alter the sequential cursor; seek allows0..frameCount including EOF. Repeated EOF reads do not request data again. `api.headerBytes()` returns a copy of the retained header bytes; `api.lastCloseResult` keeps cleanup confirmation after close. The selected input source is available only while the owner remains open. If the opener owns an external file/socket handle, return `{input,close}`; direct already-supplied custom sources remain host-owned.

## Exact CH0001 metadata and storage

The public Channel Data Viewer1.0.1 MATLAB loader and RF Data Control II2.2.6 C++ writer establish this selected file contract. The six-byte `CH0001` tag is followed by twelve little-endian signed 32 native words:

| Native field | Meaning / treatment |
| --- | --- |
| `flag` | 0 custom/no optional beam-vector tail; 1 tail present; unknown values rejected |
| `sampling_period` | Native sample interval in ns; zero stays unknown |
| `BeamsPerFrame` | Per-frame beam axis |
| `SamplesPerChannel` | Samples per channel; fastest axis |
| `ChannelsPerBeam` | Recorded channel axis; no missing channels synthesized |
| `SampleBitCount` | Selected contract supports16-bit signed storage; other widths rejected |
| `FrameSize` | Payload bytes, required to equal beams×channels×samples×2 |
| `SubFramesNumber` | Native metadata count; not silently converted into another sample axis |
| `SubBeamsNumber` | Native metadata count for pulse tables |
| `SubFrameIndex` | Native first-recorded subframe index, retained verbatim |
| `number_of_frames_to_record` | Declared recording count; strict whole-file length check |
| `aperture_size` | Native active-mask table length |

All following native words are preserved as signed 32 typed arrays:

| Table | Count and source order |
| --- | --- |
| `mask_of_active_channels` | `aperture_size` words; no boolean coercion |
| `apertureRecords` | `BeamsPerFrame` records of 5 words:index, x, y, angle, dummy-channel count |
| `channelRecords` | `ChannelsPerBeam` records of 4 words:index, x, y, angle |
| `pulseIndices` | 2×channels×beams×subbeams×subframes words; channel-fast pairs, then subbeam, beam, subframe |
| `Start_Depth` | Only flag1:one signed 32 RF-window start index in samples |
| `beamRecords` | Only flag1:subframe/beam-major triples of x, y, angle |

The MATLAB loader labels positions in microns and angles in radians after dividing raw angle words by 1,000,000. This API preserves the raw position/angle words without projection, rotation or rounding. Dummy counts and negative coordinates are retained. For pulse pairs, MATLAB names the words start/end indices while the C++ writer emits raw LowPart/HighPart words from its descriptor. Both words remain intact; they are not combined into an invented int64 timestamp or assigned an unsupported physical unit.

`header.raw` preserves the entire native header including magic and every table word. Header/native descriptors and shape tuples are frozen; returned typed arrays remain mutable. Treat shared header metadata as read-only while using the recording; it is decoded once and referenced by subsequent frames. It is not reparsed after caller edits. The validated scalar layout/cursor stays fixed.

Per-frame output has `index`, byte `offset`, `header`, `kind:'channel-rf'`, `unit:'native-digital-counts'`, `order:'beam-channel-sample'`, `shape:[beams,channels,samples]`, `samples` and `raw`. A contiguous channel row starts at `(beam*channels+channel)*samples`. Source order matches the manufacturer's MATLAB reshape `[samples,channels,beams,frames]` memory order. Compound/subbeam metadata is not automatically reconstructed into images or merged across frames.

On little-endian hosts `samples` is a view of the owned raw payload buffer; big-endian hosts decode into a separate Int16Array. No source frame timestamp exists in this selected file contract. File names, frame indices, sample periods, pulse words and common API receipt time are not substituted for one. There is no beamforming, scan conversion, filtering, calibration, voltage scaling, zero filling or probe/model identification from a file name.

## Bounds, ownership and cleanup

Expected metadata/frame/whole-file sizes use bigint arithmetic before allocation or numeric offsets. Whole-file size must equal exact header bytes plus declared frames×frame bytes; partial recordings and trailing bytes fail rather than being silently accepted. Source fields are checked as native nonnegative scalar counts, while table contents and optional signed start depth are retained verbatim. Unknown signatures/bit widths do not trigger an automatic fallback parser. No SDK is opened to repair a file.

| Option | Default | Maximum |
| --- | --- | --- |
| `maxFileBytes` | 8 GiB | 1TiB |
| `maxFrameBytes` | 128 MiB | 256 MiB |
| `maxHeaderBytes` | 16 MiB | 64 MiB |
| `maxFrames` | 1,000,000 | 10,000,000 |
| `timeoutMs` | 15s per whole operation | 300s |
| `closeTimeoutMs` | 2s cleanup confirmation | 30s |

Native metadata arrays additionally occupy less than one header-sized allocation; header parsing can temporarily retain input/header copies. These are explicit buffer bounds, not exact engine heap measurements. Array input may keep its original backing alongside the input snapshot; large files should use bounded range/Blob reads. Caller-retained frame histories remain caller-controlled. There is no internal frame cache. Run large file work in a worker to keep the interface responsive.

The canonical owned-file lifecycle enforces open/read/seek deadlines, abort, late-opener cleanup and idempotent close. One reader owns the source at a time; concurrent reads reject `busy` without closing the active read. Invalid indices reject before I/O. A canceled late read cannot advance the cursor or deliver a frame. Stalled I/O/cleanup returns `forced:true` after the confirmation budget; this does not pretend the external handle acknowledged close. Source exceptions are sanitized without paths/sensor bytes. Returned frame buffers remain usable after close.

The existing acquisition-worker HTTP/socket server can wrap the same definition. Its independent payload/node limits and serialization costs also apply; large channel frames are not a claim of zero-copy network streaming. The synthetic HTTP check verifies header/sample/raw value preservation and authorized access, not full-size scanner throughput. Native views and raw payload buffers are serialized separately across the generic wire.

## Product/version boundaries and remaining work

| Route | Current state |
| --- | --- |
| CH0001 channel recordings | Implemented, including full metadata/native common handles; no scanner needed |
| Beamformed RF recording formats | Implemented step 2: [exact native RF/IQ guide](TELEMED-RF.md); changing headers/geometry, planar I/Q, unsigned clocks and strict incomplete-tail rejection |
| Research C wrapper1.0.1 | [Source/ABI/workflow audit and file-only inspection complete](TELEMED-NATIVE-AUDIT.md); live host remains unimplemented pending bounded waits, synchronized snapshots, explicit scan control and owned COM/message dispatch |
| Usgfw2 Windows COM | Manufacturer advertises4.4.0; full SDK provided under NDA/password. Public runtime is a separate install. No current COM/device workflow is implemented by files. |
| UsgfwA Android | Manufacturer advertises5.0.2 for MicrUs/MicrUs Pro; separate protected SDK/mobile workflow, no browser/COM equivalence assumed |
| Echo Wave II automation | Separate installed application/.NET client and frame timing contract; not implemented |
| B-to-Lines | Separate postprocessed scanline export tool; not inferred from CH0001 or RF files |

Source findings matter:the published standalone Python RF loader has an RF0003/RF0004 variable-name error, the GUI module starts Tk at import, and a MATLAB RF source-ID conditional has ambiguous precedence for RF0002. Runtime code executes none of these modules or GUIs. The RF reader independently follows the exact writer/recording behavior instead of carrying those errors forward. Protected SDK archives were not downloaded, no installer/DLL/GUI/scanner was launched, and no manufacturer contact was sent.

The selected three-increment recording/inspection baseline is complete. Live wrapper/COM/Android acquisition and other application routes remain explicit follow-ups, with native implementation requirements and access gates recorded in the final audit. Physical/current model/App/firmware/platform/calibration/throughput acceptance remains priority 1, last.

## Verification

Fourteen focused checks cover every signed 16 bit pattern, complete scalar/table metadata, optional/custom geometry, source ownership, lazy reads, position/seek/EOF, empty frames, shape/byte/count bounds, short/shared sources, busy readers, deadline/abort/late setup, forced close, typed common/native tools and 4097 demanded frames with no decoded history. Strict consumers expose concrete setup/source-tool hints and reject invented scanner/clock/sleep methods.

Three publicly supplied channel recordings agree with an independent Python standard-library reference on **97,363,200 sample values and 68,960 metadata words**, including full metadata/payload hashes, all sample sums/extrema and boundary values. The reference hash-checks the manufacturer MATLAB loader but does not execute MATLAB/vendor source. Actual browser module-worker, authenticated worker HTTP and isolated offline core-only install proofs pass. The step 1 selected unminified browser bundle was25,681 bytes with only this file module and the canonical binary helper. No SDK, external runtime, reference recordings or vendor code ships with it.
