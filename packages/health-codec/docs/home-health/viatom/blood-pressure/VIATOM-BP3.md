# Wellue/Viatom BP3 family

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Common live workflow](#common-live-workflow)
- [Native operations and live data](#native-operations-and-live-data)
- [User and measurement indexes](#user-and-measurement-indexes)
- [ECG and pressure waveform files](#ecg-and-pressure-waveform-files)
- [Bounds,execution and evidence](#boundsexecution-and-evidence)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/bp3` is the independent selected **plaintext SDK1.3.9 BP3 sensor/history/waveform baseline**. It is also exported by `health-codec/local/viatom`. [Owned sources](../../../../src/integrations/viatom/bp3/README.md), [remaining vendor queue](../VIATOM-SUPPORT.md).

The manufacturer groups BP3A/B/C/D/E/F/G/H/K/L/Z under this API. Select a model label and exact serial/branch/firmware/device-type pins. These labels are **not eleven independently accepted devices** and do not establish that every model implements every measurement. A shared SDK path or GATT service does not establish physical compatibility. Choose only the common metrics your authorized device actually offers; physical/current-firmware acceptance remains priority 1.

## Common live workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomBp3Device } from 'health-codec/local/viatom/bp3';

const source = {
  targetUserId: 'owner',
  connectionId: 'visit',
  deviceId: authorizedDevice.id,
  transport: 'bluetooth',
};
const nativeOptions = {
  profile: 'bp3-sdk139-rt',
  model: 'BP3A',
  device: authorizedDevice,
  expectedDeviceId: authorizedDevice.id,
  expectedInfo: {
    serial: knownSerial,
    branch: knownEightByteBranch,
    firmware: knownFourByteFirmware,
    deviceType: knownDeviceType,
  },
  responseStatus: reviewedSuccessByte,
  responseCounter: 'echo-request',
};
const cuff = createHealthApi({
  cuff: viatomBp3Device(
    {
      ecg: true,
      pressure: true,
      bloodPressure: true,
      heartRate: true,
      profile: true,
    },
    { ...nativeOptions, source },
  ),
}).device('cuff');
await cuff.start({}); // Subscribe and verify INFO only;no SDK UTC sync or measurement write.
try {
  const r = await cuff.getEcg();
  if (r.status === 'ok') await consume(r.data.ecg, r.raw);
  const config = await cuff.api.connection().getConfig();
  console.log(config.data.averageMode, config.data.volume);
} finally {
  await cuff.disconnect();
}
```

Provide exactly one already granted browser/Capacitor-compatible `device` or owned host `openLink(signal,fail)`. The adapter performs no chooser, scan, SDK install, cloud login or autonomous polling. The application establishes patient/device authorization. INFO pins verify selected metadata, not hardware attestation. Definitions capture source, identity pins and selected model before connection. The configured model label is reported as configuration, not inferred device identity.

`viatomBp3Gatt` exposes service `14839AC4-7D7E-415C-9A42-167340CF2339`, write `8B00ACE7-EB0B-49B0-BBE9-9AEE0A26E1A3`, notify `0734594A-A8E7-4B1A-A6B1-CD5243059A57`. Successful reply status/counter behavior must be established for the selected firmware. `echo-request` checks the native sequence; explicit `preserve` retains a device-owned counter without claiming request echo.

Selected getter names are typed; unselected metrics do not appear in hints. Each live getter consumes one demand reply. `getBloodPressure()` selects BP result parameters, `getPressure()` selects available BP measuring/result/combined pressure, and `getEcg()` selects nonempty ECG/combined waves. `getHeartRate()` identifies ECG versus pulse origin; combined mode exposes ECG HR while native pulse remains in `.raw.data.parameter`. Use the same raw reply for correlated quantities rather than expecting subsequent getters to replay a measurement. Unrelated parameter types are counted/skipped under the existing bounded common policy. Concurrent common/native demand transactions reject busy rather than silently multiplexing.

## Native operations and live data

`createViatomBp3({...nativeOptions,source})` exposes `ready`, `metadata()`, `getInfo()`, `read()`, `getStatus()`, `getBattery()`, `getConfig()`, `readIndex()`, `readFile()`, `stats()` and `close()`. The common handle's single canonical `.api.connection()` property exposes this same connection; its last native cleanup receipt is retained on `.api.lastCloseResult`.

| Operation | Selected wire/data contract |
| --- | --- |
| Setup / `getInfo()` | E1, full38-byte INFO prefix plus declared serial, exact serial/eight-byte branch/four-byte firmware/device-type comparison, raw/reserved/extension bytes |
| `read()` | 08 demand: nine status bytes, type, twenty parameter bytes, declared-size u16 and even signed 16 wave tail |
| `getStatus()` | 06, exact nine-byte battery/device/average status; original codes and host receipt clock |
| `getBattery()` | E4, original state/percent/millivolt words and raw payload; no background monitor |
| `getConfig()` | 00, complete36-byte configuration prefix plus extensions, sound/average/volume views |
| `readIndex()` | Known `user.list`, `bp.list`, `ecg.list` via F2/F3/F4; all native users retained on this explicit native method |
| `readFile(name)` | Caller-selected native filename16, exact four-byte F2 size, absolute bounded F3 offsets, F4 acknowledgement, original file bytes and start/end/chunk receipts |

The BP3 dispatcher uses the same audited INFO/status/realtime/config base classes as the earlier cuff routes, with distinct public policy and extensions. ECG types2/3 and combined type4 document **125 Hz**, not BP2's250 Hz. Type4 contains deflate flag, pressure word, pulse flag/PR, u32 duration, signal flags and ECG HR in the same twenty-byte parameter area. The SDK interprets this particular pressure word as signed 16 before integer division by 100; the API retains the unsigned source word and separate exact SDK integer view. Unknown bits and opaque parameter types survive. No universal pressure unit is inferred from native BP parameter words.

All signed ECG words survive, including 32767. The SDK display-zero marker is a separate array; it never replaces raw counts. Optional `calibration:'sdk-0.003098'` adds the explicit decimal scale. The SDK's display filtering/interpolation is not run. Apply an explicit processing/worker pipeline after acquisition when desired. The original frame, source and final-byte host receipt time accompany each reading; no absolute acquisition timestamp or continuity counter is invented from the live body.

Configuration sound is byte 24 bit0, average mode byte 25 and volume byte 26. Mode 0 is single measurement; 1–4 select three-reading averages at 30/60/90/120-second intervals. Volume0–3 has a supported view; unknown values remain raw with null views. The full constructor accesses through byte 35, so the decoder requires36 bytes despite the SDK dispatcher's shorter guard. No UTC/clock/config/volume/user-list/measurement/reset/WiFi/cloud write runs implicitly or is exposed by this selected read-only baseline.

## User and measurement indexes

```js
import { viatomBp3IndexDevice } from 'health-codec/local/viatom/bp3';

const filePolicy = {
  profile: 'bp3-sdk139-stored',
  expectedVersion: reviewedFileVersion,
  expectedType: reviewedFileType,
};
const history = createHealthApi({
  bp: viatomBp3IndexDevice(
    { bloodPressure: true, profile: true },
    {
      ...filePolicy,
      kind: 'blood-pressure',
      expectedUid: selectedDeviceUid,
      source,
      native: nativeOptions,
      batchRecords: 64,
    },
  ),
}).device('bp');
await history.start({}); // INFO,index download,END and clean link close before exposing rows.
try {
  for await (const r of history.stream('bloodPressure'))
    await consume(r.data.bloodPressure.records, r.raw);
} finally {
  await history.disconnect();
}
```

Use `bytes:authorizedIndexBytes` instead of `native` for supplied data. `decodeViatomBp3Index(bytes,{...filePolicy,kind})` is the corresponding pure decoder. File version/type pins are explicit; one universal version/type is not guessed for every model. Native downloads use these exact filenames rather than a guessed generic F1 index. Ten-byte index headers, raw bodies and all reserved fields survive. Fixed-row tails and variable user lengths must be complete and advance; malformed data is rejected instead of silently truncated.

| Index kind | Native expected output |
| --- | --- |
| `users` | Shared variable-length user records:raw u32 AID/UID, first/last 32-byte UTF8 names, decimal birthday, raw height/weight plus SDK `/10` views, gender, opaque icon bytes |
| `blood-pressure` | **38-byte rows**:time/UID, mode/upload/interval/status, pressure/pulse/result flags, level, duration, pulse offset and exact waveform-present code at 37 |
| `ecg` | 46-byte rows:time/UID/mode/upload/duration, result/diagnostic/HR/QRS/PVC/QTc, AI analysis byte 26, original10-byte UTF8 analysis code at 27, offset 37..40 and reserved bytes |

BP3's BP rows differ from LP-BP2W's37-byte rows. `hasWave` is true only when the native flag equals1; unknown codes remain raw. AI codes are device-authored data, not locally computed interpretation. Original u32 words, signed SDK timestamp views and diagnostic sentinel precedence survive. Names preserve leading spaces/BOMs and remove only trailing NUL padding; invalid UTF8 yields a null text view with raw bytes retained. Birthdays require valid eight-digit Gregorian fields. Height/weight units and icon encoding remain unestablished; the original bytes are available without speculative conversion.

Device AID/UID is not a host `targetUserId`, Google account ID or access permission. The host chooses the authorized device UID. Common BP/HR history results filter both normalized and raw per-reading rows to that UID; the full native index remains explicitly available under `.api.connection().index()` for the local owner. Do not expose that administrative native method without device-user authorization. BP and HR index getters share one finite cursor; use a returned raw row for correlated pulse/pressure. ECG indexes offer summary HR, not waveform getters. Profile reads do not consume rows. Finite streams finish normally, including an empty UID selection. Index-provided offsets, host-timezone-derived SDK filenames and list CRC/change-cache behavior are preserved or left unimplemented; they are not guessed as file slices, UTC conversion or whole-file integrity.

## ECG and pressure waveform files

```js
import { viatomBp3RecordingDevice } from 'health-codec/local/viatom/bp3';

const recording = createHealthApi({
  ecg: viatomBp3RecordingDevice(
    { ecg: true, profile: true },
    {
      ...filePolicy,
      kind: 'ecg',
      source,
      batchSamples: 256,
      context: {
        uid: authorizedIndexRow.uid,
        timeRawSeconds: authorizedIndexRow.timeRawSeconds,
      },
      native: { ...nativeOptions, fileName: explicitNativeFilename },
    },
  ),
}).device('ecg');
await recording.start({});

try {
  for await (const r of recording.stream('ecg'))
    await consume(r.data.ecg, r.raw);
} finally {
  await recording.disconnect();
}
```

Pressure files use `kind:'pressure'`, `{pressure:true,profile:true}` and the reviewed pressure file version/type. Both accept provided `bytes` instead of native acquisition. The pure `openViatomBp3Recording(bytes,options)` returns detached `metadata()`, `bytes()`, sequential bounded `readBlock(1..4096)` and idempotent `close()`. Known-name native acquisition acknowledges F4 and cleanly closes the native link before parser exposure. Failed END, forced/unsettled cleanup, wrong header pins or mismatched native time prevents exposure. `.acquisition()` retains checked INFO/transfer/close evidence without a duplicate full-file body, or null for supplied bytes.

**These recording headers have no UID.** Required `context:{uid,timeRawSeconds}` comes from the application's authorized index association. The parser compares the file's native time with that context and reports `association:'caller-index-context-time-matched'`; it does not pretend the body independently verifies the UID. Native serial/device fields in pressure headers remain visible, not an invented patient identity. The application authorizes and retains the original index/file association and explicit filename. Neither waveform decoder manufactures a name using the host timezone.

ECG files have a **10-byte header**, native time at 2..5 and an even signed 16 tail at 10. The documented stored rate is 125 Hz. Profile includes exact fractional sample duration and the SDK's integer-truncated duration separately. An ECG10 file contains no HR/result summary or UID, so no summary-HR getter is invented; obtain that data from its authorized ECG index row. All source/header bytes and optional explicit millivolts survive.

Pressure files have a **138-byte header**. Raw metadata includes config size10..11, time12..15, rate 16..17, sample-size word18..21, lead count 22, four lead bytes 23..26 and four wave words27..34. Version 3 uses u32 accuracy/max/baseline at 35/39/43, device byte 47, serial48..79. Its accuracy mask chooses native word width:FFFFFFFF→4, FFFFFF→3, FFFF→2, otherwise1. The SDK's explicitly pinned non3 branch uses u16 accuracy/max/baseline at 35/37/39, device byte 41, serial42..73 and two-byte words. Reserved bytes remain in the full header. This branch match does not establish acceptance for every possible non3 firmware edition.

Pressure blocks expose full **Uint32Array** source words; four-byte data also exposes the SDK signed 32 view separately. No native ADC values are lost to a signed cast, baseline subtraction, clamping or guessed physical pressure conversion. Lead/sample/rate metadata is preserved while values remain flat native words:channel interleaving, cadence per lead and physical calibration are not inferred. Truncated word tails are rejected. The selected stored-pressure path does not accept ECG millivolt scaling.

Stored seconds remain `clockBasis:'native-seconds-unresolved'`. The SDK applies current host timezone corrections when creating dates/names; that is not a portable absolute-time contract for old data or DST. Raw native time is preserved without host Date/Intl normalization. Frame CRC/acknowledged END does not establish whole-file integrity; profiles retain `integrity:'unverified'`.

## Bounds,execution and evidence

Defaults/hard limits:4/64 MiB files, 8192/65536 index rows, 2/8 million waveform words, live wave cap4096/default and 32751/hard, finite block256/default and 1..4096 allowed, index batch64/default and 1..4096 allowed. Shared downloads bound chunks, total time, per-request time and awaited observers. SharedArrayBuffer input is rejected. Input bytes, source, pins, file policy and context are captured before startup. No unbounded history, hidden polling, retries or backend installs are added.

BP3 reuses one A5 request facade/shared command lifecycle, one file-transfer engine and one native ownership registry. Shared cuff user/base row primitives live in `cuff-records.ts`; BP3-specific extensions stay in its own codec. `file-acquisition.ts` now provides one finite acquisition composition for BP3 and LP-BP2W, with per-family native factories and pins. It never connects BP3 through an LP alias. Isolated/aggregate entries share error and lease identity. Backends remain injected/lazy.

Instantiate these same handles inside an existing worker/server module for bulk decoding or request/response access. Keep device permissions/selection on the platform-required UI thread and bridge/inject the selected byte-link where workers lack direct Bluetooth access. Await downstream work rather than adding an uncontrolled poller. The separate-worker/authenticated-HTTP fixture exercises live combined signals, native UID-selected BP history, ECG10 and pressure138 including original Uint32/Int32 arrays. See [server integration](../../../api/SERVER.md).

Primary source:manufacturer [pinned README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar). Static constructor/reference inspection covers BP3 dispatcher/shared frames and request classes, live combined parameters, index/user/recording layouts and public output models. Hashes and mappings: `viatom-coverage.json#sourcePins.bp3`. No vendor code executes or ships in this package.

Validation:23 focused checks, all 65536 combined pressure source words, strict concrete-method hints, independent synthetic files/native frames, structural browser/Capacitor-compatible GATT, an actual worker/HTTP check, 117 affected regressions and an additional LP-BP2W worker/HTTP regression after sharing acquisition/row primitives. This is code/reference validation, not eleven physical model acceptances. Encrypted/other firmware branches, WiFi/cloud provisioning, configuration/UTC/user/control/reset writes, additional list CRC/cache/product/timing/recovery contracts and physical/mobile-driver acceptance remain outside this selected data baseline. The broader Wellue target stays in progress; BPM-188 selected live/history is implemented; PC60 selected live data is implemented; PC66 selected live data is implemented; PC68 selected live/query/stored data is implemented; PF/POD selected data-access baseline is implemented; OxySmart selected live data is implemented; SP20 selected sensor/query data is implemented; ring/overnight variants are next.
