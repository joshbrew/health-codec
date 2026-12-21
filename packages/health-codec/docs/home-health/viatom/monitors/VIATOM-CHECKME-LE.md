# Checkme LE records and ECG files

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Native list layouts](#native-list-layouts)
- [ECG recording layout](#ecg-recording-layout)
- [Integrity, bounds and worker/server use](#integrity-bounds-and-workerserver-use)
- [Reference audit and remaining routes](#reference-audit-and-remaining-routes)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` provides explicit, independent Checkme LE file readers and common handles. They preserve original bytes, native status codes, civil dates and separate ECG/heart-rate clocks. They run in browser, Node or the existing acquisition worker without an SDK or optional backend. The same common factories now support [explicit pinned native acquisition](VIATOM-CHECKME-LE-NATIVE.md). [Coverage](../../../../evidence/coverage/viatom-coverage.json) records the exact boundary.

This is the Checkme **LE** file profile. Checkme Pro/Plus/Lite, Checkme Pod/WPS, CheckADV/Monitor, BP2 and Checkme O2 are distinct families. Shared branding or GATT UUIDs do not establish interchangeable commands, files, users or sensor support. Checkme O2 oximetry uses the separately documented [Oxy paths](../VIATOM.md); [PC-80B SCP](../ecg/VIATOM-PC80-RECORDINGS.md) has a different file format.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import {
  viatomCheckmeLeLogDevice,
  viatomCheckmeLeRecordingDevice,
} from 'health-codec/local/viatom';

const health = createHealthApi({
  checks: viatomCheckmeLeLogDevice(
    { heartRate: true, oxygenSaturation: true, profile: true },
    {
      profile: 'checkme-le-fixed-records-v1',
      kind: 'daily-check',
      checksum: 'preserve',
      source,
      open: (signal) => loadAuthorizedDailyChecks(signal),
    },
  ),
  ecg: viatomCheckmeLeRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      profile: 'checkme-le-ecg-21-v1',
      checksum: 'preserve',
      source,
      open: (signal) => loadAuthorizedEcgFile(signal),
    },
  ),
});
const ecg = health.device('ecg');
await ecg.start({});

try {
  const waveform = await ecg.getEcg();
  const rates = await ecg.getHeartRate(); // independent 1 Hz cursor
  consume(waveform, rates);
} finally {
  await ecg.disconnect();
}
```

`source` and the file-acquisition callbacks belong to the host registration. They carry the targeted user, device, connection and transport identity. Setup does not accept remote replacements for the file/kind/source. Use a new definition/open callback for another selected recording. `open(signal)` returns a `Uint8Array` or promise; cancellation is rechecked after it resolves. Offline open does not silently discover names, open Bluetooth, sync time or start a measurement. Alternatively, use the explicit native option in the [native guide](VIATOM-CHECKME-LE-NATIVE.md); recordings require a selected filename, lists use the reviewed fixed name.

The selected list kind determines available methods and native row hints:

| `kind` | Common metrics | Original file used by the reference device |
| --- | --- | --- |
| `ecg` | `events`, `profile` | `ecg.dat` |
| `oximetry` | `heartRate`, `oxygenSaturation`, `events`, `profile` | `oxi.dat` |
| `daily-check` | `heartRate`, `oxygenSaturation`, `events`, `profile` | `2dlc.dat` |
| `temperature` | `temperature`, `events`, `profile` | `temp.dat` |

These names document the manufacturer workflow; the reader never chooses a profile from a filename. The ECG list is an index, not sampled ECG/heart rate. It cannot expose `getEcg()` or `getHeartRate()`. No PPG waveform is invented from perfusion or saturation values.

## Native list layouts

All multibyte fields are little-endian. Every row begins with seven civil-date bytes: year16, month8, day8, hour8, minute8, second8. The API retains all fields and a Gregorian `valid` flag, including malformed dates. It does not create a UTC timestamp or use a filename as a patient/record identity. Source clocks use `record-index`; record indices remain separate from calendar fields.

| Kind | Row bytes | Fields after the seven-byte date |
| --- | ---: | --- |
| ECG index | 10 | mode 8@7, normal-code 8@8, reserved byte@9 |
| Oximetry | 12 | mode 8@7, SpO₂8@8, pulse-rate 8@9, PI8@10, normal-code 8@11 |
| Daily check | 17 | HR16@7, ECG-normal-code 8@9, SpO₂8@10, PI8@11, oxygen-normal-code 8@12, reserved bytes@13–16 |
| Temperature | 11 | IEEE754 float32@7 in °C |

Modes and normal/status codes are preserved even when unknown. Native normal code 0 gives the SDK's `normal:true`; it is not a new diagnosis or signal-quality decision. ECG modes1/2/3/4 mean internal lead I/internal lead II/external lead I/external lead II in this reference. PI is exposed both as the original byte and percent divided by 10. All reserved bytes survive in the row and block `raw` bytes. Temperature retains `temperatureRawBits` as well as the numeric value; NaN, infinity and unknown float payloads are not silently clamped or replaced.

`openViatomCheckmeLeLog(bytes, options)` returns `metadata()`, `bytes()`, sequential `readBlock(count?)` and `close()`. Each block has `start`, `count`, `done`, typed rows and original block bytes. Row raw views belong to that returned block and cannot change the reader's private file. Common handles expose the same reader plus source-bearing `read()` through `.api.connection()`.

Common HR uses `Uint8Array` for oximetry and `Uint16Array` for daily checks; saturation uses `Uint8Array`, temperature `Float32Array`. Units are `bpm`, `%` and `degC`. Each projection includes indices and civil calendars. Only the documented oximetry zero HR/SpO₂ values receive a zero-invalid mask. Daily-check/temperature validity remains `not-specified` with `invalid:null`. Values above common physiological ranges remain exact native values; the reader applies no undocumented validity policy. The original float bits remain in raw rows even when a projected NaN's representation changes.

`events` uses the canonical event batch, record-index clock and native normal/result/temperature-bits code. Original rows remain in `raw`; events are not clinical alerts. List metric getters share one exclusive cursor, so fetching HR consumes that same batch for a later saturation getter. For simultaneous metrics, consume native rows or one desired generic stream and its complete raw batch. No second hidden history or prefetch queue is added.

## ECG recording layout

`checkme-le-ecg-21-v1` requires exactly a 21-byte header followed by the declared heart-rate bytes and declared waveform bytes. Both lengths must be even. Truncated declarations, extra trailing bytes and odd words fail rather than adopting the reference parser's truncation fallback.

| Offset | Type | Native field |
| ---: | --- | --- |
| 0 | u16 | Heart-rate byte count |
| 2 | u32 | Waveform byte count |
| 6 | u16 | Summary HR, bpm |
| 8 | i16 | ST ×100; both `stRaw` and mV retained |
| 10 | u16 | QRS, ms |
| 12 | u16 | PVC count |
| 14 | u16 | QTc, ms |
| 16 | u8 | Device diagnosis/result byte |
| 17 | u8 | Measurement mode |
| 18 | u8 | Filter mode |
| 19 | u16 | QT, ms |
| 21 | u16 array | Stored heart rates, 1 Hz; count from header |
| 21 + HR bytes | i16 array | ECG samples, documented 500 Hz; count from header |

Heart-rate values preserve the full unsigned word, including 65535; only zero is documented invalid. ECG retains every signed word, including−32768, with no sentinel replacement. Default `calibration:"native-counts"` returns `millivolts:null`. Explicit `calibration:"documented-4033/3145632"` additionally projects `(sample * 4033) / (32767 * 12 * 8)` to `Float64Array`. Original words and bytes remain available. The documented rate is a profile property, not a measured clock or inferred start epoch. HR and waveform lengths need not imply the same duration; the reader never pads, resamples or trims them to agree. `recordingSeconds` follows the native HR-count convention, while both sample counts remain explicit.

Result0 is the device's regular code; 255 is poor signal and overrides ordinary flags. Otherwise bits 0..6 mean high HR, low HR, high QRS, high ST, low ST, irregular and premature-beat flags. Bit7 remains `unknownBits`. These are device-supplied labels, not computations or clinical conclusions. Summary HR/ST/QRS/PVC/QTc/QT remain distinct from sampled arrays. Unknown measure/filter codes survive untouched.

`openViatomCheckmeLeRecording(bytes, options)` returns metadata/original bytes, an ECG `readBlock(count?)`, a separate `readHeartRateBlock(count?)`, and `close()`. The common factory supplies familiar `getEcg()`, `getHeartRate()` and `getProfile()` when selected. ECG and HR use independent finite cursors and reader leases, so their streams can run concurrently without consuming each other's samples. A second reader of the same metric still uses normal exclusive demand ownership. `.api.connection()` exposes the typed native tools and `read("ecg" | "heartRate")` with source/metadata.

## Integrity, bounds and worker/server use

Both profiles require `checksum:"preserve"` and report `integrity:"unverified"`. These layouts do not establish a whole-file checksum/version/magic contract. Framing CRC from a future native transport does not establish file integrity. A stronger policy is rejected rather than falsely reporting verification. The caller must choose the reviewed file/kind explicitly; the API does not sniff arbitrary exports.

Default/hard limits:4/64 MiB input, 1,000,000/8,000,000 list rows or ECG samples, 256/4,096 rows/samples per block. Native HR length is additionally bounded by its u16 byte count. Limits are checked without complete decoded allocation; only demand blocks are decoded. EOF is a checked empty final block; streams stop on the final complete block. Empty valid files/lists do not invent samples. Reader bytes/metadata are independent snapshots. Close is repeatable, discards the private file and makes native reads fail closed. Late acquisition after cancellation cannot start a reader.

Use these same core factories in the existing `health-codec-node/server` acquisition worker. Register the host-owned `open(signal)` and source once, then use normal remote start/getters/streams over authenticated HTTP or sockets. Signed ECG arrays, unsigned HR arrays, float32 temperatures, raw IEEE bits, civil dates and original bytes use the canonical typed wire codec. No extra Node export, native library, cloud account or backend download is required. File loading or another application's authorized export can be supplied by the host callback. Explicit [native list/download acquisition](VIATOM-CHECKME-LE-NATIVE.md) now uses the same common factories with pinned identity and END/close receipts; no scanning/general control RPC or credentials are exposed.

## Reference audit and remaining routes

Primary facts are pinned to manufacturer [CheckmeLeBleResponse.kt](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/cmd/CheckmeLeBleResponse.kt), blob `46f877840a2d1e94476e1249fcea9738cfe35c88`, and [native diagnosis flags](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/data/CheckmeLeEcgDiagnosis.java), blob `f344e25de6be18782d72e3280e01abcd213ce7e1`. The pinned [manufacturer SDK documentation](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#checkmele-bluetoothmodel_checkme_le) documents500 Hz ECG, 1 Hz stored HR, units and workflows. `ByteUtils.java` blob `4186c11dfe9baadff71d32699723ec90947099e3` establishes little-endian IEEE float conversion. Existing SDK1.3.9 bytecode was inspected for field names only; no vendor SDK/source is installed, executed or redistributed.

The public [Checkme LE native interface](https://github.com/viatomEcho/LepuBle/blob/46c1de44d2affddd5a0eb8719a7fbfdc8a3c761a/blepro/src/main/java/com/lepu/blepro/ble/CheckmeLeBleInterface.kt) uses INFO14 and classic03/04/05 file transfers over the Oxy-style envelope/GATT. Lists are selected known-name files, not the Oxy INFO `FileList` schema. The command counter increments during data reads while the reference does not validate response counter echo. The [native implementation](VIATOM-CHECKME-LE-NATIVE.md) now requires exact identity/format pins, explicit counter policy/four-byte size contract, acknowledged03/04/05 cleanup and manual clock policy. It reuses shared wire/transport helpers without inheriting Oxy file schemas or PC80 setup. Other reply widths/startup/firmware dialects remain open.

The wider Checkme audit remains open: Pro live control gaps/alternate ECG/sleep-point editions and other Pro/Plus/Lite profiles beyond the [selected nine-list codecs](VIATOM-CHECKME-PRO.md); additional Pod/WPS profiles beyond the [selected native live/list implementation](VIATOM-CHECKME-POD.md); other Monitor profiles beyond the [selected A55A43 stream](VIATOM-CHECKME-MONITOR.md); additional firmware/export profiles and physical/platform acceptance. Shared UUIDs and SDK method names alone are insufficient for these wire implementations. They remain named follow-up work, not claimed coverage or access-gated skeletons.

21 new checks cover four list kinds and the ECG file, native extremes/unknown fields, strict bounds/structure, raw snapshots, explicit calibration, civil dates, finite ownership, independent HR/ECG streams and cancellation. Previous full Viatom total:313 focused checks. Strict browser/Node type consumers, actual browser-worker and authenticated acquisition-worker HTTP proofs cover these file routes. Independent Python vectors compare all 65,536 signed ECG words, all 65,536 daily HR words and all 256 diagnosis bytes over four block sizes/two calibration choices:524,288 ECG projections and 262,144 list rows. These proofs are synthetic; physical/firmware acceptance remains priority 1, last. Wellue/Viatom remains active in priority 2.

The strict21-byte ECG byte parser/cursors and diagnostic shape now live in canonical `checkme/ecg21.ts`/`ecg-types.ts`, shared with [Pro recordings](VIATOM-CHECKME-PRO-RECORDINGS.md). LE preserves its established metadata, scale, 1 Hz HR and zero-invalid policy; Pro keeps its own unknown cadence/validity rather than inheriting those interpretations.
