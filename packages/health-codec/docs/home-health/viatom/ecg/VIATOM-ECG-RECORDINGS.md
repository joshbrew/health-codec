# ER1 / ER2 native ECG recordings

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Familiar finite device handle](#familiar-finite-device-handle)
- [Pure reader and native tools](#pure-reader-and-native-tools)
- [Exact file envelope](#exact-file-envelope)
- [Compression, source counts and calibration](#compression-source-counts-and-calibration)
- [Bounds and compute behavior](#bounds-and-compute-behavior)
- [Downloads, hosting and scope](#downloads-hosting-and-scope)
- [Sources and verification](#sources-and-verification)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` exports `openViatomEcgRecording` and `viatomEcgRecordingDevice` for the explicitly selected `er1-er2-10-20-v1` recording envelope. They accept completed file bytes supplied by your application, including bytes returned by the existing native session `readFile()`. No new transport, filesystem access, SDK or backend is required.

This is a structural profile from the pinned manufacturer SDK/example, not a claim that every file from every ER1/ER2 product uses it. Family, exact version byte and trailer magic must be declared by the caller. File names, extensions, USB labels and marketing names never select the format.

## Familiar finite device handle

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomEcgRecordingDevice } from 'health-codec/local/viatom';

const api = createHealthApi({
  recording: viatomEcgRecordingDevice(
    { ecg: true, profile: true },
    {
      family: 'er2',
      profile: 'er1-er2-10-20-v1',
      expectedVersion: reviewedVersionByte,
      expectedMagic: reviewedUnsignedMagic,
      checksum: 'preserve',
      source: selectedFileSource,
      open: (signal) => readAuthorizedFileBytes(signal),
      batchSamples: 256,
    },
  ),
});
const recording = api.device('recording');
await recording.start({});

try {
  const profile = await recording.getProfile(); // full typed native header/trailer
  for await (const result of recording.stream('ecg')) {
    const counts = result.data.ecg.values; // Int16Array
    const invalid = result.data.ecg.invalid; // Uint8Array, native32767 marker
    // result.raw.metadata: file fields, source clock basis and exact family.
    // result.raw.block: sample start/count/done, compressed offsets and raw bytes.
  }
} finally {
  await recording.disconnect();
}
```

Only `ecg` and `profile` are offered. This file profile does not contain sampled heart rate, PPG, sleep stages or a diagnostic result. Those getters are absent from this definition's type hints. The common API reports unsupported metrics at runtime; it does not synthesize them from ECG. `getProfile()` never consumes samples. ECG getters and streams share one exclusive sequential cursor and stop at the checked final block. Returning early from a stream does not rewind it; explicitly disconnect when finished.

The factory snapshots its primitive options and source identity at definition creation. It awaits the app-owned `open(signal)` and checks cancellation before parsing. The app controls account/file access and must honor the supplied signal. HTTP registration must keep file source, profile, pins and user ownership in trusted host options; remote setup cannot replace them.

## Pure reader and native tools

```ts
import { openViatomEcgRecording } from 'health-codec/local/viatom';

const reader = openViatomEcgRecording(completedDownload.bytes, {
  family: 'er1',
  profile: 'er1-er2-10-20-v1',
  expectedVersion: reviewedVersionByte,
  expectedMagic: reviewedUnsignedMagic,
  checksum: 'preserve',
});

try {
  const metadata = reader.metadata();
  const first = reader.readBlock(256);
  const original = reader.bytes(); // copied complete original file
} finally {
  reader.close();
}
```

The common handle's canonical `.api.connection()` also exposes `metadata()`, `bytes()`, `readBlock(count)`, `read()` and `close()`. Native `readBlock()` advances the same cursor as common getters. Do not mix separate consumers if you need uninterrupted sequential data. There is no hidden seek, rewind, prefetch or retained decoded history. Reopen original bytes for a new pass.

The reader takes an owned byte snapshot after applying input bounds. Header/trailer metadata, complete-file snapshots and returned sample/raw blocks are separately copied; changing one cannot mutate future decoding. `close()` releases the owned file and decoder, is stable on repeated calls and makes reads/metadata/bytes fail closed. Repeated reads after a successful EOF return an empty final block until close.

## Exact file envelope

| Region | Audited structural fields |
| --- | --- |
| Header, bytes 0..9 | Version byte at 0; remaining9 bytes retained without inferred meanings |
| Wave, byte 10 through length−21 | Scalar delta/absolute compressed waveform |
| Trailer, length−20 through length−1 | u32 LE recording duration at 0; u16 LE stored data CRC at 4; 10 reserved bytes at 6; u32 LE magic at 16 |

Files must be longer than 30 bytes and contain a complete compressed stream. Version and magic must exactly match the caller's reviewed values. There are no hard-coded guessed product values or fallback layouts. Unsigned trailer fields remain unsigned, including high-bit duration/magic. Header/trailer and all reserved bytes survive unchanged. Duration is not checked against sample count, repaired or treated as an acquisition timestamp.

**File integrity remains `unverified`.** The source names the trailer field `dataCrc`, but the CRC algorithm and covered bytes are not established by this audit. `checksum: "preserve"` is therefore required. There is no `require`/verified option, checksum repair or implication that an acknowledged Bluetooth transfer verified the stored waveform. The A5 transport's existing frame CRC is a separate check. Apply an independently documented integrity check in your application if your device workflow requires one.

## Compression, source counts and calibration

The audited `er1Decompress` uses the same scalar byte grammar as the existing `createViatomDeltaDecoder({ channels: 1 })`, which this reader reuses:

- Signed ordinary byte deltas cover −126..126.
- `7F,next` adds 127 plus the next unsigned byte.
- `81,next` subtracts127 plus the next unsigned byte.
- `80,low,high` supplies an absolute signed 16 little-endian count.

Predictor state continues across input/output blocks. Partial escapes remain bounded while reading and reject at preflight EOF if incomplete. Signed 16 wrapping is preserved. Output always retains original `-32768` and `32767` counts; only `32767` is marked invalid. The manufacturer's display helper drops `-32768` output and replaces `32767` with zero. This API omits those lossy display operations so sample positions and native sentinels survive. It does not claim that an extreme count represents a valid physiological measurement.

Native counts are the default. Optional `calibration: "documented-0.002467"` or `"sdk-analog-ratio"` produces separately tagged `Float64Array` millivolts alongside unchanged signed counts. Invalid samples become NaN only in that scaled array. Live and recorded ER1/ER2 use the same internal calibration policy. There are no filters, signal interpolation, beat detection, clinical scores or automatic unit conversions.

The documented rate is 125 Hz. Metadata `clockBasis` is `sample-index`; block `start` is a native-preserving decoded sample position. The file profile has no established UTC start field. No calendar/time zone is inferred from a filename or app receipt timestamp, and no continuous UTC clock or loss-free device recording is claimed.

## Bounds and compute behavior

Defaults are 4 MiB input and 1,000,000 decoded samples; hard caps are 64 MiB and 8,000,000 samples. Pure `readBlock()` defaults to 256 samples with a65,536 maximum; the common factory uses the same limits for `batchSamples`. Invalid limits fail, not truncate. Exactly one bounded preflight scans/counts/validates the full compressed stream before exposing a reader, so malformed tails and sample-cap failures cannot yield partial success.

Demand reads make a second linear decoding pass, using at most 4096 input bytes per decoder push and bounded output arrays for the requested block. The reader retains the input file and fixed predictor state, not the entire decoded waveform, a block index or duplicate chunk history. Work is linear in encoded/decoded size. The two passes trade an initial bounded validation scan for predictable memory and checked finite output. Use the existing browser/Node acquisition worker to keep larger file parsing off your application's main thread; no new worker or native backend is installed automatically.

## Downloads, hosting and scope

Supply completed bytes from a documented native filename through the existing [ER1/ER2 session](VIATOM-ECG.md) or your authorized file source. Native `readFile()` still returns opaque bytes; parsing is explicit. Keep the session's owned download/END cleanup in a `finally` block before passing those bytes to this reader. Live sessions and recording cursors have separate lifetimes.

The same factory registers with the existing [Node worker/HTTP server](../../../api/SERVER.md). Selected ECG/profile getters and finite streams use the existing typed wire format; signed arrays, raw compressed bytes, Float64/NaN, unsigned fields and ownership are retained. No new public package entry or optional backend is added. Installed-package and browser-worker proofs use synthetic files, never patient recordings.

## Sources and verification

Pinned manufacturer sources: [ER1 example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/Er1Activity.kt), [ER2 example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/Er2Activity.kt), and [public SDK archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar). SHA256: `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. The `Er1EcgFile` / `Er2EcgFile` wrappers share the same binary layout. `DecompressUtil.er1Decompress` and its scalar implementation establish byte grammar and the display-side sentinel behavior described above.

Only protocol facts informed original code. The archive was inspected with javap in an excluded audit directory, never installed, executed or redistributed. No vendor source/bytecode, native algorithm binary or patient file is bundled. Independent Python struct/scalar encoding checks both families, all 65,536 signed values, mixed extended deltas and repeated predictor wrapping across 30 block-size executions, covering1,315,430 decoded values. The waveform-recording increment added13 tests. Previous full Viatom total was313 focused passing checks, including native HR/analysis logs, strict public types and actual browser-worker/authenticated HTTP proofs.

Remaining: exact product/firmware acceptance, established CRC algorithm/coverage and magic/version contracts, additional native HR/diagnostic file formats (the explicit [ER1/VBeat HR and ER2 analysis logs](VIATOM-ECG-LOGS.md) are now supported), other recording dialects including modern ER3/Lepod, Checkme/PC-80B routes and physical/platform acceptance. This reader does not cover every `R` file or `HolterECGData.dat` layout. The Viatom priority 2 target remains in progress; real-device/account acceptance stays priority 1, last.
