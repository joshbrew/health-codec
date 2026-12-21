# Wellue/Viatom LP-BP2W

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Live device](#live-device)
- [Native methods](#native-methods)
- [Device users and stored indexes](#device-users-and-stored-indexes)
- [Stored ECG waveforms](#stored-ecg-waveforms)
- [Clock, bounds and execution](#clock-bounds-and-execution)
- [Evidence and scope](#evidence-and-scope)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/lpbp2w` provides the selected **plaintext SDK1.3.9 LP-BP2W** sensor and stored-data baseline. It is also exported by `health-codec/local/viatom`. The implementation is independent JavaScript; importing it installs no vendor SDK, cloud client or native backend. [Source ownership](../../../../src/integrations/viatom/lpbp2w/README.md), [remaining vendor queue](../VIATOM-SUPPORT.md).

## Live device

```js
import { createHealthApi } from 'health-codec/api';
import { viatomLpBp2wDevice } from 'health-codec/local/viatom/lpbp2w';

const nativeOptions = {
  profile: 'lpbp2w-sdk139-rt',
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
const source = {
  targetUserId: 'owner',
  connectionId: 'visit',
  deviceId: authorizedDevice.id,
  transport: 'bluetooth',
};
const live = createHealthApi({
  cuff: viatomLpBp2wDevice(
    { ecg: true, heartRate: true, bloodPressure: true, profile: true },
    { ...nativeOptions, source },
  ),
}).device('cuff');
await live.start({}); // Subscribe and verify E1 INFO only.
try {
  const r = await live.getEcg();
  if (r.status === 'ok') await consume(r.data.ecg, r.raw);
  const config = await live.api.connection().getConfig();
  console.log(config.data.volume, config.data.averageMode);
} finally {
  await live.disconnect();
}
```

Select exactly one already granted browser/Capacitor-compatible `device` or owned host `openLink(signal,fail)`. The application selects and authorizes the device; no automatic chooser or scan runs here. INFO checks the exact serial, eight branch bytes, four firmware bytes and device-type word. These checks establish metadata matching, not hardware attestation or patient authorization. Successful status/counter policy must match the selected firmware; the SDK's shared service UUID does not establish compatibility with every LP/BP product.

`viatomLpBp2wGatt` exposes service `14839AC4-7D7E-415C-9A42-167340CF2339`, write `8B00ACE7-EB0B-49B0-BBE9-9AEE0A26E1A3`, notify `0734594A-A8E7-4B1A-A6B1-CD5243059A57`.

Only selected getters appear in the device's type hints. Native tools are on `.api.connection()`; there is one canonical `.api` property. Each live getter consumes one demand reply; use its `.raw` to correlate parameter and waveform fields from that reply. Concurrent native commands reject with `busy` while a transaction owns the link. Live ECG is 250 Hz for ECG parameter branches; native BP/unknown waveform rates are not inferred. Signed samples, original pressure/status words, manufacturer diagnostic codes, reserved bytes and the SDK's separate 32767 display-marker view are retained. Native counts are the default; explicitly selecting `calibration:'sdk-0.003098'` adds the SDK decimal scale without replacing raw samples. Live receipt timestamps describe the host receiving the last frame byte, not an established device acquisition time.

## Native methods

`createViatomLpBp2w({...nativeOptions,source})` exposes the same concrete native connection used by the common handle:

| Method | Contract |
| --- | --- |
| `ready`, `metadata()` | E1-only setup and detached checked INFO, source policy, calibration and live rate; no clock synchronization |
| `getInfo()` | E1 read and recheck every identity/branch/firmware pin |
| `read()` | 08 demand response: typed status, discriminated BP/ECG/opaque parameter, original signed wave and full frame |
| `getStatus()` | 06: battery/device states, unclamped voltage/percent, average count/wait tick, raw/unknown bytes |
| `getConfig()` | 00: raw payload plus sound/averaging/volume views; requires at least 36 bytes |
| `readIndex({...filePolicy,kind})` | Download and decode `user.list`, `bp2nibp.list` or `bp2ecg.list`; retains all device users and complete native transfer |
| `readFile(name,options)` | Explicit native filename; F2 start with name16 and zero offset, exact four-byte size reply, F3 absolute byte offsets, acknowledged F4 END |
| `stats()`, `close()` | Demand/frame counters, bounded owned link cleanup, `fileReadClosed` receipt; closing does not stop a hardware measurement |

This family downloads its indexes through **F2/F3/F4**, not a guessed F1 list command. `readIndex` accepts the selected stored profile, exact expected file version/type, `kind`, optional `maxBytes`/`maxRecords`, and `download` options. The returned shape is `{data,download}`: `data` is the typed complete index with raw bytes; `download` contains original bytes, source, name, start/end frames, byte/chunk counts and completion. No automatic refresh or polling is performed.

Configuration sound is byte 24 bit0. Average byte 25 is 0 for single, 1–4 for three-reading averages at 30/60/90/120-second intervals. Volume byte 26 has documented supported values 0–3. Unknown modes/volumes yield null views and retain original codes. Full raw configuration and extensions survive; other date/config fields remain unedited bytes.

## Device users and stored indexes

```js
import { viatomLpBp2wIndexDevice } from 'health-codec/local/viatom/lpbp2w';

const filePolicy = {
  profile: 'lpbp2w-sdk139-stored',
  expectedVersion: reviewedFileVersion,
  expectedType: reviewedFileType,
};
const history = createHealthApi({
  bp: viatomLpBp2wIndexDevice(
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
await history.start({}); // INFO,known index download,END and clean link close.
try {
  for await (const r of history.stream('bloodPressure')) {
    await consume(r.data.bloodPressure.records, r.raw);
  }
} finally {
  await history.disconnect();
}
```

Use `bytes:authorizedIndexBytes` instead of `native` for a supplied index. Input bytes, file pins, source and native options are snapshotted when defining the handle. A start cannot silently retarget the host user or device. The pure `decodeViatomLpBp2wIndex(bytes,{...filePolicy,kind})` offers the same decoding without transport. File version/type pins are explicit because the inspected constructors preserve them without establishing one universal accepted version/type for all firmware. Ten-byte headers, including eight reserved bytes, are retained. Exact row widths and lengths are checked; malformed tails are rejected rather than discarded.

| Kind | Audited native data |
| --- | --- |
| `users` | Variable records prefixed by their complete u16 length; raw record, u32 AID/UID, fixed 32-byte UTF8 first/last names, decimal YYYYMMDD birthday, raw height/weight plus SDK `/10` views, raw gender, opaque icon bytes 94..end |
| `blood-pressure` | Fixed 37-byte records: u32 time/UID, measure mode, upload code, interval, status, u16 systolic/diastolic/mean, pulse, result bits 0 irregular/1 movement, byte 21 code and all reserved bytes |
| `ecg` | Fixed 46-byte summaries: u32 time/UID/duration/result, upload/native code, HR/QRS/PVC/QTc words, original diagnostic flags/sentinels and reserved bytes; no waveform in this index |

Names remove only trailing NUL padding; invalid UTF8 produces a null text view while preserving original bytes. Birthdays yield a civil ISO date only for valid Gregorian fields, including leap-year checks. The audited height/weight getters divide by ten but do not establish units, so no cm/kg assumption is assigned. Icons are retained as typed opaque bytes; image conversion is outside the selected decoder.

Device `aid` and `uid` are **not** the application's `targetUserId`, Google account ID or authorization. The application chooses a UID after establishing the association itself. The common index handle filters both normalized results and per-reading `.raw` to that UID. `.api.connection().index()` deliberately provides the full native multi-user index to the local owner; do not expose it as a public endpoint without separate device-user authorization. AID is available from the user index, but measurement records contain only UID; no verified AID association is invented.

BP-index `getBloodPressure()` returns `{records:[...]}` preserving native pressure units and status. Both BP and ECG indexes can select `heartRate:true` for summary values with record-index clocks, unknown cadence and unspecified validity. ECG indexes offer no waveform getter. BP/HR index getters consume one shared record cursor; obtain correlated fields from the same returned raw records. `getProfile()` does not consume that cursor. Finite streams finish normally, including an empty UID selection; use a stream to iterate unknown record counts rather than repeatedly invoking a getter after exhaustion. Profile exposes selected UID/count, file header/version/type and unverified integrity without leaking the full multi-user body. Native full index and detached acquisition receipts remain under `.api`.

## Stored ECG waveforms

```js
import { viatomLpBp2wRecordingDevice } from 'health-codec/local/viatom/lpbp2w';

const stored = createHealthApi({
  ecg: viatomLpBp2wRecordingDevice(
    { ecg: true, heartRate: true, profile: true },
    {
      ...filePolicy,
      expectedUid: selectedDeviceUid,
      source,
      batchSamples: 256,
      native: { ...nativeOptions, fileName: explicitNativeFilename },
    },
  ),
}).device('ecg');
await stored.start({});

try {
  for await (const r of stored.stream('ecg'))
    await consume(r.data.ecg, r.raw);
} finally {
  await stored.disconnect();
}
```

Alternatively supply `bytes` without `native`. The pure `openViatomLpBp2wRecording(bytes,{...filePolicy,expectedUid})` returns `metadata()`, `bytes()`, sequential `readBlock(1..4096)`, independent `readHeartRateBlock()` and idempotent `close()`. Native acquisition acknowledges F4 and cleanly closes the link before exposing any parsed result; failed END, forced/unsettled cleanup, wrong UID or invalid body prevents exposure. `.acquisition()` retains INFO, transfer and close evidence, omitting a duplicate full-file byte body, or returns null for supplied bytes.

LP recordings have a **56-byte header**, not BP2W's 48. Header bytes 0/1 are version/type, 10..13 time, 14..17 UID, 18 native code, 19 upload, 20..23 duration, 24..27 result, 28..35 HR/QRS/PVC/QTc; the rest remains raw. An even signed 16 tail starts at 56 at 125 Hz. No marker substitution, interpolation or invented checksum is applied. Native u32 counters and the SDK signed view survive; `FFFFFFFF` poor-signal and `FFFFFFFE` lead-off diagnostics take precedence over flag bits. HR is one recording summary, not a continuous HR trace, and does not consume ECG samples. The explicitly requested device UID is verified before either cursor becomes accessible. All detached summaries/headers and original bytes remain available.

## Clock, bounds and execution

The SDK adjusts stored seconds using the host timezone and derives filenames through its local date formatter. That does not establish portable UTC timestamps or filename semantics across older files and DST. This API preserves `timeRawSeconds`, `sdkSignedTimeSeconds` and `clockBasis:'native-seconds-unresolved'`; it does not manufacture a filename from those counters. Supply the exact native recording name from an authorized source. Optional explicit clock/filename conversion can be added only after its device/firmware contract is established. The SDK's automatic UTC synchronization is not executed.

Default/hard limits: file4/64 MiB, index8192/65536 rows, recording2/8 million samples, waveform block256/default and 1..4096 allowed, index batch64/default and 1..4096 allowed. Downloads retain bounded chunk counts (8192/default, 65536/hard), request deadlines (5s/default, 300s/hard), whole-transfer budgets (120s/default, 3600s/hard), bounded cleanup and awaited observers. Original transport CRC verifies frames; it does not verify whole-file integrity. Unknown native fields and reserved bytes remain available. SharedArrayBuffer input is rejected rather than racing a producer.

One shared A5 session/CRC/ownership registry and one file-transfer engine handle reviewed BP2/ER/LP families. Matching live payload/config and diagnostic rules reuse their canonical binary primitives. No idle timers, unbounded queues, per-record Date/Intl conversions, background measurement changes or mandatory Node backend are introduced. For bulk files/HTTP serving, instantiate these same handles inside an existing health-codec worker or `startHealthDemoWorker` module. The supplied worker/server test exercises all three common paths, typed arrays and selected-user raw results through authenticated HTTP; applications still own endpoint authorization and device-user association. See [server integration](../../../api/SERVER.md).

## Evidence and scope

The manufacturer [pinned README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar) establish the selected contracts. Static constructor/reference inspection covers the LP dispatcher, user/BP/ECG index classes, LP ECG file, shared INFO/realtime/status/config and manufacturer diagnosis. Archive and individual class hashes are in `viatom-coverage.json#sourcePins.lpbp2w`. No vendor class executes or ships in the package.

The selected plaintext live/status/config-read, multi-user index, opaque native files and LP56 waveform baseline is implemented with synthetic native/structural GATT, malformed-file, ownership, strict-hint and worker/HTTP checks. Physical/current-firmware/mobile-driver acceptance remains unverified. WiFi/cloud provisioning, user/config/volume writes, reset, measurement control, encryption, other firmware editions, icon rendering and automatic timestamp-derived filenames are explicitly outside this baseline. Remaining Wellue groups, beginning with PF/POD, keep priority 2 active.
