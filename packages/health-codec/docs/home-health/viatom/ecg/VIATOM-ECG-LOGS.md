# ER1 heart-rate and ER2 analysis logs

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact setup with typed common handles](#compact-setup-with-typed-common-handles)
- [Exact native layouts](#exact-native-layouts)
- [Device-reported analysis flags](#device-reported-analysis-flags)
- [Canonical events and clocks](#canonical-events-and-clocks)
- [Native reader, bounds and ownership](#native-reader-bounds-and-ownership)
- [Provenance and checks](#provenance-and-checks)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` exports `openViatomEcgLog` and `viatomEcgLogDevice` for two explicitly selected fixed-row native formats. They take completed bytes from your authorized application source or an existing session download. No radio scan, filename inference, filesystem access, vendor SDK or backend is triggered.

| Profile | Family | Header / rows / trailer | Common offers |
| --- | --- | --- | --- |
| `er1-hr-3byte-v1` | `er1` | 10 / 3 / 20 bytes | heartRate, activity, events, profile |
| `er2-analysis-32byte-v1` | `er2` | 80 / 32 / no trailer | heartRate, events, profile |

The manufacturer example uses `Er1HrFile` for `MODEL_ER1_N` (VBeat), and `Er2AnalysisFile` for a separately selected analysis file. These are explicit wire/file profiles, not a claim that every ER1-family product or every file with a particular name uses them. The existing [ECG waveform reader](VIATOM-ECG-RECORDINGS.md) remains a separate format and cursor.

## Compact setup with typed common handles

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomEcgLogDevice } from 'health-codec/local/viatom';

const api = createHealthApi({
  log: viatomEcgLogDevice(
    { heartRate: true, events: true, profile: true },
    {
      profile: 'er2-analysis-32byte-v1',
      family: 'er2',
      expectedVersion: reviewedVersionByte,
      checksum: 'preserve',
      source: selectedFileSource,
      open: (signal) => readAuthorizedLogBytes(signal),
      batchRecords: 256,
    },
  ),
});
const log = api.device('log');
await log.start({});

try {
  const profile = await log.getProfile(); // cached typed metadata, no cursor movement
  const summary = await log.getHeartRate(); // Uint16Array of native summary words
  // summary.raw.block.records: complete typed ER2 rows and device-reported flags.
  // Further reads/streams continue after these rows;they do not restart the file.
} finally {
  await log.disconnect();
}
```

For ER1/VBeat, select `profile: "er1-hr-3byte-v1"`, `family: "er1"`, and required `expectedMagic: reviewedUnsignedMagic`. That profile's HR getter returns `Uint8Array`, and `{ activity: true }` exposes native motion/vibration rows. The ER2 profile rejects an `expectedMagic` declaration and an activity mapping because those fields/offers are not established by this audit. Exact profile selection determines native `.api.connection()` and common getter hints.

`heartRate.values` retains original0/255 (ER1) or 0/65535 (ER2). `validity` is `not-specified`; no sentinel mask or physiological range is inferred. ER2 values are device analysis summaries, not a sampled HR waveform or reconstructed beats. The common response includes original rows/header/source under `raw`, typed `recordIndices`, `clockBasis: "record-index"`, and `unit: "bpm"`. QRS/QTc/PVC/ST fields stay in native analysis rows instead of being recast as sampled signals.

All selected non-profile getters/streams share one exclusive finite cursor. Calling HR and then events consumes successive rows. To project several fields from the same block, use one `log.api.connection().readBlock()` and inspect its records. There is no join, replay, duplicate merging or implicit second scan. Reopen bytes in another explicitly owned cursor for a separate pass.

## Exact native layouts

ER1/VBeat: byte 0 is the version; remaining header bytes are preserved. Each row has unsigned HR at 0, unsigned native motion at 1, and full flags at 2. Flags bit7 is the source vibration flag. Bits 0..6 remain in `flagsRaw` and `raw`. No physical acceleration units, vibration duration or motion scale is invented. The 20-byte trailer contains unsigned recording seconds at 0 and unsigned magic at 16; the 12 bytes between remain uninterpreted. Version and magic must match caller-reviewed values.

ER2: byte 0 is the version; unsigned recording seconds are at header10..13. All 80 header bytes survive. Each 32-byte row contains:

| Offset | Field | Output |
| --- | --- | --- |
| 0..3 | unsigned result word | `result`, `diagnosis` source flag projection |
| 4..5 | unsigned summary HR | `heartRate` |
| 6..7 | unsigned QRS word | `qrsRaw` |
| 8..9 | unsigned PVC word | `pvcsRaw` |
| 10..11 | unsigned QTc word | `qtcRaw` |
| 12..13 | signed ST word | `stRaw` |
| 14..31 | uninterpreted18 bytes | retained in full `raw` row |

QRS/PVC/QTc/ST scales and units are not established by this file audit; their original words remain authoritative. High-bit unsigned duration/result words and the full signed ST range are retained. Unlike the SDK's integer-division loop, this reader rejects a partial trailing row rather than silently discarding it.

Both profiles explicitly require `checksum: "preserve"`, and metadata reports `integrity: "unverified"`. No file CRC/checksum algorithm or covered bytes are established here; no checksum field is guessed in reserved bytes. Transport frame CRC/END acknowledgement remains a separate property of an earlier download. Version/magic matching is not a file-integrity verification.

## Device-reported analysis flags

The full unsigned result survives alongside all source-defined boolean hints. Native special words are handled before ordinary flag bits:

| Result | `diagnosis.status` | Source boolean |
| --- | --- | --- |
| `00000000` | regular | isRegular |
| `FFFFFFFF` | poor-signal | isPoorSignal |
| `FFFFFFFE` | short-recording | isLessThan30s |
| `FFFFFFFD` | moving | isMoving |
| Other | flags | ordinary flags plus unknownBits |

Ordinary bits 0..10 map respectively to `isFastHr`, `isSlowHr`, `isIrregular`, `isPvcs`, `isHeartPause`, `isFibrillation`, `isWideQrs`, `isProlongedQtc`, `isShortQtc`, `isStElevation`, and `isStDepression`. Unknown high bits remain an unsigned `unknownBits` word and stay in `result`. Special sentinel words do not accidentally set every ordinary flag. The projection follows stored device output; this package does not run a diagnostic engine, reinterpret thresholds or turn an unknown word into a known diagnosis.

## Canonical events and clocks

`getEvents()` / `stream("events")` use the existing `HealthEventBatch` format. Every source row becomes an event, including result0 and flags0. Event codes use `viatom/<explicit-profile>` and the original flags byte (ER1) or result word (ER2). Complete rows remain in the batch's `raw` readings. `done` is true only for a checked finite end.

An event clock is `{ kind: "device", value: recordIndex, unit: "record-index", clockId }`. It is deliberately a row coordinate, not a sample clock. `clockId` incorporates the caller's source `connectionId`; use a distinct identity for each independent log. Neither layout establishes per-row acquisition times or cadence. Metadata `sampleRateHz` is null. Recording duration is preserved without dividing it by row count, guessing UTC, parsing file names or filling time gaps. Application receipt timestamps remain separate from source timing.

## Native reader, bounds and ownership

```ts
import { openViatomEcgLog } from 'health-codec/local/viatom';

const reader = openViatomEcgLog(completedFile.bytes, reviewedLogOptions);

try {
  const header = reader.metadata();
  const block = reader.readBlock(256);
  const original = reader.bytes();
} finally {
  reader.close();
}
```

The common `.api.connection()` also has `metadata()`, `bytes()`, `readBlock(count)`, `read()` and `close()`. Reading metadata does not consume data. The reader snapshots the input; metadata and `bytes()` return copies. Each returned block owns a copy of its rows' bytes, and each row's `raw` is a view into that returned block. Mutating it can change other views of that block but cannot alter the reader's original bytes or future rows. There is no retained decoded history or per-file object expansion.

Defaults are 4 MiB input, 1,000,000 rows and 256 rows per read; hard limits64 MiB, 8,000,000 rows and 4096 rows per read. Size/alignment/version/magic/count checks run before returning the reader. Opening checks structure in constant work after the bounded input copy; row parsing occurs on demand in linear time. Empty structurally valid files return a checked empty final block. Repeated EOF is stable. Invalid limits fail without cursor movement. Close releases input ownership, is repeatable, and makes subsequent bytes/metadata/reads fail closed.

The common factory snapshots primitive options/source, awaits the app-owned `open(signal)`, and checks cancellation before parsing. Native downloads and file reading have separate lifetimes; keep owned session/END cleanup in your application's `finally` block. There is no automatic radio keepalive, background polling, measurement control or implicit file selection.

Use the same factory in the existing [browser/Node worker and HTTP host](../../../api/SERVER.md). File access/profile/pins/target user belong to trusted registration; remote setup cannot replace them. Existing typed wire transport preserves canonical event clocks, unsigned words, signed ST, typed HR arrays and full raw bytes. No extra public import entry or optional backend is added.

## Provenance and checks

Pinned primary sources: [ER1 example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/Er1Activity.kt), [ER2 example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/Er2Activity.kt), and [public SDK1.3.9](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar). Archive SHA256: `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. The `Er1HrFile` and `Er2AnalysisFile` wrappers, fixed-row parsers and source flag decoder were inspected with javap in the excluded development audit directory. No vendor SDK/source/bytecode or patient file is installed, executed or redistributed.

Sixteen new tests cover both exact layouts, source words/extremes/special/unknown flags, block/input isolation, canonical events/row clocks, finite shared cursors, strict bounds/alignment, empty files, activity offers and cancellation. Strict public browser/Node type consumers verify profile-specific native fields and getters. Actual browser-module workers and authenticated acquisition-worker HTTP use synthetic peers/files. Independent Python struct encoders cover all 256 HR/motion/flag byte values, all 65,536 signed ST values and 2048 ordinary flag combinations across 8 block-size executions, checking263,168 decoded rows. Previous full Viatom focused total:313 passing checks.

Remaining: further exact file versions/magic/integrity contracts, other HR/analysis/modern-monitor recording dialects, Checkme/PC80 SCP and other handshake profiles (the [PC80 native continuous branch](VIATOM-PC80-NATIVE.md) is implemented), product/firmware and physical/platform acceptance. This increment completes these two explicit file profiles, not the whole Viatom vendor target or priority 2. Real-device/account acceptance stays priority 1, last.
