# Openwater Open-LIFU native observations

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal use](#minimal-use)
- [One native format](#one-native-format)
- [Observation views](#observation-views)
- [Source, licensing and runtime boundaries](#source-licensing-and-runtime-boundaries)
- [Verification and next work](#verification-and-next-work)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/serial.svg" width="28" height="28" alt="Native serial packet protocol">

**Priority 9 / ultrasound exporters / Open-LIFU: selected baseline 3/3 complete.** This guide describes packet decoding and typed observations. For setup, getters, native queries, callbacks and workers/gateways, use the [serial access guide](OPENLIFU-SERIAL.md). [Owned folder](../../src/integrations/openlifu/README.md) · [original codec receipt](../../evidence/audits/openlifu-audit.json) · [source pin](../../src/integrations/openlifu/source.json) · [provenance](../../src/integrations/openlifu/NOTICE.md) · [ultrasound queue](ULTRASOUND.md).

## Minimal use

```js
import {
  decodeOpenLifuPacket,
  decodeOpenLifuObservation,
  createOpenLifuDecoder,
} from 'health-codec/local/openlifu';

const packet = decodeOpenLifuPacket(nativePacketBytes);
const view = decodeOpenLifuObservation(packet, {
  component: 'transmitter',
});
if (view.kind === 'temperature') {
  console.log(view.sensor, view.value, view.bits, view.unit);
}
console.log(view.packet.payload, view.packet.raw); // Unedited owned bytes.
```

`nativePacketBytes` comes from the caller's authorized device-side capture. The library does not open a chooser, connection, SDK, simulator or Python process. It sends no commands. The component must be explicitly selected as `transmitter` or `console`; the packet address is not component/firmware detection or an authenticated hardware identity.

For fragmented captures:

```js
const decoder = createOpenLifuDecoder({ maxPayloadBytes: 4096 });
const consumed = decoder.feed(nativeChunk, (packet) => {
  saveNativePacket(packet); // Caller-supplied synchronous callback.
  return false; // Stop after this packet;retain nativeChunk.subarray(consumed) yourself.
});
// Feed only the unconsumed suffix next;no extra internal packet queue is created.
decoder.close();
```

The callback runs synchronously. Do not read `consumed` from inside it; that value is returned after callback completion. A callback may return false to stop exactly at a packet boundary. For asynchronous work, stop, await the work outside `feed()`, then feed the remaining suffix. Do not pass an async callback expecting it to be awaited by this low-level synchronous codec; the awaited common/native device layer is available in the serial access guide. `close()` releases scratch storage and preserves already delivered packet snapshots. Reentrant `feed()` is rejected.

## One native format

| Byte offset | Native field |
| --- | --- |
| 0 | AA start marker |
| 1–2 | uint16 packet ID, big-endian |
| 3 | packet type |
| 4 | command byte |
| 5 | address byte |
| 6 | reserved byte |
| 7–8 | uint16 payload length, big-endian |
| 9… | exact payload |
| After payload | uint16 CRC, big-endian, then DD end marker |

Overhead is 12 bytes. The selected SDK sanity limit is 4096 payload bytes; this is the selected software contract, not a claim about every firmware's theoretical wire limit. `OpenLifuLimits.maxPayloadBytes` can narrow it, including zero for empty-payload packets. `maxChunkBytes` limits incremental input to 65536 bytes by default, at most 1 MiB. The decoder keeps one fixed `maxPayloadBytes +12` scratch buffer and no history queue. CRC is CCITT-FALSE: polynomial1021, seedFFFF, no reflection/final XOR, covering bytes 1 through8 plus payload. Start/CRC/end bytes are excluded.

Length drives framing: embedded AA/DD bytes are legal payload, not separators. A direct decode requires exactly one complete packet; trailing bytes, incomplete payloads and invalid markers/CRC are rejected. Incremental framing requires alignment at an AA packet boundary and fails closed on corrupt framing. There is no blind resynchronization, implicit discard/retry or acquisition scheduling. `OpenLifuError` supplies a typed code and, where available, an owned malformed prefix/frame. Diagnostic copies are bounded even for oversized input. Invalid caller options/chunks are rejected before consumption.

`OpenLifuPacket` retains ID/type/command/address/reserved/length/CRC and the exact owned raw bytes. Its payload is a view into that raw snapshot; modifying it is caller-owned. It never aliases an input Node Buffer or the decoder's scratch/unread input. Packet IDs wrap natively at 16 bits; the decoder's packet counter is a host count, not a device clock.

## Observation views

Only `OW_RESP` (`E3`) receives command-specific payload interpretation. Request, unsolicited `OW_DATA`, other packet types and unknown commands stay `opaque`, with the same native packet. `OW_ERROR` (`EF`) yields `device-error` with the exact reserved sub-error byte; it is not converted to an SDK exception or clinical state. ACK/NAK (`E0`/`E1`) remain explicit packet acknowledgments, not proof of acquisition stop or durable storage. Known malformed payloads yield `malformed` with an expected-shape hint and all original bytes.

| Component / command hex | Typed output and native shape |
| --- | --- |
| Both /02 version | Three bytes → native triplet; other nonempty data → strict UTF8 text, with padding/NUL/BOM retained. Empty/invalid UTF8 has explicit encoding state; no invented v0.0.0 fallback. |
| Both /05 HWID | First 12 bytes and unedited suffix; no formatting/base58 or authentication inference. |
| Transmitter /06, 07 | Core/ambient little-endian float32 temperature, at least 4 bytes; suffix retained. |
| Transmitter /14 | Native UTF8 trigger JSON object, expected typed fields and unknown extensions. No reciprocal frequency conversion, boolean coercion or generated trigger plan. |
| Transmitter /1A, 2C | Native module-count byte and suffix; source command remains visible, with no automatic fallback. |
| Transmitter /1B, 1E, 29 | Native module-mode/delay-profile/pattern-profile byte and suffix. Unknown values are retained, not clamped to documented selections. |
| Transmitter /50 | Count/index/chip/profile bytes; three uint32 LE CRCs; byte-length-prefixed ASCII ID; optional uint32 train counts, signed int16 thermal counts, module extension and suffix. |
| Transmitter /55 | Slots/free bytes, uint16 LE slot/blob sizes and suffix. |
| Console /37, 38 | Primary/secondary little-endian float32 temperature, exactly 4 bytes. |
| Console /32 | Little-endian float32 voltage, exactly 4 bytes. |
| Console /3A | Native fan-duty byte and suffix, without clamping. |
| Console /3D, 3E | HV/12V reserved byte; only 0/1 project to off/on, other values remain unknown. No power command is sent. |
| Console /3C | Native reserved RGB state byte; no effect/safety state inference. |
| Console /40 | Exactly 80 bytes:8 uint16 LE raw ADC values, 8 float32 LE voltages, 8 float32 LE converted voltages. Each channel retains both float bit patterns. |
| Console /44 | Empty means no preset table. Otherwise count/index/selected bytes, uint32 LE settings CRC, five LE float32 values, length-prefixed ID and suffix. FF selected sentinel stays as `selectedRaw`, with `selectedIndex:null`; native applied-voltage float is retained even then. |

These are 21 distinct command opcodes across the selected component contexts. The raw packet always remains alongside the view. Direct float decoding is unrounded, including NaN, infinities, signed zero and their source bit patterns. Preset thermal values remain signed raw counts with `countsPerDegC:10`; they are not silently converted or rounded. Truncated declared IDs/count arrays and partial optional thermal pairs become malformed views instead of being silently shortened. The unknown leading byte of the transmitter module extension remains in `extra` and the raw packet.

TypeScript returns `OpenLifuObservation<'console'>` or `OpenLifuObservation<'transmitter'>` from the selected context. Discriminated `kind` hints expose the relevant fields and exclude the other component's preset/monitoring structures. Every exported type has source-layout notes. Unknown SDK configuration/register/preset-write/data commands remain native packets; they are not claimed as implemented control APIs.

## Source, licensing and runtime boundaries

The hardware protocol source is [openlifu-sdk commit85240fce](https://github.com/OpenwaterHealth/openlifu-sdk/tree/85240fce9d9712a5510423ceca77741481758295), October 27, 2026. The packet class, configuration constants and component/transmitter/HV parsing code were reviewed. The separate planning/database source is [openlifu-python commitb3440921](https://github.com/OpenwaterHealth/openlifu-python/tree/b344092119936e8daa2f14e37f52ea02477637bd), October 26, 2026; its native data models and database serialization inform the completed file-import route. Both pinned repository LICENSE files declare Apache-2.0. This does not assign a license to other Openwater firmware/hardware layers.

The pinned SDK's pyproject requires Python>=3.12; the planning package requires>=3.10 and has separate scientific dependencies. General documentation tables may describe older/different layer requirements. **Neither Python package is needed by this codec**, and neither is installed, imported or bundled. No firmware, serial/USB driver, NumPy/Pandas, Slicer, GPU simulator or native library is loaded. This is telemetry/configuration observation, not acoustic RF/IQ/image acquisition or planning execution. The public [Openwater architecture](https://docs.openwater.health/openlifu/software/) describes those separate layers and local JSON/binary database files.

The selected protocol/profile is source-pinned, not a physical firmware or medical compatibility guarantee. Source-reported mode names, IDs, preset fields and flags do not assert regulatory clearance or clinical suitability. No transmit, arm, HV/preset changes, reset/DFU or calibration writes are implemented. Codec functions do no I/O; the [serial workflow](OPENLIFU-SERIAL.md) adds explicitly requested read queries.

## Verification and next work

Seventeen focused tests cover framing, CRC, buffers, all relevant view shapes, malformed payloads, native special values, unknowns and source ownership. A65,537-packet streaming window crosses packet-ID wrap with fixed 16-byte scratch under a narrowed4-byte payload limit, then releases it to zero. Strict component-specific consumer hints pass.

An independent reference check executes only the separately fetched, hash-checked upstream pure `OWUartPacket` class, with two framing constants. Its512 synthetic packets cover1,062,319 exact bytes and 7-byte fragmentation; Python `binascii.crc_hqx` independently agrees. The SDK package and hardware/scientific dependencies are never initialized. An actual browser module worker and fresh offline core-only package install pass. A selected browser bundle contains only this device codec, no backend or other device profile. Manufacturer Python source stays outside the distributable package.

The queue remains on Open-LIFU:

1. **Complete:** source boundary, native UART/CRC and component-specific response types/views.
2. **Complete:** common/native read-only serial workflow, query correlation/callbacks and worker/HTTP gateway composition, preserving native port access on `.api`. See [serial guide and evidence](OPENLIFU-SERIAL.md).
3. **Complete:** native protocol/session/run/database JSON/log imports and binary-reference boundaries, plus [final resource/package audit](OPENLIFU-AUDIT.md).

Physical USB/UART, firmware, module routing, actual responses and operator/site acceptance remain priority 1, last. The selected observational baseline is complete; ultrasound-wide and physical acceptance remain separate.
