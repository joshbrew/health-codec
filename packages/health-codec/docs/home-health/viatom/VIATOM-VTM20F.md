# VTM 20F local oximetry and PPG

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Complete native formats](#complete-native-formats)
- [Common getters, native batches and clocks](#common-getters-native-batches-and-clocks)
- [Bounds, threading and server use](#bounds-threading-and-server-use)
- [Evidence and remaining acceptance](#evidence-and-remaining-acceptance)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="VTM 20F pulse monitor"> Selected **VTM 20F / SDK model 15**, profile `vtm20f-sdk139`. Independent passive BLE acquisition of SpO₂, pulse, perfusion index and one-point PPG reports. Typed common getters retain the complete native data beside the common projection. No vendor SDK or backend is installed, executed or bundled. Physical/current-firmware/mobile acceptance remains priority 1, last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomVtm20fDevice } from 'health-codec/local/viatom/vtm20f';

const meter = createHealthApi({
  meter: viatomVtm20fDevice(
    { oxygenSaturation: true, ppg: true, profile: true },
    {
      profile: 'vtm20f-sdk139',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
    },
  ),
}).device('meter');
await meter.start({}); // Subscribe only; no native protocol writes.
const result = await meter.getOxygenSaturation();
if (result.status === 'ok') {
  const oxygen = result.data.oxygenSaturation;
  saveTogether(oxygen.values, oxygen.parameters, result.raw);
  // parameters includes the correlated pulse, PI, sequence and original payload.
}
await meter.disconnect();
```

The normal physical measurement workflow must produce notifications. Supply exactly one already authorized structural Web Bluetooth/Capacitor `device` or host `openLink(signal, fail)`. Source identity and the selected link pin are snapshotted before I/O. No model discovery, service probing, clock sync, polling, pairing workflow or measurement command is implied.

| Role | UUID |
| --- | --- |
| Service | `0000ffe0-0000-1000-8000-00805f9b34fb` |
| Command characteristic | `0000fff2-0000-1000-8000-00805f9b34fb` |
| Notification characteristic | `0000ffe4-0000-1000-8000-00805f9b34fb` |

Grant that service before connecting. `viatomVtm20fGatt` and AD5 share these exact frozen UUID constants in `pc-oximetry/gatt.ts`; their wire formats and selected factories remain separate. A shared service does not identify the model. This adapter checks the selected host link, not a native serial or authenticated device identity: the inspected source provides neither.

The source manager leaves its command queue unchanged. Its custom initialization callback enables notifications and registers the receiver through the base manager. Info, time, realtime requests, files, reset and factory functions are stubs. No query, clock, settings, start/stop, arbitrary writer or history API is invented from those names. Closing releases the transport and reports `nativeAcquisitionStopped: false`.

## Complete native formats

All offsets below are zero based. Each frame is `FE totalLength command payload trailer`. `totalLength` is an unsigned byte counting **all physical frame bytes**, minimum 4, maximum 255. Payload is bytes 3 through length−2; the final byte is retained as `trailerRaw`. The source does not validate a checksum or explain the trailer. Integrity is explicitly `header-length-only-no-checksum`.

The standalone `createViatomVtm20fDecoder()` supports split/coalesced aligned frames, full raw bytes, `bufferedBytes`, `finish()` and `reset()`. The SDK scans for headers; this independent receiver fails closed on unexpected headers instead of guessing a resynchronization point. Embedded `FE` bytes inside a declared frame remain data. Unlike FHR666, a declared length of 15 means exactly 15 physical bytes here. Duplicate frames remain distinct records.

### Command 0x55: parameters

Minimum six payload bytes; additional bytes remain `extensions`.

| Payload bytes | Native output | Meaning and projection |
| --- | --- | --- |
| 0–1 | `pulseRateRaw` | Full unsigned **big-endian 16-bit** pulse word; advertised 0–511 bpm, zero invalid |
| 2 | `spo2Raw` | Full unsigned byte; advertised 0–100%, zero invalid |
| 3–4 | `perfusionIndexRaw` | Full unsigned big-endian 16-bit word; divide by 1000 for percent |
| — | `perfusionIndexPercent` | Exact JavaScript double division; advertised 0–25.5%, zero invalid |
| — | `sdkPerfusionIndexPercent` | Separate float32 division projection matching the source SDK |
| 5 | `sequenceRaw` | Unsigned source sequence byte |
| 6 onward | `extensions` | Uninterpreted source suffix, preserved byte for byte |

The README's pulse range is not a masking rule: 65535 remains 65535, with `outsideDocumentedRange.pulse: true`. PI 65535 similarly remains 65.535% in the double view, beside its SDK float32 value. `invalid` contains separate `pulse`, `oxygen` and `perfusionIndex` zero flags; `outsideDocumentedRange` contains the corresponding advertised-upper-bound flags. Values are neither clamped nor silently dropped. These flags report the source contract; they are not clinical interpretation. The documented parameter rate is nominal 1 Hz, not a verified clock or sampling guarantee.

### Command 0x56: one PPG point

Minimum four payload bytes; each complete report contributes **one** PPG point.

| Payload bytes | Native output | Meaning |
| --- | --- | --- |
| 0 | `waveRaw` | Full unsigned byte published by the source SDK |
| 1 | `flagsRaw` | Full status byte |
| 1 bit 0 | `pulseSound` | Source pulse-sound boolean |
| 1 bit 1 | `sensorOff` | Source sensor-off boolean |
| 1 bit 2 | `disturb` | Source disturbance boolean |
| 1 bit 3 | `lowPi` | Source low-PI boolean |
| 1 bits 4–7 | `unknownFlagsRaw` | Uninterpreted high bits, preserved in place |
| 2 | `barChartRaw` | Full unsigned source bar-chart byte |
| 3 | `sequenceRaw` | Unsigned waveform sequence byte |
| 4 onward | `extensions` | Unknown suffix, **not additional waveform points** |

The SDK privately calculates `100 - wave`, but its public waveform event publishes the original byte. We preserve that published byte: no inversion, low-seven-bit masking, optical-channel interpretation or calibration. The unit is `native-count`; documented nominal rate is 50 Hz. The status flags are decoded independently and do not modify the waveform value.

Unknown commands and short known prefixes remain typed `{kind:'opaque', command, raw, reason}` records, with reasons `unknown-command`, `short-parameters` or `short-wave`. No missing sensor field is synthesized as zero. `frame.raw`, `frame.payload`, `frame.trailerRaw` and `data.raw` preserve their exact reviewed boundaries.

## Common getters, native batches and clocks

| Selected mapping | Handle | Typed result |
| --- | --- | --- |
| `oxygenSaturation` | `getOxygenSaturation()` | One `Uint8Array` value in %, zero/range vectors and complete correlated parameters |
| `heartRate` | `getHeartRate()` | One `Uint16Array` value in bpm, zero/range vectors and complete correlated parameters |
| `ppg` | `getPpg()` | One `Uint8Array` point, all native waveform/status fields and host `startIndex` |
| `events` | `getEvents()` | Every parameter/wave/opaque report with its full native/raw record |
| `profile` | `getProfile()` | Literal model/SDK15/profile, passive mode, selected link, integrity, nominal rates and resource limits |

Only selected methods exist in the returned type. The canonical native handle is `meter.api.connection()`, with `ready`, `closed`, `read()`, `readBatch(limit?)`, `metadata()`, `stats()` and `close()`. No `.specific` alias or unsupported ECG/audio/files/control method is exposed.

**All data getters and native reads consume one FIFO.** A getter skips reports of other kinds. Reading oxygen followed by heart rate does not replay one parameter report twice; use `oxygen.parameters.pulseRateRaw` for its correlated pulse. For complete mixed-stream storage, select events or drain native batches, then fan out within your application:

```ts
const native = meter.api.connection();
// Call from your existing scheduler/worker loop. Empty queue returns [] immediately.
const records = await native.readBatch(64);
for (const record of records) {
  persistNative(record);
  if (record.data.kind === 'parameters') useVitals(record.data);
  if (record.data.kind === 'wave')
    usePpg(record.data, record.waveStartIndex);
}
```

`readBatch` accepts 1–256 (default 64), waits for readiness once and drains only currently retained reports in source order. It does not wait for a full batch, query the device, allocate a read promise per record, duplicate the cursor or start its own polling timer. Invalid batch limits reject without closing the connection. `read()` returns `null` when empty.

Each reading has immutable source identifiers, a host record `index` and a `clock` with `clockBasis:'host-receipt'`. PPG also has a host-retained point index, starting at zero and advancing once per valid wave report. Parameter and waveform source sequence bytes are preserved independently. Wraps, duplicates and unknown suffixes do not establish missing samples, native UTC, continuity or interpolated time. Nominal 1/50 Hz metadata is kept separate from receipt clocks; `continuity:'not-established'` remains explicit.

## Bounds, threading and server use

The decoder uses fixed scratch storage (default/hard 255 bytes), at most 64 KiB per push and 256 complete frames per push. It uses an iterative loop. The session reuses the canonical GATT ownership/deadline/abort engine and an O(1) bounded ring, with default 128/hard 4096 reports and default 1 MiB/hard 64 MiB retained-array budget. Count and byte limits are independent.

The queue charges every retained backing array: full frame + payload + trailer + decoded raw + known suffix. For the seven-byte parameter fixture this is 27 bytes; for the five-byte wave fixture it is 21. Opaque records have no suffix array. These are retained-array counts, not estimates of total JavaScript object overhead. Partial scratch is separately bounded. Overflow, framing error, abort or loss of ownership clears retained reports; close reports discarded records and partial bytes. Shared forced-close quarantine prevents a second family from taking an uncertain live link.

Browser/Capacitor callers supply their existing authorized device binding. Host applications can own a link in the opt-in `health-codec-node/server` acquisition worker and expose selected getters through authenticated HTTP/socket routes; see [SERVER.md](../../api/SERVER.md). `readBatch` stays on the owning connection for application-defined batch pipelines. It is not an invented remote sensor or native vendor command. No optional backend is pulled into the main package by importing this entry. Put filtering and rendering in the appropriate worker pipeline; raw capture need not perform signal processing.

## Evidence and remaining acceptance

Pinned [manufacturer example/README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and [SDK 1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar). Archive SHA256: `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.vtm20f` records the archive/classes chain and twelve public protocol/API class hashes: registry/model, handler, correct manager/custom callback/base notification setup, frame/parameter/wave parsers, unsigned-endian helper and public DTOs. Inspection was static javap only; no private resources/keys were accessed.

Validation: 15 new focused checks plus 30 related AD5/FHR666 checks (45), one new authenticated acquisition-worker HTTP check plus two worker regressions (3), strict public consumer hints, and 131072 independently generated Python reference rows (65536 parameter/PI/scalar rows and 65536 waveform/status rows). Tests cover all legal total lengths, short/unknown commands, split/coalesced/duplicate records, exact queue charges, batch order, granted GATT, cross-family ownership, cancellation and zero native writes. Fixtures are synthetic source layouts, not device captures.

Remaining: physical/current-firmware/mobile/Capacitor/bonding/sustained-rate/recovery acceptance; verified trailer integrity, native identity/time/continuity and other firmware or transport contracts. This completes the selected VTM 20F branch only. The [support audit](VIATOM-SUPPORT.md) reports current queue progress from the authoritative backlog.
