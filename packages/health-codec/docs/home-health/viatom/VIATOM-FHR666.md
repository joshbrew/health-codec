# FHR-666(BLE) status and raw audio

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Exact frame format and length quirk](#exact-frame-format-and-length-quirk)
- [Complete source status and audio data](#complete-source-status-and-audio-data)
- [Familiar handles and native access](#familiar-handles-and-native-access)
- [Bounds,lifecycle and worker/server use](#boundslifecycle-and-workerserver-use)
- [Source,validation and remaining work](#sourcevalidation-and-remaining-work)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="FHR666 connected monitor"> Selected **FHR-666(BLE) / SDK model28**, profile `fhr666-sdk139`. Independent passive BLE acquisition of complete status and source audio bytes. This source has no working query/control API,documented audio encoding or native sample clock. Physical/current-firmware/mobile acceptance remains priority1,last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomFhr666Device } from 'health-codec/local/viatom/fhr666';

const meter = createHealthApi({
  meter: viatomFhr666Device(
    { heartRate: true, audio: true, events: true, profile: true },
    {
      profile: 'fhr666-sdk139',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
      // expectedDeviceNameBytes: knownFourSourceNameBytes,
    },
  ),
}).device('meter');
await meter.start({}); // Subscribe only;zero native writes.
// Use events/native read for a lossless ordered mixed info/audio stream:
const next = await meter.api.connection().read();
if (next?.data.kind === 'audio') saveSourceAudio(next.data.raw, next);
if (next?.data.kind === 'info') saveStatus(next.data, next.frame.raw);
// Or select the familiar getters when filtering other packet types is intended:
const audio = await meter.getAudio();
if (audio.status === 'ok') {
  saveEncodedBytes(audio.data.audio.raw, audio.data.audio.startByteIndex);
}
await meter.disconnect();
```

The meter's ordinary physical workflow must produce reports. No startup/clock/poll/measurement/history request is synthesized. Choose exactly one already authorized Web Bluetooth/Capacitor structural `device` or host `openLink(signal,fail)`; selected link/source and optional4-byte name pin are snapshotted before I/O.

| Role | UUID |
| --- | --- |
| Service | `0000ae30-0000-1000-8000-00805f9b34fb` |
| Command | `0000ae01-0000-1000-8000-00805f9b34fb` |
| Notification | `0000ae02-0000-1000-8000-00805f9b34fb` |

Grant this exact service before opening. The command UUID is retained for source correspondence; the selected SDK's manager queues no setup writes, and info/time/getRtData/file/reset/factory methods are stubs. There is no native writer, volume/stream control or query interface. No GATT/model/firmware fallback or automatic discovery is performed.

## Exact frame format and length quirk

| Offset | Field |
| --- | --- |
| 0..1 | `A5 5A` header |
| 2 low4 bits +3 | Unsigned 12-bit `declaredLengthRaw=((byte2&15)<<8)|byte3` |
| 2 high4 bits | `lengthFlagsRaw`, retained without guessed meaning |
| 4 | Unsigned command |
| 5..physical-end-3 | Complete payload |
| Final2 bytes | Unparsed `trailerRaw` |

Normally physical size is `4+declaredLengthRaw`. **When declared length is 15, the SDK adds one physical byte, so size is 20 rather than 19.** Both the source dispatcher and payload extractor are followed. The payload therefore has 13 bytes for declared15, as it also does for declared16. `length15ExtraByte` records that exact branch. No alternative earlier/probing layout is added.

Minimum declared length 3 yields a7-byte frame; maximum 4095 yields4099 bytes. The source scans for headers; this bounded independent reader accepts an explicitly aligned split/coalesced stream and fails closed on unexpected header/invalid length/cap overflow instead of guessing a resynchronization boundary. Embedded header bytes within audio remain ordinary payload. Duplicate valid packets remain readable.

`integrity:'header-length-only-no-checksum'` describes **the checks actually established**, not proof that the wire trailer has no integrity scheme. The SDK does not validate a checksum, trailer, upper flags or counter. Both trailer bytes and the entire original frame remain available for future verified interpretation. The frame's raw bytes are authoritative when decoding; inconsistent command/length/flag metadata is rejected.

## Complete source status and audio data

Command 04 with at least 11 payload bytes produces `ViatomFhr666Info`:

| Payload offset | Typed field | Source meaning/limits |
| --- | --- | --- |
| 0 | `unparsedPrefixRaw` | Preserved byte |
| 1..4 | `deviceNameBytes`, `deviceName` | Four original name bytes; source signed-Java-byte-to-char projection, without trim |
| 5..6 | `unparsedMiddle` | Both preserved bytes |
| 7 | `heartRateRaw` | Unsigned byte; documented60..240 |
| 8 | `volumeRaw` | Unsigned byte; documented0..6 |
| 9 | `strengthRaw` | Unsigned byte; documented0..2 |
| 10 | `batteryLevelRaw` | Unsigned byte; documented0..6 |
| 11..end | `extensions` | All remaining bytes, including length 15's extra physical content |

All original values0..255 survive. `outsideDocumentedRange` independently flags each source range; it does not clamp, discard or diagnose values. Volume and battery levels are not converted to percentages. No validity/sentinel/clinical interpretation or measured cadence is invented. The common heart-rate payload uses `unit:'native-hr-byte'` and retains the complete correlated `parameters` object. The inspected wire/API contract does not establish an independent calibrated-unit mapping.

The source name helper converts Java signed bytes directly to chars:0x80 becomes U+FF80 and 0xFF becomes U+FFFF. It is not UTF8/Latin1 and performs no trimming. `deviceNameEncoding:'sdk-signed-byte-java-char'` makes that projection explicit; every original name byte is preserved. The canonical `sdk-text.ts` primitive is shared with PC100/PC300, whose separate trim policies remain unchanged.

Command 0A produces `ViatomFhr666Audio` with the **entire unedited payload** under `raw`. `encoding:'unspecified'`, `sampleRateHz:null`, `channels:null` remain explicit. Empty audio payloads are legal. No PCM/ADPCM/MP3 inference, resampling, automatic playback, WAV header or filtering is added. Applications need a verified audio specification before interpreting these bytes as samples.

Other commands and command 04 with a short payload remain typed `opaque` records, with command, complete raw payload and reason`unknown-command` or`short-info`. The SDK logs/drops short info; this API preserves it without fabricating status/default values. Opaque records do not replace the latest complete status metadata.

Every reading retains full `frame`, native `data`, source user/connection/device identity, host record `index` and host receipt `clock`. Audio also has `audioStartByteIndex`, the number of previously retained audio payload bytes. It is **an encoded-byte cursor**, not a device sample/time/loss counter. Device UTC, cadence, channel timing, loss, continuity and provenance are unestablished. No interpolation or duplicate suppression runs.

## Familiar handles and native access

| Selection | Getter | Typed data |
| --- | --- | --- |
| `heartRate` | `getHeartRate()` | Single Uint8 value, native unit, complete correlated status parameters, host receipt basis, null nominal rate |
| `audio` | `getAudio()` | Complete raw audio payload, unknown encoding/rate/channels, encoded `startByteIndex` and explicit continuity/clock basis |
| `events` | `getEvents()` | `viatom/fhr666-report` event with native command/channel plus full native reading |
| `profile` | `getProfile()` | Literal model/SDK28/profile, selected/reported identity, latest complete status and configured resource limits |

`.api.connection()` is the single native-tools property. `createViatomFhr666(options)` exposes `ready`, `closed`, `read()`, `metadata()`, `stats()`, `close()`. Empty `read()` returns null without waiting/polling; consumers should back off rather than spin. Only chosen common methods appear in hints. Common getters and native reads use **one FIFO**; a filtered HR/audio getter can consume intervening records of another kind. Use events/native reads to retain the full ordered mixed stream. Profile reads snapshot metadata without consuming packets.

The selected link ID is checked before I/O. Optional `expectedDeviceNameBytes` must contain exactly 4 bytes and is copied/checked on each complete info report. The first accepted name bytes are also pinned for the connection; later changes fail before delivery. A reported product name is **not a device serial or authenticated identity**, and different physical units may report the same name. `reportedDeviceNameBytes`/`lastInfo` stay null before the first complete info report; metadata returns defensive copies. No native identity query is implied by those fields.

## Bounds,lifecycle and worker/server use

Fixed parser scratch defaults/hard 4099 bytes, configurable`maxFrameBytes`7..4099. At most 64 KiB input and 256 complete frames per push. One O(1) ring defaults 64/hard 4096 records and 1 MiB/hard 64 MiB retained-byte budget. Accounting charges frame raw+payload+2-byte trailer, data raw, and for complete info the 4-byte name, 2-byte middle, extensions and 2×name UTF16 length. The 20-byte length 15 status fixture charges64 bytes; audio payload3 bytes charges18. Counts/fixed field sizes separately bound object overhead; this is a data budget, not exact JavaScript heap measurement.

Metadata separately retains a fixed 4-byte reported name, optional4-byte expected pin and one latest-complete info snapshot. The latter is bounded by 8187 data/string bytes at the maximum reviewed frame length; caller-returned snapshots are outside the retained queue budget. Dequeue releases queue accounting; overflow faults visibly without overwriting records. `stats()` reports queued frames/bytes, received/delivered/discarded records, parser pending bytes and retained audio-byte cursor.

Default open/setup timeout5000/hard 300000 ms; close2000/hard 30000 ms. Abort/fault/close clear queues/parser, while bounded last-info metadata remains a snapshot. Close is idempotent and reports partial bytes, discarded records, forced/link-close evidence and `nativeAcquisitionStopped:false`. No stop is sent or physical shutdown attested. Shared link ownership/forced-close quarantine is reused. There is no SDK/backend download, poll/reconnect loop or per-packet worker/promise added to decoding.

The [worker demo/server](../../api/SERVER.md) can own acquisition and serve the same common request/response handles over authenticated HTTP/socket routes. Native data stays owner-scoped. The focused actual acquisition-worker HTTP fixture carries source identity, status/raw frame fields, length 15, trailer bytes, opaque records and unknown-encoding audio/byte indices. Browser imports do not load Node, Android or vendor backends.

## Source,validation and remaining work

Pinned [manufacturer FHR-666 section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#fhr-666ble-bluetoothmodel_fhr) and [SDK1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256`a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.fhr666` records8 public API/protocol class hashes and exact registry/manager/parser/data/helper/stub evidence. Static javap only; SDK not installed, executed, linked or redistributed. No private resources/keys accessed.

15 new focused+35 affected main regressions=50 pass; one new+two related acquisition-worker HTTP checks=3. Strict consumer hints cover status/audio/opaque unions, SDK28 metadata, raw frames, nullable audio rate/channels and omitted query/control/PCM interfaces. Independent Python parity covers65536 status/name/scalar rows and 4093 complete audio/length/flag/trailer rows. Focused checks include every split/coalesced packet, all 12-bit lengths/all command/name-byte values, source ranges, empty/embedded-header audio, opaque short info, strict caps/reset/finish, granted GATT, metadata/name pins, exact queue charges, abort/deadline/fault ownership and cleanup quarantine. PC100/PC300 regressions cover the extracted SDK text primitive.

Remaining:physical/current-firmware/mobile/Capacitor/bonding/sustained audio-throughput/recovery acceptance; verified audio encoding/sample format/rate/channel contract, ignored trailer/flag/prefix/middle/extension meanings, source unit/calibration/validity/clock/continuity and other firmware/model routes. The FHR666 group 15 branch is implemented; see the [support audit](VIATOM-SUPPORT.md) for current ordered progress. Physical/account acceptance stays priority 1, last.
