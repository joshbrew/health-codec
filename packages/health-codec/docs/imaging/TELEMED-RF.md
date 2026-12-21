# TELEMED beamformed RF/IQ recordings

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Familiar access and complete native tools](#familiar-access-and-complete-native-tools)
- [Exact native contracts](#exact-native-contracts)
- [Frames, layout and ownership](#frames-layout-and-ownership)
- [Seeking, errors and resource budgets](#seeking-errors-and-resource-budgets)
- [Reference and verification scope](#reference-and-verification-scope)

</details>
<!-- end guide navigation -->

**Priority 9 / ultrasound / TELEMED: step 2/3 complete.** Independent browser JavaScript reads native `RF0001`, `RF0002`, `RF0003`, `RF0004` and explicitly selected untagged RF recordings. [Channel recordings and product boundaries](TELEMED.md) · [owned files](../../src/integrations/telemed/README.md) · [RF source pins](../../src/integrations/telemed/rf-source.json) · [step 2 audit](../../evidence/audits/telemed-rf-audit.json).

```js
import { openTelemedRf } from 'health-codec/files/telemed';

const recording = await openTelemedRf(selectedFile);
const { frame } = await recording.read();
if (frame) {
  console.log(frame.header.native, frame.shape, frame.samples);
  if (frame.kind === 'iq') console.log(frame.i, frame.q);
}
await recording.close();
```

Input is a selected File/Blob, Uint8Array or structural `BinaryFileSource` with `size` and `read(offset,length,signal)`. No path, URL or scanner is inferred. `auto` recognizes only the four six-byte RF tags. A native untagged recording requires `{format:'untagged-rf'}` explicitly; unknown formats never fall back to it. An explicit tagged selection must match the file tag.

## Familiar access and complete native tools

```js
import { createHealthApi } from 'health-codec/api';
import { telemedRfDevice } from 'health-codec/files/telemed';

const api = createHealthApi({
  scan: telemedRfDevice({
    open: ({ file }, signal) => ({ input: file }),
  }),
});
const scan = await api.device('scan').start({ file: selectedFile });
const profile = await scan.getProfile(); // File descriptor and first frame header only.
for await (const reading of scan.stream('imaging')) {
  const frame = reading.data.imaging;
  console.log(frame?.header.native, frame?.samples, reading.raw);
}
await scan.disconnect();
```

`getImaging()` reads one next frame; streams advance only on consumer demand and end at exact byte EOF. Common `raw` contains the native `{header,frame,done}` reading. A profile does not consume a frame. Its `firstFrame` is one initial metadata snapshot, **not** a promise of constant dimensions or source selection across the file. Empty selected files have `firstFrame:null`.

`scan.api.connection()` exposes the full typed reader: `header`, `read()`, `readFrame(index)`, `seek(index)`, `stats()`, `close()` and its native `.api`. `connection.api.source()` preserves the concrete source's custom methods. `api.prefixBytes()` returns a copy of the retained file tag; `api.lastCloseResult` retains cleanup confirmation. Source tools are available while the owner is open. There are no inferred live scanner controls or unrelated sensor getters.

The host selects format, clock labels and bounds on the device definition, not in a remote read request. For external handle ownership, return `{input,close}` from `open`; direct supplied sources remain host-owned. The opener receives the operation's cancellation signal. Importing this entry performs no I/O and installs no backend.

## Exact native contracts

All scalar words are little-endian signed 32. The six-byte file tag, when present, appears once. Every following record has its **own** header, geometry, optional row times and signed 16 payload.

| Format | Fixed words per record | Geometry | Row timestamps | Planes |
| --- | --- | --- | --- | --- |
| `RF0001` | 11 | 3 signed 32 words/row | none | 1 |
| `RF0002` | 11 | 3 signed 32 words/row | none | 2 only for `source_ID:4`, otherwise1 |
| `RF0003` / `RF0004` | 11 | 3 signed 32 words/row | 1 unsigned 32 word/row | 2 only for `source_ID:4`, otherwise1 |
| `untagged-rf` | 7 | 3 signed 32 words/row | none | 1; no source ID is available |

The tagged eleven words are the following four fields, then the seven fields common to all formats:

| Native field | Meaning / treatment |
| --- | --- |
| `number_of_frames` | Requested recording count; current writer uses 0 when unknown. Advisory, not observed total or EOF. Preserved verbatim. |
| `header_size` | Exact per-record header bytes, excluding file magic; must match the native layout. |
| `frame_size` | Exact payload bytes, including both planes when present; must match the native layout. |
| `source_ID` | Raw source selector. Value4 selects planar I/Q only in RF0002/3/4. Other values remain native single-plane. |
| `tx_frequency` | Native transmit frequency in Hz. |
| `frame_rate_x100` | Native average-frame-rate word in hundredths of Hz; no timestamps synthesized from it. |
| `Length_of_RF_row` | Samples per row; fastest axis. |
| `Number_of_RF_rows` | Rows in this record. |
| `Sampling_period_ns` | Reported sample interval in ns; no clock conversion is inferred from it. |
| `sample_size` | Native 16/32 descriptor. **Serialized components are signed 16** in this selected writer/reader contract, including descriptor32 recordings. |
| `start_depth` | Original native RF-window value, without index or geometry projection. |

`beamGeometryWords` preserves row-major x/y/angle triples. The public reader scales x/y from microns and angle by 1,000,000 for its display; this API retains the exact words. The reference display's depth projection and mirror corrections are not applied. Unknown/zero frequency and interval values stay native.

RF0003/4 append `rowTimestamps:Uint32Array` after all geometry triples. Full unsigned range, zeros, repeats, reversals and wrap remain intact. Public source comments describe these as samples **or** microseconds without resolving the timebase for every recording/device. The default `rowTimestampUnit:'unresolved'` therefore remains honest. A host with established knowledge may select `samples`, `microseconds` or `native-ticks`; `rowTimestampUnitSource:'caller'` records that provenance. This labels values only: no multiplication, epoch, rollover correction, interpolation or frame timestamp is invented. Formats without row times expose no timestamp array or unit.

## Frames, layout and ownership

Each frame exposes `index`, byte `offset`, `header`, `kind`, `shape`, `order:'plane-row-sample'`, `unit:'native-digital-counts'`, `samples:Int16Array`, complete record `raw:Uint8Array` and `payload:Uint8Array`.

Single-plane RF has `kind:'rf'` and `shape:[1,rows,samples]`. Two-plane I/Q has `kind:'iq'`, `shape:[2,rows,samples]`, plus `i` and `q` views. Storage is **the complete I plane followed by the complete Q plane**, each row/sample-fast. There is no interleaving, conjugation, normalization or synthetic Q plane. Untagged descriptor32 does not imply I/Q.

Every record reparses its dimensions, frequency, source ID, start depth, geometry and native times. First-frame metadata never controls a later layout. On little-endian hosts, samples, I/Q, geometry, times and payload are views of one independently owned complete record buffer. Big-endian hosts decode typed values separately. Source ranges must return exact owned/nonshared Uint8Array bytes; record storage is copied so source reuse cannot corrupt returned data. Uint8Array file inputs are snapshotted once; use Blob/range sources for large files.

Scalar descriptors and shape tuples are frozen; typed arrays remain mutable. Treat shared `header.firstFrame` metadata as read-only. Editing arrays does not alter validated scalar layout/cursor state. A returned frame remains usable after close. No frame history, index table, reconstructed image, calibration or whole-file decoded cache is retained.

## Seeking, errors and resource budgets

Setup reads only the tag, first fixed header and first metadata. Every read requests one complete next record. `readFrame(index)` scans fixed headers from the beginning, then reads the selected record without moving the sequential cursor. `seek(index)` also scans fixed headers from the beginning; `seek(0)` rewinds without I/O. Skipped payload/geometry is not read. **Seeking is linear time**, with zero cached index entries; hosts needing repeated random access should account for scan cost.

EOF index is a valid seek position; an index beyond it rejects `input` without closing an otherwise healthy session. Repeated EOF reads add no I/O. Actual record index/count is limited by `maxFrames`; the advisory native requested count does not consume that limit. Zero-payload records still advance by their nonzero header size.

| Option | Default | Maximum |
| --- | --- | --- |
| `maxFileBytes` | 8 GiB | 1TiB |
| `maxFrameBytes` | 128 MiB payload | 256 MiB payload |
| `maxHeaderBytes` | 16 MiB per-record metadata | 64 MiB |
| `maxFrames` | 1,000,000 actual records | 10,000,000 |
| `timeoutMs` | 15s per whole open/read/seek/positional scan | 300s |
| `closeTimeoutMs` | 2s cleanup confirmation | 30s |

Products use bigint before allocation/offset conversion. Dimensions, selected widths and tagged size fields must agree. Partial headers, incomplete payloads and trailing bytes reject explicitly; no partial frame is emitted or silently repaired. Some published recordings have incomplete final records: their complete frames are readable sequentially, then the malformed tail rejects. Setup validates the first record's extent, not every future header in a lazy large file.

One canonical owned-file session enforces abort/deadline, late-open cleanup, busy-reader exclusion and idempotent close. A stalled source is fenced; it cannot advance the cursor after cancellation. Forced cleanup reports `forced:true` when confirmation expires. Errors do not disclose file paths or sensor bytes. Run heavy work in a worker; no per-sample tasks or background playback timers are created.

The retained first header plus one current record, temporary source ranges and input snapshots have separate allocation costs; bounds are explicit buffer limits, not exact heap measurements. Caller-retained frames are caller-controlled. Existing authenticated HTTP/socket acquisition workers can wrap this device without a TELEMED backend. Their own payload/node limits and serialization copies still apply; the local128 MiB payload allowance is not a network throughput guarantee. Native typed views and raw buffers may be serialized separately by the common wire.

## Reference and verification scope

Fifteen new focused tests plus fourteen channel regressions cover the five contracts, changing headers/planes, unsigned clocks, advisory counts, exact EOF/truncation, size products, source ownership, cancellation, native/common hints and 4097 variable records with zero cached frames/index entries. Both I/Q planes cover all 65,536 signed 16 bit patterns. Strict consumers narrow I/Q safely and reject invented scanner controls or timestamp units.

An independent Python standard-library reference hash-checks the pinned manufacturer sources and ten public RF recordings. It agrees on **2,186 complete frames, 301,885,978 sample values and 752,702 geometry/timestamp words**, using full header/payload hashes, sample sums/extrema and boundary values. Six recordings are complete; four have truncated final records, which both readers explicitly reject. Nine change native metadata. Actual published recording coverage is **untagged RF and RF0003 single-plane**; RF0001/2/4 and tagged I/Q use independent synthetic byte fixtures derived from the public writer/loader contract. Those are not physical scanner acceptance claims.

The manufacturer's Python naming/signed-time issues and MATLAB RF0002 conditional precedence bug are not reproduced. No manufacturer script, GUI, SDK, DLL or installer is executed or bundled. Actual module-worker, authenticated worker HTTP, selected browser-bundle and isolated offline core-only install checks cover this route. Unused RF/channel readers are removed when only the other reader is selected; no other profile/backend is forced into the bundle.

**[Step 3 audit is complete](TELEMED-NATIVE-AUDIT.md):** exact public research C-wrapper/Windows workflow and file-only setup inspection. Live native acquisition remains unimplemented. Protected full COM/Android SDKs and physical model/firmware/platform/throughput acceptance retain their separate access gates. Physical/live-account acceptance stays priority 1, last.
