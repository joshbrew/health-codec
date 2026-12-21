# Checkme Pro list records

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Selection and ownership](#selection-and-ownership)
- [Exact records](#exact-records)
- [Common and native handles](#common-and-native-handles)
- [Sources and verification](#sources-and-verification)

</details>
<!-- end guide navigation -->

Explicit `checkme-pro-fixed-records-v1` reads nine native list-file layouts through `health-codec/local/viatom`. This is the independently implemented **file/codec route** for the inspected manufacturer SDK1.3.9 dialect. [Selected native Pro file access](VIATOM-CHECKME-PRO-NATIVE.md) now feeds this same factory with a compact native option. [Selected passive live ECG](VIATOM-CHECKME-PRO-LIVE.md) is also implemented separately; [Selected ECG/sleep recording bodies](VIATOM-CHECKME-PRO-RECORDINGS.md) are now implemented too; [Recording-name derivation](VIATOM-CHECKME-PRO-NAMES.md) is now implemented too; live controls and universal Pro/Plus/Lite firmware compatibility remain open.

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProLogDevice } from 'health-codec/local/viatom';

const glucose = createHealthApi({
  glucose: viatomCheckmeProLogDevice(
    { glucose: true, profile: true },
    {
      profile: 'checkme-pro-fixed-records-v1',
      checksum: 'preserve',
      selection: { kind: 'glucose', deviceUserId: 7 },
      source, // your ordinary HealthCodec SourceIdentity
      open: (signal) => loadSelectedListBytes(signal), // already acquired native list file
    },
  ),
}).device('glucose');
await glucose.start();

try {
  const result = await glucose.getGlucose();
  if (result.status === 'ok') {
    // Precise native record hints,not an unknown/object catch-all.
    console.log(result.data.glucose.records[0].glucoseMgDl);
    console.log(result.raw.block.raw); // original bytes for this batch
  }
} finally {
  await glucose.disconnect();
}
```

`source` and `loadSelectedListBytes` are host-supplied values. The loader may use a user-selected browser File, an existing server or another authorized acquisition path. It is called once per setup, receives the session abort signal and must bound its own I/O/allocation. The host-loader route validates and snapshots returned bytes; it does not install an SDK, read a filesystem path, scan a device, perform network requests, choose an account or start a measurement. The mutually exclusive native route performs the explicitly configured file acquisition before opening the same finite reader.

## Selection and ownership

| Kind | Native list name | Stride | Common getter choices beyond events/profile |
| --- | --- | --- | --- |
| `users` | `usr.dat` | 27 | None; user records remain on raw events or native reader |
| `ecg` | `ecg.dat` | 10 | None; indexes are not waveform samples |
| `oximetry` | `oxi.dat` | 12 | `heartRate`, `oxygenSaturation` |
| `temperature` | `tmp.dat` | 11 | `temperature` |
| `sleep` | `slm.dat` | 18 | `sleep` summary rows |
| `blood-pressure` | `<deviceUserId>nibp.dat` | 11 | `bloodPressure`, `heartRate` |
| `daily-check` | `<deviceUserId>dlc.dat` | 17 | `heartRate`, `oxygenSaturation` |
| `pedometer` | `<deviceUserId>ped.dat` | 29 | `steps`, `activity` |
| `glucose` | `<deviceUserId>glu.dat` | 32 | `glucose` |

The four scoped kinds require an explicit integer device user ID0..255, matching the u8 IDs in `usr.dat`. The other five reject a supplied ID. Zero is retained as an explicit value; no default user1/2 is copied from the manufacturer example. `viatomCheckmeProLogName(selection)` implements the same checked naming policy without I/O. The SDK's separate `bpcal.dat` route is not one of these public nine supported lists.

**A device user ID is not `source.targetUserId`.** An app/backend must authorize and store that mapping itself. These files do not authenticate person ownership. Every header says `ownership:'caller-selection-not-verified'`; selection labels reflect caller intent. Unscoped lists may include records for multiple people without embedded user IDs. Do not automatically attribute them to the signed-in account. Remote setup input cannot replace a definition's host-selected source, loader or selection.

## Exact records

All offsets below are zero-based. Multibyte integers are little-endian. Every row retains its complete `raw` bytes. Unknown codes, zeroes and extrema are preserved. Scaled numbers use ordinary JavaScript Number arithmetic with the listed divisors; they do not promise bit-for-bit SDK Float32 intermediate rounding.

Except for `users`, bytes 0..6 are `year:u16,month:u8,day:u8,hour:u8,minute:u8,second:u8`. The shared calendar validator labels valid Gregorian dates, including leap days, but retains invalid dates. No timezone, epoch, UTC offset or absolute timestamp is invented. SDK-derived local timestamps and derived recording names are deliberately not treated as native fields; record filenames for waveform downloads remain a separate contract.

| Kind | Remaining field offsets and output |
| --- | --- |
| `users` | 0 `deviceUserId:u8`; 1..16 `nameRaw`; 17 `iconCode:u8`; 18 `sexCode:u8`; 19..22 birth year/month/day; 23 `weightRaw:u16` →`weightKg` /10; 25 `heightCm:u16` |
| `ecg` | 7 `measureMode:u8`; 8 `resultCode:u8`; 9 `voiceCode:u8` |
| `oximetry` | 7 `measureMode:u8`; 8 `oxygenSaturation:u8`; 9 `pulseRate:u8`; 10 `perfusionIndexRaw:u8` →percent /10; 11 `resultCode:u8` |
| `temperature` | 7 `measureMode:u8`; 8 `temperatureRaw:u16` →`temperatureCelsius` /10; 10 `resultCode:u8` |
| `sleep` | 7 `durationRaw:u32` and signed `durationNativeInt` view; 11 `lowOxygenSeconds:u16`; 13 `lowOxygenCount:u16`; 15 minimum/16 mean SpO₂:u8; 17 `resultCode:u8` |
| `blood-pressure` | 7 `systolicRaw:u16`; 9 `diastolicRaw:u8`; 10 `pulseRate:u8` |
| `daily-check` | 7 `heartRate:u16`; 9 ECG result:u8; 10 SpO₂:u8; 11 PI:u8 /10; 12 oxygen result:u8; 13..14 `bloodPressureRaw`; 15 BP result:u8; 16 voice:u8 |
| `pedometer` | 7 steps:u32; 11 distance:u32 /100km; 15 average speed:u32 /10; 19 energy:u32 /100kcal; 23 fat:u16 /100g; 25 duration:u16 seconds; 27..28 reserved |
| `glucose` | 7 `glucoseMgDl:u16`; 9..31 reserved23 bytes |

`normal` means manufacturer `resultCode===0`; the corresponding daily-check flags use their own native result codes. These are not diagnoses recomputed by HealthCodec or general signal-validity masks. `voice` means `voiceCode===1`; other values retain their code. No saturation/pulse/glucose/temperature sentinel mask is borrowed from LE or another family.

User `name` is an explicitly defined NUL-terminated UTF8 display projection with replacement for malformed UTF8. It preserves spaces/BOM and retains all 16 original bytes separately. It is not a byte-for-byte claim about undocumented SDK trimming. Birth dates have time00:00:00 only to use the canonical calendar shape; no birth time is claimed.

Daily-check preserves bytes 13/14 and separately exposes the inspected SDK interpretation as `sdkBloodPressure`:

- byte 13=0: BPI100, systolic/diastolic255.
- byte 13=255: BPI/systolic/diastolic255.
- otherwise: BPI255, diastolic=byte 13, systolic=byte 14.

No pressure unit or clinical validity is established by this list contract; these native fields are not silently labeled mmHg. Sleep `durationRaw` retains all 32 bits, and `durationNativeInt` retains the inspected SDK's signed Int interpretation. Its unit is not established here. Low-oxygen duration is documented in seconds, but its threshold is absent. `getSleep()` returns summaries, not stages, apnea diagnoses or the separate two-second sleep-point files. The manufacturer sample labels pedometer average speed **km/s**; `averageSpeedKmPerSecond` preserves that documented label rather than guessing a correction. Raw speed remains available.

## Common and native handles

Selected metric payloads contain `{metric,records,recordIndices,clockBasis:'record-index',validity:'not-specified'}`. `records` is narrowed to the selected kind, so glucose has `glucoseMgDl`, temperature has `temperatureRaw`/`temperatureCelsius`, and sleep has summary fields. Heart-rate getters retain native ECG HR for daily-check and native pulse rate for oximetry/BP in these exact rows. No resampling or universal loss of source fields is imposed.

All non-profile routes share one exclusive finite cursor. Reading heart rate then saturation consumes successive batches; use the same raw rows to inspect both fields together, or create separate handles for independent passes. Profile reads do not consume data. Canonical events use source-scoped record-index clocks and manufacturer result codes where present; all native fields remain in `raw`. Users are people, so the API does not call them `getDevices()`.

```ts
import { openViatomCheckmeProLog } from 'health-codec/local/viatom';

const reader = openViatomCheckmeProLog(bytes, {
  profile: 'checkme-pro-fixed-records-v1',
  selection: { kind: 'users' },
  checksum: 'preserve',
});
const users = reader.readBlock(64).records; // ViatomCheckmeProUser[] hints
reader.close();
// While a common handle is started:
const native = glucose.api.connection();
native.metadata();
native.bytes();
native.readBlock(64);
```

The native reader's `readBlock` shares the common cursor. `acquisition()` returns null for a host-loaded file or checked identity/download/END/close evidence for compact native acquisition, without duplicate file bytes. `bytes()` returns a copy. Blocks own their snapshot; row raw views share that block's storage but cannot mutate reader storage. Close releases the private file and is idempotent; all further metadata/byte/read calls reject. Common disconnect or session abort closes the reader; an aborted late loader result cannot open it.

Default byte limit 4 MiB, hard 64 MiB; default record limit 1,000,000, hard 8,000,000; default batch256, max 4096. Empty files are valid finite lists. Partial rows, unknown kinds, invalid scope/policy and exceeded limits reject. No trailing-row truncation. Whole-file checksum is not established:explicit `checksum:'preserve'` yields `integrity:'unverified'`, not radio-envelope or file authenticity validation.

Pure decoding runs in browser/module workers and Node without SDKs or runtime dependencies. Register the device definition with the [existing demo/HTTP/socket server](../../../api/SERVER.md) to keep I/O/decoding in an acquisition worker; no new worker protocol, backend or download is required. The loader and authorization stay server-owned. The authenticated server proof exercises all nine kinds, scope override rejection, typed raw buffers and finite EOF. Browser proof exercises the same factory inside an actual module worker.

## Sources and verification

Primary manufacturer [Checkme sample](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/CheckmeActivity.kt), blob `eae6a551fe76fb5f14ceb359156bbb870bbc7c39`, and the same repository's [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Read-only bytecode inspection established record sizes, offsets and filename selection. The SDK was not executed, installed or redistributed; this package contains independent code and synthetic fixtures. Per-class hashes and reference results are in [coverage](../../../../evidence/coverage/viatom-coverage.json).

The list increment's24 core tests cover all nine types, scope isolation, raw ownership, invalid civil dates, extrema/reserved fields, UTF8 policy, bounds, EOF, abort and canonical getter availability. That list increment's focused run was60 core checks plus 1 authenticated worker HTTP check=61; the older full Viatom suite was not rerun. Strict core/Node consumer types, actual browser module-worker proof and independent Python vectors for 328,704 records passed:all 65,536 values in five u16 fields, all 65,536 daily BP byte pairs, all 256 marker values and four unsigned/signed 32 boundaries. Fixtures are synthetic; physical/current-firmware/platform acceptance remains priority 1, last.

[Selected Pro native file access](VIATOM-CHECKME-PRO-NATIVE.md) now uses the inspected shared LE/Pod/Pro AA/55 file/control engine. Pro's separate [unsolicited A55A passive live stream](VIATOM-CHECKME-PRO-LIVE.md) now uses the canonical shared Monitor/Pro stream core. Its controls remain unestablished. [Full500 Hz ECG/two-second sleep-point files](VIATOM-CHECKME-PRO-RECORDINGS.md) are now implemented separately; other firmware/name/control contracts remain open. Wellue/Viatom and priority 2 remain in progress.

ECG/daily-check/sleep rows now include `recordingName:string|null`, from valid civil fields using the selected SDK formatter. Invalid rows retain raw dates and null names. [Exact format and list-to-recording workflow](VIATOM-CHECKME-PRO-NAMES.md); other summaries do not claim separate files.
