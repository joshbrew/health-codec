# LEM1 read-only local status

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Complete frame contract](#complete-frame-contract)
- [Every status and response field](#every-status-and-response-field)
- [Exact read-only queries](#exact-read-only-queries)
- [Common and native handles](#common-and-native-handles)
- [Resource ownership, workers and acceptance](#resource-ownership-workers-and-acceptance)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="LEM1 connected wellness device"> Selected **LEM1 / SDK model 27**, profile `lem1-sdk139-readonly`. The reviewed product reports battery and heating/massage configuration. It does not supply ECG, PPG, temperature measurements or other sensor waveforms in this contract. This baseline exposes complete read-only status/battery queries and observed reports, with typed native data, common profile/events and bounded acquisition. No SDK/backend runtime is installed or bundled. Physical/current-firmware/mobile acceptance remains priority 1, last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomLemDevice } from 'health-codec/local/viatom/lem';

const massager = createHealthApi({
  massager: viatomLemDevice(
    { profile: true, events: true },
    {
      profile: 'lem1-sdk139-readonly',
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
}).device('massager');
await massager.start({}); // Subscribe only; no native command on setup.
const profile = await massager.getProfile(); // One explicit read-only status query.
if (profile.status === 'ok') {
  const info = profile.data.profile.info;
  saveCurrentSettings(info, profile.raw);
  // info includes battery, exact heat byte/SDK boolean, mode, level and duration.
}
const battery = await massager.api.connection().getBattery();
saveBattery(battery.data, battery.frame, battery.source);
await massager.disconnect();
```

Supply exactly one authorized structural Web Bluetooth/Capacitor `device` or host `openLink(signal, fail)`. The selected host link and snapshotted source identifiers are checked; the source supplies no native serial/name/authenticated identity. Grant the service below before opening. There is no automatic discovery, polling, clock sync, therapy command or settings write.

| Role | UUID |
| --- | --- |
| Service | `0000ffb0-0000-1000-8000-00805f9b34fb` |
| Command characteristic | `0000ffb1-0000-1000-8000-00805f9b34fb` |
| Notification characteristic | `0000ffb2-0000-1000-8000-00805f9b34fb` |

`viatomLemGatt` is frozen. This FFB0/FFB1/FFB2 route differs from AP20's duplex FFB2 route; the shared service is not a model or protocol identifier. No fallback decoder or characteristic probing occurs. The source manager leaves its request queue unchanged. Its clock, realtime, files and reset functions are stubs. The reviewed data baseline does not expose heating, massage, switch, reset, arbitrary-write or factory functions.

## Complete frame contract

| Full-frame offset | Content |
| --- | --- |
| 0–1 | Header `55 AA` |
| 2–4 | Three uninterpreted bytes, retained as `headerReservedRaw` |
| 5 | Unsigned command byte |
| 6 | Unsigned payload length, 0–255 |
| 7 onward | Exactly the declared payload bytes |
| Last two bytes | `trailerRaw`, preserved without receive-side validation |

Physical frame size is `payloadLength + 9`, maximum 264. Frame and decoded payload copies remain available as `frame.raw`, `frame.payload` and `data.raw`. The SDK checks header/length but does not validate either incoming trailer byte or the reserved header. Integrity is explicitly `header-length-only-no-trailer-validation`; neither a verified checksum nor a sequence counter is inferred from those bytes.

`createViatomLemDecoder(maxFrameBytes?)` uses fixed scratch storage, supports aligned fragmented/coalesced/duplicate reports and exposes `bufferedBytes`, `finish()` and `reset()`. Unlike the SDK's scan/recursive path, it rejects unexpected headers without speculative resynchronization. Header-looking bytes inside payloads are data. Limits are 64 KiB input and 256 complete frames per push; frame capacity defaults to/hard-caps at 264, minimum 9.

## Every status and response field

### Command 0x81: current status

The payload must contain six bytes. The SDK admits five, then its status constructor reads byte 5: this independent decoder fixes that out-of-bounds edge. A short unsolicited status remains an opaque record; a short answer to an active status query fails the query and closes the connection.

| Payload offset | Native field | Projection |
| --- | --- | --- |
| 0 | `reservedRaw` | Source-ignored byte; no switch/identity meaning invented |
| 1 | `batteryRaw` | Full unsigned byte, advertised 1–100 percent; separate `batteryOutsideDocumentedRange` |
| 2 | `heatModeRaw` | Full unsigned byte; SDK `heatMode` is true **only for exactly 1** |
| 3 | `massageModeRaw` | 0 vitality, 1 dynamic, 2 hammering, 3 soothing, 4 automatic; `massageMode` is null for other codes |
| 4 | `massageLevelRaw` | Full unsigned byte, advertised 0–15; separate `massageLevelOutsideDocumentedRange` |
| 5 | `massageTimeRaw` | Code 0 →15, 1 →10, 2 →5 configured minutes; other codes →null |
| 6 onward | `extensions` | Exact uninterpreted suffix |

`heatModeOutsideDocumentedRange` marks values above 1 while preserving the SDK's false projection for those values. Battery and level are not clamped. Duration is configured treatment length, not elapsed/remaining time or a timestamp. Unknown enums are not assigned a default. Native `raw` preserves every byte even when an SDK boolean or enum view loses information.

### Other observed commands

| Command | Data | Exact handling |
| --- | --- | --- |
| 0x01 | Device-switch report | Source only logs it; retain as opaque `device-switch-unparsed` |
| 0x02 | Battery | First unsigned payload byte, advertised 1–100; retain range flag and suffix |
| 0x03 | Observed heat setting | First raw byte and exactly-one boolean; separate range flag |
| 0x04 | Observed massage mode | First raw byte and nullable mode label |
| 0x05 | Observed massage level | First raw byte and range flag; no clamping |
| 0x06 | Observed duration | First raw code and nullable configured minutes |
| Other | Unknown report | Opaque `unknown-command` with command and full payload |

Known scalar commands with no payload remain opaque `short-scalar`; short status uses `short-info`. Setting reports are discriminated by `field`, with `valueRaw`, projected `value`, `raw` and `extensions`. They describe received observations, not proof that this receiver initiated an actuation or that a setting was successfully applied. They do not mutate a cached status snapshot.

## Exact read-only queries

`encodeViatomLemQuery('info' | 'battery')` accepts only these two selectors. Native `getInfo()` sends command 0x80 with no payload and awaits 0x81; `getBattery()` sends command 0x02 with payload `00` and awaits 0x02. Complete source packets are:

- Status: `55 aa 00 00 00 80 00 c7 fe`
- Battery: `55 aa 00 00 00 02 01 00 2d fe`

The request constructor uses CRC-8 polynomial 0x07, init 0, over the header/payload **plus the still-zero checksum slot**, excluding the last byte, then writes the checksum and final `FE`. This source quirk differs from simply checksumming the prefix before the checksum slot. It reuses canonical `viatomCrc8`; the source table and both exact packets are independently checked. The receive path does not establish the same trailer interpretation, so incoming trailers stay opaque.

Only one explicit query is active at a time. Matching uses the source command, not a fabricated transaction ID. An unsolicited same-command report cannot be distinguished from a reply by this protocol. Preserve that limitation when interpreting freshness. Other commands arriving during a query remain in the unsolicited FIFO. Query responses go directly to the query caller and are not replayed into events. Queries use the shared serialized owned lifetime, deadline, abort and cleanup machinery; no retry/poll loop is introduced.

## Common and native handles

`viatomLemDevice({profile:true, events:true}, options)` exposes typed `getProfile()` and `getEvents()` selections. Profile performs one status query per call and returns metadata plus complete `info`, with the original queried record in `raw`. Events consumes the passive unsolicited FIFO and preserves complete status/battery/setting/opaque records. Sensor methods are absent from concrete type hints; unsupported generic runtime requests report unsupported.

The sole native property is `.api.connection()`: `ready`, `closed`, `getInfo()`, `getBattery()`, `read()`, `readBatch(limit?)`, `metadata()`, `stats()` and `close()`. `getInfo()` and `getBattery()` return concretely typed complete `ViatomLemReading` records. No `.specific` alias or alternate data schema is introduced.

```ts
const native = massager.api.connection();
// Drain passive observations from your existing worker/scheduler loop.
const records = await native.readBatch(64);
for (const record of records) persistNative(record);
```

Single and batch reads share one unsolicited cursor with events. Empty single reads return null; empty batches return []. Batch limits are 1–256, default 64; they drain currently retained records, wait for readiness once and never wait for a full batch. Invalid limits do not close the connection. No hidden prefetch, duplicate metric queue, polling timer or per-record read promise is added.

Each record has source ownership identifiers, a host projection/delivery `index` and host-receipt UTC milliseconds. The index spans queried and unsolicited records as they are projected, not a native arrival counter across both paths. There is no native clock, cadence, sample count, continuity, elapsed duration or clinical measurement inferred from these settings.

## Resource ownership, workers and acceptance

Unsolicited retention uses the canonical O(1) ring: default 128/hard 4096 records and default 1 MiB/hard 64 MiB array budget. Every retained frame raw/payload/reserved/trailer and decoded raw/suffix backing array is charged. The seven-byte status fixture charges 36 bytes; a one-byte opaque report charges 17. Object overhead is not included in array-byte accounting. Fixed decoder scratch and one active query response are separately bounded by the 264-byte frame limit; query results are caller-owned, not retained in a hidden cache. Overflow, framing fault and cancellation clear the queue. Close is idempotent, reports discarded records/partial bytes and releases the owned transport; `nativeAcquisitionStopped:false` does not attest device shutdown.

The independent parser/query layer has no runtime dependency. Browser/Capacitor callers inject their authorized device binding. For host ownership, supply a link in the optional [acquisition-worker server](../../api/SERVER.md), exposing selected profile/events through authenticated HTTP/socket routes. No native backend is downloaded by the main-package import; the tested worker fixture preserves source ownership, query/raw fields, unknown codes and typed byte arrays.

Pinned [manufacturer README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and [SDK 1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.lem` records ten public protocol/API class hashes and the archive-to-classes chain: registry27, correct handler/manager, frame/status/request constructors, checksum/unsigned helpers and LemData. Static javap inspection only; no SDK execution/linking/redistribution or private-resource/key access.

Validation: 15 new focused main checks plus 29 related VTM20F/AP20 regressions (44), one new authenticated worker HTTP check plus two worker regressions (3), strict public consumer hints, 65536 independent Python status rows, all 256 source CRC entries and two exact query vectors. Synthetic fixtures also cover every command/scalar byte, all payload lengths, five-byte status handling, fragmented/coalesced records, queue accounting, query exclusion, abort/deadline and shared ownership quarantine.

Remaining: physical/current-firmware/mobile/Capacitor/bonding/recovery acceptance; native trailer integrity/identity/timing, other firmware/radio formats and any separately authorized actuation contract. Native histories/logs/waveforms are not supplied by the inspected source. Current progress is in the [support audit](VIATOM-SUPPORT.md), generated queue state coming from the authoritative backlog.
