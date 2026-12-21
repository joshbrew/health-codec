# Wellue/Viatom BBSM S2 automatic feeds

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact common setup](#compact-common-setup)
- [Exact identity,transport and native methods](#exact-identitytransport-and-native-methods)
- [Complete data and common getters](#complete-data-and-common-getters)
- [Bounds,threading and validation](#boundsthreading-and-validation)
- [Si hybrid routing](#si-hybrid-routing)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxy-s2` implements the independently selected **BBSM S2 /SDK model65/A5 E8FB plaintext** baseline. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/oxy-s2/README.md), [canonical engine](../../../../src/integrations/viatom/oxy-auto/README.md), [complete shared payload specification](VIATOM-OXY-S3.md), [vendor queue](../VIATOM-SUPPORT.md).

Model65 is not an alias for BBSM S3/model199. Registry65→1523→`doah.doad` selects `OxyS2BleInterface`; both connection branches use manager `doah.doae`, which defines classic14839 and E8FB services. Its reviewed A5 branch handles INFO E1, mask10 and automatic11..14 hex with the same actual SDK INFO/payload classes as S3. This entry selects **A5/E8FB plaintext only**. SDK protocol metadata chooses other branches; name/UUID matching does not establish compatibility. Vendor encryption/clock setup is not silently reproduced.

## Compact common setup

```js
import { createHealthApi } from 'health-codec/api';
import { viatomS2Device } from 'health-codec/local/viatom/oxy-s2';

const monitor = createHealthApi({
  monitor: viatomS2Device(
    {
      heartRate: true,
      ppg: 'raw-optical',
      accelerometer: true,
      sleep: true,
      profile: true,
    },
    {
      profile: 'oxy-s2-sdk139-plaintext',
      model: 'BBSM S2',
      device: authorizedDevice,
      expectedDeviceId: authorizedDevice.id,
      expectedInfoPayload: knownNativeInfoBody,
      responseCounter: 'echo-request',
      streams: {
        parameters: true,
        wave: false,
        ppg: true,
        accelerometer: true,
      },
      source: {
        targetUserId: 'owner',
        connectionId: 's2-session',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('monitor');
await monitor.start({});

try {
  const result = await monitor.getPpg();
  if (result.status === 'ok') await consume(result.data.ppg, result.raw);
} finally {
  await monitor.disconnect();
}
```

Supply exactly one granted browser/Capacitor-compatible `device` or injected `openLink(signal,fail)`. Construction is inert; `start({})` claims/subscribes the selected link, reads INFO and checks identity before optional feeds. Direct `createViatomS2(options)` starts immediately; await `.ready` and close in `finally`. Host permissions/account routing remain the application's responsibility; the sensor does not authenticate `targetUserId`.

Mapping exposes only requested getters and never silently enables feeds. Omit `streams` for INFO-only/passive setup; otherwise provide all four booleans for one explicit mask after identity passes. SpO2/HR/XYZ/sleep/activity/events/profile accept true. `ppg:true` selects display waveform; `ppg:'raw-optical'` selects paired IR/red words. There is one bounded FIFO:successive getters consume successive packets; unrelated skipped packets are counted, not replayed/cached indefinitely. Use one native/event packet or full common `raw.data` when values must remain correlated.

## Exact identity,transport and native methods

| Policy | Value |
| --- | --- |
| Profile/model/SDK ID | `oxy-s2-sdk139-plaintext` /`BBSM S2` /65 |
| Family/reading kind | `oxy-s2` |
| INFO profile | `oxy-s2-info38-sdk139` |
| Service | e8fb0001-a14b-98f9-831b-4e2941d01248 |
| Command/write | e8fb0002-a14b-98f9-831b-4e2941d01248 |
| Response/notify | e8fb0003-a14b-98f9-831b-4e2941d01248 |

`expectedInfoPayload` is a complete independently known INFO38 body with nonempty serial. Canonical extraction retains hardware, firmware/bootloader, branch, file version, device type/protocol, calendar, max-packet, raw serial length/capped18 complete UTF8 serial bytes, reserved18..19/33..36, extensions and the full payload. SDK trim/partial-serial fallback is not used to conceal truncation. Stable hardware/version/branch/file/device/protocol/raw-serial fields are pinned at setup and every `getInfo()`; calendar, max-packet, reserved fields and extensions may change. Wrong pins fail before feeds. This provides selected-link identity consistency, not cryptographic model attestation.

`responseCounter` is required:`'echo-request'` enforces an independently known echo contract; `'preserve'` keeps source counters without matching or a continuity promise. Replies still match the outstanding command and require status 1. Push status/counters remain raw without invented success/loss semantics. A5 length/complement/CRC framing is canonical and bounded; there is no classic/FE60/encryption fallback.

| Native `.api.connection()` tool | Expected I/O |
| --- | --- |
| `ready`, `closed` | Owned selected-link setup/lifetime |
| `metadata()` | Cached literal model65/profile/family, checked INFO/raw response, last ACKed mask and automatic-behavior policy; no acquisition |
| `getInfo()` | E1→`{data:ViatomS2Info,frame:ViatomS2Frame}` with stable identity rechecked |
| `setStreaming({parameters,wave,ppg,accelerometer})` | 10 hex/16 decimal with one full mask byte→copied booleans, mask and full raw status 1 ACK |
| `read()` | One `ViatomS2Reading` or `null` immediately; no demand measurement request |
| `stats()` | Frame, queue, received/delivered, retained-allocation and partial-byte counts |
| `close()` | Owned bounded cleanup, discarded/partial counts and `nativeAcquisitionStopped:false` |

Bits 0..3 are parameters, waveform, raw PPG, accelerometer. All booleans are required on every control call; omission cannot silently disable another feed. Explicit all-false requests feed disable. ACK state does not attest future samples or physical acquisition stop. Closing sends no hidden control. This selected automatic API exposes no generic command writer, configuration/factory/clock writer, history/file reader or classic demand `getRawPpg()`.

## Complete data and common getters

The [full automatic payload specification](VIATOM-OXY-S3.md#complete-automatic-payloads) is authoritative; there is one implementation/schema. The SDK calls these classes `S3Rt*` even in its S2 dispatcher. Shared sensor type names remain `ViatomS3Parameters/Wave/Ppg/Accelerometer/Sleep`; S2 options, INFO, metadata, connection, frames and reading identity retain their own exact types.

| Feed | Native fields and common output |
| --- | --- |
| 11 hex/17 decimal parameters | Minimum 15:unsigned 32 duration and signed SDK view, status/sensor, SpO2, u16 pulse, PI/raw scale, all flags, motion, battery and four2-bit interval codes. `getOxygenSaturation()`/`getHeartRate()` return Uint8/Uint16 values, units and complete correlated parameters |
| Long parameters | Only≥80-byte bodies expose original sleep start/end/awake/deep/light/total words, wake/quiet/state. Short bodies return null; `getSleep()` skips absence without zero fabrication. `getActivity()` returns complete parameters |
| 12 hex/18 decimal waveform | Exact u32 offset/u16 count/source bytes; unchanged156/246,156-only marker meaning, separate SDK neighbor display/signed inversion. `ppg:true`→this typed waveform |
| 13 hex/19 decimal raw optical | Exact u16 count/nine-byte IR u32/red u32/motion u8 rows; Uint32 source channels and zero-copy Int32 SDK views. Count 0 is valid data, not a classic short ACK. `ppg:'raw-optical'`→these paired channels |
| 14 hex/20 decimal XYZ | Exact u16 count/six-byte signed LE16 x/y/z rows; all−32768..32767 counts retained. `getAccelerometer()` returns Int16 axes |
| Events/profile | `getEvents()` retains canonical message events plus full raw reading; `getProfile()` returns cached model65 metadata without advancing the FIFO |

All native status/sentinel/out-of-range words and unknown raw tails remain visible. There is no clipping, filtering, HRV calculation, resampling, guessed g scale/orientation or derived clinical-validity/stage label. Sleep epoch/timezone/duration units, optical calibration, rates and native continuity remain unestablished. SDK display projection is explicitly separate from unedited waveform bytes.

Each reading includes source, data, raw frame/payload, receipt UTC clock, index and per-feed retained-row start index. Both `kind` and `frame.family` are `oxy-s2`. Receipt time/indexes do not establish acquisition time or native loss. Local signed optical views share unsigned buffers; full raw payload/frame stay independent. Remote wire preserves typed values without promising shared-buffer identity. Only selected getters appear in hints, including exact raw/display PPG types and literal model65.

## Bounds,threading and validation

S2 and S3 now compose one canonical `oxy-auto/` native/common engine for stable pins, feed ACKs, interleaved pushes, source projections, queue budgets and cleanup. Device folders own independently audited immutable policies. Shared framing, INFO, optical rows, command/GATT/lease/O(1) ring, pull/wire/worker/HTTP primitives remain canonical. Internal engine helpers are not new public aliases.

Defaults/maxima:operation5s/300s, close2s/30s, write pause0/1000 ms; at most 20 bytes per write; payload8192/65535 bytes; FIFO128/4096 frames plus retained-allocation budget1/64 MiB. Byte accounting counts raw frames/payloads/decoded backing arrays once; shared signed views add no duplicate allocation. Overflow/fault/abort clears queued references and closes instead of silently evicting. Partial frames remain bounded. Common empty pulls back off10..250 ms only while a consumer waits; there is no independent poll/heartbeat/reconnect/backend download.

Pure shared payload helpers/canonical envelope decoder support workers. Granted browser/Capacitor objects stay in their supported context; Node workers can own an injected BLE provider and serve familiar getters through the existing authenticated demo/server. [Server composition](../../../api/SERVER.md) keeps HTTP/socket frameworks and native command/account authorization host-controlled. No native SDK or HTTP framework is loaded by importing this entry.

Validation:9 new S2 checks plus 121 affected S3/classic/raw/model/file/auth/HID/PF regressions; strict public S2/S3 consumers, selected structural GATT, raw/payload/identity/counter/mask/cross-entry ownership, budgets and cleanup. One new actual separate-worker/authenticated HTTP test plus 4 worker regressions preserve model65/family identity and typed HR/sleep/optical/XYZ. No physical/current-firmware/radio/Capacitor-driver acceptance is claimed.

## Si hybrid routing

Static audit identifies SDK Si PO6/model120, Si PO2/model130, Si PO4/model174→1267→`doah.doah`, manager `doah.doai`. Its binary INFO/box-info branch uses classic1D hex/29 decimal and INFO38. Automatic control/feeds use A5 commands16..20 and the same payload classes. The manager binds **separate classic and E8FB characteristic pairs**, sets both notification paths and writes A5 controls through its second write characteristic. A shared UUID/payload class does not make this single-service S2/S3 setup a valid Si adapter.

The [selected Si three-model hybrid implementation](VIATOM-OXY-SI.md) now supplies one owned dual-service bridge, explicit classic INFO association/A5 framing, typed selections and lifecycle checks. No SDK key/signing material was read or executed. Static source/class hashes are in `viatom-coverage.json#oxySiAudit` and `sourcePins.oxyS2`. Group 12 remains in progress for other/newer model/transport/FE60/encrypted/file editions; physical acceptance stays priority 1, last.

The bounded stored audit confirms S2 classic END uses existing Oxy `dofd`; modern END uses the `dofc` structure documented in [S3 stored files](VIATOM-OXY-S3-RECORDINGS.md). S2 own identity/wire/body bindings remain queued explicitly; the S3 selected policy does not relabel S2 files.

[Selected S2 native files and finite recordings](VIATOM-OXY-S2-SI-FILES.md) are now implemented:classic JSON INFO14/03..05/Oxy40 and declared prepared A5 E1/F1..F4/shared sleep bodies, with concrete model65 and wire-specific INFO/body hints. `viatomS2RecordingDevice` and `viatomS2SleepRecordingDevice` retain separate source formats over shared canonical primitives. Group 12 selected baseline is complete; group 13 ECG/monitor variants follow.
