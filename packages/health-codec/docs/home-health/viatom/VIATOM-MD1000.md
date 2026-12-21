# MD1000AF4 local heart-rate reports

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Exact duplex transport](#exact-duplex-transport)
- [Full typed data and canonical tools](#full-typed-data-and-canonical-tools)
- [Controls,lifecycle and resource limits](#controlslifecycle-and-resource-limits)
- [Source,checks and remaining scope](#sourcechecks-and-remaining-scope)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="MD1000 connected monitor"> Selected **MD1000AF4 / SDK model12**, profile `md1000af4-sdk139`. This device has its own **5500/5501 duplex BLE transport** and factory,while sharing the SDK's exact `Ad5Data` report/control contract with VTM AD5. The code shares one bounded engine;it does not discover a model from a shared packet or alias one device to another. Physical/current-firmware/mobile acceptance remains priority1,last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomMd1000Device } from 'health-codec/local/viatom/md1000';

const meter = createHealthApi({
  meter: viatomMd1000Device(
    { heartRate: true, events: true, profile: true },
    {
      profile: 'md1000af4-sdk139',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
      startup: 'realtime', // Deliberate enable;SDK default2000ms delay.
      // expectedSerialBytes: previouslyKnownEightNativeBytes,
    },
  ),
}).device('meter');
await meter.start({});
const result = await meter.getHeartRate();
if (result.status === 'ok') {
  saveNativeChannels(
    result.data.heartRate.values,
    result.data.heartRate.channels,
    result.raw,
  );
}
// Literal MD1000 model/ID hints also survive getProfile and native tools:
const model: 'MD1000AF4' = meter.api.connection().metadata().model;
const sdkId: 12 = meter.api.connection().metadata().sdkModelId;
await meter.api.connection().stopRealtime(); // Transport write,not device-state proof.
await meter.disconnect();
```

Omit `startup` for passive subscription and zero native writes. `startRealtime()` remains available as a deliberate native operation. The SDK automatically enables on connection; this independent API requires explicit opt-in. Common getters/native reads never poll or start acquisition. Disconnect sends no hidden stop/clock/settings command.

Choose exactly one already authorized Web Bluetooth/Capacitor structural `device` or host `openLink(signal,fail)`. The shared owner checks `expectedDeviceId`; source/optional raw-serial pin are copied before I/O. No runtime/backend/SDK download is needed by import.

## Exact duplex transport

| Role | SDK12 UUID |
| --- | --- |
| Service | `00005500-d102-11e1-9b23-00025b00a5a5` |
| Write | `00005501-d102-11e1-9b23-00025b00a5a5` |
| Notification | **Same5501 characteristic** |

Grant this exact service before opening. The one characteristic handles both writes and notifications through the existing structural GATT/Capacitor layer. Sharing a characteristic does not turn a transport write into a native acknowledgement. There is no fallback to AD5's FFE0/FFF2/FFE4 route, no automatic probing/model inference, and no Classic Bluetooth/serial emulation. A wrong service/link/profile fails before delivering data. An owned link cannot be simultaneously acquired by MD1000 and AD5 factories; forced-close quarantine is shared.

## Full typed data and canonical tools

The SDK registry routes model12 and model50 into the same parser/control handler, then selects different GATT managers. The [complete shared wire/field/control specification](VIATOM-AD5.md) applies to this exact selected MD1000 route:

| Byte offsets | Native field |
| --- | --- |
| 0..1 | `FF FC` header |
| 2 | Raw unsigned command; SDK decodes every command identically |
| 3..10 | All 8 raw serial bytes |
| 11 | Unsigned `hr1` |
| 12 | Unsigned `hr2` |
| 13..16 | Complete unparsed tail |

Each frame is exactly 17 bytes, with no source checksum, counter, length/trailer validation or device clock. `raw` retains the entire record; frame `payload` is bytes 2..16. Strict split/coalesced framing fails closed on unexpected headers instead of scanning for an unverified boundary. Duplicate valid reports remain readable. `frame.family:'ad5'`, `reading.kind:'ad5-data'` and the canonical `ViatomAd5Data/Frame/Reading` names identify the shared **wire contract**; MD1000's profile, model, SDK ID, source and GATT binding remain separate and literal.

`serialBytes` retains every original byte. `serial` is strict UTF8 plus the source Java edge-trim rule U+0000..U+0020. BOM, NBSP and embedded characters are not silently removed. Invalid UTF8 remains raw with null serial rather than the SDK's replacement-generated string. Optional `expectedSerialBytes` must contain exactly 8 bytes and is checked on every report. The first accepted serial is also pinned for the connection; changes fail before delivery. Metadata returns defensive serial/control-array copies and null reported serial until the first report. Reported bytes/link IDs do not establish cryptographic hardware identity.

The source does not establish the two channel roles, validated wire units, sentinels, clinical validity or tail meanings. HR bytes remain0..255 without clamping or guessed invalid flags. Common `getHeartRate()` returns `{values:Uint8Array,channels:['hr1','hr2'],unit:'native-hr-byte',parameters,clockBasis:'host-receipt',continuity:'not-established'}`. The pair is correlated channels, not two consecutive time samples. Do not infer maternal/fetal roles or distinct subjects. No raw ultrasound/audio/PPG/ECG samples or native sleep/history/identity query is supplied by this contract.

Only selected HR/events/profile getters appear in hints. Events retain a `viatom/ad5-report` code and complete raw native reading; profile returns `model:'MD1000AF4'`, `sdkModelId:12`, `profile:'md1000af4-sdk139'` plus identity/control/resource evidence. Common sensor/event getters and native `read()` consume one FIFO; profile reads inspect metadata without consuming data. Source user/connection/device identity and host receipt milliseconds stay alongside raw bytes. There is no native UTC/cadence/loss/continuity inference.

`.api.connection()` is the single native-tools property. `createViatomMd1000(options)` exposes `ready`, `closed`, `read()`, `metadata()`, `stats()`, `startRealtime()`, `stopRealtime()`, `close()`. Empty `read()` is nonblocking/null; consumers should back off rather than spin. Raw tools reuse the canonical `createViatomAd5Decoder`, `decodeViatomAd5Data`, `encodeViatomAd5Control` exports; no duplicate decoder names/aliases or per-device output schema are invented.

## Controls,lifecycle and resource limits

Start is exactly `FF FD 00 00 00 00 00 00 00 00 FC`; stop is `FF FA 0A 0A`. Both preserve the SDK2000 ms default delay. `controlDelayMs` can explicitly override0..30000 ms for known/test environments; default timeout5000/hard 300000 ms covers delay+write. Source packets fit20 bytes. A successful receipt contains the control name, raw packet and `acknowledgement:'transport-write-only'`; no native ACK or sensor-state proof is established. `lastControl` records the last completed write, not confirmed stream state. One operation at a time, with busy/deadline/abort handling and removed timers/listeners. Info/time/reset/factory/file/getRtData SDK methods are stubs; no corresponding arbitrary/destructive/query interface is invented.

Fixed 17-byte parser scratch, at most 64 KiB input and 256 records per push. One O(1) ring defaults 32/hard 4096 records and 256 KiB/hard 64 MiB retained-byte budget. Charge is frame raw17+payload15+data raw17+serial8+tail4 plus 2×retained serial UTF16 length (maximum 16), so an eight-character serial record charges77 bytes. Fixed metadata retains at most 8 reported serial bytes, optional8-byte expected pin and 11-byte last-control packet/string. This is an explicit data budget, not exact JavaScript heap measurement; counts/fixed fields separately bound object overhead. Dequeue releases accounting; overflow fails visibly without overwriting data.

Abort/fault/close clear parser/queue. Close is idempotent and returns discarded records, partial bytes, forced/link-close evidence and `nativeAcquisitionStopped:false`. Default close timeout2000/hard 30000 ms. Forced disposal retains ownership quarantine. Neither close nor an explicit stop write attests physical shutdown. No hidden clock sync, poll/reconnect loop or per-record promise/worker is introduced by acquisition.

The [worker demo/server](../../api/SERVER.md) can own the selected device and expose the same common request/response handles over authenticated HTTP/socket routes. Native controls stay with the owner unless a host deliberately exposes an operation. The focused acquisition-worker HTTP fixture exercises SDK12 identity, explicit startup, typed raw/control arrays, HR channels/serial/tail and source ownership. Browser imports stay free of Node/vendor backends and implicit downloads.

## Source,checks and remaining scope

Pinned [manufacturer MD1000AF4 section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#md1000af4-bluetoothmodel_fetal) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256`a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.md1000` records11 public protocol/API class hashes, registry model12/50 admission, shared handler/control evidence and the exact separate `doab.doem` duplex manager. Static javap only; SDK not installed, executed, linked or redistributed. No private resources/keys accessed.

12 new focused+30 affected regressions=42 main checks pass; one new+two related acquisition-worker HTTP checks=3. Strict consumer hints assert SDK12/model/profile through native/common APIs, full canonical raw shapes, transport-only controls and omitted unsupported methods. Shared independent Python parity through the MD1000 public entry verifies65536 raw/channel/serial/tail rows and two control vectors. Focused checks cover every frame split/coalescence, actual granted duplex GATT, controls with continuing notifications, passive/startup policies, serial/metadata snapshots, exact queue budgets/fault cleanup, wrong profile/service/link rejection, cross-device ownership/quarantine and startup abort/deadline paths.

Remaining:physical/current-firmware/mobile/Capacitor/bonding/sustained recovery acceptance; actual control timing/stream behavior, verified channel roles/units/sentinels/tail meanings, record authenticity/native clocks/continuity and alternate firmware/model protocols. The MD1000 group 15 branch is implemented; see the [support audit](VIATOM-SUPPORT.md) for the current queue. Physical/account acceptance stays priority 1, last.
