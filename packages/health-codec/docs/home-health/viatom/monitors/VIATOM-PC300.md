# PC300 / GM300 local multiparameter API

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Familiar getters and native tools](#familiar-getters-and-native-tools)
- [Source formats and projections](#source-formats-and-projections)
- [Clocks,bounds and worker/server use](#clocksbounds-and-workerserver-use)
- [Evidence and remaining scope](#evidence-and-remaining-scope)

</details>
<!-- end guide navigation -->

<img src="../../../../assets/icons/viatom.svg" width="24" height="24" alt="PC300 multiparameter monitor"> Selected local BLE profiles: **PC_300SNT(55),PC_300SNT-BLE(94),PC-200-BLE(104),GM_300SNT(111),CMI_PC303(122),GM_300SNT-BLE(128),PC-200(186),QC-200(187),DUAL-SPP(191)**. [Additional-model source/type audit](VIATOM-PC300-MODELS.md). Shared SDK admission is not proof of physical sensor availability/current firmware;DUAL-SPP here means the reviewed BLE route,not Classic SPP. Physical/mobile acceptance remains priority1,last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomPc300Device } from 'health-codec/local/viatom/pc300';

const monitor = createHealthApi({
  monitor: viatomPc300Device(
    {
      ecg: true,
      bloodPressure: true,
      oxygenSaturation: true,
      ppg: true,
      heartRate: true,
      glucose: true,
      temperature: true,
      events: true,
      profile: true,
    },
    {
      profile: 'pc300-sdk139',
      model: 'PC_300SNT',
      infoEdition: 'ff04',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      expectedIdentityPayload: knownNativeNameBody,
      expectedNativeIdPayload: knownNativeIdBody,
      expectedInfoPayload: knownInfoBody,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
    },
  ),
}).device('monitor');
await monitor.start({}); // Three pinned identity/INFO reads;no measurement start.
// Only when your application deliberately requests ECG acquisition:
await monitor.api.connection().startEcg();
const next = await monitor.getEcg();
if (next.status === 'ok') {
  consumeSdkMillivolts(next.data.ecg.values);
  saveSourceWords(next.data.ecg.sourceWords, next.raw);
}
await monitor.api.connection().stopEcg();
await monitor.disconnect();
```

Choose exactly one authorized Web Bluetooth/Capacitor structural `device` or existing host `openLink(signal,fail)`. GATT is serviceFFF0 / commandFFF2 / notificationFFF1 with suffix`-0000-1000-8000-00805f9b34fb`; grant service access before opening. The UUID is shared across families and does not identify a product.

The link ID and complete native FF01 name, FF10 numeric-ID and selected FF02/FF04 INFO bodies are pinned/snapshotted before I/O. Select `infoEdition:'ff02'|'ff04'` explicitly; there is no probing/fallback. Setup and `getInfo()` perform name→ID→selected INFO, without the SDK's additional state/version reads or duplicated INFO requests. Native name preserves the SDK signed-Java-byte character view and ASCII/control-edge trim. The SDK can overwrite it with a host advertised name; this API preserves the actual native reply. Numeric ID retains raw bytes and the SDK signed 32-bit little-endian OR/shift-fold projection beside its unsigned value; it is not assumed equal to the SDK model ID.

## Familiar getters and native tools

Only selected common methods appear in type hints. **`.api.connection()`** is the single native-tools property. All common sensor/event getters and native `read()` consume one bounded FIFO:there is no independent packet replay per getter. Use events/native reads for ordered mixed streams or correlated multi-field payloads. Empty native `read()` returns`null`; consumer backoff avoids a tight loop. Common getters never start acquisition, change settings, generate a clock or poll the device.

| Selection | Getter | Typed payload |
| --- | --- | --- |
| `ecg` | `getEcg()` | All 25 raw source words, SDK8/12 bit counts, centered counts, float32 mV projection, digit/sequence/probe flags, independent host index |
| `bloodPressure` | `getBloodPressure()` | Discriminated result, error or live-pressure variant, full flags/native pressure units |
| `oxygenSaturation` | `getOxygenSaturation()` | Typed SpO2 array, invalid/range flags, `%`, complete correlated oxygen parameters |
| `heartRate` | `getHeartRate()` | Typed pulse array, explicit oxygen/BP/ECG-analysis origin and complete native payload |
| `ppg` | `getPpg()` | Full variable waveform, low7/high-bit/SDK inverted views, native-count unit and separate host index |
| `glucose` | `getGlucose()` | Binary mg/dL or packed-decimal mmol/L, source status and nullable invalid-BCD values |
| `temperature` | `getTemperature()` | Full native offset/status, exact double and SDK-float Celsius projections |
| `events` | `getEvents()` | Canonical event plus original native reading, including uric-acid/cholesterol/config/status/opaque reports |
| `profile` | `getProfile()` | Explicit model/edition, native name/ID/INFO, all 3 raw response frames and lifecycle limits |

Every common response retains full frame/payload, source identity and host receipt time under`raw`. BP errors are source error variants, not zero pressure. ECG analysis HR is distinct from wave samples; its source code/poor-signal flag remains in the native context. Oxygen HR carries nominal 1 Hz; BP/ECG-analysis result cadence is unestablished.

`createViatomPc300(options)` exposes `ready`, `closed`, `metadata()`, `getInfo()`, `read()`, `stats()`, `close()` and the following finite native operations. Query/control replies are`{data,frame}`; `getInfo()` returns the complete metadata snapshot and rechecks all 3 pins.

| Native method | Request command/parameter/body | Reply |
| --- | --- | --- |
| Setup/name | FF/01/empty | Pinned native name |
| Setup/ID | FF/10/empty | Pinned native numeric ID |
| Selected INFO | FF/02 or 04/empty | Pinned length-specific INFO |
| `getEcgStatus()` | 31/02/empty | Native digit/probe status |
| `getBpMode()` | 40/03/**10 hex** | Native mode report |
| `setBpMode(0|1|2)` | 40/03/mode byte | Actual reported mode, not a fabricated success boolean |
| `getTempMode()` | 72/03/empty | Native mode code/report |
| `setTempMode(code)` | 72/02/code byte | Raw source control receipt; no mode echo/success state invented |
| `getGlucometerType()` | E4/01/empty | Raw type byte/extensions |
| `startEcg()` / `stopEcg()` | 30/01 or 02/empty | Matching native control report |
| `startBloodPressure()` / `stopBloodPressure()` | 40/01 or 02/empty | Matching native control report |
| `setEcgDigit(0|1)` | 30/05/digit byte | Raw source receipt; received ECG still uses its own packet flag |

BP modes:0 adult, 1 newborn, 2 child. Temperature mode codes:17 ear C, 18 ear F, 33 adult forehead C, 34 adult forehead F, 49 child forehead C, 50 child forehead F, 65 object C, 66 object F. Unknown read codes remain raw/null interpretations; invalid write values reject before I/O. A mode/control reply is routing evidence, not proof of physical state, medical validity or successful acquisition shutdown. No automatic stop is issued on disconnect. Glucometer-type writes, clock writes, shutdown/deletion/factory/calibration/arbitrary command writers are omitted; the finite reader retains received reports from those source branches without inventing operations.

## Source formats and projections

Framing reuses the canonical AA55/reflectedCRC8 engine. PC300 command is byte 2, parameter/state byte 4, u8 length at 3 counts parameter+payload+CRC. Payload0..253; full frame6..259. There is no native request counter. Queries match command/parameter plus selected body/pins; matching does not attest causal sensor acquisition or packet continuity.

**INFO:** exact body length 4 means two software bytes, one hardware byte and flags3. Every other valid length≥2 uses one software byte and hardware1; flags2 exists only when supplied, with later bytes preserved as extensions. Thus length 5 is the classic layout with 2 extension bytes, not an assumed newer4 byte prefix. Versions use **decimal nibble text** (`AB→10.11`), unlike PC100 hex-nibble strings. Battery level is flags low4, charging raw high4. Only documented levels0..3 receive quarter ranges; others remain raw/null. Missing battery fields stay absent rather than the SDK's default zeroes. `module-info` replies31/01 and 51/01 retain the same fields with explicit module context, without replacing pinned device metadata.

**ECG32:** minimum 53-byte prefix:sequence0, 50 sample bytes 1..50, reserved51, probe status 52; all trailing bytes remain extensions. There are exactly 25 BE source words. Digit is bit7 of the first sample byte. In digit0, SDK amplitudes are each pair's low byte, centered at 128; digit1 uses low12 bits, centered at 2048. `sourceWords` retains every high bit that those views ignore. `counts` is Uint16Array, `centeredCounts` Int16Array, `values` Float32Array. Values reproduce SDK float32 multiplication by`0.03508772f` or`0.002538071f`, including offset centering; they are not a new verified calibration claim or a bare uncentered reciprocal formula. Each packet supplies its own digit flag; no hidden last-mode/global gain state controls decoding.

Sequence0 is retained with`preparingReport:true`; preparation samples are not silently discarded. Sequence1..255 remains raw; no unverified wrap/loss recovery is inferred. Probe-off is status 52 bit7; reserved51 and all status bits remain raw. Nominal source rate 150 Hz is documented, not measured device timing. ECG33 results preserve full analysis code 0, unused byte 1, HR byte 2 and extensions. Code 255 is the source poor-signal report; unknown codes stay raw rather than receiving a fabricated clinical diagnosis.

**Oxygen53:** five-byte prefix SpO2, fullLE16 pulse, PI raw/10, flags with bit1 probe-off/bit2 pulse-searching; extensions preserved. Zero-invalid/outside-documentation flags do not clamp/drop source values. Both double PI and SDK float32 PI projections remain visible. PPG52/01 consumes every body byte as a waveform sample, with raw source, low7, high bits and SDK alternate`127-low7`; 52/02 remains a raw control report. Source nominal rates are 1 Hz parameters and 50 Hz PPG, not notification cadence.

**Blood pressure43/01:** shared packed15 bit BE systolic from bytes 0..1, irregular-pulse bit7 of byte 0, MAP2, diastolic3, pulse4 and extensions. Source result/raw flags are preserved, not interpreted as independent diagnoses. Error43/02 uses **low7** error code and separate bit7 type, unlike PC100's low4. Known categories1..6 and 14/15 cover inflation timeout, overpressure, no pulse, motion, failure, leak and low battery; other codes remain raw/null. Live pressure42 uses low12 bits of the first 2 bytes, pulse flagbit4 and native unit codebits6..7 of byte 0. Pressure unit mapping remains unestablished; no automatic mmHg/kPa label is invented.

**GlucoseE2/01 or 73:** flags byte 0 unitbit0 selects native unsignedBE16 mg/dL or packed-decimal digits in bytes 1..2 divided by 10 for mmol/L. Original BE word and encoding remain alongside value/SDK-float32 value. Invalid packed decimal returns`value:null`, `validEncoding:false`, not guessed hex/zero and not loss of the original packet; the SDK's decimal parse would fail. Source result bits 4..5 map0 normal, 1 low, 2 high, 3 unknown; these are device reports, not independent clinical classifications. All flags/extensions remain intact. Short incomplete measurement prefixes fail rather than reproducing SDK default zero values.

**Temperature72/01:** native flags0, result bits 5..6, uninterpreted bit4 and fullBE16 offset 1..2. `valueCelsius=30+offset/100`; `sdkValueCelsius` reproduces float32 division/addition. The SDK reports this as Celsius; selected Fahrenheit display mode does not cause an invented response conversion. Flags/raw values and outlying offsets remain available. Source nominal range is 30..43C (normal32..43C), not a filter or validity guarantee. Hardware/firmware acceptance must confirm physical units/behavior for the selected mode/model.

**Other native reports:** E2/02 uric acid retains BE16 plus SDK`/10f`; E2/03 cholesterol retains BE16. Units are unestablished, so these are native/event analytes rather than misleading calibrated getters. E4 type is a raw byte; FE/02 config preserves bit0/full flags/extensions. ECG31/02 preserves native digit/probe flags. Oxygen51/02 exposes bits 5, 3 and 6 directly **and** the SDK's bit6-shift-by 2/equals1 projection, which is always false; this quirk is not silently reinterpreted as a trustworthy sensing state. Control reports preserve native selector/body without invented boolean success. Other command/parameter pairs stay opaque. No SDK receive-time duplicate suppression is applied; identical valid packets remain readable.

## Clocks,bounds and worker/server use

Host receipt milliseconds are independent of all native fields. ECG and PPG retain **separate** host sample indices. Device UTC, confirmed cadence, loss, continuity or cross-sensor synchronization is not established; no native time is interpolated from nominal rates. Raw sequence/probe/preparation/status fields are never hidden.

One O(1) ring defaults 128/hard 4096 frames and 1 MiB/hard 64 MiB retained typed-array backing bytes. Frame/payload/data, ECG sample bytes/all typed projections, PPG projections/software bytes/extensions are counted. Metadata is separately bounded by 3 maximum-sized native replies. Overflow closes visibly without overwriting; delivery releases byte accounting. `stats()` includes queue bytes/frames, received/delivered/discarded, pending parser bytes and separate ECG/PPG sample counts. Fixed 259-byte scratch, at most 1 MiB input and 256 frames per push; split/coalesced notifications supported. Bad CRC/header/known-prefix lengths/selector or identity mismatch fail closed without scanning/resync.

One public native transaction at a time; overlap reports`busy`. Default per-exchange timeout5s/hard 300s, close2s/hard 30s, write pause0..1000 ms. Granted write bounds are respected. Abort/fault/close clear queues and partial parser data. Close is idempotent and returns link evidence, discarded/partial bytes and`nativeAcquisitionStopped:false`. Forced close retains shared ownership quarantine; matching an explicit stop reply does not turn disconnect into an attested physical shutdown.

The family shares canonical frame, packed-BP/byte-wave, command lifetime, ownership, queue, pull and typed-array RPC primitives with existing implementations. No old vendor package, SDK runtime, implicit download or per-packet promise/worker is added. [Worker demo/server](../../../api/SERVER.md) can own acquisition and serve the same common handles over authenticated HTTP/socket routes; the browser does not load a Node backend. Native settings/acquisition controls stay on the owner unless your application deliberately exposes a business operation. The focused acquisition-worker fixture covers all primary sensor getters, raw counts/float arrays, analytes, model/source ownership and explicit native settings/controls through the existing server contract.

## Evidence and remaining scope

Pinned [manufacturer API documentation](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#pc_300snt-bluetoothmodel_pc300) and [public SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256`a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.pc300` records27 public protocol/API class hashes and inspected decisions. Static javap only; SDK not installed, executed, linked or redistributed. No private keys/resources used.

18 new focused main +31 affected regressions =49; one new authenticated acquisition-worker HTTP +two worker regressions =3. Strict consumer hints cover all sensors/native modes/raw types/absent fields and rejected unsupported methods. Independent Python struct parity covers458752 sensor decodes across 65536 composite raw/float32 rows and 25 finite request vectors. Other checks include all four model policies/both INFO editions, all nibble/flag bytes/INFO layouts, ECG word/digit formats, BP errors, glucose invalid BCD, temperature offsets, GATT grants, byte/count bounds, pins, busy/abort/deadline/close and ownership quarantine.

Remaining:physical/current-firmware/mobile/sustained-recovery acceptance, confirmed BP/analyte unit mapping and Fahrenheit-mode behavior, private/other firmware/calibration/history/file/clock/destructive writers and native clock/continuity semantics. All 9 source PC300-handler SDK BLE model policies now have explicit selections; no ClassicSPP/other transport is inferred. [Current additional-model validation](VIATOM-PC300-MODELS.md) extends the initial four-model checks above and preserves literal selected model/SDK-ID hints. See the [support audit](../VIATOM-SUPPORT.md) for current model-group progress and the next integration. Physical/account acceptance remains priority 1, last.
