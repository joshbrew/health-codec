# VCOMIN local heart-rate reports

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Complete source format and SDK projection](#complete-source-format-and-sdk-projection)
- [Familiar handles and native tools](#familiar-handles-and-native-tools)
- [Bounds,lifecycle and server use](#boundslifecycle-and-server-use)
- [Source,validation and remaining scope](#sourcevalidation-and-remaining-scope)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="VCOMIN connected monitor"> Selected **VCOMIN / SDK model21**, profile `vcomin-sdk139`. Independent passive BLE receiver for the SDK's fixed five-byte report. The common HR getter reproduces the source SDK's **second HR byte** publication;both source HR bytes and command remain available natively. No working query/control/identity report is supplied by this SDK contract. Physical/current-firmware/mobile acceptance remains priority1,last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomVcominDevice } from 'health-codec/local/viatom/vcomin';

const meter = createHealthApi({
  meter: viatomVcominDevice(
    { heartRate: true, events: true, profile: true },
    {
      profile: 'vcomin-sdk139',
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
await meter.start({}); // Notification subscription only;zero native writes.
const next = await meter.getHeartRate();
if (next.status === 'ok') {
  saveSdkReportedHr(next.data.heartRate.values[0], next.raw);
  saveOtherSourceByte(next.data.heartRate.parameters.hr1Raw);
}
// Native tools retain the entire command/hr1/hr2 tuple and original frame:
const native = meter.api.connection();
const sdkId: 21 = native.metadata().sdkModelId;
const model: 'VCOMIN' = native.metadata().model;
await meter.disconnect();
```

The meter's ordinary physical workflow must produce reports. Choose exactly one already authorized Web Bluetooth/Capacitor structural `device` or host `openLink(signal,fail)`. Source identity and selected link are snapshotted before I/O; no automatic model discovery, UUID probing, clock sync, poll or measurement command occurs.

| Role | UUID |
| --- | --- |
| Service | `0000fff0-0000-1000-8000-00805f9b34fb` |
| Command | `0000fff2-0000-1000-8000-00805f9b34fb` |
| Notification | `0000fff1-0000-1000-8000-00805f9b34fb` |

Grant the exact service before opening. These UUID constants are shared with other reviewed families and do **not** identify a VCOMIN or select its decoder. The source VCOMIN manager returns its setup queue unchanged and its connect callback only logs completion. Info, time, getRtData, file/reset/factory methods are stubs. There is no corresponding native query/start/stop/destructive/arbitrary writer in this adapter.

## Complete source format and SDK projection

| Byte | Native field | Exact source behavior |
| --- | --- | --- |
| 0..1 | Header | `55 AA` |
| 2 | `command` | Unsigned source byte, logged; every command is decoded identically |
| 3 | `hr1Raw` | Unsigned byte read/logged by the source parser, but omitted from its public HR event |
| 4 | `hr2Raw` | Unsigned byte returned by the parser's sole public getter and published as the SDK's realtime HR Int |

There is no length byte, trailer, checksum, counter, serial, name, native clock or waveform/audio body. Native `ViatomVcominData` contains `kind:'heart-rate'`, complete five-byte `raw`, command and both original HR bytes. Frame `payload` is bytes 2..4; full frame bytes are retained separately. No16-bit combination, two-subject interpretation, channel-role calibration, sentinel/range filter or automatic invalidity flag is inferred. All 0..255 values survive, including zero/255, and unknown commands are preserved.

The common HR payload is `{values:Uint8Array.of(hr2Raw),sourceField:'hr2Raw',unit:'native-hr-byte',parameters,clockBasis:'host-receipt',documentedNominalRateHz:null}`. This matches the source publication without dropping `hr1Raw` from native/raw data. The inspected contract does not establish a separate calibrated unit, range or interpretation for the first HR byte; another product's FHR specifications do not supply it.

`integrity:'header-only-no-checksum'` describes the established parser checks, not authenticated or full-record integrity. The SDK scans for headers; this independent reader accepts an explicitly aligned split/coalesced stream and fails closed on unexpected headers rather than guessing a resynchronization boundary. Header-looking bytes inside the three-byte payload remain data. Duplicate reports remain readable. A foreign protocol on a shared FFF service is not automatically retried under another decoder.

Every reading retains `{data,frame,source,index,clock,clockBasis}`. Source user/connection/device identity and host receipt milliseconds remain beside raw bytes. `index` is a host record index, not a device sequence. Device cadence, sample timing/loss/continuity/native UTC and causal acquisition provenance are unestablished; no interpolation or receive-time deduplication runs.

## Familiar handles and native tools

| Selection | Getter | Typed payload |
| --- | --- | --- |
| `heartRate` | `getHeartRate()` | Source SDK's hr2 byte, specified source field, native unit and full native parameters |
| `events` | `getEvents()` | `viatom/vcomin-report` event with command code plus complete native reading |
| `profile` | `getProfile()` | Literal VCOMIN/SDK21/profile, selected link, passive mode, projection/identity/integrity/resource limits |

`.api.connection()` is the single native-tools property. `createViatomVcomin(options)` exposes `ready`, `closed`, `read()`, `metadata()`, `stats()`, `close()`. Empty `read()` returns null without waiting/polling; consumers should back off instead of spinning. Common sensor/event getters and native reads consume **one FIFO**; there is no per-getter replay. Profile snapshots do not consume packets. Only selected common methods appear in hints, and unsupported native methods/serial/clock fields stay absent.

`expectedDeviceId` pins the chosen host link before subscription. No native identity/serial field exists to corroborate it. Metadata explicitly reports `identity:'selected-link-no-native-identity'`. A caller's selected device ID or shared service UUID is not manufacturer-attested/cryptographic identity. Unsupported serial/name/INFO pins and startup/polling/model overrides reject before opening rather than promising effects the source cannot provide.

## Bounds,lifecycle and server use

`fixed-frame.ts` is the one internal bounded header/size engine shared by VCOMIN's5-byte 55AA policy and AD5/MD1000's17-byteFFFC policy. Each family owns its field mapping and explicit device transport. Fixed scratch5 bytes, at most 64 KiB input and 256 complete frames per push. There is no recursive receive loop, unbounded string concatenation, automatic resync or per-frame worker/promise in the decoding path.

One O(1) ring defaults 32/hard 4096 records and 64 KiB/hard 64 MiB retained-array budget. Each record charges exactly**13 bytes**:frame raw5+payload3+native raw5. Dequeue releases the charge; overflow fails visibly without replacing older records. This data budget is not exact JavaScript heap measurement; the slot cap separately bounds object overhead. Metadata retains no sensor arrays. `stats()` includes queued frames/bytes, received/delivered/discarded records and partial parser bytes.

Default open/setup deadline5000/hard 300000 ms; close2000/hard 30000 ms. Abort/fault/close clear queue/parser. Close is idempotent and returns partial bytes, discarded records, forced/link-close evidence and `nativeAcquisitionStopped:false`; no stop command or verified physical shutdown is implied. The canonical command-session/GATT/lease/queue/pull/RPC machinery is reused, including cross-family ownership and forced-close quarantine.

The [worker demo/server](../../api/SERVER.md) can own acquisition and expose the same common request/response handles over authenticated HTTP/socket routes. The focused actual acquisition-worker HTTP fixture verifies SDK21 profile, source ownership, typed five-byte records, raw hr1/command and correct hr2 publication. Browser imports load no Node/vendor backend, SDK or implicit download. No old device-decoder package is required.

## Source,validation and remaining scope

Pinned [manufacturer VCOMIN section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#vcomin-bluetoothmodel_vcomin) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256`a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.vcomin` records6 public protocol/API class hashes and the archive-to-classes chain, registry21, exact GATT, parser/publication and source stub evidence. Static javap only; SDK not installed, executed, linked or redistributed. No private resources/keys accessed.

12 new focused+27 affected main regressions=39 pass; one new+two related acquisition-worker HTTP checks=3. Strict consumer hints cover literal SDK21/model, complete source tuples/raw frame, hr2 projection and omitted query/control/identity/audio interfaces. Independent Python parity covers65536 complete HR-pair/command/raw/SDK-publication rows. The shared fixed engine also retains AD5/MD1000's65536-row/two-control independent reference parity. Focused checks cover every frame split/coalescence/duplicate, all HR byte pairs/command values, header/input/count/reset/finish bounds, granted passive GATT, source snapshots, exact13-byte budget, wrong link/service/protocol rejection, abort/deadlines/cross-family ownership and forced-close quarantine.

Remaining:physical/current-firmware/mobile/Capacitor/bonding/sustained throughput/recovery acceptance; verified HR1 meaning/calibrated units/sentinels/cadence/native timing/continuity/integrity and other device/firmware contracts. This implements the selected VCOMIN branch; physical/account acceptance stays priority 1, last. See the [support audit](VIATOM-SUPPORT.md) for the current human-readable queue report; the backlog priority plan remains its state authority.
