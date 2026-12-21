# Novint Falcon / libnifalcon protocol tools

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Exact source boundary](#exact-source-boundary)
- [Response format and typed data](#response-format-and-typed-data)
- [Fragmentation,USB status and bounded work](#fragmentationusb-status-and-bounded-work)
- [Command representation and source discrepancies](#command-representation-and-source-discrepancies)
- [Native setup and threading findings](#native-setup-and-threading-findings)
- [Verification and regeneration](#verification-and-regeneration)

</details>
<!-- end guide navigation -->

Stage 1/4 implements independent browser/Node-compatible packet tools and a pinned source audit. It does not open USB/serial devices, load firmware, start native threads or dispatch motor commands. A separate [optional Windows FTD2XX owner](../../../health-codec-node/NOVINT-FALCON.md) now implements explicit zero-command monitoring with preloaded firmware. Native stage 2/4 now includes both FTD2XX and libusb monitoring owners; common handles are now implemented through the separate /device entry; authenticated server/resource review is complete for the selected monitoring baseline.

```js
import {
  decodeNovintFalconFrame,
  NovintFalconFrameDecoder,
  decodeNovintFalconUsbPacket,
  encodeNovintFalconCommand,
  novintFalconContract,
} from 'health-codec/local/novint-falcon';

// Payload supplied by your explicitly configured transport,after FTDI status removal.
const parser = new NovintFalconFrameDecoder();
for (const frame of parser.push(payloadBytes)) {
  console.log(frame.encoders, frame.gripMask, frame.homingMask, frame.raw);
}
// If this is exactly one raw native USB transfer (2..64 bytes):
const usb = decodeNovintFalconUsbPacket(rawUsbTransfer);
const frames = parser.push(usb.payload); // usb.modemStatus remains available separately.

// Pure data construction only;this function sends nothing.
const zeroPacket = encodeNovintFalconCommand({ motorCommands: [0, 0, 0] });
```

The public entry has no FTDI, libusb, libnifalcon, firmware, Node or worker dependency. You can register the decoder in your own serial/USB pipeline without installing a backend. Drivers/firmware/permissions remain transport-specific; the bytes alone do not establish a browser-accessible device or a calibrated measurement.

## Exact source boundary

The inspected primary source is [libnifalcon commit f7c727aa24403ea10dc1507d7d396eeb7d55564a](https://github.com/libnifalcon/libnifalcon/tree/f7c727aa24403ea10dc1507d7d396eeb7d55564a). Its CMake metadata declares1.0.2. `source.json` pins31 header/implementation/build/document/license files and the archive hash. `novintFalconContract` records37 native enum facts, 13 reviewed operation effects, packet/transport facts and source pointers. These are C++ API facts, not an executable C ABI or guessed DLL symbol binding.

The wire profile `libnifalcon-f7c727aa-novint-sdk` identifies the inspected formatter implementation. It does not claim that a particular firmware image/version is currently installed. Upstream contains both open-source library material and separately supplied firmware/SDK/dependency license texts. No upstream implementation, firmware image/header, FTDI/libusb library or driver ships in this package. The test-only reference build uses separately supplied source and does not link a communications backend. See the owned [source manifest](../../src/integrations/novint-falcon/source.json) and [NOTICE](../../src/integrations/novint-falcon/NOTICE).

## Response format and typed data

Each selected response is exactly 16 bytes:byte 0 `<`, bytes 1..12 three signed 16-bit encoder values in least-significant-nibble-first order, byte 13 buttons/homing, byte 14 unknown, and byte 15 `>`. Encoder nibbles are offset by 0x41 and therefore lie in A..P. Counts remain native integers; there is no axis/sign inversion, unwrapping, distance conversion or kinematic calculation.

`NovintFalconFrame` includes:

- `encoders`:readonly three-number tuple, each -32768..32767.
- `gripMask`:low four status bits; `buttons` exposes the upstream four-button grip's plus/forward/center/minus masks.
- `homingMask`:three reported encoder bits; `allEncodersReportedHomed` means only that all three bits are set.
- `status`:original encoded byte and its byte-minus0x41 value.
- `unknownByte14`:every possible byte, including NUL, `<` and `>`, preserved without interpretation.
- `raw`:owned exact16-byte packet; no C-string truncation or UTF-8 replacement.

The selected known status layout covers values0..127 before the 0x41 offset; the encoded byte can reach0xc0 and is not necessarily ASCII. Out-of-profile status values, non-A..P encoder nibbles, wrong markers and incorrect packet lengths are rejected. Upstream masks some invalid nibble/status values; this decoder rejects corruption rather than silently normalizing it. Bytes supplied by the caller remain available for tracing.

No packet timestamp, sequence, position, force, sample rate, health event or clinical meaning is invented. Reported homing bits do not independently establish valid physical calibration or Cartesian geometry. `FalconKinematicStamper` computes Cartesian meters in software from encoders/geometry; it is not a wire position field and is not implemented by this first codec.

## Fragmentation,USB status and bounded work

`NovintFalconFrameDecoder.push()` accepts arbitrary post-FTDI fragment boundaries and returns every valid complete frame, not just the last one in a batch. Marker/payload validation resynchronizes after noise/corrupt candidates. Unknown byte 14 may itself contain a marker; it is retained at its fixed offset. The decoder retains at most 15 unprocessed bytes between calls and has no timer, polling, callback queue or source acquisition. The consumer owns backpressure.

Defaults are 65536 maximum input bytes and 256 returned frames per push; the selected bounds are 1..65536 bytes and 1..4096 frames. Oversized chunks are rejected before parser state changes. A batch that exceeds its frame budget fails explicitly and poisons the parser until `reset()`; it does not silently return a partial batch. `stats()` reports local byte/frame/discard/malformed/retained/failed/closed counters, not a source clock. Invalid/noise bytes are counted rather than retained as an unbounded log; record input externally if detailed transport traces are needed.

`finish()` closes the parser and returns an owned incomplete tail without padding it into a sample. `reset()` clears local parser state only. Returned packet/tuple/map descriptors are readonly; owned `raw` byte arrays can be edited without changing the parser or original input. The intrinsic typed-array boundary avoids custom iterators/length/species hooks and rejects shared or detached buffers. A shared-memory producer must supply its own coherent snapshot.

The pinned libusb transport issues reads of at most 64 bytes and removes two FTDI modem/status bytes. `decodeNovintFalconUsbPacket()` handles exactly one such transfer and retains those two bytes; status-only packets produce an empty payload, not a disconnect or sensor sample. Do not strip two bytes from arbitrary concatenated bulk chunks. FTD2XX/serial-facing payloads already have this layer removed. Unknown FTDI status bits remain raw rather than being silently treated as valid acquisition.

## Command representation and source discrepancies

`encodeNovintFalconCommand()` constructs the pinned16-byte format from three signed 16-bit `motorCommands`, an optional numeric even `ledMask`0..14, and optional `homingMode`. LED/homing defaults are zero/false; byte 14 is fixed to A, the implementation's zero-reserved value. Unknown properties, noninteger/out-of-range values and invalid masks are rejected; there is no clamping or alternative unit convention.

Motor command counts are not measured force or calibrated N/Nm. The pure encoder sends nothing, and a zero packet is not an acknowledged physical stop. Native actuation requires a separate explicit device/model/limits/ownership/deadline/stop implementation. No writer or automatic firmware/homing operation is part of stage 1.

The pinned source contains discrepancies that must remain visible:

| Topic | Inspected implementation | Policy |
| --- | --- | --- |
| Signed worked example | Nibbles for 0xFA59 yield -1447; the prose describes positive1447 and inconsistent letter bytes. | Preserve signed 16-bit arithmetic; do not negate axes to match prose. |
| Homing command | `formatInput()` sets bit0; comments describe bit4. | Encoder follows this exact implementation profile; no physical acceptance inferred. |
| LED labels | Public enum says GREEN2, BLUE4, RED8; protocol comments map colors differently. | Accept raw numeric masks; no invented color alias or verified LED color. |
| Status character range | Buttons4+homing3 bits can encode beyond P/ASCII. | Validate the selected7-bit status layout rather than the comments' all-A..P statement. |
| Unknown byte 14 | Upstream C-string `getRawReturn()` truncates at NUL. | Preserve all 16 raw bytes, including this unknown byte. |

## Native setup and threading findings

The pinned communication identity is USB VID0x0403/PID0xcb48, interface0, IN endpoint0x81 and OUT endpoint0x02. The FTD2XX normal path requests baud1456312; the libusb path programs FTDI divisor0x2. These are separate driver facts, not a universal browser-serial setting. FTD2XX and libusb have different enumeration/identity/permissions/driver lifecycles; an enumeration index is not stable ownership. Firmware is required for this protocol and remains an explicit external asset with its own provenance/terms. No firmware is downloaded, installed or flashed by these tools.

The source audit found several reasons to build an explicit owner rather than wrap the example thread directly:

- `isFirmwareLoaded()` actively invokes up to 10 groups of 100 I/O attempts. It is not an inert status getter and can send queued motor/LED/homing state.
- `FalconDevice.runIOLoop()` evaluates the firmware loop even without its firmware flag; kinematics can set command values before I/O. The flags do not establish a read-only operation.
- Constructor state initializes forces/encoders and homing mode, but not every outgoing/reported member. A future owner must initialize controls explicitly and publish only actually received frames.
- `resetFirmwareState()` clears only the pending-write flag. It is not a force reset, cache reset or acknowledged stop.
- `FalconDevice.close()` is void and ignores the delegated bool. The FTD2XX implementation ignores `FT_Close`'s native result. A wrapper must not manufacture release confirmation from those returns alone.
- The example `FalconDeviceThread` uses an unpaced loop and shared bool/position accesses without observed mutex/atomic synchronization. Its “thread safe” comment is not sufficient evidence of synchronization.
- Firmware loops can return false for no fresh reply as well as communication failure. Polling/error/backoff/freshness must be distinguished and bounded.

Stage 2 must select explicit driver/identity/firmware policy, own native I/O away from JavaScript callbacks, use bounded snapshots/credits and acknowledge cleanup as far as the protocol permits. Stage 3 will provide the familiar typed common setup/getters/streams/callbacks and canonical native `.api`; stage 4 will review authenticated server/resource handling. Hardware/driver/firmware/platform/throughput acceptance stays priority 1, last.

## Verification and regeneration

31 focused tests cover all 65536 signed encoder values, all 128 status combinations, all 256 opaque byte 14 values, every frame split, random fragmentation, resynchronization, USB status, commands, ownership, unsafe inputs and capacity/EOF behavior. A separately compiled pinned upstream formatter matches512 independent response/command vectors and confirms C-string truncation, without any USB driver, firmware or device access. A real browser module worker and offline core-only install check the public entry and concrete declarations.

```sh
node scripts/generate-novint-falcon.mjs /absolute/extracted/source --check
node scripts/check-novint-falcon-reference.mjs /absolute/extracted/source /absolute/compiler /absolute/output
```

The reference build needs an explicitly supplied initialized C++17 toolchain and the pinned extracted source. It compiles only the upstream firmware formatter/core and our test harness. It never constructs a transport/device or loads firmware. The production package has no runtime dependency on that source or executable.

The separate [common device workflow3/4](NOVINT-FALCON-DEVICE.md) now exposes activity/profile, streams and awaited callbacks over the selected FTD2XX/libusb owner. The packet-only entry remains independently usable without a backend; authenticated server ownership follows.

The selected [software monitoring baseline 4/4](NOVINT-FALCON-SERVER.md) now adds authenticated HTTP/socket workers, host-pinned setup and mandatory physical resource ownership. This packet entry remains backend-independent.
