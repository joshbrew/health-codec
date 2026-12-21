# Bioland-BGM local glucose API

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact setup](#compact-setup)
- [Familiar typed handles](#familiar-typed-handles)
- [Exact data and clocks](#exact-data-and-clocks)
- [Bounds,lifecycle and server use](#boundslifecycle-and-server-use)
- [Evidence and remaining scope](#evidence-and-remaining-scope)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="Bioland glucose meter"> Selected **Bioland-BGM / SDK model82** local plaintext protocol. Complete selected data/query baseline;physical/current-firmware/mobile acceptance remains priority1,last. No vendor SDK or backend runtime is required.

## Compact setup

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomBiolandDevice } from 'health-codec/local/viatom/bioland';

const meter = createHealthApi({
  meter: viatomBiolandDevice(
    { glucose: true, events: true, profile: true },
    {
      profile: 'bioland-bgm-sdk139',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
      // Explicit request clock. Omit this property for zero-write passive startup.
      startupInfoClock: {
        year: 2026,
        month: 10,
        day: 30,
        hour: 9,
        minute: 0,
        second: 0,
      },
    },
  ),
}).device('meter');
await meter.start({});
const next = await meter.getGlucose(); // passive;never generates a clock or command
if (next.status === 'ok') {
  if (next.data.glucose.kind === 'glucose') {
    saveReading(next.data.glucose, next.raw);
  } else {
    reportNativeNoData(next.raw); // genuine source report,not a fake zero
  }
}
await meter.disconnect();
```

`selectedDevice` is the authorized Web Bluetooth/Capacitor structural device handle. Exactly one of `device` or `openLink(signal,fail)` is required. Use the latter for an existing authorized host BLE connection. Grant service1000 before connecting. `expectedDeviceId` pins the selected link; source identity is snapshotted. This does not establish a native serial or prove a product from its advertised name.

### Transport conflict is explicit

The pinned **SDK1.3.9 manager uses service1000 / command 1001 / notification1002** (Bluetooth base UUID suffix `-0000-1000-8000-00805f9b34fb`). The manufacturer's README says **write1003**. This profile deliberately selects the inspected SDK route. It does not probe1003, fall back, or claim both variants work. `metadata().gattConflict` records the discrepancy. A real model/firmware GATT capture must resolve that acceptance item before claiming the README variant. The options/type hints reject a made-up README profile.

Both native INFO and latest-glucose requests carry **six clock bytes**. The SDK builds these from the host's current time. This library requires an explicit caller clock and does not call `Date` to generate one. The device effect of the embedded clock is unestablished; these requests are not advertised as side-effect-free reads. Manufacturer docs also say these requests can enable subsequent automatic measurement pushes. Passive startup sends nothing; `startupInfoClock` is an explicit opt-in INFO request. There is no automatic request/poll/heartbeat/clock update or settings/deletion writer.

## Familiar typed handles

Only selected common getters appear in hints. Each common response preserves its full native reading under `raw`, including source identity, exact frame/payload and independent host receipt milliseconds. Native tools have one canonical property: **`.api.connection()`**.

| Selection | Common getter | Payload |
| --- | --- | --- |
| `glucose` | `getGlucose()` | Discriminated native `glucose` or `no-data`; never zero in place of a no-data report |
| `events` | `getEvents()` | Canonical event batch with raw INFO, countdown, glucose, no-data, handshake or opaque message reading |
| `profile` | `getProfile()` | Model82, selected link, optional cached INFO, clock/transport limitations and source policy |

The single bounded passive FIFO is consumed across getters/native `read()`. Different getters skip unmatched packets and do not replay measurements. Use events or native `read()` to retain mixed message order. An empty passive FIFO returns native `null`/common no-data status through the existing pull contract; it is distinct from a native command 05 `no-data` message. Apply consumer backoff rather than spinning a tight read loop. No history database or per-getter packet copies are created.

```ts
const native = meter.api.connection();
const clock = {
  year: 2026,
  month: 10,
  day: 30,
  hour: 9,
  minute: 5,
  second: 0,
};
const info = await native.getInfo(clock); // explicit00 request,includes clock
const latest = await native.getGlucose(clock); // explicit03 request,includes clock
// latest.reading.data is glucose or no-data;latest.request retains exact outbound bytes.
```

`createViatomBioland(options)` also exposes `ready`, `closed`, `metadata()`, `read()`, `stats()` and idempotent `close()`. Native `getInfo(clock)` returns `{data,frame,requestClock}`. Optional complete `expectedInfoPayload` is snapshotted and checked on every INFO. It includes battery/version/serial bytes, so use only when that entire body is independently known and expected. Metadata says `selected-link-info-pin` only after a matching INFO arrives; otherwise `selected-link`. Cached INFO and returned copies are isolated.

Native `getGlucose(clock)` returns `{reading,request,correlation:'host-request-window'}`. It arms one terminal waiter before writing and returns the first newly received03 glucose or 05 no-data. It does not replay old queued results. Countdown/other messages remain queued; the selected terminal result is delivered once to the requester. There is no wire request counter, so a live result in that window cannot be causally distinguished from a requested latest result. Timeout and abort close the session; old delayed results cannot satisfy a new operation on that closed connection. One native request at a time; overlap reports `busy`.

## Exact data and clocks

| Source command / minimum body | Exposed fields |
| --- | --- |
| 00 INFO /5 bytes | Version byte 0 with SDK dotted **decimal digits** (`255→2.5.5`), customer1, battery2, device type3, device code 4, all serial bytes 5..end |
| 03 glucose /8 bytes | Year2000+byte 0, month1, day2, hour3, minute4, uninterpreted byte 5, full unsignedLE16 glucose6..7, extensions |
| 02 countdown /2 bytes | Uninterpreted byte 0, SDK countdown byte 1, extensions; no fabricated measurement-success meaning |
| 05 no-data /any | Full native body, explicit `no-data` variant |
| 09 handshake /any | Raw native acknowledgement only; no authentication/session/clinical proof |
| Other /any | Original numeric command and opaque raw payload |

INFO customer labels0..6 follow source documentation:APPLE, AIAOLE, HAIER, NULL, XIAOMI, CHANNEL, KANWEI. Unknown codes remain raw plus `null` interpretation. Device types1/2 map to blood-pressure/blood-glucose; unknown values remain visible. Battery is documented0..100; values above100 are preserved and flagged. The model82 selection does not generalize acquisition to other Bioland blood-pressure products.

Serial decoding is strict UTF8; ASCII/control bytes 0..32 are trimmed only at the edges, matching Java trim on valid text. Non-ASCII whitespace and a UTF8 BOM are preserved. Invalid UTF8 yields `serial:null`, with all original bytes retained. The SDK would use replacement decoding; this library does not invent an identity from malformed bytes.

Glucose `valueMgDl` is the complete native 0..65535 word with unit`mg/dL`; no clipping, bit mask or automatic clinical validity inference. Documentation associates exactly 18 with Lo and 707 with Hi. `documentedBoundary` marks those exact words while retaining their original numeric value. It does not turn every value outside those points into a fabricated alarm. `valueMmolL` is derived native mg/dL divided by 18; `sdkValueMmolL` is the separate Java float32 projection. The native wire does not contain a second mmol/L sensor value. No display rounding to one decimal is applied.

Glucose clock fields are binary minute-resolution civil values, not BCD or UTC. `calendarValid` uses the shared allocation-free Gregorian validator; invalid fields are retained. There are no invented seconds, timezones or UTC conversions. Byte 5 remains `reservedRaw`, including 255. Frame host receipt time is separate from the device date; no sample cadence, loss or continuity proof is claimed.

Request clocks require integer Gregorian fields, years2000..2255 and seconds0..59. Outbound bytes are year−2000, month, day, hour, minute, second. INFO00 and latest03 requests are exactly 10 bytes:5A, total-length 10, command, six clock bytes, checksum. Responses are 55, u8 total length, command, payload, checksum. Checksum is `(2+sum(all bytes before checksum)) mod256`. Total4..255/body0..251. No native sequence/status field is invented.

## Bounds,lifecycle and server use

Fixed 255-byte decoder scratch; at most 64 KiB input and 256 frames per push. Supports split/coalesced notifications. Invalid headers, length, checksum and known-prefix lengths fail closed without unbounded accumulation/scanning. `reset()` erases parser bytes; close uses it through the canonical command session. A small O(1) passive ring defaults 32 packets/hard 4096 and 64 KiB/hard 4 MiB of retained typed-array backing bytes, including frame/payload/data/serial/extension copies. Capacity overflow is visible, not silent overwrite. Metadata is separately bounded by the maximum INFO body. An active native terminal waiter retains at most one bounded response, not an unbounded result stream.

`stats()` reports packets/bytes/received/delivered/discarded and pending parser bytes. Delivery releases queue accounting; abort/fault/close clear the ring and parser. Default timeout5s/hard 300s, close2s/hard 30s, write pause0..1000 ms. Granted link write bounds are respected. Shared link ownership prevents duplicate clients; forced-close quarantine remains in force. Close returns link evidence, partial bytes/discarded packets and `nativeAcquisitionStopped:false`:disconnect does not issue a documented acquisition stop. No native stop writer is established.

Browser/Capacitor GATT, command lifetime/ownership, bounded ring, calendar, pull API and typed-array RPC are shared existing primitives. This small low-rate decoder adds no per-packet promise/worker and no downloaded backend. [Worker demo/server](../../api/SERVER.md) can own acquisition and publish the same common handles over authenticated HTTP/socket routes. Native clock-bearing requests remain on the owner unless the host deliberately exposes a business route. The focused worker fixture covers both passive common readings and such an explicit owner request through the existing `pullDevice` server contract.

## Evidence and remaining scope

Pinned [manufacturer API documentation](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#bioland-bgm-bluetoothmodel_bioland_bgm) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.bioland` records12 public protocol/API class hashes and source decisions. Static public API/protocol javap inspection only; SDK not executed, installed, linked or redistributed. No private keys/resources used.

15 new main checks +33 affected AOJ/AP20 regressions =48; one new authenticated acquisition-worker HTTP +two worker regressions =3. Strict consumer hints cover glucose/no-data discrimination, clock requirements, source frames and rejection of unsupported getters/history/transport profiles. Independent Python struct/reference parity covers all 65536 native glucose/double/SDK-float rows and 512 clock-bearing request vectors across all 256 year bytes. Additional checks cover every INFO/countdown byte, malformed UTF8, raw calendars, split/coalesced frames, GATT grants, counts/bytes, pins, cancel/deadline/busy/close.

Remaining:physical/current-firmware/mobile/sustained-recovery acceptance, README1003 route reconciliation, clock request effect, causal request/live attribution, other Bioland models and any unestablished complete-history/settings/stop/private-auth route. Only the source-defined latest reading and passive measurement data are claimed. No whole-history snapshot or medical validity is inferred. Priority 1 remains last; group 14 continues with PC-100 next.
