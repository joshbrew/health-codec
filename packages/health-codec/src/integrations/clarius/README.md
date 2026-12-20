# Clarius Research playback and Cast13.1 receive/native SDK host

<!-- generated overview -->

[Driver directory](../README.md#imaging-and-ultrasound) · [Guide](../../../CLARIUS-NATIVE.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Research recordings, supplied Cast callbacks, optional Cast13.1 native receive**

Compiled peer and actual Windows SDK init/destroy checked. Physical probe, endpoint and current firmware acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { clariusRawDevice } from "health-codec/files/clarius"
import { clariusSidecarDevice } from "health-codec/files/clarius"
import { clariusCastDevice } from "health-codec/local/clarius"
import { clariusCastSourceDevice } from "health-codec/local/clarius"
import { clariusCastNativeDevice } from "health-codec-node/clarius"
~~~

<!-- end overview -->

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Native device protocol family">

Owned [route manifest](integration.json) · [setup/data guide](../../../CLARIUS.md) · [source pins](source.json) · [provenance](NOTICE.md).

**Selected baseline 3/3 complete:** native already-decompressed Research `.raw` recordings, metadata/geometry, complete recorded IMU and per-frame TGC, plus Cast13.1 callback/source and optional native SDK acquisition. `codec.ts`/`reader.ts`/`device.ts` own raw playback; `yaml.ts`/`sidecar.ts`/`sidecar-reader.ts`/`sidecar-device.ts` own the bounded native sidecar path. Both retain concrete source tools and share the owned input/pull lifecycle. Source IDs and clocks are preserved without firmware or epoch inference.

See the [sidecar setup, complete data contracts and limits](../../../CLARIUS-SIDECARS.md), [published sidecar source pins](sidecar-source.json) and [step 2 audit](../../../clarius-step2-audit.json). Native unknown fields/source text remain available; conflicting magnetometer units require explicit host labels and never trigger conversion. Readers await callbacks with no record history.

Public Cast, Research, Solum and IMU sources are pinned separately. The [Cast receive guide](../../../CLARIUS-CAST.md) covers supplied-host callbacks. `cast-types.ts` owns pinned 13.1 structures, `cast.ts` owns synchronous snapshots/bounds, `cast-device.ts` composes the canonical callback bridge and `cast-source.ts` composes demand-driven sources using the same projections. The [native guide/final audit](../../../CLARIUS-NATIVE.md) points to the optional `health-codec-node/src/integrations/clarius` C declarations, callback queue, child bridge and client. Cast prose describes v12 while headers declare13.1; full source/compiled ABI checks and real WindowsSDK init/destroy without endpoint pass. Solum is a separate access-gated OEM/probe-certificate workflow. Import/construction opens no runtime; physical acceptance remains priority1,last.

<!-- generated driver guide -->

## Clarius Cast native host and selected baseline audit

**Priority 9 / ultrasound / Clarius: selected receive/playback baseline 3/3 complete.** The optional `health-codec-node/clarius` entry owns a hash-pinned Cast 13.1 C runtime in an isolated Python process. It uses Python 3.11+ standard-library ctypes, not the reduced vendor Python wrapper, NumPy, Koffi or a bundled SDK. Importing/constructing the device opens nothing. Select this entry only when you need a native SDK; [file playback](../../../CLARIUS.md), [sidecars](../../../CLARIUS-SIDECARS.md) and [supplied-host callbacks](../../../CLARIUS-CAST.md) work independently. [Final evidence](../../../clarius-final-audit.json) · [owned folder](../../../src/integrations/clarius/README.md).

```js
import { createHealthApi } from 'health-codec/api';
import { clariusCastNativeDevice } from 'health-codec-node/clarius';

// nativeOptions are host configuration, not values accepted from remote requests.
const api = createHealthApi({
  probe: clariusCastNativeDevice(nativeOptions),
});
const probe = await api.device('probe').start({});
for await (const r of probe.stream('events')) {
  if (r.status === 'ok') await saveNativeEvent(r.data.events);
}
await probe.disconnect();
```

Select `getImaging`, `getAccelerometer`, `getGyroscope`, `getMagnetometer` or `getEvents` with the same handles as the supplied-host route. `raw` retains the full callback event and the original byte order, struct field names, timestamps, TGC and correlated positions. Each getter consumes the next selected event; multiple axis getters consume different standalone IMU samples. Use events for correlated axes and imaging for frame-tagged IMU. No sleep/heart-rate/temperature getter is fabricated. The same host-pinned factory works in the existing authenticated acquisition-worker HTTP/socket server; the [device-module example](../../../../health-codec-node/examples/clarius-devices.mjs) reads a host-only JSON configuration path from `HEALTH_CODEC_CLARIUS_CONFIG`. Keep that credential-bearing file outside source control. The native server test fixture uses a separate synthetic C library.

## Install and bootstrap only what is selected

1. Install `health-codec` and, for this route only, `health-codec-node`. Obtain your platform's [Cast 13.1 release](https://github.com/clariusdev/cast/releases/tag/v13.1.0) separately. The library does not download/distribute the SDK or optional peers. The manufacturer publishes Windows x64, Linux x64/aarch64, macOS arm64 and mobile artifacts; this desktop host accepts 64-bit little-endian Windows/Linux/macOS only. Windows x64 is the native ABI/runtime tested here. Other platform/App/probe acceptance remains pending.
2. Supply absolute `pythonExecutable` and `libraryPath`, plus the trusted exact library `librarySha256`. Keep runtime dependencies beside the library/as required by its publisher. Linux 13.1 requires Ubuntu22.04/ICU70 per release notes; no operating-system dependencies are installed automatically. Match Python/platform architecture to the runtime. A filename/hash alone is not a version query: the host must select the actual 13.1 ABI. `runtimeVersion` remains null because these exports provide no SDK-version getter.
3. Create/select an existing writable absolute `storeDir` for SDK security keys. Configure literal App casting `address`, `port` and an explicit authorized `certificate`. No certificate, research bypass, endpoint discovery, probe selection or security-key directory is invented. The App must already be running with the desired connected probe and relevant feature entitlements.
4. Pin `source: {targetUserId, connectionId, deviceId, transport:'native'}` in your server/backend configuration. These labels retain ownership context; they do not authenticate a patient or attest a physical probe serial. Common `.start({})` rejects additional setup fields, so remote input cannot replace your executable, library, address, certificate, owner or limits. Keep credentials out of logs, saved examples and package source.

`inspectClariusCast({pythonExecutable,libraryPath,librarySha256})` explicitly loads the selected C library in a child and calls only `castDefaultInitParams`. It checks selected exports, zero defaults and eight structure layouts without `castInit`, graphics initialization or connecting. Its result includes `runtime`, `defaultInitZero` and a process close receipt. This is not a probe/connection readiness test.

`openClariusCast(nativeOptions)` initializes the SDK and requests one explicit connection. It resolves only after `CusConnectFn`, valid stream ports, `swRevMatch === 0` and `castIsConnected() === 1`. A successfully accepted connect call alone is insufficient. No automatic retries, reconnects, controls, firmware changes, probe scans or keepalives are performed. A software-revision mismatch rejects and cleans up. Partial native initialization is destroyed even if setup fails.

## Native tools and expected outputs

```js
const native = probe.api.connection();
const info = await native.probeInfo(); // version, elements, pitch, radius, frequency.
const status = await native.status(); // Native queue/connection counters.
console.log(native.runtime.structures.CusRawImageInfo.offsets.samplingRate);
console.log(native.stats()); // Local pipe/process counters, no SDK request.
```

| Native method / field | Expected result |
| --- | --- |
| `read()` | One complete `ClariusCastEvent`, or null after a bounded empty queue wait. Null is not EOF. No background drain or JS frame history. |
| `probeInfo()` | All native signed-int fields: `version` (1 original,2HD,3HD3), `elements`, `pitch` (unit unspecified by header), `radius` (mm), `frequency` (Hz). Explicit query only. |
| `status()` | `received`, `delivered`, `retainedReadings/Bytes`, `reservedReadings/Bytes`, `highReadings/Bytes`, native integer `connected`. One explicit native connection/queue observation. |
| `stats()` | Local `pending`, `pendingOperation`, `stderrBytes`, `processExited`, `receiveBufferBytes`; no clinical data, credential or raw exception text. |
| `runtime` | Header version, trusted library hash, actual platform, pointer width, byte order, seven selected exports and all size/alignment/offset facts for eight structs; `runtimeVersion:null`, `vendorPythonImported:false`. |
| `connection` | Native `imagePort`, `imuPort`, `swRevMatch:0`; not a generated physical identity. |
| `source` | Host-pinned ownership labels; not sent to the SDK. |
| `close()` | Idempotent promise with native disconnect request/callback and destroy statuses (null if unavailable), `callbacksDetachedByDestroy`, `forced`, `processExited`, and zero retained queue counters. |

All these methods/types and native event fields have concrete declaration/JSDoc hints. A single pipe request may operate at a time. Native read/status/probe queries that overlap reject `busy` without closing the current request. Do not mix native reads with an active common stream. Common cancellation closes its owned native session; a late result cannot resume delivery. Failures carry sanitized codes and, where available, exact `nativeStatus` and `closeResult`; native text is not embedded in thrown messages. SDK `errorFn` strings are retained as bounded diagnostic events and can be sensitive if your downstream app logs them.

The host uses the same complete receive structures and units as [the Cast callback guide](../../../CLARIUS-CAST.md): processed/raw/spectral bytes, all ten TGC slots, all tagged positions, native IMU, image-ready/freeze/button/progress/error observations. Signed int64 clocks are bigint, even when they fit number. Spectral blocks have no invented source timestamp. No quaternion normalization, filtering, scaling, endian reinterpretation, scan conversion, decoding or calibration is introduced. The Cast-header earth-field-normalized magnetometer label is kept separate from the recorded-file unit conflict.

## Queue, process and performance contracts

SDK callbacks run on SDK threads. They validate shapes/counts/byte products before dereferencing large payloads, reserve queue capacity under a short lock, snapshot native memory, then return. They never wait for Node/network consumers, serialize frames or call SDK teardown from inside a callback. Multiple simultaneous callbacks cannot oversubscribe the queue: in-flight reservations count against its limits. On callback corruption/overflow, a notifier wakes the owning process main loop for cleanup immediately, without waiting for another user read or the idle lease. There is no silent drop-oldest policy.

One requested `read` removes one queued event. While waiting for data, it sleeps on a condition variable. The shared pull bridge adds no prefetch or callback ring; paused consumers send no requests. The native SDK may continue receiving into the explicitly bounded queue, so slow/paused consumers can overflow and fail. The idle lease stops an abandoned process without a hidden keepalive.

The existing health-wire v1 is the only process/application format. Python writes frames only on demand, preserving bigint, exceptional doubles and typed bytes. This wire uses base64 for byte payloads: it is not shared-memory or zero-copy RF transport. Native pointer snapshot, wire encoding/decoding and JavaScript validation require ownership/serialization copies; no decoded recording-sized tensor is retained. Use raw-file range playback for large recordings or an explicit specialized host/transport when your continuous RF rate exceeds this contract. The browser-only source wrapper selected bundle is about10KiB and does not include the native backend.

| Option | Default | Bound / relationship |
| --- | --- | --- |
| `width`, `height` |640×480 | Each1..8192; ARGB output width×height×4 must fit frame cap before initialization |
| `maxFrameBytes` |4MiB |32MiB, checked before pointer copy |
| `maxPositions` |256 |1024 per frame; bounds pointer traversal and canonical wire nodes |
| `maxTextBytes` |16KiB |64KiB diagnostic UTF-8 bytes; invalid UTF-8 fails visibly |
| `maxBufferedReadings` |4 |64, including in-flight callback reservations |
| `maxBufferedBytes` |32MiB |1KiB..64MiB, payload plus metadata accounting |
| `readWaitMs` |100ms |1..1000ms; must be below request deadline |
| `connectionTimeoutMs` |10s |1ms..60s; below request deadline |
| `timeoutMs` |30s |1ms..120s per process request; timeout closes owned process |
| `disconnectTimeoutMs` |1s |1ms..10s; below close budget |
| `closeTimeoutMs` |5s |100ms..30s; kills a stalled native teardown |
| `leaseMs` |30s |1..60s idle; no implicit keepalive |
| Wire response |48MiB | Independent canonical wire budget, including encoding overhead |

Image queue accounting uses payload+1024 bytes+128 per tagged position; fixed events256 bytes, diagnostic text128+four bytes per Unicode scalar as a conservative estimate. These are accounting bounds, not exact interpreter heap measurements. Callback metadata is bounded independently of frame payload. Frame limits do not enlarge queue/HTTP budgets. The generic HTTP/server limits remain independently enforced.

Close marks the session closed, releases queued events, requests disconnect and waits for its callback, then destroys the SDK. Callback roots/library handles remain alive until process exit, including uncertain teardown; there is no manual unload under possible SDK threads. The parent kills the child if the cleanup budget elapses. `forced:true` reports missing/nonzero native acknowledgements or forced termination; `processExited:false` means exit was not yet confirmed at that receipt. The shared worker registry also owns the child during startup and server shutdown. A forced process exit does not prove the physical probe/App stopped imaging; this is a receive client and never implicitly changes that state.

## Evidence and remaining boundaries

The Windows13.1 SDK release archive was checked against its published SHA256. Its three installed headers match the independently pinned source hashes. A real library inspection and explicit **init/destroy without any endpoint** succeeded with both statuses0. No probe was opened and no vendor Python module was imported.

An original C++ test library compiled against those actual headers emits all nine initialization callback kinds from a real native thread, mutates borrowed buffers after return and exercises failures. All eight struct sizes/alignments and all69 field offsets (85 layout facts) agree with the Python ABI. Fifteen native-host checks plus seven shared wire/process checks and fourteen Cast regressions pass, including overflow, bad counts/pointers/layouts, revision mismatch, accepted-but-unfinished connections, partial-init cleanup, busy leases, abort/late data, idle expiry, failed disconnect and hung destroy termination. Browser source/callback handles, authenticated native worker HTTP, strict hints and an isolated offline two-package install also pass. No SDK binary or optional backend ships in either package.

This completes the selected **recording + metadata/IMU/TGC + Cast receive/native host** baseline. Actual probe/App/firmware/OS/device-mode/rate/geometry acceptance remains priority1,last. Solum is a separate access-gated OEM partnership/per-probe-certificate workflow; no Cast/Solum ABI equivalence is assumed. Archive decompression remains caller-selected. Cast raw-buffer availability/download, parameter queries/writes, control commands, capture authoring and direct image-ready buffer retrieval are not implemented by this receive-only host; ready notifications are preserved without inventing a pull function absent from the pinned header. The supplied-host callback route can retain additional host-native tools on `.api.connection()` without replacing its common getters. These boundaries remain recorded rather than being advertised as complete brand-wide coverage.
