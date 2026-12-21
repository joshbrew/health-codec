# PC-80B fixed SCP recordings

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Read a saved file](#read-a-saved-file)
- [Receive a device-led native transfer](#receive-a-device-led-native-transfer)
- [File structure and integrity](#file-structure-and-integrity)
- [Counts, calibration and clocks](#counts-calibration-and-clocks)
- [Bounds, cancellation and server composition](#bounds-cancellation-and-server-composition)
- [Evidence and limits](#evidence-and-limits)

</details>
<!-- end guide navigation -->

Import from `health-codec/local/viatom`. This is an explicit manufacturer **9,796-byte, one-lead, raw-word profile**, `pc80b-scp-fixed-9796-v1`, with `waveCodec:"raw12le-centered2048"`. It is not a general SCP-ECG decoder. No SDK, native backend, cloud account or dependency is installed. See [native connection setup](VIATOM-PC80-NATIVE.md), [host-feed codecs](VIATOM-PC80.md) and [coverage](../../../../evidence/coverage/viatom-coverage.json).

## Read a saved file

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPc80RecordingDevice } from 'health-codec/local/viatom';

const ecg = createHealthApi({
  recording: viatomPc80RecordingDevice(
    { ecg: true, profile: true },
    {
      source, // caller-owned user, connection, device and transport identity
      profile: 'pc80b-scp-fixed-9796-v1',
      waveCodec: 'raw12le-centered2048',
      open: (signal) => loadAuthorizedFile(signal), // Uint8Array; caller chooses the file
    },
  ),
}).device('recording');
await ecg.start({});

try {
  const profile = await ecg.getProfile();
  for await (const reading of ecg.stream('ecg')) {
    consume(reading); // typed native words, counts, raw bytes and source metadata
  }
} finally {
  await ecg.disconnect();
}
```

The generic getters are `getEcg()` and `getProfile()`. The finite stream stops at 4,500 samples. Blocks default to 256 samples; `batchSamples` accepts 1–4,096. Each getter advances the same exclusive cursor. Summary heart rate/result codes remain metadata; they do not generate a sampled heart-rate route or interpreted diagnosis.

For direct parsing, `openViatomPc80Recording(bytes, options)` exposes `metadata()`, `readBlock(count?)`, `section(id)`, `bytes()` and `close()`. The common handle exposes these through `.api.connection()`, plus its source-bearing `read()`. Original file/section bytes and returned metadata are independent snapshots. EOF produces an empty final block; close releases the private file, is repeatable and makes reads fail closed. No complete decoded history is retained.

## Receive a device-led native transfer

```ts
import { createViatomPc80 } from 'health-codec/local/viatom';

const client = createViatomPc80({
  ...reviewedNativeOptions, // session:"native", exact INFO/serial/model pins, granted device or host link
  recording: {
    profile: 'pc80b-scp-fixed-9796-v1',
    waveCodec: 'raw12le-centered2048',
    checksum: 'require',
    onChunk: async (chunk) => {
      // Optional processing/persistence before this data ACK; bounded by native timeoutMs.
      await acceptChunk(chunk.offset, chunk.bytes);
    },
  },
});

try {
  await client.ready; // pinned INFO only; native55 separately verifies serial/model/filter
  const download = await client.readRecording({ signal });
  // download.transportComplete === true; file and all six section CRCs verified.
  await saveAuthorizedFile(download.bytes);
} finally {
  const receipt = await client.close();
  observeCleanup(receipt);
}
```

The existing `viatomPc80Device(..., {session:"native", ...})` also exposes the same typed `readRecording()` on `.api.connection()`. There is one native implementation. Reading waits for the device's own recording send workflow; it does **not** initiate a measurement, select a recording, erase one, request an undocumented file command or change the clock. Without `recording`, recording-mode 55 still receives REJ and closes unsupported. Native recording requires `checksum:"require"`; forensic preservation cannot enable terminal acceptance.

After identity verification, recording55 arms one fixed buffer. AA payloads contain the native sequence byte followed by file bytes. File chunks bypass the live packet queue. Bytes are copied before `onChunk`; mutation of the callback's snapshots cannot change the file. Callbacks execute in arrival order and are awaited before each data ACK. Sequence bytes are preserved, with no invented deduplication, retries, reordering or loss recovery.

An AA payload containing only the sequence byte terminates the transfer. It is accepted only after exactly 9,796 bytes, all prior chunk jobs and ACK writes, strict layout/codec checks, and whole-file plus section CRC verification. The terminal ACK is written only then. `transportComplete:true` means this host completed that ACK write; it does not prove device persistence, recipient delivery or clinical validity. Corruption, short/oversized files, extra data or a second recording fail closed without a success receipt. One recording is accepted per connection; reconnect explicitly for another. Replacement55 during an active/finishing file is rejected locally as busy.

## File structure and integrity

All multibyte fields below are little-endian. The six-byte file header contains CRC16 and total length. Every section begins with a 16-byte header: CRC16, ID16, length 32, version 8, protocol-version 8 and six reserved bytes. Native versions/reserved bytes are retained; this profile does not claim conformance to a guessed SCP edition.

| Section ID | Zero-based offset | Bytes | Content used here |
| --- | ---: | ---: | --- |
| 0 | 6 | 76 | `SCPECG` signature; six directory entries |
| 1 | 82 | 32 | Manufacturer civil calendar fields |
| 2 | 114 | 30 | Preserved original section |
| 3 | 144 | 28 | One lead required; original section retained |
| 6 | 172 | 9,024 | Amplitude, interval, raw flags and 4,500 words |
| 9 | 9,196 | 600 | Native summary HR, gain, result and filter codes |

The directory contains six 10-byte ID/length/position entries. Positions are **one-based**: 7, 83, 115, 145, 173 and 9,197. IDs, lengths, positions, signature and total size must match this profile. Section6 requires nonzero amplitude/interval, 9,000 lead bytes, difference code 0 and bimodal code 0. Other lead counts/encodings are unsupported. `section(id)` preserves all original bytes, including unused fields and headers.

`viatomPc80ScpCrc16` is CRC16/CCITT-FALSE: polynomial0x1021, initial0xFFFF, no reflection/final XOR. The file CRC excludes its own first two bytes; each section CRC excludes that section's first two bytes. Default `checksum:"require"` checks all seven CRCs. Explicit offline `checksum:"preserve"` reports stored/calculated/matching values for inspection; it still enforces structural and supported-codec checks. It never repairs or rewrites bytes. CRC verification is transport/file integrity, not patient identity or signal-quality certification.

## Counts, calibration and clocks

Wave blocks retain `rawWords:Uint16Array` (all 16 bits), `values:Uint16Array` (low 12 bits), and the original little-endian sample bytes. Values use `unit:"native-count"`. The default `calibration:"native-counts"` yields `millivolts:null`.

Two explicit scaling alternatives are provided:

| Calibration | Optional millivolt projection |
| --- | --- |
| `documented-centered-1/330` | `(low12 - 2048) / 330`, manufacturer live-display formula |
| `header-centered-nanovolts` | `(low12 - 2048) * amplitudeNanovoltsPerUnit / 1e6` |

The header and live-display scales can differ. The API reports the selected policy and scale alongside the original words. Native display gain is not silently multiplied into samples. No waveform normalization, sentinel replacement, filtering or diagnostic interpretation is applied.

The raw `sampleIntervalMicroseconds` is authoritative. `nominalSampleRateHz:150` is a documented nominal label; an interval of 6,666µs is retained exactly and is not rewritten to an exact150 Hz clock. Blocks use `clockBasis:"sample-index"` and `start`/`count`. Section1 calendar fields are preserved with a Gregorian validity flag. They have no known timezone/UTC epoch and do not create a start timestamp. Summary HR/gain/result/filter codes, including unknown values, remain native metadata.

## Bounds, cancellation and server composition

Recording defaults/hard caps:120,000/3,600,000 ms transfer and wait deadline; 1,024/65,536 chunks; 8/64 pending chunk jobs. Native per-stage callbacks/writes retain the connection's5,000/300,000 ms timeout. File size is fixed; native frame/write/close limits still apply. Pending jobs include active callback/ACK work; choose enough capacity for the transport's arrival/write-completion overlap. No silent queue overwrite occurs. There is one file buffer, bounded queued snapshots and no raw chunk history. Native automatic heartbeat runs only in continuous mode and stops for a recording. Explicit status/clock tools retain their existing reviewed behavior and pins.

`nativeMetadata().recording` reports phase, received byte/chunk counts, pending jobs and total. Aborting a recording wait cancels the owned transfer/connection. An already-aborted signal also fails closed. Close rejects waiters, clears deadlines and private file bytes, fences native work and uses the existing owned close receipt. It does not claim physical acquisition stopped. Successful repeated `readRecording()` calls return copies until close.

For a backend, compose the same recording definition with an `open(signal)` that creates an authorized native client, awaits readiness and `readRecording({signal})`, then closes it in `finally` before returning the bytes. Register this definition in the existing health-codec-node acquisition worker/demo server. The HTTP/socket client then uses normal `start`, `getProfile`, `getEcg` or finite streams. Host configuration owns user/device/file selection; remote setup data cannot replace pins or source ownership. Native credentials/providers and arbitrary control methods are not serialized as remote RPC. The same typed-array wire codec carries original words/bytes. Use a worker for acquisition; no additional server/backend package is needed for this profile.

## Evidence and limits

Manufacturer contract: [PC80BleResponse.kt at pinned LepuBle commit](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/PC80BleResponse.kt), blob `6fd04dd614c4f66282976743990ec7755c149c90`. It supplies the fixed offsets/raw-word interpretation. Independent [SCP reader reference](https://github.com/RigacciOrg/ecg-contec/blob/main/ecg_scp.py) supplies CRC/directory facts; the reviewed content has Git blob hash `35d5ecff468ffc052884cf61d3e90e0ccb78bc2a`. Generic SCP can have different directory/codec requirements; only the explicit manufacturer subset is accepted here. No vendor SDK or reference decoder runs or ships in the package.

22 new cases cover pure reading, structure/CRC rejection, scales/civil fields, finite getters, native transfer/ACK ordering, callback snapshots/backpressure, abort/deadlines/caps, file identity and selected GATT cleanup. Previous full Viatom total:313 focused checks. Strict browser/Node type consumers, actual browser worker and authenticated Node worker/HTTP proofs pass. Independently generated Python `binascii.crc_hqx` files exercise all 65,536 raw words, three scale policies and four block sizes (810,000 sample projections), plus 135 corruption checks and 256 CRC vectors. All are synthetic; no patient files or physical-device acceptance is claimed.

Other SCP sizes/directories/editions, Huffman/differential/bimodal/multilead formats, additional firmware/handshake/recovery dialects and Checkme remain open. CRC and structural rules require a real PC-80B export to confirm this exact profile on target firmware. Priority 2 Wellue/Viatom remains in progress; real hardware/account acceptance stays in priority 1 at the end.
