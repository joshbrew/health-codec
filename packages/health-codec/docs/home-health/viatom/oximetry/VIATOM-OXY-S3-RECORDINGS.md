# S3 stored sleep and oximetry

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Explicit file layouts](#explicit-file-layouts)
- [Exact sample output and common getters](#exact-sample-output-and-common-getters)
- [Compact native acquisition and native tools](#compact-native-acquisition-and-native-tools)
- [Source audit,validation and queue](#source-auditvalidation-and-queue)

</details>
<!-- end guide navigation -->

Public import:`health-codec/local/viatom/oxy-s3` (also the aggregate `health-codec/local/viatom`). `openViatomS3Recording` and `viatomS3RecordingDevice` implement the selected SDK1.3.9 `OxyBBSMS3File`/`doae.dofc` body contract. One reader accepts an **explicit `header80` or `trailer88` layout**, with mandatory version/type pins. It does not select a format from a filename, radio or product advertisement. Native transfer and body layout are separate choices.

```js
import { createHealthApi } from 'health-codec/api';
import { viatomS3RecordingDevice } from 'health-codec/local/viatom/oxy-s3';

const sleep = createHealthApi({
  sleep: viatomS3RecordingDevice(
    { sleep: true, heartRate: true, profile: true },
    {
      profile: 'oxy-s3-stored-sdk139',
      layout: 'header80',
      expectedVersion: knownVersion,
      expectedType: knownOperationMode,
      source: {
        targetUserId: 'owner',
        connectionId: 'night',
        deviceId: 'selected',
        transport: 'file',
      },
      bytes: authorizedNativeFile,
      batchSamples: 256,
    },
  ),
}).device('sleep');
await sleep.start({});

try {
  for await (const reading of sleep.stream('sleep'))
    consume(reading.data.sleep, reading.raw);
} finally {
  await sleep.disconnect();
}
```

Available selected common metrics are sleep, SpO2, heart rate, activity and profile. `getSleep()` returns `{summary,samples,interpretation:'vendor-summary-and-codes'}`. The full unedited recording and native cursor stay in `.api.connection().bytes()/metadata()/readBlock()`. Supplied bytes are snapshotted at definition. No raw optical waveform getter is invented for these four-byte stored rows.

## Explicit file layouts

`profile:'oxy-s3-stored-sdk139'` is required. Both layouts require `expectedVersion` and `expectedType` (byte 1 operation mode for `header80`, file type for `trailer88`). These are independently known caller values, not defaults guessed from a model. The selected policy's metadata identifies BBSM S3/model199; the body alone does not authenticate its device or person.

`header80` has 80 header bytes followed by exact four-byte rows. The LE32 byte-size word at 9 must equal the complete input length. `trailer88` has 10 header bytes, exact four-byte rows and 88 trailer bytes. For this layout also supply `expectedDeviceModel` (LE16 header8), `expectedChannelType` (trailer17), `expectedChannelBytes` (trailer18) and **`checksum:'preserve'`**. Trailer magic at 4 must be `0xda5a1248`, and its LE32 count at 12 must equal the body row count. The audited parser always reads four-byte rows; channel declarations are preserved/pinned without being used to guess another row grammar.

The SDK probes for trailer magic and otherwise falls back to the other parser. This API requires explicit layout selection and rejects a conflicting trailer signature. Partial rows, extra/unfinalized bytes, inconsistent size/count, wrong pins and bounds fail before any block is returned. It does not reproduce the SDK's integer truncation or its modern `pointBytes` prefix copy, which retains only one byte per four-byte row. `bytes()` and each block's `raw` retain complete source data.

| Field | `header80` offset | `trailer88` offset, relative to trailer |
| --- | --- | --- |
| Version/type | 0/1 | Header0/1 |
| Civil year/month/day/hour/minute/second | LE16@2, u8@4..8 | None |
| Declared size/count | LE32@9, full byte length | LE32@12, row count |
| Recording duration | LE16@13 | Native count×interval byte 16 |
| Source time | Civil calendar above | LE32@8, unadjusted |
| Asleep time | LE16@15 | LE16@32 |
| Average/minimum SpO2 | 17/18 | 34/35 |
| 3%/4% drop counts | 19/20 | 36/37 |
| Asleep percent | 24 | 38 |
| Duration/drops below90 | LE16@21/u8@23 | LE16@39/u8@41 |
| Oxygen score | 25 | 42 |
| Steps | LE32@26 | LE32@43 |
| Average HR | LE16@30 | u8@47 |
| Start/end timestamps | LE32@40/44 | LE32@48/52 |
| Awake/deep/light/total durations | LE32@48/52/56/60 | LE32@56/60/64/68 |
| Wake count | 64 | 72 |
| Checksum/magic | Not provided | LE32@0/4 |

All reserved header/trailer bytes remain available. Summary fields use `...Raw` names; no score/ODI or clinical stage recomputation occurs. Unsigned 32 words preserve source bits even where Java exposes signed ints. Durations/timestamps/intervals retain native units/epoch uncertainty. `durationRaw` preserves the SDK count×interval product for the trailer edition without labeling it seconds. `sampleRateHz:null` and `clockBasis:'native-calendar-or-word-unresolved'` are explicit. Native civil fields include an arithmetic Gregorian `valid` flag; invalid dates survive without conversion. No host timezone subtraction or UTC reconstruction occurs.

`integrity:'unverified'` is always explicit. The stored checksum word is retained, but no S3 checksum algorithm has been established. The trailer policy therefore requires preservation only; there is no invented verification mode. Native transfer envelope CRC8/END validation does not verify a file-level checksum.

## Exact sample output and common getters

Each row is SpO2 u8, pulse u8, packed motion/reminders u8 and packed quiet/sleep u8. Blocks retain `spo2`, `pulseRate`, `motionFlagsRaw`, `sleepFlagsRaw` and complete interleaved `raw`. Separate SDK projections are `motionSdk=(byte2&63)*2`, `remindHeartRate=(byte2>>6)&1`, `remindSpo2=byte2>>7`, `quietRaw=byte3&15`, `sleepStatusRaw=byte3>>4`. All are typed byte arrays; raw255/0 values remain unchanged. No validity sentinel or clinical stage mapping is inferred.

`readBlock(samples=256)` advances one finite cursor and returns `{start,count,done,data}`. Zero-row files are valid; EOF returns an empty done block. Requested blocks accept1..4096 rows. Full metadata/bytes and returned blocks are isolated snapshots; mutations cannot alter future reads. Close is idempotent; other tools fail after close.

Common sleep output contains the vendor summary and complete sample block. HR/SpO2 getters preserve byte-wide values, `bpm`/`%`, `startSample`, `clockBasis:'sample-index'`, `sampleRateHz:null`, `validity:'not-specified'`; raw source remains alongside them. Activity returns the whole sample block. Getters/streams and direct `.api.connection().readBlock()` share one cursor:sequential different metrics advance through successive blocks rather than replaying a parallel history. Use one sleep/activity block for correlated channels. Profile reads do not consume samples. Normal iterator return leaves the reader open until disconnect; cancel/fault uses the canonical pull cleanup.

Default limits:4 MiB file, 1M rows, 256 rows per pull. Hard caps:64 MiB, 8M rows, 4096 per block. Limits/alignment are checked before the full file snapshot; SharedArrayBuffer input rejects. Parsing is linear, with bounded per-block arrays and no eager whole-file row objects, prefetch queue, resampling or backend downloads. Native acquisition retains only the receipt after snapshotting into the reader; close releases the reader file buffer and its DataView. Supplied-byte definitions retain their bounded snapshot for later starts. Civil validation reuses the canonical arithmetic calendar primitive.

## Compact native acquisition and native tools

Instead of `bytes`, supply a `native` object to the same finite factory:

```js
const definition = viatomS3RecordingDevice(
  { sleep: true, profile: true },
  {
    profile: 'oxy-s3-stored-sdk139',
    layout: 'trailer88',
    expectedVersion: knownVersion,
    expectedType: knownFileType,
    expectedDeviceModel: knownModelWord,
    expectedChannelType: knownChannelType,
    expectedChannelBytes: knownChannelWord,
    checksum: 'preserve',
    source,
    native: {
      profile: 'oxy-s3-files-sdk139-plaintext',
      model: 'BBSM S3',
      wireFamily: 'oxy2',
      expectedDeviceId: granted.id,
      device: granted,
      expectedInfoPayload: knownInfo,
      fileAccess: { mode: 'host-prepared-plaintext', maxChunkBytes: 512 },
      fileName: exactNativeName,
    },
  },
);
```

The native path is optional and mutually exclusive with `bytes`. `prepareViatomFileAcquisition` snapshots policy/pins/name/download options, opens exactly one selected session, awaits complete declared bytes plus END, then requires acknowledged clean link/file closure before parsing. Aborts, failed END, forced cleanup, bounds and malformed bodies withhold finite output. `.api.connection().acquisition()` returns checked native metadata, download START/END/chunk counts and close receipt, or null for supplied bytes. App permissions, target-user routing and recording-to-person association remain host responsibilities; no UID/serial is invented in the file body.

`createViatomS3File(options)` is the standalone readonly native file handle. Await `ready`; use `metadata/getInfo/getBattery/listFiles/readFile/stats`; always `close` in finally. `model:'BBSM S3'` and `profile:'oxy-s3-files-sdk139-plaintext'` are mandatory. `wireFamily:'oxy'` selects classic14839 with required classic `expectedInfo` stable SN/software/hardware pins, INFO14/file-list refresh and 03/04/05 transfers. `wireFamily:'oxy2'` selects E8FB with required binary `expectedInfoPayload`, E1/F1/F2/F3/F4 and required host-prepared plaintext access. No fallback or automatic feed coexistence is promised. Both layout choices remain independent of the declared wire route.

The SDK includes classic plaintext and prepared/encrypted A5 behavior. This facade sends only the explicitly declared plaintext envelope; the host must establish quiescence/access before selecting A5. It does not reproduce manufacturer app-key verification or attest all factory firmware accepts plaintext A5. Private authentication, HID, automatic masks, clock/config/measurement controls and inferred firmware selection reject. INFO identity uses the same selected strict ASCII binary subset and classic exact-scalar pins as the shared engines; unsupported encodings stay unsupported. A5 requires `fileAccess` even for listing. Common/native source ID is pinned to the granted link.

Standalone native file names retain the canonical classic/A5 limits; the compact finite acquisition uses the shared strict ASCII1..16 native-name subset. It never appends an extension, accepts a filesystem path or silently truncates. Transfer defaults/maxima remain4 MiB/64 MiB, 8192/65536 chunks, 120s/3600s; chunk callbacks are awaited. Session defaults/maxima5s/300s per operation, 2s/30s close and bounded GATT/notification/parser ownership remain canonical. The file-only handle exposes no realtime read/automatic stream controls. Use the independent [S3 automatic profile](VIATOM-OXY-S3.md) for live data.

Place the same definition inside the existing [worker/demo server](../../../api/SERVER.md) for host-native providers or background decoding. The existing authenticated HTTP/socket representation preserves typed arrays, raw headers/summaries/source identity and unsigned clocks. No HTTP/native framework or BLE SDK is loaded by this public import. Granted browser/plugin objects must stay in a supported host context.

## Source audit,validation and queue

The pinned [manufacturer example](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`, provides `doae.dofc` offsets/fixed rows and `doah.doaf` classic/A5 END selection/public `OxyBBSMS3File`/`EachData` getter mapping. The constructor preserves a stored checksum but does not establish verification. Class hashes and finite boundaries are in `viatom-coverage.json#sourcePins.oxyS3Recordings`. The cached pinned artifact was statically inspected only; no SDK execution, installation, redistribution or private key inspection occurred.

Validation:14 new main checks plus 84 affected S3/common-A5/classic/native file/BP3/PPG regressions, one new authenticated separate-worker HTTP check covering both layouts and three worker regressions. All 65,536 motion/sleep packed-byte pairs are exercised in both layouts; both wire families×both layouts, full summary offsets, snapshot/invalid-calendar/bounds/pin/count/EOF cases, native END/forced-close/cancel behavior and strict positive/negative public hints pass. Physical/current-firmware/mobile/recovery acceptance remains priority 1, last.

The bounded audit also confirms S2 modern END uses the same `dofc` structure, while S2 classic and Si END use existing Oxy `dofd` bodies. Those [product-specific file bindings](VIATOM-OXY-S2-SI-FILES.md) are implemented in their own folders; this S3 policy does not relabel S2/Si files. Unknown private app-key, checksum, other versions/layouts and clinical timing/validity remain limits. The complete vendor target remains in progress.

The readonly file binding and finite projection now share parent `oxy-file.ts` and `oxy-sleep-device.ts`. Native sleep raw kinds are the single canonical `oxy-sleep-data/profile`; metadata retains S2 or S3 product identity. The selected group 12 baseline is complete, with 12/15 vendor groups implemented; group 13 ECG/monitor variants next.
