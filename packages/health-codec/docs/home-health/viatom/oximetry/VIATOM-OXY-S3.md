# Wellue/Viatom automatic S3 feeds

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Few-line common setup](#few-line-common-setup)
- [Selected transport,identity and controls](#selected-transportidentity-and-controls)
- [Complete automatic payloads](#complete-automatic-payloads)
- [Bounds,threading and validation](#boundsthreading-and-validation)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/oxy-s3` implements a selected **BBSM S3, SDK model199, A5/E8FB plaintext** automatic-feed baseline. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../../src/integrations/viatom/oxy-s3/README.md), [vendor queue](../VIATOM-SUPPORT.md), [classic demand paths](VIATOM-OXY-MODELS.md).

This is an explicit route, not automatic compatibility detection for every Oxy ring, Si/S2 model or encrypted/current firmware. The public manufacturer helper routes model199 to `OxyS3BleInterface`; the registry maps199→1046→`doah.doaf`, whose `doah.doag` manager defines both classic and E8FB services. This profile deliberately selects **A5 over E8FB**. It sends no clock, authentication, measurement, reset or file commands and does not install/execute/bundle a vendor SDK. Manufacturer connection-time encryption/clock behavior is not silently reproduced. Physical acceptance remains priority 1, last.

## Few-line common setup

```js
import { createHealthApi } from 'health-codec/api';
import { viatomS3Device } from 'health-codec/local/viatom/oxy-s3';

const sensor = createHealthApi({
  sensor: viatomS3Device(
    { ppg: 'raw-optical', accelerometer: true, sleep: true, profile: true },
    {
      profile: 'oxy-s3-sdk139-plaintext',
      model: 'BBSM S3',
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
        connectionId: 's3-session',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('sensor');
await sensor.start({});

try {
  const result = await sensor.getPpg();
  if (result.status === 'ok') await consume(result.data.ppg, result.raw);
} finally {
  await sensor.disconnect();
}
```

The common definition is inert. `start({})` opens one granted browser/Capacitor-compatible `device` or injected `openLink(signal,fail)`, subscribes, reads INFO E1 and checks identity. Supply exactly one provider. `expectedDeviceId` must match the opened link and pins emitted `source.deviceId`. `targetUserId` is host account routing; the sensor does not authenticate an application user or patient. Device consent/account permissions remain with the host.

Mapping selects familiar getters; it does **not** enable feeds. Omit `streams` for INFO-only/passive setup, or supply all four booleans for one explicit mask write after identity succeeds. Existing automatic packets can queue while INFO is pending, but no read resolves before setup/identity passes; failure/cancellation clears the bounded queue. Direct `createViatomS3(options)` begins setup immediately; await `.ready` and close in `finally`.

| Selected metric | Getter and expected data |
| --- | --- |
| `oxygenSaturation:true` | `getOxygenSaturation()`:one-value `Uint8Array`, unit `%`, full correlated native parameters and `validity:'native-flags'` |
| `heartRate:true` | `getHeartRate()`:one-value `Uint16Array`, unit `bpm`, full native parameters including all flags/status/battery/sleep when present |
| `ppg:true` | `getPpg()`:native display waveform, offset/count, original bytes and separate SDK display/inversion views |
| `ppg:'raw-optical'` | `getPpg()`:paired IR/red unsigned 32 values, signed SDK views and separate motion bytes |
| `accelerometer:true` | `getAccelerometer()`:signed 16 `x`, `y`, `z` arrays in native counts |
| `sleep:true` | `getSleep()`:native long-parameter sleep summary; short bodies are skipped without invented zeros |
| `activity:true` | `getActivity()`:complete native parameter packet |
| `events:true` | `getEvents()`:canonical message event plus complete native reading/frame |
| `profile:true` | `getProfile()`:cached exact model199/profile/checked INFO/last ACKed mask, without consuming data |

Only selected getters appear in hints. Literal waveform/raw-optical mappings retain distinct data types; XYZ channels are `Int16Array`, optical channels `Uint32Array` and SDK signed views `Int32Array`. Native `.api.connection()` has concrete model `'BBSM S3'`/ID199 and typed tools. There is one native-tools property, `.api`.

All sensor getters consume **one shared FIFO**. An unrelated packet skipped by a getter is counted rather than replayed or cached indefinitely. Separate SpO2, HR and sleep getters consume different parameter packets. Use one native `read()` or one result's full `raw.data` when fields must remain correlated. Empty pulls use the existing common10..250 ms backoff only while a consumer waits; native `read()` itself returns `null` immediately when empty. There is no autonomous poll, heartbeat, reconnect, background drain or per-getter buffer.

## Selected transport,identity and controls

| Purpose | Selected UUID |
| --- | --- |
| Service | e8fb0001-a14b-98f9-831b-4e2941d01248 |
| Command/write | e8fb0002-a14b-98f9-831b-4e2941d01248 |
| Response/notify | e8fb0003-a14b-98f9-831b-4e2941d01248 |

The shared bounded A5 envelope is command/complement, status, u8 counter, u16LE length, payload, CRC8 polynomial07/init0. SDK requests increment counters modulo255. `responseCounter` is required:choose `'echo-request'` only for an independently established echo contract, or `'preserve'` to retain source counters without matching them. Both enforce one outstanding request and exact command matching; request replies require native status 1. Push counters and status stay raw and do not imply success, sequence continuity or request acknowledgement. Unknown unsolicited commands fail explicitly; there is no classic/FE60/encryption fallback.

`expectedInfoPayload` is a complete independently known selected INFO38 body, at least 38 bytes and with a nonempty complete serial. It is snapshotted before I/O. E1 INFO decoding shares the canonical INFO38 extraction used by prior reviewed profiles:

- Hardware byte 0, firmware bytes 1..4 and bootloader5..8 (returned version tuples reversed to SDK display order), branch bytes 9..16, fileVersion17, deviceType LE16 at 20 and protocol bytes 22/23.
- Device civil calendar at 24..30, max-packet word31..32, native serial-length byte 37 and up to 18 complete serial bytes from 38. UTF8 text is returned alongside exact serial bytes; SDK trim/partial-serial fallback is not used to conceal truncation.
- Reserved18..19 and 33..36, extensions and the complete original raw payload remain explicit. Bytes 18..19 have no inferred `projectId` meaning here.

Setup and every `getInfo()` refresh pin **hardware, firmware, bootloader, branch, fileVersion, deviceType, protocol, raw serial length and exact serial bytes**. Calendar, max-packet, reserved fields and extensions may change. A mismatch fails `ownership` and closes; full raw JSON/body equality is not used. These are selected-link identity consistency checks, not cryptographic/model attestation.

| Native method | Expected I/O |
| --- | --- |
| `ready`, `closed` | Selected-link setup lifetime |
| `metadata()` | Cached INFO/raw response, model/profile/SDK-ID, source, identity policy and last ACKed mask; no sensor read |
| `getInfo()` | E1 request; `{data:ViatomS3Info,frame:ViatomS3Frame}` with stable pins rechecked |
| `setStreaming({parameters,wave,ppg,accelerometer})` | 10 hex/16 decimal, one mask byte; `{mask,streams,frame}` after status 1 ACK, including full opaque ACK body |
| `read()` | One complete queued `ViatomS3Reading` or `null`; does not request a measurement |
| `stats()` | Frame/queue/retained-byte/received/delivered/partial-byte counts |
| `close()` | Bounded owned link cleanup, discarded/partial counts and `nativeAcquisitionStopped:false` |

All four feed booleans are required on each control call, so omission cannot silently disable another feed. Mask bits are 0 parameters, 1 waveform, 2 raw PPG, 3 XYZ. Settings are copied before async work. A successful ACK records the requested mask; it does not attest that future samples will arrive or that physical acquisition stopped. Call all four false explicitly to request feed disable. Closing sends no hidden feed/control write and never claims the device's independent measurement ended. No general command writer, configuration/factory setter, clock writer, history/file reader or classic `getRawPpg()` is exposed by this selected S3 route.

## Complete automatic payloads

Commands below are **decimal17..20 /hex11..14**. They must not be confused with classic demand17/1B/1C hex. All selected integer words are little endian. Payloads retain complete raw bytes; unknown/reserved tails are not discarded.

### Parameters11 hex /17 decimal

Minimum **15 bytes**:duration u32 at 0, run status 4, sensor state5, SpO2 byte 6, PI byte 7 divided by 10, pulse u16 at 8, flags10, motion11, battery state12, percent13, interval flags14. The SDK's preliminary14-byte guard is insufficient for its actual byte 14 access; this implementation requires15.

`durationRaw` preserves unsigned 32 and `durationSdkSigned` preserves Java int interpretation. `flagsRaw` retains all bits; `flagBit0` exposes the SDK's low-bit projection. Interval flags are four independent two-bit values:`invalidIvState=flags&3`, `spo2IvState=(flags>>2)&3`, `hrIvState=(flags>>4)&3`, `vectorIvState=flags>>6`. Their native numeric codes remain uninterpreted. Pulse65535, SpO2255, all status/PI/battery bytes and unknown flags survive without clipping or invented clinical-validity labels.

Bodies **at least 80 bytes** additionally expose `sleep` with unsigned 32 fields `startTimestampRaw`@28, `endTimestampRaw`@32, `awakeDurationRaw`@36, `deepDurationRaw`@40, `lightDurationRaw`@44, `totalDurationRaw`@48; u8 `wakeCountRaw`@52, `quietRaw`@68 and `sleepStateRaw`@69. Names follow the SDK summary; epoch, time zone, duration units and clinical stage validity remain unestablished. `clockBasis:'native-words'` and `interpretation:'vendor-summary'` keep these distinct from UTC or a reconstructed stage timeline. A15..79-byte body returns `sleep:null`; all original bytes still survive.

### Waveform12 hex /18 decimal

Native unsigned 32 offset at 0, u16 count at 4, exactly count bytes from 6. Count 0/length 6 is valid. `values` is an unchanged view into the owned raw payload; `sourceOffset` and signed SDK offset survive without unwrapping or time conversion. `marker` identifies source156 recognized by this SDK path; other codes remain uninterpreted and unchanged.

The SDK display projection treats **156 only** as a neighbor marker:with multiple samples, a first marker takes its next source value, a last marker its previous source value, and an interior marker the integer average of its two original neighbors. A lone156 stays156; 246 remains unchanged. `sdkDisplayValues` and signed 16 `sdkInvertedValues=127-display` retain that exact optional display view separately. They are not a filter applied to source data. No reliable sampling rate or continuity is established.

### Raw optical13 hex /19 decimal

u16 count at 0, exactly count nine-byte rows from 2:IR u32, red u32, motion u8. The canonical optical-row parser is shared with classic1C demand decoding. **S3 count 0/length 2 is valid zero-row data**, not a classic short acknowledgement. Wrong counts, truncation and extra bytes fail before channel allocation.

`infrared`/`red` preserve unsigned 32 words; `infraredSdkSigned`/`redSdkSigned` are zero-copy signed views of the corresponding local buffers. Mutating either local view changes both; full raw payload/frame remain independent. Remote wire consumers retain the typed values but should not depend on shared-buffer identity. There is no growing-array concatenation. Motion is a scalar native code, not XYZ acceleration. The S3 rate is `nominalSampleRateHz:null`; the classic command's nominal 150 Hz statement is not automatically applied to this feed. Wavelength/calibration, acquisition time and continuity are unestablished.

### Accelerometer14 hex /20 decimal

u16 count at 0, exactly count six-byte rows from 2:x, y, z signed LE16. Count 0/length 2 is valid. All−32768..32767 source values survive in `Int16Array` axes. Unit is `native-count`, rate is null and calibration is unestablished; there is no assumed g scale, orientation conversion, resampling or motion classification.

Every `ViatomS3Reading` retains `source`, `data`, `frame`, `receivedTimeMs`, `index`, `startIndex`, `clock` and `clockBasis:'host-receipt'`. The frame carries source command/status/counter and complete payload/envelope. UTC milliseconds describe completion of notification receipt, not sensor acquisition. `index` counts accepted push packets; `startIndex` counts retained rows independently per feed (parameters count 1). Neither asserts native sample loss/recovery or clock continuity.

## Bounds,threading and validation

The facade now composes one internal `oxy-auto/` native/common engine shared with independently audited [S2](VIATOM-OXY-S2.md), while retaining its own exact model199 policy/hints. It reuses parent command/GATT/lease/parser/queue/pull/worker/HTTP tools. Default per-operation deadline5s, close2s, write pause0 ms; maxima300s/30s/1000 ms. Writes use at most 20 bytes per transport chunk. Decoder payload default 8192, max 65535. Queue default 128 frames, max 4096, plus an independent **1 MiB retained-allocation budget, max 64 MiB**. The byte budget counts frame bytes, payload and decoded backing arrays once; optical signed views do not double-count shared buffers. Overflow closes and clears rather than silently evicting measurements. Partial packets remain bounded; abort/fault/close releases queued references. There are no per-packet timer allocations or implicit backend downloads.

Pure `decodeViatomS3Data`, INFO decoder, envelope decoder/request encoder and mask helper are exported for host/browser worker composition. Keep granted browser/Capacitor device access in its supported context; DOM/native plugin objects are not assumed transferable. Node demo/server workers can own their injected native provider and expose the same common handles through the existing authenticated server. No HTTP framework, BLE SDK or other backend is loaded by importing this entry. See [server composition](../../../api/SERVER.md) for `createDevices()` modules, owner routing and host-controlled native command exposure.

Validation:14 new focused checks plus 107 affected classic/model/raw/file/auth/HID/PF A5 regressions; 65536 signed-axis rows and 65536 pulse words, all 16 masks/256 flag/PI projections, short/long parameters, zero-row/count/maximum-bound cases, fragmentation/interleaved pushes, full identity refresh/counter/deadline/abort/queue behavior and strict public types. One new actual separate-worker/authenticated HTTP test plus 3 worker regressions preserve full parameters/sleep and Uint32/Int32/Int16 arrays. These synthetic/structural GATT tests are not physical radio/current-firmware/Capacitor-driver acceptance.

The source hashes and static registry/dispatcher/payload/control evidence are in `viatom-coverage.json#sourcePins.oxyS3`. **Group 12 remains in progress** for other/newer model/transport bindings after the separately implemented [Si hybrid baseline](VIATOM-OXY-SI.md), FE60/other radio/encrypted editions and alternate stored-file bodies. The selected automatic S3 baseline is implemented; source labels or shared helpers do not close those remaining routes.

[Selected S3 stored sleep/oximetry and native files](VIATOM-OXY-S3-RECORDINGS.md) are now implemented separately:one explicit80-header/88-trailer/four-byte-row reader, finite common getters and compact classic/A5 acquisition with acknowledged END/clean close. Automatic streaming remains its own workflow. Group 12 next covers bounded S2/Si file policies over already known body codecs.

S3 file binding/projection now shares parent `oxy-file.ts`/`oxy-sleep-device.ts` with the separately implemented [S2/Si files](VIATOM-OXY-S2-SI-FILES.md). The one native sleep-format reader retains each selected product identity. Group 12 selected ring/overnight baseline complete; group 13 ECG/monitor variants next.
