# Pulsebit / HHM4 recorded files

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common workflow](#compact-common-workflow)
- [Native file readers and I/O](#native-file-readers-and-io)
- [Source samples and explicit SDK display behavior](#source-samples-and-explicit-sdk-display-behavior)
- [Bounds, sharing and compute](#bounds-sharing-and-compute)
- [Evidence and remaining acquisition work](#evidence-and-remaining-acquisition-work)

</details>
<!-- end guide navigation -->

Import `health-codec/local/viatom/pulsebit`, or the same exports from `health-codec/local/viatom`. This entry implements the selected SDK 1.3.9 **stored index and ECG body** contracts for Pulsebit (selector 9) and HHM4 (76). These products use a different dispatcher from ER1/ER2. The file readers remain transport-independent. [Selected native Bluetooth/host acquisition](VIATOM-PULSEBIT-NATIVE.md) is now implemented through the shared classic session engine; live ECG is not implied. No SDK/backend/cloud access is loaded by import.

## Compact common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPulsebitRecordingDevice } from 'health-codec/local/viatom/pulsebit';

const board = createHealthApi({
  board: viatomPulsebitRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      profile: 'pulsebit-sdk139-ecg44',
      model: 'Pulsebit',
      checksum: 'preserve',
      bytes: recordingBytes,
      source: {
        transport: 'file',
        targetUserId: userId,
        connectionId: recordingId,
        deviceId: selectedDeviceId,
      },
    },
  ),
}).device('board');
await board.start({});
const ecg = await board.getEcg();
const heartRate = await board.getHeartRate(); // independent HR cursor
const profile = await board.getProfile(); // no cursor advance
await board.disconnect();
```

Alternatively supply `open(signal)` returning authorized `Uint8Array` bytes (or a promise) instead of `bytes`. A third mutually exclusive `native` source now supports pinned download/END/clean-close before reader exposure; see the native guide. Exactly one acquisition source is allowed. Inline bytes/options/source are snapshotted when building the definition; provider output is checked and snapshotted when opening the reader. A provider that resolves after cancellation is rejected before parsing/exposing a reader. Only the selected common getters appear in TypeScript. Native reader methods are on `.api.connection()`; there is no `.specific` alias.

The model literal narrows profile hints: `Pulsebit` has `sdkModelId:9`; `HHM4` has `sdkModelId:76`. These IDs describe the caller's selected SDK policy. The body has no independently verified product/person identifier.

## Native file readers and I/O

`openViatomPulsebitIndex(bytes, {profile:'pulsebit-sdk139-index17', model, checksum:'preserve'})` returns a finite `ViatomPulsebitIndex<Model>`. `metadata()` describes complete row count, size, stride 17, model/selector, native list filename `1dlc.dat`, record-index basis and unverified integrity. `readBlock(count?)` returns `{start,count,done,records,raw}` in source order; `bytes()` returns a snapshot and `close()` releases the file. Empty indexes are valid. Partial trailing rows fail instead of being discarded.

Each index row retains:

| Offset | Native field |
| --- | --- |
| 0–1 | Unsigned LE16 civil year |
| 2–6 | Month/day/hour/minute/second bytes |
| 7–8 | Unsigned LE16 summary heart rate |
| 9–14 | Six reserved bytes |
| 15 | Device user slot: 0 single, 1 dual A, 2 dual B; unknown values preserved |
| 16 | Reserved byte |

`calendar.valid` checks integer Gregorian fields without Date/Intl/timezone work. `recordingName` uses the pinned SDK's unpadded decimal year plus MMDDhhmmss, or `null` for invalid fields. Duplicate names/rows remain intact. No extension, timezone, user prefix, file existence or unique identity is inferred. A device `userSlot` is separate from the app's `source.targetUserId` and grants no sharing permission.

`openViatomPulsebitRecording(bytes, {profile:'pulsebit-sdk139-ecg44', model, checksum:'preserve'})` returns a `ViatomPulsebitRecording<Model>`. It exposes `metadata()`, `bytes()`, independent `readBlock()` / `readHeartRateBlock()` cursors, `closed` and idempotent `close()`. Block methods return `{start,count,done,data}`. Every access after close fails with `ViatomError('closed')`.

The exact body is **44-byte header + HR bytes + ECG bytes**. Declared HR/ECG sizes must be even, and total size must match exactly. The SDK's partial-wave clipping is not reproduced. There is no inferred version byte or file-level checksum verification.

| Header offset | Native field |
| --- | --- |
| 0–1 | LE16 HR byte count |
| 2–5 | LE32 ECG byte count |
| 6–7 | LE16 summary HR; documented zero-invalid flag applies to this summary |
| 8–9 | Signed LE16 ST word; `sdkStValue` reproduces float32 division by 100 |
| 10–15 | LE16 QRS/PVC/QTc source words |
| 16–19 | Full LE32 result word |
| 20–21 | Measurement/filter mode bytes |
| 22–23 | LE16 QT source word |
| 24–43 | Twenty reserved bytes |

Summary units/calibration/thresholds beyond the established ST arithmetic remain source quantities. Result word zero is regular, `FFFFFFFF` is poor signal, and other values retain eleven documented result bits plus unknown high bits. ER2's `FFFFFFFE`/`FFFFFFFD` special statuses do **not** apply to this product. These are reported device flags, not a new clinical interpretation. The original header and result word always survive.

An optional exact 17-byte `indexRow` associates a caller-selected row with the body. Metadata labels this `caller-supplied-unverified`; the body embeds no date/user slot to validate that association. Without it, `index:null` and `indexAssociation:'absent'`. Index fields never create an inferred UTC timestamp.

## Source samples and explicit SDK display behavior

Default `waveform:'source'` returns the stored signed LE16 words in `Int16Array values`, with exact raw bytes, original source indices, `provenance:0`, `clockBasis:'source-word-index'` and `validity:'not-specified'`. Values such as 32767 are retained without importing ER1's unavailable-sample rule. No interpolation, filtering, padding, sample loss repair or lead reconstruction runs.

The manufacturer documents a 500 Hz display. Its decoder doubles N stored words to 2N display slots: word 0, midpoint(0, 1), word 1, midpoint(1, 2), …, word N−1, final zero. Midpoints use integer truncation toward zero. The final zero is allocated display padding, not a stored measurement. The source cadence is not independently established; `sourceSampleRateHz:null` and `documentedSdkDisplayRateHz:500` remain separate.

Opt in with `waveform:'sdk-linear-2x'` to reproduce that display sequence. It works across odd batch boundaries and preserves provenance per output: 0 stored word, 1 interpolated midpoint, 2 final padding. `sourceIndices` points to the source word (the right-hand word for a midpoint), or `FFFFFFFF` for padding. `raw` contains only the original covering source words, including midpoint left context; `sourceStartWord` locates that range. Clock basis is `sdk-display-index`. Empty source data stays empty. This opt-in output does not establish sensor acquisition timing.

`calibration:'native-counts'` is the default and yields `millivolts:null`. Explicit `calibration:'sdk-ratio'` adds a `Float64Array` using the exact ratio 4033/3145632 mV/count. It retains source counts and scale provenance; these float64 values are not asserted bit-identical to the SDK's float32 arithmetic.

HR blocks preserve full `Uint16Array` words, `bpm`, original bytes and `heart-rate-record-index`. Sample cadence and sample validity are unestablished (`sampleRateHz:null`, `invalid:null`, `validity:'not-specified'`). The SDK's `sdkRecordingSeconds` derives from HR byte count/2 and is reported separately; it is not used to resample or synchronize ECG and HR. A summary's zero-invalid rule does not silently become a sample mask.

## Bounds, sharing and compute

Files default to 4 MiB with a 64 MiB hard cap, checked before copying. Recording source words and HR rows default to 1,000,000 each, hard 8,000,000. Display mode can produce twice the source-word count, decoded in batches rather than as a full display history. Index rows default to 100,000, hard 1,000,000. Batch reads default to 256, hard 4096. Oversized, malformed, SharedArrayBuffer and incompatible inputs reject explicitly. One owned file snapshot and one reusable DataView serve each recording; no per-sample object, whole-file decoded array or background timer is created. Close drops the file/view references. Returned metadata/blocks cannot mutate the source snapshot.

Use these same definitions in the optional `health-codec-node/server` acquisition worker for authenticated HTTP/socket applications. Configure owner/device allowlists and access policy in the host. Typed arrays, raw blocks, model/slot metadata and app target-user identity survive RPC. The file entry imports no Node runtime or backend; providers may pipeline bytes from authorized local/network applications without making those transports part of the file contract.

## Evidence and remaining acquisition work

Pinned [manufacturer source](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), SDK 1.3.9 archive SHA-256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Static inspection traced Pulsebit/HHM4 to `doab.doga`, file body `doad.v`, index `doad.w/x`, diagnosis `doae.doea`, scalar conversion and shared civil filename formatting. Class hashes are in `viatom-coverage.json#sourcePins.pulsebitFiles`. No SDK execution, installation, private-key inspection or vendor binary/source redistribution.

Validation: 13 new focused file/common checks, 26 affected ECG-log/civil-name regressions, one four-source authenticated acquisition-worker HTTP check and two existing worker regressions. Strict positive/negative public consumers pass. Independent Python struct/reference vectors verify all 65,536 signed source words and 131,072 SDK display outputs at batch sizes 1/257/4096, plus 16 result words. These establish code/format behavior, not physical acceptance.

The [native INFO/list/download and compact acquisition branch](VIATOM-PULSEBIT-NATIVE.md) is now implemented on shared ownership/GATT/file/END/close primitives. Next is the remaining group 13 ECG/monitor model and extra-data audit. The SDK's live/reset helpers are explicit no-ops; no live ECG method is invented. Other file editions/integrity/identity and physical acceptance remain explicit limits. Group 13 and the Wellue target remain in progress; physical/account acceptance stays priority 1 last.
