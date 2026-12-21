# VTM AD5 local heart-rate reports

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Complete source report](#complete-source-report)
- [Identity and familiar handles](#identity-and-familiar-handles)
- [Source controls and lifecycle](#source-controls-and-lifecycle)
- [Resource and worker/server behavior](#resource-and-workerserver-behavior)
- [Evidence,validation and remaining scope](#evidencevalidation-and-remaining-scope)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="AD5 local reports"> Selected **VTM AD5 / SDK model50**, profile `vtm-ad5-sdk139`. Independent local BLE receiver with complete two-channel native HR reports and explicit source stream controls. Model12/MD1000AF4 shares the SDK parser but uses another GATT manager;its [own explicit duplex route](VIATOM-MD1000.md) is implemented separately. Physical/current-firmware/mobile acceptance remains priority1,last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomAd5Device } from 'health-codec/local/viatom/ad5';

const meter = createHealthApi({
  meter: viatomAd5Device(
    { heartRate: true, events: true, profile: true },
    {
      profile: 'vtm-ad5-sdk139',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
      startup: 'realtime', // Deliberately send source enable after SDK2000ms delay.
      // expectedSerialBytes: previouslyKnownEightBytes,
    },
  ),
}).device('meter');
await meter.start({}); // With explicit startup,ready includes the enable write.
const next = await meter.getHeartRate();
if (next.status === 'ok') {
  const { values, channels, parameters } = next.data.heartRate;
  saveNativeChannels(values, channels, parameters, next.raw);
}
// Explicit controls;receipts acknowledge only completed transport writes:
const receipt = await meter.api.connection().stopRealtime();
saveControlEvidence(receipt.raw, receipt.acknowledgement);
await meter.disconnect();
```

Omit `startup` for passive notification subscription and **zero native writes**. Passive getters/read never start or poll the device. `startRealtime()` can be called deliberately on the native connection instead of startup. Disconnect does not automatically send a stop command. An enable/disable write does not attest actual sensing state or successful physical shutdown.

Choose exactly one authorized Web Bluetooth/Capacitor structural `device` or host `openLink(signal,fail)`. The shared GATT/session layer checks the selected link ID and owns its lifetime. Service access must be granted before opening. No vendor runtime or backend is downloaded or required by import.

| GATT role | UUID |
| --- | --- |
| Service | `0000ffe0-0000-1000-8000-00805f9b34fb` |
| Command | `0000fff2-0000-1000-8000-00805f9b34fb` |
| Notification | `0000ffe4-0000-1000-8000-00805f9b34fb` |

These are the SDK50 manager's exact UUIDs. Other products sharing UUIDs or the source parser require their own model/transport audit.

## Complete source report

Each frame is exactly 17 bytes. Header is `FF FC`. The SDK scans for that header and consumes17 bytes without verifying a trailer, checksum, counter or declared length. This independent framer accepts explicitly aligned split/coalesced reports and fails closed on an unexpected header rather than guessing a resynchronization boundary. A valid header is not integrity/authenticity proof.

| Offset | Source/native field | Interpretation |
| --- | --- | --- |
| 0..1 | Header | `FF FC` |
| 2 | `command` | Unsigned byte; SDK logs it but decodes every command identically |
| 3..10 | `serialBytes` | All 8 native bytes, including padding/nontext bytes |
| 11 | `hr1` | Full unsigned source HR byte 0..255 |
| 12 | `hr2` | Full unsigned source HR byte 0..255 |
| 13..16 | `unparsedTail` | Complete ignored bytes; no invented checksum/status/date fields |

Native `data` contains `kind:'heart-rate'`, all fields above and a complete raw frame copy. Frame `payload` is bytes 2..16, including command. `serial` is strict UTF8 with the source Java trim rule (only U+0000..U+0020 at the edges); embedded control characters, NBSP and BOM are not silently stripped. Invalid UTF8 becomes `serial:null`, `serialUtf8Valid:false`, with exact raw bytes retained. The SDK uses UTF8 replacement decoding; this API does not manufacture an identity string from malformed bytes.

No source role labels establish whether hr1/hr2 are fetal/maternal, two subjects, two modes or successive times. No unit field, calibration, validity/sentinel meaning, range filter or nominal sample rate is supplied by this parser. The common payload therefore uses **`unit:'native-hr-byte'`** and explicit `channels:['hr1','hr2']`; zero/255 are retained without invented invalid flags. Do not flatten the pair into consecutive time samples or infer separate subjects. A related product's marketing units/range do not establish this exact wire contract.

There is no device clock, sequence, cadence, continuity or loss field. `clock`/`clockBasis:'host-receipt'` and monotonically assigned host record `index` describe receipt only. Duplicate valid reports remain readable; no receive-time deduplication or interpolation is applied. Raw ultrasound/audio/PPG/ECG samples are not present in this SDK data contract.

## Identity and familiar handles

The selected link ID is pinned before I/O. Optional `expectedSerialBytes` must contain exactly 8 bytes and is copied before opening; every report must match it. The first accepted report also establishes stable serial bytes for the connection; later changes fail with ownership error before delivery. Until a first report arrives, `reportedSerialBytes` and `reportedSerial` remain null. Serial bytes and control-receipt arrays returned from metadata are defensive copies. A reported serial/link pin is not cryptographic or manufacturer-attested identity.

Only chosen common getters appear in hints:

| Selection | Getter | Data |
| --- | --- | --- |
| `heartRate` | `getHeartRate()` | Two correlated Uint8 channel values, channel names, native unit, full native `parameters` and host-clock/continuity labels |
| `events` | `getEvents()` | `viatom/ad5-report` event with native command code plus complete reading/source/frame |
| `profile` | `getProfile()` | SDK50, selected/reported identity, resource limits, startup policy and last transport-only receipt |

`.api.connection()` is the single native-tools property. `createViatomAd5(options)` exposes `ready`, `closed`, `read()`, `metadata()`, `stats()`, `startRealtime()`, `stopRealtime()`, `close()`. Empty `read()` returns null without waiting/polling. Sensor/event getters and native reads consume one bounded FIFO; no per-getter replay is created. Profile reads inspect metadata without consuming the stream. Back off when empty rather than using a tight loop. Common responses preserve the complete raw reading separately from the selected payload.

## Source controls and lifecycle

| Method | Exact packet | Receipt |
| --- | --- | --- |
| `startRealtime()` | `FF FD 00 00 00 00 00 00 00 00 FC` | `control:'start-realtime'`, raw packet, `acknowledgement:'transport-write-only'` |
| `stopRealtime()` | `FF FA 0A 0A` | `control:'stop-realtime'`, raw packet, same acknowledgement |

The SDK waits2000 ms before either write and enables on connection. This API preserves that default `controlDelayMs` while requiring deliberate startup/control selection. Hosts may explicitly override0..30000 ms for known/test environments. The delay plus write is bounded by `timeoutMs` (default 5000/hard 300000); a delay exceeding the deadline fails before a write. Timers/listeners are removed on completion/abort. One control operation at a time; overlap rejects `busy`. Granted write-size limits are respected. There is no invented native acknowledgement/causal sensor association; `lastControl` is last completed transport write, not confirmed stream state.

The inspected info/time/reset/factory/file/getRtData methods are stubs. No corresponding query/history/clock/destructive/arbitrary writer is exposed. No clock sync, polling, hidden reconnect/retry or automatic stop runs in the background.

Abort/fault/close clear queues and parser state. Close is idempotent and reports link/forced close, partial bytes, discarded records and `nativeAcquisitionStopped:false`. Default close deadline2000/hard 30000 ms. Shared ownership and forced-close quarantine prevent reusing a link whose cleanup was not acknowledged. Data and native controls stay on the same selected owner.

## Resource and worker/server behavior

Fixed 17-byte parser scratch; at most 64 KiB input and 256 complete frames per push. One O(1) ring defaults 32/hard 4096 records and 256 KiB/hard 64 MiB retained-byte budget. Each record charges frame raw17+payload15+data raw17+serial8+tail4 bytes plus 2×retained serial UTF16 length (at most 16). Metadata separately retains a fixed 8-byte serial, optional8-byte expected pin and at most 11-byte last-control packet/string. Counts/field sizes bound object overhead; this data budget is not an exact JavaScript heap measurement. Dequeue releases accounting; overflow faults visibly without overwriting records. `stats()` includes queued bytes/records, received/delivered/discarded and partial parser bytes.

The synchronous codec adds no promise/worker per report. Existing GATT/command-session/lease/ring/pull/RPC primitives are reused. The [worker demo/server](../../api/SERVER.md) can own acquisition and expose the same common request/response handles through authenticated HTTP/socket routes. Native controls remain on the owner unless a host deliberately exposes an operation. The focused actual acquisition-worker HTTP fixture exercises explicit startup, raw control evidence, both HR channels/serial/tail, source ownership and typed arrays. Browser imports do not load Node or vendor backends; SDK binaries are not distributed.

## Evidence,validation and remaining scope

Pinned [manufacturer AD5 GATT documentation](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#vtm-ad5-bluetoothmodel_vtm_ad5), [adjacent shared Ad5Data event section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#md1000af4-bluetoothmodel_fetal) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256`a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.ad5` records10 inspected public API/protocol class hashes and detailed decisions. Static javap only; SDK not installed, executed, linked or redistributed. No private keys/resources accessed.

15 new+31 affected main checks=46; one new+two related authenticated worker HTTP checks=3. Strict consumer hints cover channels/native units/nullable serial/raw frame/transport-only receipt and omitted unsupported APIs. Independent Python struct/raw parity covers65536 HR/channel/serial/tail rows and two exact control vectors. Focused cases cover all frame splits/coalescence/duplicates, all 256 command/tail bytes, strict header/sizes/caps, UTF8/trim/BOM handling, passive GATT/startup/controls, serial snapshots/identity changes, exact queue accounting, abort/busy/deadlines/failed startup, source ownership and cleanup quarantine.

Remaining:actual device/current firmware/mobile/Capacitor/sustained recovery acceptance; validated channel roles/units/sentinels/tail meanings, record authenticity/clock/continuity and other firmware's formats/control behavior. No native query/raw ultrasound/audio path or related-model support is implied. Group 14 now has all 10 original labels implemented, plus GM_300SNT-BLE. See the [support audit](VIATOM-SUPPORT.md) for current model-group progress. Physical/account acceptance remains priority 1, last.
