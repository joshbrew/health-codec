# Checkme Pro stored ECG and sleep points

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [ECG file:exact21-byte header and native sections](#ecg-fileexact21-byte-header-and-native-sections)
- [Sleep-point file:oxygen/pulse every two seconds](#sleep-point-fileoxygenpulse-every-two-seconds)
- [Pure/native reader tools and bounds](#purenative-reader-tools-and-bounds)
- [Sources,verification and remaining work](#sourcesverification-and-remaining-work)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` supports explicit `checkme-pro-ecg-21-v1` ECG files and `checkme-pro-sleep-2byte-v1` oxygen/pulse sleep-point files. Both provide bounded pure readers and typed common getters. Use an existing host byte loader or compact native acquisition through the [Pro file client](VIATOM-CHECKME-PRO-NATIVE.md). No SDK/backend or automatic download is required.

```ts
import { createHealthApi } from 'health-codec/api';
import {
  viatomCheckmeProRecordingDevice,
  viatomCheckmeProSleepDevice,
} from 'health-codec/local/viatom';

const api = createHealthApi({
  ecg: viatomCheckmeProRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      profile: 'checkme-pro-ecg-21-v1',
      checksum: 'preserve',
      source,
      native: { ...selectedProNativeSetup, fileName: selectedEcgFileName },
    },
  ),
  sleep: viatomCheckmeProSleepDevice(
    { sleep: true, profile: true },
    {
      profile: 'checkme-pro-sleep-2byte-v1',
      checksum: 'preserve',
      source,
      open: (signal) => loadSelectedSleepBytes(signal),
    },
  ),
});
const ecg = api.device('ecg');
await ecg.start(); // native INFO pins → file/END → confirmed close → finite reader
try {
  const result = await ecg.getEcg();
  if (result.status === 'ok') console.log(result.data.ecg.values); // Int16Array
  console.log(ecg.api.connection().acquisition());
} finally {
  await ecg.disconnect();
}
```

The host supplies `source`, authorized selected filenames and either a loader or native setup. `selectedProNativeSetup` has the native profile, granted device or `openLink`, expected device ID, six exact INFO pins, counter policy and 4-byte size reply policy from the [native guide](VIATOM-CHECKME-PRO-NATIVE.md). Exactly one loader/native route is allowed. Native recordings require an explicit `fileName`; no default name, extension, user ID or UTC timestamp is fabricated from an unzoned list calendar.

The native route uses the existing classic worker-safe acquisition composition. It applies byte caps, awaits chunk callbacks, requires complete transfer and acknowledged END, and confirms non-forced link closure before publishing the finite reader. `acquisition()` retains copied identity/download/END/close receipts **without a second full-file byte buffer**. It is null for host-loaded files. Remote setup cannot replace host-owned source, device, pins, filename or policy. These files do not authenticate person ownership; app/device-user/account mapping remains host-authorized.

## ECG file:exact21-byte header and native sections

All multibyte values are little-endian. The file must be **exactly 21 + heartRateBytes + waveBytes**; both section lengths must be even. Odd, truncated, extra or inconsistent bytes reject. The inspected SDK can clip a declared wave region to available bytes; this explicit profile rejects that mismatch and never pads or silently truncates.

| Offset | Native field | Output |
| --- | --- | --- |
| 0..1 | HR section bytes:u16 | `heartRateBytes`, `heartRateSamples` /2 |
| 2..5 | ECG section bytes:u32 | `waveBytes`, `samples` /2 |
| 6..7 | Summary HR:u16 | `summary.heartRate` |
| 8..9 | ST:signed 16 | `stRaw`, `stScaled` /100 |
| 10..11 | QRS:u16 | `qrsRaw` |
| 12..13 | PVC:u16 | `pvcsRaw` |
| 14..15 | QTc:u16 | `qtcRaw` |
| 16 | Device diagnostic byte | `diagnosis.raw/status/flags/unknownBits` |
| 17 | Measurement mode:u8 | `measureMode` |
| 18 | Filter mode:u8 | `filterMode` |
| 19..20 | QT:u16 | `qtRaw` |
| 21 onward | HR section:u16 words | `readHeartRateBlock()` |
| 21+HR bytes onward | Stored ECG:signed 16 words | `readBlock()` |

Header bytes and all signed/unsigned extrema, zeroes and unknown modes remain unchanged. ST/100 is a native scale projection; Pro sources inspected here do not independently establish its unit or QRS/QTc/QT units, so these analysis fields retain raw names. Device diagnostic codes0/FF mean regular/poor-signal; ordinary bits 1/2/4/8/16/32/64 retain high-HR, low-HR, high-QRS, high-ST, low-ST, irregular and premature-beat flags. Unknown bit128 remains visible; FF has poor-signal precedence. These expose manufacturer flags, not diagnoses recomputed by HealthCodec.

The manufacturer documents **stored ECG500 Hz**. `ecg.values:Int16Array` contains only original stored words, with `unit:'native-count'`, `sampleRateHz:500`, `clockBasis:'sample-index'`. The SDK also constructs a doubled array by inserting neighbor averages for display. That interpolated array is not a second native sample stream and is not generated here. No compression decoder is guessed from the misleading display-array name.

Calibration defaults to `native-counts`, `millivolts:null`. Explicit alternatives preserve raw counts and add a Float64 projection:

- `documented-0.0012820952991323`:native count ×0.0012820952991323 from the manufacturer sample.
- `sdk-4033/3145632`:native count ×4033 /3145632 from inspected SDK math.

JavaScript Number math is used; bit-identical SDK Float32 intermediate rounding is not promised. Metadata retains the selected calibration.

Stored HR words are **Uint16Array/bpm**, including 0 and 65535. Pro sources do not explicitly establish a cadence or zero-invalid rule for this section, so `sampleRateHz:null`, `validity:'not-specified'`; no LE1 Hz/zero-invalid mask is borrowed. `sdkRecordingTime` preserves the SDK's derived HR byte count/2 value without claiming its unit or actual duration. Metadata and sample counts remain separate from summary HR.

ECG and HR have independent finite cursors and common reader leases:their getters/streams can run concurrently without consuming each other's samples. Two readers of the same metric remain exclusive. Profile reads never consume. There is no time alignment, resampling, UTC origin or implied continuity between the sections.

## Sleep-point file:oxygen/pulse every two seconds

This selected file is headerless, with consecutive **SpO₂:u8, pulse:u8** pairs. Byte length must be even; empty files are valid finite sources. There is no embedded timestamp, user ID, summary, stage label or established whole-file checksum. The manufacturer says one point is stored every two seconds:

```ts
const sleep = api.device('sleep');
await sleep.start();

try {
  for await (const reading of sleep.stream('sleep')) {
    const points = reading.data.sleep;
    // Uint8Array for each field;raw interleaved bytes remain alongside them.
    console.log(points.oxygenSaturation, points.pulseRate);
    console.log(points.startPoint, points.pointIntervalSeconds); // index,2
  }
} finally {
  await sleep.disconnect();
}
```

`getSleep()`/sleep streams return `{oxygenSaturation,pulseRate,raw,startPoint,pointIntervalSeconds:2,sampleRateHz:0.5,clockBasis:'point-index',validity:'not-specified'}`. HR and oxygen getter projections use Uint8Array/bpm or percent with the same start index/cadence. Their raw reading still contains both signals. Values0/127/255 are preserved; no invalid mask, desaturation threshold, apnea event or sleep-stage interpretation is synthesized.

Sleep/HR/oxygen routes share one exclusive paired-point cursor. Calling different getters consumes successive blocks; inspect one sleep/raw block for both fields together, or create separate handles for independent passes. A point at index i has nominal offset 2×i seconds; no UTC epoch, actual sleep duration or missing-point detection is invented. This is the full point series, distinct from [sleep summary list records](VIATOM-CHECKME-PRO.md).

## Pure/native reader tools and bounds

`openViatomCheckmeProRecording(bytes,options)` exposes `metadata()`, `bytes()`, `readBlock(count?)`, `readHeartRateBlock(count?)`, `closed`, `close()`. `openViatomCheckmeProSleep(bytes,options)` exposes the same finite pattern with a single paired-point `readBlock`. Common `.api.connection()` adds typed `read(metric)`/`read()` and `acquisition()`. Native `readFile()` still returns opaque original bytes; use these readers or factories for explicit decoding.

Both snapshot input once, decode only requested blocks, return copied metadata/original bytes and own their returned block buffers. Mutating caller input or a returned block does not alter reader storage. Close releases private bytes, is idempotent, and further read/metadata/byte access rejects. EOF returns count 0/done and common streams finish. Abort rejects late loader results; compact native failures never publish a reader.

- Byte cap:default 4 MiB, hard 64 MiB; ECG minimum 21, sleep minimum 0.
- ECG cap:default 1,000,000, hard 8,000,000 waveform samples. Native u16 HR byte length separately bounds its section to 32,767 complete words.
- Sleep cap:default 1,000,000, hard 8,000,000 complete points.
- Block/batch:default 256, max 4096 samples or points. Invalid counts reject before advancing a cursor.

Canonical ECG preflight checks type, byte/section sizes and sample caps before the full snapshot allocation. `checkme/ecg21.ts` holds one strict21-byte parser and independent cursor implementation for LE/Pro. `checkme/ecg-types.ts` holds the single neutral diagnostic-flag shape; no compatibility alias or second diagnostic format. Family wrappers retain their own metadata, calibration and HR policy. LE's established1 Hz/zero-invalid behavior remains intact.

Whole-file integrity remains `unverified` under explicit `checksum:'preserve'`. Native frame CRC, exact byte count and acknowledged END are transport evidence; they do not establish a file checksum. Native download retains its normal exclusive control ownership/deadlines/callback backpressure/close fences from the [native guide](VIATOM-CHECKME-PRO-NATIVE.md). Live/file multiplexing and unestablished live controls remain outside this recording profile.

These pure readers work in browser/module workers and Node. Register the same definitions with the [existing acquisition-worker/HTTP/socket demo server](../../../api/SERVER.md); native I/O and decoding can stay in that worker. No vendor SDK, new backend, worker protocol or implicit dependency download. The host owns authorization, filename selection and loader I/O bounds/cancellation.

## Sources,verification and remaining work

Primary manufacturer [Checkme sample](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/CheckmeActivity.kt), blob `eae6a551fe76fb5f14ceb359156bbb870bbc7c39`, and [README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#checkme-bluetoothmodel_checkme) document ECG500 Hz/scaling and two-second sleep points. [SDK1.3.9](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`, was inspected read-only for `doad.doej` ECG header/sections/display interpolation, `doad.dofh` sleep pairs and `doae.docd` flags. Hashes/proofs are in [coverage](../../../../evidence/coverage/viatom-coverage.json). No SDK method/class loaded or executed; no vendor code, binary or recording redistributed.

20 new tests plus selected LE/file/native/pull regressions:118 core+1 expanded authenticated worker HTTP=119 focused checks. Strict core/Node consumer types and actual browser-worker proofs cover host-file/native acquisition for ECG and sleep, typed raw arrays, independent ECG/HR cursors, paired sleep semantics, END/close receipts, source/filename ownership, limits, EOF and cancellation. Independent Python vectors cover all 65,536 signed ECG words, all 65,536 unsigned HR words and all 65,536 sleep byte pairs across 4 block sizes/3 ECG calibrations:786,432 ECG samples, 262,144 HR samples, 262,144 sleep points decoded. LE's independent wave/daily/diagnosis vectors passed again after shared extraction.

The selected Pro list/native-file/passive-live/ECG/sleep data paths are now implemented. Alternate Pro/Plus/Lite firmware/layouts, live start/stop/identity/checksum/continuity contracts and physical/current-firmware/mobile/Capacitor acceptance remain explicit limits. Priority 2 stays active on Wellue/Viatom; [Pro list-derived recording names](VIATOM-CHECKME-PRO-NAMES.md) now provide exact selected filenames. Remaining vendor-family audits start BP2W/LP-BP2W before advancing to Omron. Physical/live-account acceptance stays priority 1, last.

For valid ECG/daily-check/sleep list dates, use the chosen row’s `recordingName` directly as `native.fileName`; invalid dates produce null. [Name format/workflow](VIATOM-CHECKME-PRO-NAMES.md). No UTC conversion or automatic record choice is added.
