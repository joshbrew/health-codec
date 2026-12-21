# PC-100 local multiparameter API

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact setup](#compact-setup)
- [Familiar common and full native handles](#familiar-common-and-full-native-handles)
- [Sensor and native message coverage](#sensor-and-native-message-coverage)
- [Requests and lifecycle](#requests-and-lifecycle)
- [Evidence and acceptance scope](#evidence-and-acceptance-scope)

</details>
<!-- end guide navigation -->

<img src="../../../../assets/icons/viatom.svg" width="24" height="24" alt="PC100 blood pressure and oximetry"> Selected **PC-100 / SDK model17** local plaintext BLE baseline. Public blood-pressure and oxygen sensor paths,identity/INFO,explicit cuff controls and native auxiliary reports are implemented. Physical/current-firmware/mobile acceptance remains priority1,last. PC-102 is an SDK namespace,not an automatically accepted extra product label.

## Compact setup

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPc100Device } from 'health-codec/local/viatom/pc100';

const monitor = createHealthApi({
  pc: viatomPc100Device(
    {
      bloodPressure: true,
      oxygenSaturation: true,
      heartRate: true,
      ppg: true,
      events: true,
      profile: true,
    },
    {
      profile: 'pc100-sdk139',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      expectedIdentityPayload: knownHandshakeBody,
      expectedNativeIdPayload: knownIdBody,
      expectedInfoPayload: knownInfoBody,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
    },
  ),
}).device('pc');
await monitor.start({}); // identity/ID/INFO only;does not start the cuff
const next = await monitor.getBloodPressure();
if (next.status === 'ok') {
  const bp = next.data.bloodPressure;
  if (bp.kind === 'blood-pressure') saveNativeResult(bp, next.raw);
  else if (bp.kind === 'blood-pressure-error') reportDeviceError(bp);
  else showNativeCuffPressure(bp.pressureRaw);
}
await monitor.disconnect();
```

Use an authorized Web Bluetooth/Capacitor structural device handle. Alternatively supply `openLink(signal,fail)` for an authorized existing host connection; exactly one is required. Shared GATT route:serviceFFF0, commandFFF2, notificationFFF1 with Bluetooth base suffix `-0000-1000-8000-00805f9b34fb`. Grant the service before opening. This UUID is shared by other families; it is not proof of model or firmware.

The selected link ID and **complete native** FF01 identity, FF10 numeric-ID and 51 INFO response-body pins are snapshotted before I/O. INFO must be exactly 3 bytes. These pins are independently known native bodies, not host Bluetooth names. Native identity decoding preserves signed Java byte-to-character text with ASCII/control-edge trim. The SDK also derives a device name from the host's advertised name; this API does not fabricate a native field from that host name. Native numeric ID preserves all source bytes and the SDK signed 32-bit little-endian OR/shift-fold view beside its unsigned view. Neither field is assumed equal to the selected SDK model17.

## Familiar common and full native handles

Only selected common getters appear in hints. Native tools have one canonical property:**`.api.connection()`**. Default setup performs the source SDK's FF01→FF10→5101 identity/ID/INFO sequence; there are no automatic cuff starts, clock/settings writes, polls or heartbeats. Native `getInfo()` repeats the same three queries and rechecks every original pin.

| Selection | Common getter | Data |
| --- | --- | --- |
| `bloodPressure` | `getBloodPressure()` | Discriminated result, error or live-pressure/progress variant; all native fields and flags |
| `oxygenSaturation` | `getOxygenSaturation()` | Typed SpO2 array, invalid/range flags, `%` and complete correlated oxygen parameter object |
| `heartRate` | `getHeartRate()` | Typed pulse array, `bpm`, explicit oxygen/BP origin and complete native payload; nominal 1 Hz only for oxygen |
| `ppg` | `getPpg()` | Every source waveform byte, low7 amplitudes, high bits, SDK alternate inversion, native-count unit and host retained sample index |
| `events` | `getEvents()` | Canonical event plus complete native reading, including auxiliary module/unknown messages |
| `profile` | `getProfile()` | Model17, native identity/ID/INFO, all three raw response frames, selected source and explicit lifecycle limits |

Common sensor/event getters and native `read()` share **one bounded passive FIFO**. They do not replay packets independently. A getter skips unmatched retained readings; use native `read()`/events for ordered mixed streams. Use one correlated native result/oxygen payload when fields must share a packet. Empty native `read()` returns `null`; consumer backoff avoids a busy loop. A BP error is a device report, not a fake pressure reading.

```ts
const native = monitor.api.connection();
const info = await native.getInfo();
const unit = await native.getBpUnit(); // raw numeric code,not an inferred label
// Only after your application deliberately requests a cuff measurement:
const started = await native.startBloodPressure();
const stopped = await native.stopBloodPressure();
```

`createViatomPc100(options)` exposes `ready`, `closed`, `getInfo()`, `getBpUnit()`, `startBloodPressure()`, `stopBloodPressure()`, `read()`, `metadata()`, `stats()` and idempotent `close()`. Query/control replies retain `{data,frame}`; `getInfo()` returns the complete typed metadata snapshot. No `.specific` alias or duplicate implementation. Native controls return the matching source state report; they do not attest clinical validity, successful measurement completion or physical acquisition shutdown. Closing sends no automatic stop.

## Sensor and native message coverage

Source command is frame byte 2; parameter/state is byte 4. Shared AA55/reflectedCRC8 framing is reused, while the public PC100 frame gives these fields their PC100 meanings. There is no native request sequence/counter.

| Command/parameter | Body | Exposed fields |
| --- | --- | --- |
| FF/01 | Native pinned body | Exact signed Java text/trimmed serial and raw bytes; no host-name substitution |
| FF/10 | At least 2 | All native ID bytes, SDK signed 32-bit fold, unsigned value |
| 51/any | Exactly 3 for INFO | Software byte 0/hardware1 as uppercase hex-nibble text, battery/charge flags byte 2 |
| 51/any | Other lengths | `finger-out-report`, with raw bytes and explicit `sdk-non3byte-info-notification` interpretation |
| 53/any | At least 5 | SpO2 byte 0, fullLE16 pulse1..2, PI3 divided by 10%, detecting/scanning bits 1/2 of byte 4, full flags/extensions |
| 52/any | Entire body0..253 | Every byte is a waveform sample; full source, low7, high-bit and `127-low7` SDK alternate views |
| 43/01 | At least 5 | Packed15 bit BE systolic0..1, irregular-pulse bit7 of byte 0, MAP2, diastolic3, pulse4, flags/extensions |
| 43/02 | At least 1 | Error code low4/typebit7 of byte 0, full flags/extensions and known source error category or null |
| 42/any | At least 2 | Pulse-signal bit4 of byte 0, packed12 bit pressure from low4 byte 0 +byte 1, full flags/extensions |
| 45/02 | At least 1 | Native BP unit code byte 0 and extensions; unit mapping unestablished |
| 40, 50, 70, E0 | Any | BP/oxygen/temperature/glucose module state, raw parameter/body and known source start/end/calibration-report label |
| 41 | At least 1 | BP status byte 0 and extensions; no invented version bytes |
| 54, 71, E1 | At least 3 | Oxygen/temperature/glucose module status byte 0, software1/hardware2 nibble strings, extensions |
| E2 | At least 3 | Auxiliary glucose rawLE16 at 1..2, raw flags0, unit low4, SDK type mask **0 or 8**, extensions; units unestablished |
| 72 | At least 3 | Auxiliary temperature fullBE16 word1..2, SDK low12 projection, flags0/status bits 5..6, extensions; units unestablished |
| Other | Any | Opaque command/parameter/body; includes source-ignored44 reports and unsolicited unit-write receipts |

Oxygen zero-invalid and documented ranges (SpO2≤100, pulse≤511, PI raw/10) remain flags rather than filters; outlying values are retained. Source PC100 detecting/scanning bits are not relabeled with other oximeters' probe semantics. Source rates are nominal 1 Hz parameters and 50 Hz waveform samples, not measured notification cadence. Variable-length waveforms are **not truncated to five samples**, and bytes after the fifth are not discarded as extensions. Empty source waves remain empty native waves. All raw sensor data remains beside projections.

BP pressure has **`pressureUnit:'unestablished'`**. A read-only native unit query exists, but the inspected source does not establish its numeric-code-to-mmHg/kPa mapping. This API does not silently label native counts mmHg. Irregular-pulse and error flags are source reports, not independent clinical diagnoses. Error categories1..6/15 cover inflation timeout, overpressure, no pulse, motion, failure, leak and low battery; unknown codes stay raw/null. Typebit7 is preserved separately from the low4 error code.

Auxiliary glucose/temperature messages are fully typed under native/events, including unusual SDK masks, raw high bits and extensions. Their units/scales/validity are unestablished, so no misleading calibrated common glucose/temperature getter is advertised. This preserves access while keeping source limits visible. The SDK's receive-time duplicate suppression is not reproduced:identical valid packets remain available, with no implied deduplication/continuity proof.

INFO battery uses byte 2 low3 bits; documented0..3 maps to quarter ranges, 4..7 remains raw with null range. Charging bits 4..5 map0 not charging, 1 charging, 2 complete, 3 unknown. All other flag bits remain raw. Versions use hex-nibble text, not semantic versions or dotted decimal digits. Every non3byte51 body follows the SDK's separate finger-out branch; this is a preserved source interpretation, not a generalized medical or future-firmware assertion. Receiving it instead of INFO during a query fails the owned operation rather than producing guessed INFO.

All readings carry independent host receipt milliseconds. Waveform indices count retained host samples only. Native device UTC, loss, continuity or BP result cadence is not established; no timestamps are interpolated from source nominal rates.

## Requests and lifecycle

| Operation | Outbound command/parameter | Reply handling |
| --- | --- | --- |
| Identity handshake | FF/01 | Same command/parameter, full body pin |
| Native numeric ID | FF/10 | Same command/parameter, full body pin |
| INFO | 51/01 | 51, source3 byte INFO shape/full body pin; parameter preserved |
| BP unit read | 45/02 | Same command/parameter, raw unit byte |
| Explicit cuff start | 40/01 | Matching BP state report, raw body |
| Explicit cuff stop | 40/02 | Matching BP state report, raw body |

All six requests are 6 bytes:AA55, command, length 2, parameter, CRC8. No caller-supplied arbitrary command, calibration4004, unit writer4501, clock/reset/factory/file/history writer is exposed. SDK realtime/file/time/reset operations are stubs; this API does not invent those workflows. One native public transaction at a time; overlap reports `busy`. Selector mismatch, pin failure, CRC/known-prefix errors or capacity overflow close visibly. Unsolicited identity/ID/INFO and unit-query responses cannot be consumed as later replies. Matching command/parameter is protocol routing, not a native sequence-number or causal-acquisition attestation.

Canonical AA55 scratch is 259 bytes, payload0..253, u8 length counts parameter+body+CRC, reflectedCRC8 poly8C/init0. At most 1 MiB input and 256 frames per decoder push. Supports arbitrary notification splitting/coalescence; bad framing fails closed without scanning/resync. Reset/close erase partial bytes. One O(1) queue defaults 128/hard 4096 packets and 1 MiB/hard 64 MiB of retained typed-array backing bytes. All frame/payload/raw/wave projection/extension buffers are charged; fixed small identity metadata is separately bounded. No silent overwrite or per-getter replay. `stats()` exposes queue bytes/packets, received/delivered/discarded, pending parser bytes and retained waveform samples.

Default per-exchange timeout5s/hard 300s, close2s/hard 30s, optional write pause0..1000 ms. Three-query INFO setup/read is sequential under those exchange bounds. Granted link write bounds are honored. Abort/fault/close clear queued data and parser; idempotent close returns link evidence, discarded packets and partial bytes, with `nativeAcquisitionStopped:false`. Explicit stop report is separately retained; no automatic physical-stop guarantee is inferred. Forced backend close preserves shared ownership quarantine.

Browser/Capacitor GATT, command lifetime/link ownership, framing, bounded queues, hex versions, variable/fixed byte-wave projections, pull API and typed-array RPC reuse canonical shared primitives. Small synchronous packet work adds no per-packet worker/promise or downloaded vendor backend. The existing [worker demo/server](../../../api/SERVER.md) can own acquisition and publish common getters over authenticated HTTP/socket routes. Native controls stay on the owner unless your host deliberately exposes a business operation. The focused worker fixture covers both sensor streams and explicit owner controls without adding another server stack.

## Evidence and acceptance scope

Pinned [manufacturer API documentation](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#pc-100-bluetoothmodel_pc100) and [public SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.pc100` records22 public protocol/API class hashes and reviewed binary facts. Static javap inspection only; SDK not executed, installed, linked or redistributed. Private keys/resources unused.

17 new main checks +80 affected framing/hex/wave/ownership regressions =97; one new authenticated acquisition-worker HTTP +two worker regressions =3. Strict consumer hints cover BP variants, oxygen/variable PPG, native controls/module counts, all three pins and unsupported-method rejection. Independent Python struct/reference parity covers393216 sensor scalar executions and 6 exact requests; other checks cover all 256 INFO/status/error flags, all 0..253 waveform lengths, short/corrupt/split/coalesced messages, GATT grants, pins, budgets, busy/deadline/abort/close and forced ownership quarantine.

Remaining:physical/current-firmware/mobile/sustained-recovery acceptance, other PC102-marketed devices, confirmed BP-unit-code mapping, auxiliary clinical units/scales, other firmware/private controls/stored files and native device clock/continuity semantics. These are explicit scope limits; no scaffold or unsupported route is labeled accepted. Priority 1 remains last. Group 14 continues with PC_300SNT / PC_300SNT-BLE / GM_300SNT next.
