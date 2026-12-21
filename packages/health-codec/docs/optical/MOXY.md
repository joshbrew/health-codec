# Moxy converter: selected baseline 3/3

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Compact device workflow](#compact-device-workflow)
- [Host workers and HTTP](#host-workers-and-http)
- [Standalone codec](#standalone-codec)
- [Wire and data contract](#wire-and-data-contract)
- [Streaming, ownership and failure](#streaming-ownership-and-failure)
- [Source and remaining coverage](#source-and-remaining-coverage)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/moxy.svg" width="28" height="28" alt="Optical measurement protocol">

The independent `health-codec/local/moxy` entry decodes the manufacturer's **ANT Analog Manual Rev A** converter stream and composes the existing owned byte-session/serial/common workflow. The selected baseline 1/3 codec and selected baseline 2/3 session evidence remain in [moxy-step1-audit.json](../../evidence/audits/moxy-step1-audit.json) and [moxy-step2-audit.json](../../evidence/audits/moxy-step2-audit.json). The [final model/source/resource audit](MOXY-AUDIT.md) closes this selected baseline 3/3. Overall Moxy remains partial/contract-gated for other direct sensor, stored and cloud routes. No physical/current firmware acceptance is claimed; priority 7 advances to Artinis.

## Compact device workflow

```js
import { createHealthApi } from 'health-codec/api';
import { moxyDevice } from 'health-codec/local/moxy';
import { openSerialBytePort } from 'health-codec/local/serial-port';

const port = await navigator.serial.requestPort(); // explicit user gesture
const muscle = createHealthApi({
  muscle: moxyDevice(1, {
    // host-declared muscle-oxygen profile on converter channel1
    source: { targetUserId, connectionId, deviceId, transport: 'serial' },
    openPort: (signal) =>
      openSerialBytePort(port, {
        baudRate: 115200,
        dataBits: 8,
        stopBits: 1,
        parity: 'none',
        flowControl: 'none',
        signal,
      }),
  }),
}).device('muscle');
await muscle.start({});

try {
  const reading = await muscle.getNirs();
  if (reading.status === 'ok') consume(reading.data.nirs, reading.raw);
  // Or use muscle.stream('nirs') with the same data/raw shapes.
} finally {
  await muscle.disconnect();
}
```

Configure and start the converter beforehand using the operator's documented tools. The example explicitly selects host UART8N1/no-flow settings; the selected converter manual pins115200baud but does not establish every UART parameter. `moxyDevice(channel, options)` declares that one channel is configured to profile1; it does not send that configuration or identify a sensor. Source/opener/channel are snapshotted at construction and setup is empty: remote/user setup cannot replace them. Construction/import performs no I/O. Use separate host-approved mappings when the actual converter configuration differs.

The common route exposes `getNirs()` and `stream('nirs')`: same-packet `thb`, `smo2`, `validity`, selected `channel` and host-receipt `clock`; `raw` is the complete typed `MoxyReading`, including source, full frame/page bytes, diagnostics, receipt time and local frame index. Muscle saturation is not arterial SpO2 or raw detector PPG, so neither is registered as a supported route. The generic handle's `capabilities()` lists only `nirs`; unsupported universal getters return the usual explicit failure. Getter failure fields are `status`/`code`, not an exception-shaped provider response. Strict device-definition hints preserve actual route methods and native I/O types.

`connectMoxy({source, openPort, channels, ...limits})` offers native access without the common layer. `connection.read()` or `muscle.api.connection().read()` returns exactly one **any-profile** frame, including unknown pages/unselected channels, in arrival order. Native raw access and common consumers share one exclusive reader. Do not interleave them when correlating packets. Common reads skip unrelated frames without retaining them, failing after 65 unrelated frames per requested reading (default maximum 64skips), rather than draining forever. Inspect native reads if you need every page or a different routing policy.

Receipt time belongs to the chunk completing a frame; coalesced frames can share it and fragmented frames use the final chunk's receipt. Its origin belongs to the host port; it is not promoted to UTC or native sampling time. `receivedPacketIndex` counts locally accepted frames only. The decoder cannot detect radio loss, duplicate native packets or clock drift from this envelope.

Each owned session retains at most one copied input chunk (default 64 KiB, hard maximum 1 MiB) plus the 20-byte decoder buffer. No transport read occurs until a getter/native read requests it; no prefetch, background drain or idle polling is added. Bounds/configuration/identity are validated before opening, and source/channel snapshots reject accessor properties. `timeoutMs` covers the entire opening or frame read across fragments (default 15s, max 300s); `closeTimeoutMs` bounds cleanup (default 2s, max 30s). Cancellation/deadlines close the owned link. A late opening is closed on arrival. Shared byte-session leases prevent another integration from reading the same port. Forced/unacknowledged cleanup keeps it quarantined.

`close()` is idempotent and reports `{ forced, portClosed, partialBytes, nativeAcquisitionStopped:false }`; partialBytes includes unconsumed suffix and partial decoder bytes. Closing never pads/emits a partial frame and does not send sensor/console stop commands. Iterator return releases only the common reader, leaving the session alive; `disconnect()` releases the owned port and retains the report at `.api.lastCloseResult`. Active common requests/streams and native reads must not run concurrently.

## Host workers and HTTP

The same public device factory runs in a caller-owned browser module worker. Choose/authorize the port in a user gesture, then rediscover the explicitly matched authorized port in the worker where the browser supports Web Serial; do not transfer a live port or expose a broad automatic chooser. [Serial tools](../api/LOCAL-API.md) and [server integration](../api/SERVER.md) provide shared lifecycle/wire tools. No additional per-frame workers or backend packages are required.

For Node/native serial, inject your chosen owned byte port; no serial driver is imported automatically. A host-approved TCP byte tunnel can likewise use optional `health-codec-node/ports` `openTcpPort`, with source.transport set to `tcp`. It remains a transport for an already streaming converter, not a claim of direct Moxy Wi-Fi. Register this factory and `setup:{}` in `startHealthDemoWorker`'s host `createDevices(context)`, pin `context.targetUserId`, allowed device IDs and approved address/port, and use the authenticated common HTTP client. No Moxy command needs registration. Existing worker/server wire encoding preserves raw Uint8Array fields; arbitrary HTTP setup cannot retarget hardware. See `health-codec-node/tests/moxy-server-fixture.mjs` and its focused `check-moxy-http.mjs` proof. This is optional composition, not a new backend forced into core/browser installs.

## Standalone codec

```js
import { createMoxyConverterDecoder } from 'health-codec/local/moxy';

const decoder = createMoxyConverterDecoder({
  channels: [{ channel: 1, profile: 1 }], // actual converter configuration
});
// In your existing serial reader or module worker:
decoder.feed(chunk, (frame) => {
  console.log(frame.muscleOxygen, frame.page); // scaled fields alongside raw data
});
// At a real end of input, never after each chunk:
decoder.finish();
```

The converter must already be configured and transmitting. Its documented UART speed is 115200 baud. The standalone codec makes no UART parity/flow or console-command terminator assumption and issues no control, firmware, radio, analog-output or calibration commands. The analog outputs require separate documented acquisition hardware. Converter configuration is not persisted by the original hardware; host channel assignments must match the actual current setup.

## Wire and data contract

Each frame has exactly 20 bytes: `!`, `0x30 + channel`, sixteen `0x40 | nibble` bytes, CR, LF. Radio channels are 1..15 according to the manual's explicit prose (its nibble table is looser). Each payload byte is encoded **low nibble first**, then high nibble. Eight decoded bytes and the original twenty encoded bytes are separately owned arrays. `pageNumber` is payload byte 0. This envelope has no checksum, native timestamp, sequence or physical sender identity. A valid frame proves framing only. Reserved/unknown page bits remain untouched.

The configuration snapshot accepts at most fifteen unique `{ channel, profile }` rows. Profile IDs are 0 disabled, 1 muscle oxygen, 2 heart rate, 3 combined bike speed/cadence, 4 cadence, 5 speed, 6 stride speed/distance, 7 fitness equipment, 8 cycling power. These numbers describe the converter's configuration, not newly implemented ANT+ profiles or physical model attestation. No ANT+ network key is included.

Only explicit profile 1 **and** page 1 produce `muscleOxygen`. tHb uses payload bytes 4 and the low four bits of 5 (12-bit count, scale 0.01). SmO2 uses the high two bits of byte 6 and byte 7 (10-bit count, scale 0.1 percent). All indices are zero-based. The selected manual does not establish a physical tHb unit or a complete invalid/missing/status contract: `thb.unit` is null and `validity` is `not-defined-by-selected-manual`. All native codes, including all-one counts, remain numeric and unmodified. SmO2's 0..100 display-range check is explicit and is not a quality/clinical claim. No smoothing, clipping, gap filling, artificial clock/rate, status guess or silent missing-value conversion is applied.

Every other profile/page, including unassigned channels, returns the same typed frame with `muscleOxygen: undefined` and its full raw page. Channels do not independently identify profiles or sensor generations. Use raw data and configured attribution when a page has no checked projection.

## Streaming, ownership and failure

`decodeMoxyConverterFrame(bytes, {channels})` requires one exact frame. `createMoxyConverterDecoder` accepts arbitrary fragments/coalesced frames, keeps one fixed 20-byte partial buffer and at most fifteen assignments, and retains no output history. Default maximum chunk is 65536 bytes; allowed bounds are 1..1048576. Oversized/wrong/shared-buffer inputs fail before consumption. Configuration is copied before use, rejects duplicate/invalid channel rows and accessor fields, and exposes frozen assignments.

`feed(chunk, emit)` returns the exact consumed prefix. Return `false` from the synchronous callback to stop at one complete frame; retain and resubmit the unconsumed suffix yourself. An ordinary callback with no return processes the whole bounded chunk. The codec does not keep that suffix or start a background reader. Raw/page arrays are caller-owned; mutating an output cannot corrupt the decoder. Keep the input chunk stable during a feed, including callbacks.

Strict framing is the default: malformed bytes or a partial frame at `finish()` fault the decoder until `reset()`. Callback exceptions propagate and also fault it; the emitted frame has already been consumed/counted. Reentrant feed/reset/finish calls fail. Invalid arguments/capacity rejected before feed do not fault existing state. `reset()` clears partial bytes, faults and counters while retaining configuration.

Explicit `corruption: 'resync'` seeks a new `!`, discards damaged prefixes and reports exact discarded-byte/framing-error counts. A new `!` in a corrupt partial frame starts a new frame. This is an explicit lossy policy, not payload repair. `finish()` still rejects incomplete trailing frames. Counters describe received/accepted/framing/discarded state, not missing sensor samples or transport integrity. Use a worker for sustained acquisition, with bounded transport ownership/backpressure; this module is browser/worker/Node safe and imports no runtime dependency.

## Source and remaining coverage

Primary protocol: [manufacturer's Rev A manual](https://my.moxymonitor.com/hubfs/documents/ANT%20Analog%20Manual.pdf), framing printed page 3, bit extraction/example page 6; source bytes pinned in the audit. The manual's MATLAB code was not reused or executed. Its unbounded arrays, flush/reset and invented plot cadence are not part of this implementation. PDF/source tools are development-only and absent from the package.

[Device](https://www.moxymonitor.com/device/), [Settings App](https://www.moxymonitor.com/settings-app/) and [converter](https://www.moxymonitor.com/product/ant-to-serial-converter/) routes were reviewed separately. Direct BLE services/control replies, generation/firmware differences, live and stored sensor protocols, earlier/native CSV exports, converter command completion and any licensed ANT+ contracts require their own checked specification. No guessed community BLE offsets are treated as a source contract. Nothing here claims all Moxy generations or physical acceptance; real hardware verification stays priority 1, last.

The pinned [GoldenCheetah original USB implementation](https://github.com/GoldenCheetah/GoldenCheetah/blob/f9744e2334122ce0342eb2c78586d55520618d96/src/FileIO/MoxyDevice.cpp) was inspected as a separate historical route, not reused or executed. It enters engineering mode, downloads text and writes a version/header/rows CSV. Its rows carry month/day and civil time without an established year/timezone contract; its implementation inserts the current year, sorts a circular buffer and drops some short segments. None of those assumptions/data-loss policies are adopted here. The old USB command path is not the converter stream and does not establish a current BLE/native-CSV schema. No USB download, erase, engineering mode, CSV parser or direct BLE decoder is implemented in this increment; exact model/firmware/time/sentinel/column contracts remain explicit research items for the final audit.

Focused tests exercise every channel/native byte, all 4096tHb codes and 1024SmO2 codes, fragment/coalesced/backpressure/corruption/ownership boundaries and 100000 frames without retained history. The session suite adds 19 checks for native/common clocks, copied suffixes, pinned configuration, exclusive readers, deadline/abort/late arrival, quarantine and Web Serial composition with zero writes. Strict public hints, a real browser module worker (4096common frames/16384fragment pulls, zero idle reads/writes) and authenticated threaded HTTP over an actual loopback TCP peer exercise the route. Offline installed core-only and optional core+Node proofs exercise public package entries without workspace links or optional backend downloads. These are synthetic protocol/lifecycle/packaging checks, not physical hardware or throughput/whole-process-RAM measurements.
