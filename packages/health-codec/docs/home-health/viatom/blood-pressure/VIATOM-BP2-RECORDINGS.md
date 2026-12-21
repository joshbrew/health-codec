# BP2 stored recordings and native files

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact native acquisition](#compact-native-acquisition)
- [Exact stored layouts](#exact-stored-layouts)
- [Native list and transfer](#native-list-and-transfer)
- [Packaging,evidence and remaining work](#packagingevidence-and-remaining-work)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` now provides one selected **`bp2-sdk139-stored`** reader/factory for two native file kinds:ECG and blood pressure. Supply an exact reviewed version byte and `checksum:'preserve'`. Raw file integrity is unverified; an acknowledged CRC-protected transfer does not establish a whole-file checksum.

```js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2RecordingDevice } from 'health-codec/local/viatom';

const d = createHealthApi({
  bp2: viatomBp2RecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      profile: 'bp2-sdk139-stored',
      kind: 'ecg',
      expectedVersion: reviewedFileVersion,
      checksum: 'preserve',
      source,
      open: () => storedBytes,
    },
  ),
}).device('bp2');
await d.start();
for await (const row of d.stream('ecg')) consume(row.data.ecg, row.raw);
const summaryHeartRate = await d.getHeartRate();
await d.disconnect();
```

For BP, select `kind:'blood-pressure'` and `{bloodPressure:true,heartRate:true,profile:true}`. Only the selected kind's methods appear in hints; BP files have no ECG getter and ECG files have no blood-pressure getter. Summary HR is an independent single-value cursor, not a series or HRV interval. Profile reads do not consume either cursor. ECG blocks and summary HR can be read concurrently because both operate on an already finalized owned file snapshot.

## Compact native acquisition

Replace `open` with `native:{...reviewedNativeSetup,fileName}`. The nested native setup is the [BP2 native profile](VIATOM-BP2-NATIVE.md) without `source`/`signal`:selected granted device or owned host link, exact serial/branch/firmware/device-type pins, explicit reply status/counter policy and profile`bp2-sdk139-rt`. `fileName` is required; the factory never guesses a file or chooses the first list item.

```js
const definition = viatomBp2RecordingDevice(
  { ecg: true, heartRate: true },
  {
    profile: 'bp2-sdk139-stored',
    kind: 'ecg',
    expectedVersion: reviewedFileVersion,
    checksum: 'preserve',
    source,
    native: { ...reviewedNativeSetup, fileName: selectedFileName },
  },
);
```

Native acquisition connects/subscribes/verifies INFO, downloads F2/F3/F4, confirms END and a nonforced fenced close, then exposes the finite reader. No live connection is left running beside the file reader. `.api.connection().acquisition()` returns the verified metadata, download receipt without a duplicate `bytes` buffer, and close report. It is null for a host loader. `bytes()` explicitly returns a detached full-file copy; the implementation retains one owned file snapshot and allocates only requested ECG blocks.

`source`, native identity pins, name, version, limits and reader policy are snapshotted at definition time. Runtime `start()` arguments cannot retarget the user/device/file. Loader and native routes are mutually exclusive. Host loaders receive the lifetime AbortSignal and must implement their own authorized retrieval/cancellation. No filesystem/account/SDK access is implicit.

## Exact stored layouts

Both files begin with version u8 at 0, type u8 at 1, and measurement-time u32 LE seconds at 2..5. Kind must match native type1(BP) or 2(ECG). `measurementTimeRawSeconds` is preserved as **device-local-seconds**, with no epoch/UTC assertion. The manufacturer subtracts the computer's timezone offset; this implementation does not make the recording depend on the computer's timezone. It also does not derive timestamps from filenames.

| BP offset | Native field |
| --- | --- |
| 6 | Measurement mode u8 |
| 7..8 | Measurement interval u16; unit remains native |
| 9 | Upload/task flags:bit0 uploaded, upper7 task ID; full byte preserved |
| 10 | Status code u8 |
| 11..12 /13..14 /15..16 | Systolic/diastolic/mean u16 |
| 17 | Pulse rate u8 |
| 18 | Result code u8; SDK arrhythmia boolean is exactly `code===1` |

BP requires at least the audited19-byte prefix. Additional bytes remain in `bytes()` and are counted in `unparsedBytes`; no guessed extension or trailing checksum is applied. The public wrapper omits some prefix fields; our typed summary retains all of them and the original19 bytes. Pressure uses `pressureUnit:'native'` until a profile establishes physical units/validity. Nonzero status/result values are preserved rather than silently discarded.

| ECG offset | Native field |
| --- | --- |
| 6..8 | Reserved, retained in header |
| 9 | Upload flags; bit0 uploaded, full byte retained |
| 10..13 | Recording seconds u32 plus signed SDK Int view |
| 14..15 | Reserved |
| 16..19 | Device result u32 plus SDK signed view/diagnostic flags |
| 20..21 /22..23 /24..25 /26..27 | HR/QRS/PVC/QTc u16; interval fields retain raw units |
| 28 | Cable code; SDK connected boolean is exactly `code===1` |
| 29..47 | Reserved, retained in header |
| 48..end | Even signed LE16 ECG tail |

Stored ECG is documented125 Hz, distinct from live250 Hz. `values` contains every original signed count, including 32767. The SDK stored parser does not zero that word; this reader does not inherit live display-marker replacement or invent an invalid mask. Default calibration is `native-counts`; optional `sdk-0.003098` adds Float64 decimal millivolts while retaining counts. No SDK display filtering/interpolation runs.

Diagnostic result0 is regular; FFFFFFFF is poor-signal; FFFFFFFE is lead-off. The two sentinel values take precedence over ordinary flags. Bits 0..8 carry the manufacturer's fast HR, slow HR, irregular, PVCS, pause, fibrillation, wide QRS, prolonged QTc and short QTc flags. Unknown bits remain in `unknownBits` and the full raw word always survives. These are device-authored flags, not recomputed clinical conclusions.

`readBlock(1..4096)` returns bounded sequential ECG blocks with start/count/done, signed values, raw bytes, optional millivolts and sample-index clock. BP returns one finite summary. `.readHeartRateBlock()` returns one recording-summary HR/pulse value with `sampleRateHz:null`, `validity:'not-specified'` and record-index clock. It has an independent cursor and no inferred cadence. Empty ECG files may still expose their summary.

## Native list and transfer

The existing native session gains `.listFiles()` and `.readFile(name,options)`. A list request does not download anything. This selected F1 layout is count 0..127 plus exact16-byte NUL-padded slots; larger signed-SDK counts, padded/partial replies, unsafe/non-ASCII/empty names and nonzero bytes after a NUL are rejected. Every slot's raw bytes and native name/index survive; file size is unknown until F2. Space-padded/other filename encodings require a separate reviewed profile.

F2 sends the exact native name in 16 bytes plus a zero u32 start offset and requires an exact4-byte u32 size reply. F3 sends absolute u32 byte offsets and expects data only. F4 must acknowledge completion before `complete:true` is returned. No automatic resume, retry, delete, measurement change or local file write occurs. Raw start/end frames and source identity remain in the download receipt.

With explicit `responseCounter:'preserve'`, a data-only reply has no independently verifiable offset/echo field. That reviewed transport branch must deliver ordered replies without replaying earlier chunks. The implementation does not invent stronger offset correlation or retry semantics.

BP2 and ER1/ER2/ER3/Lepod now share canonical `file-transfer.ts`, which replaces the former embedded ECG download loop. Family-specific policies remain explicit:BP2 requires4-byte size replies; ER retains its existing reviewed prefix policy and ER2 file counter override. The native A5 session still owns command correlation, response policy, cancellation, ownership and transport cleanup.

Default transfer limits:4 MiB, 8192 chunks, 120 seconds; hard limits64 MiB, 65536 chunks, 3600 seconds. Zero/oversized/overflowing chunks fail before partial data is returned. `onChunk` is awaited after copying bytes, so observers provide backpressure and cannot alter the returned file by mutating a chunk. Per-command and total deadlines bound observers too. Healthy protocol/size/capacity failures attempt F4 before closing; already failed/aborted transports cannot claim remote END. `close().fileReadClosed` is null before F2, false while uncertain, true only after acknowledged END. It does not claim a measurement stopped.

The finite reader defaults to 4 MiB and 2,000,000 ECG samples; hard caps64 MiB/8,000,000 samples. Byte/sample/type/version/parity checks precede waveform allocations; batch size is at most 4096. SharedArrayBuffer is rejected. Metadata, raw blocks and caller-facing byte snapshots are detached. Compact acquisition applies the lower of reader and transfer byte caps before download allocation and requires confirmed END/close before decoding.

## Packaging,evidence and remaining work

Pure reader and native/common factories work in browser module workers and existing Node acquisition workers/HTTP/socket servers. No backend, SDK package, new server protocol or implicit download. [Route owner](../../../../src/integrations/viatom/bp2/README.md); current evidence/counts live in `viatom-coverage.json`.

Primary sources:[manufacturer BP2 example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/Bp2Activity.kt), SDK1.3.9 public BpFile/EcgFile/EcgDiagnosis and read-only inspected bytecode constructors/dispatch; [older public commands](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/Bp2BleCmd.java). Source/archive/class hashes are pinned in coverage. No SDK loading, execution or redistribution.

Focused synthetic checks cover raw fields/flags/diagnostic sentinels, all signed ECG words, unknown BP extensions/version/type/integrity gates, finite independent cursors, native list/name/size/offset/END, backpressure/cancellation/fenced close and compact host/native source selection. Python struct/scalar reconstruction independently checks196608 ECG samples across 3 block sizes and 256 BP flag/result combinations. Browser-worker and authenticated HTTP/installed-package checks exercise typed original data through the public API. Physical acceptance stays priority 1, last.

Next:Pro recording-name derivation and remaining Viatom vendor-scope audit. BP2W/LeBP2W, encrypted/TLV variants, unreviewed firmware/filename encodings, file integrity, clock interpretation and write/measurement controls remain explicit limits. This increment completes the selected BP2 stored path, not all Wellue/Viatom products.
