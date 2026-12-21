# Clarius Cast 13.1 callback acquisition

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Exact source/version boundary](#exact-sourceversion-boundary)
- [Native host contract](#native-host-contract)
- [Complete receive data](#complete-receive-data)
- [Common methods, callbacks and flow](#common-methods-callbacks-and-flow)
- [Validation and next work](#validation-and-next-work)

</details>
<!-- end guide navigation -->

**Priority 9 / ultrasound / Clarius: selected receive/playback baseline 3/3 complete.** This route adapts a **caller-supplied native Cast 13.1 host** to familiar event, imaging and IMU getters/streams. The [optional direct SDK host](CLARIUS-NATIVE.md) is a separate Node entry with bounded native acquisition and process cleanup. No probe, SDK, Qt runtime, FFI backend, Python wrapper or network connection is opened by import or construction. [Recording reader](CLARIUS.md) · [metadata/IMU/TGC files](CLARIUS-SIDECARS.md) · [receive increment audit](../../evidence/audits/clarius-cast-receive-audit.json) · [final audit](../../evidence/audits/clarius-final-audit.json).

```js
import { createHealthApi } from 'health-codec/api';
import { clariusCastDevice } from 'health-codec/local/clarius';

// Your explicitly selected native host implements openCast13Host below.
const api = createHealthApi({
  probe: clariusCastDevice({ connect: openCast13Host }),
});
const probe = await api.device('probe').start(selectedHostSetup);
const reading = await probe.getImaging();
if (reading.status === 'ok') {
  console.log(reading.data.imaging.kind, reading.data.imaging.info);
  console.log(reading.raw); // Complete native callback snapshot.
}
await probe.disconnect();
```

Only this entry and `health-codec/api` need to be selected. The core remains dependency-free. The synthetic browser-worker, authenticated worker HTTP and isolated offline-install proofs verify the receive adapter, not live Cast connectivity or native ABI correctness. A browser worker cannot load a desktop Cast DLL; use a separately selected native host/server or an appropriate native application bridge. Desktop native acquisition should run on a worker/process with its required event loop, leaving large frames off the UI thread.

## Exact source/version boundary

The [pinned C headers](https://github.com/clariusdev/cast/tree/87b5ba58556c5a3b65ab325124a1995266af8844/include/cast) declare **13.1.0**, while prose at the same commit describes v12 and calls v13 unreleased. The [published v13.1.0 release](https://github.com/clariusdev/cast/releases/tag/v13.1.0) exists. The source audit compares all 49 fields of five native structs and nine initialization callback signatures against hash-checked headers; this is a source-layout check, not a C compiler/SDK ABI test.

The provided Python example omits native fields including raw sampling rate/sound speed, complete processed image origin/format/overlay/fps/TGC and tagged positions for some callbacks. This adapter takes the full C structures instead. It does not silently adapt those reduced Python tuples, v12 structs or Solum structs. The host must attest `headerVersion: '13.1.0'`; this is an explicit host contract, not runtime version discovery or proof of App compatibility. Mismatching host contracts are closed and rejected.

## Native host contract

`connect(setup, callbacks, lifetimeSignal)` returns a concrete `ClariusCastHost` with `headerVersion`, `closed` and `close()`. Its extra methods keep their original types/JSDoc on `probe.api.connection()`. Connection selection, credentials, certificate/store directory, output dimensions, App pairing and SDK loading belong to this opener. Host-pinned connection options should be captured outside remote setup, as with the other server device factories.

The host must:

1. Explicitly load the compatible authorized Cast runtime and initialize its graphics/Qt/platform requirements in its selected worker/process.
2. Bind the pinned ABI and translate each borrowed C pointer/structure to a valid JavaScript byte view/object. Raw pointer addresses are never accepted by this adapter. Keep native memory valid until the callback returns. Pass exact `npos` and its positions array, or `null`/an empty array when zero.
3. Pass native signed int64 timestamps as bigint before JavaScript sees them. Do not round through `number`. Copy all ten native TGC slots without guessing which slots are active. The adapter synchronously snapshots image bytes once and copies/freezes native metadata/positions before returning.
4. Confirm asynchronous native connection status and software revision compatibility before resolving `connect`; do not treat an accepted connect request as established streaming. Honor lifetime abort and clean up partial initialization if opening fails. No research certificate or authentication bypass is selected by health-codec.
5. On `close`, detach callbacks and release owned disconnect/SDK/thread resources. Late callbacks are ignored after lifetime abort/failure. Native faults that terminate acquisition call `callbacks.fail(error)`; `errorFn` itself carries a diagnostic event.

The common callback bridge awaits supplied-host close. A hanging custom opener/close function requires its host/process watchdog for a hard termination budget. This browser entry does not embed a launcher. The [optional direct SDK host](CLARIUS-NATIVE.md) supplies the isolated child, native queue, deadlines and forced cleanup; it uses the demand-driven source factory to avoid adding a second queue.

Native API access stays explicit, for example `probe.api.connection().nativeReadback(...)` when the supplied concrete host offers it. The adapter does not invent raw-download, image-pull, control, parameter, capture-authoring or firmware methods. It exposes `newImageReadyFn` observations without automatically pulling their buffers or changing SDK push/pull selection. Avoid registering both modes for the same data unless the host intentionally wants both observations.

## Complete receive data

Native struct names/fields are typed and documented in [cast-types.ts](../../src/integrations/clarius/cast-types.ts). A callback event is discriminated by `kind`:

| Kind / native callback | Complete retained fields |
| --- | --- |
| `processed` / `newProcessedImageFn` | Owned `data`, all tagged `positions`; `width`, `height`, `bitsPerPixel`, `imageSize`, `micronsPerPixel`, `originX`, `originY`, `tm`, `angle`, `fps`, `overlay`, `format`, all ten `tgc` slots |
| `raw` / `newRawImageFn` | Owned `data`, all tagged `positions`; `lines`, `samples`, `bitsPerSample`, `axialSize`, `lateralSize`, `samplingRate`, `vsound`, `tm`, `jpeg`, `rf`, `angle`, `fps`, all ten `tgc` slots |
| `spectral` / `newSpectralImageFn` | Owned `data`; `lines`, `samples`, `bitsPerSample`, `period`, `micronsPerSample`, `velocityPerSample`, `pw`. No source timestamp exists in this struct. |
| `imu` / `newImuDataFn` | `position` with `tm`, `gx/gy/gz`, `ax/ay/az`, `mx/my/mz`, `qw/qx/qy/qz` |
| `ready` / `newImageReadyFn` | Native `stream`, bigint `timestamp`, byte `size`; notification only |
| `freeze` / `freezeFn` | Native integer `state` |
| `button` / `buttonFn` | Native integer `button`, `clicks` |
| `progress` / `progressFn` | Native integer `progress` |
| `error` / `errorFn` | Bounded native diagnostic `message`; treat as potentially sensitive in downstream logs |

All fields in these pinned structures are required. Unknown fields, sparse arrays, accessor properties, wrong integer widths, unsafe timestamp numbers and unsupported layouts are rejected. A future ABI needs an explicit contract update; metadata is not silently truncated. Native float NaN/infinity, flags, repeated/reversed/negative clocks and nonunit quaternions are preserved. Records/structs/position arrays are frozen; the independently owned image `Uint8Array` remains caller-editable. Native clocks have no inferred epoch, and the common API host receipt timestamp is separate.

Processed formats are 0=uncompressed 32-bit ARGB, 1=uncompressed 8-bit gray, 2=JPEG, 3=PNG. Uncompressed width/height/bpp/byte count must agree exactly. Compressed processed bytes remain opaque and match `imageSize`. Raw JPEG bytes match `jpeg`; uncompressed raw and spectral bytes match lines × samples × bytes per sample using bigint size arithmetic. Selected byte-aligned sample widths from 8 through 64 bits are retained without signedness/endian inference or typed numeric reinterpretation. Packed bits and unspecified row padding are not guessed. JPEG/PNG are not decoded or sniffed. The entry performs no scan conversion, filtering, calibration, pixel rearrangement or rendering.

Native source units: geometry/origins in microns; raw sampling rate in MHz and sound speed in m/s; frame rate in Hz; TGC depth in mm/gain in dB; spectral period in seconds, M spacing in microns/sample, PW spacing in m/s per sample. No extra angle convention is inferred. IMU gyro is rad/s, acceleration is gravity-normalized, and this **specific Cast header** labels magnetometer as earth-field-normalized T/T. It does not use the conflicting Gauss label from the separate IMU README or infer a physical Tesla scale. The file reader still defaults unresolved because its source path differs.

## Common methods, callbacks and flow

`getEvents` / `stream('events')` deliver complete correlated callback events. `getImaging` / `stream('imaging')` select processed/raw/spectral events. `getAccelerometer`, `getGyroscope` and `getMagnetometer` select standalone IMU callbacks and return x/y/z, exact `timestampNs` and the appropriate native unit, while `raw` retains the full IMU event. Tagged IMU stays attached to its imaging event; it is not duplicated as standalone samples. There are no unsupported sleep/heart-rate/temperature getters.

Each getter consumes one next selected callback. Consecutive axis getters consume different native samples; use events to access correlated axes. A single common reader lease covers the physical connection; concurrent getters/streams reject `busy`. While a filtered reader owns the connection, unrelated callbacks are counted as ignored and released. Selecting events is the path to retain every callback. Stream handlers can use normal async iteration:

```js
for await (const result of probe.stream('events')) {
  if (result.status === 'ok') await saveNativeEvent(result.data.events);
}
```

The SDK callback never waits for that asynchronous consumer. Native pointers are snapshotted synchronously; the existing shared callback bridge holds credits until the consumer advances. With a callback-only producer this means bounded buffering and explicit failure on overflow, not SDK backpressure. Closing stops acquisition through the supplied host. There are no timers, polling loops, worker imports or recording history in this adapter.

| Bound | Default | Maximum / behavior |
| --- | --- | --- |
| Frame payload | 16 MiB | 64 MiB; checked before copying |
| Positions per image | 256 | 8192 |
| Error UTF-8 text | 16 KiB | 1 MiB |
| Buffered callbacks | 4 including consumer-held | 64; overflow fails/closes |
| Retained callback bytes | 32 MiB | 64 MiB; full owned payload plus conservative metadata estimate |
| Idle buffering | true | false ignores/counts data without an active reader |

Image metadata is budgeted at 1024 bytes plus 128 per tagged position; other fixed events use 256 bytes and diagnostic strings use 128 plus two bytes per code unit. These are conservative accounting estimates, not exact engine heap measurements. Configuring the frame cap above the queue byte budget does not enlarge the queue. Bytes are copied only for ownership, not repeatedly transformed. Large-frame throughput still depends on the chosen native host and transport. The generic authenticated HTTP transport has independent payload limits/serialization costs; it is an integration option rather than a claim of high-throughput RF streaming.

## Validation and next work

Fourteen focused checks cover callback field retention, copied borrowed bytes, compressed/native size rules, full signed int64 clocks, NaN/infinity, exact slot/count/layout limits, corrupt inputs, common getters/native tools, queue count/bytes, reader ownership/filtering, late setup/read abort cleanup and a 4097-event window without retained history. Independent pinned-source checks compare five structs (49 fields) and nine initialization callbacks. Strict consumer examples verify host-specific tool hints and unsupported getters.

The adapter passes actual browser module-worker, authenticated acquisition-worker HTTP and isolated offline core-only install proofs. The final selected unminified callback browser bundle is 19,134 bytes with only this module; no other device profiles, recording/YAML code, FFI or vendor SDK. The demand-driven source wrapper is 10,074 bytes. These browser proofs use synthetic callbacks. The [native audit](CLARIUS-NATIVE.md) separately covers compiled C-thread callbacks and real SDK init/destroy; physical App/probe acceptance remains unverified.

The selected receive/playback baseline is complete. Solum remains a distinct OEM partnership/probe-certificate workflow with different initialization/control contracts. No SDK installation, authentication bypass, probe control, freeze, transmit or firmware operation is triggered by this receive adapter. Physical probe/App acceptance remains priority 1, last. Priority 9 continues with Cephasonics source/access review.
