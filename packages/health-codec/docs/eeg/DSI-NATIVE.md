# DSI direct C acquisition

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Explicit host choices](#explicit-host-choices)
- [Exact I/O and native provenance](#exact-io-and-native-provenance)
- [Efficient bounded acquisition](#efficient-bounded-acquisition)
- [Cleanup and server integration](#cleanup-and-server-integration)
- [Evidence and remaining scope](#evidence-and-remaining-scope)

</details>
<!-- end guide navigation -->

The selected public DSI baseline is **3/3 steps complete**.
[Idle native controls and final audit](DSI-MANAGEMENT.md) complement this acquisition guide. The selected public C **1.13.1**
baseline now supplies isolated acquisition, full native channel/source data and
typed common electrical getters. [Runtime inspection](DSI-SDK.md) remains a
separate operation that opens no headset. Existing [LSL](DSI.md) remains a
distinct publisher path. This implementation has synthetic foreign-call,
server and package evidence; actual headset/driver/firmware acceptance is pending.

```ts
import { createHealthApi } from 'health-codec/api';
import { dsiSdkDevice } from 'health-codec-node/dsi/sdk';

const board = createHealthApi({
  board: dsiSdkDevice({ eeg: [0, 1], emg: [2] }, host.dsiOptions),
}).device('board');

await board.start({});

try {
  const result = await board.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
  const status = await board.api.connection().getStatus();
} finally {
  await board.disconnect();
}
```

The example indices must come from the actual configured montage. Only supplied
getters appear on the concrete definition. Profile and signal getters now retain
their respective raw output types, including `raw.sourceRows` hints for signals.
The shared pull type derives raw hints from each route; runtime cursor behavior
is unchanged. Host-specific tools remain at `.api.connection()`.

## Explicit host choices

`DsiSdkNativeOptions` pins an existing absolute Python 3.11+ executable,
trusted library path/SHA256, exact API version `1.13.1`, explicit printable ASCII
port, expected uint32 serial, observed sample rate and filter mode. Supply the
native montage and reference strings, `autoswap`, `signalBufferSeconds` and
`impedanceBufferSeconds` explicitly. Empty reference is an explicit choice of
the SDK's default-reference semantics. No serial environment variable, first
device match, silent reference/filter change, ADC setting or port fallback is
selected by the wrapper.

The expected sample rate and filter are **readback pins**. This reviewed header
does not provide the current guide's `ConfigureADC` binding; the wrapper does not
mix that newer interface into the old ABI. A mismatched native version, serial,
rate or filter fails visibly. The C library supplies neither authentication of a
wearer nor app consent: trusted host registration and server permissions own the
target-user/device association.

Readiness requires the exact version/hash and 52 selected effective signatures,
owned headset creation, explicit port connection, serial/rate/filter checks,
chosen montage, complete native metadata, explicitly sized SDK buffers and a
startup flush, a registered callback, acknowledged acquisition start, and the
first nonempty matching callback. The version/export report retained by
`.runtime()` describes its **pre-open probe phase**, so its `deviceOpened:false`
is not the later acquisition state. Symbol presence and a matching version
still do not prove an installed binary's ABI or model/firmware acceptance.

## Exact I/O and native provenance

| Surface | Output |
| --- | --- |
| `createDsiSdk(options)` | Explicit `DsiSdkNativeSession`, with `ready`, `read`, `metadata`, `runtime`, `getStatus`, `stats`, and `close`. |
| `ready.metadata` / `getProfile()` | Complete original port/firmware/info/montage/reference/factory-reference strings, serial/rate/sensor count/filter and native mode words, every channel and source descriptor. |
| Native C strings | One `{bytes, utf8}` structure: owned original bytes excluding NUL, independently checked strict UTF8 or null. Native NULL and empty text remain distinct; malformed UTF8 stays raw. |
| Montage channel metadata | Native zero-based position, complete name/expression, original int32 referential/trigger flags. No truncation of negative-reference suffixes. |
| Source metadata | Native source position/name, trigger/sensor/referential/factory-reference/common-mode flags, original double gain and DC offset. No guessed units or reapplication of calibration. |
| `read()` | Original `Float64Array` sample-major matrix: all montage channels, all underlying sources, then callback `packetTime`; callback count, host delivery sequence/receipt and bounded queue evidence. |
| `getEeg/Emg/Ecg/Eog()` | Selected channel values plus original packet times, rate/source/clock and native descriptors, with complete owned `DsiSdkReading` alongside them. |
| `raw` | Original interleaved doubles, every `channelRows` and `sourceRows` array, `packetTimes`, metadata and queue evidence. Common projections share the owned row arrays. |
| `.api.connection().getStatus()` | Native connection/elapsed values and original headset/per-channel size_t buffer capacity/occupancy/overflow counts as bigint. No battery query, reset or clear is implied. |

These are SDK `GetSignal` outputs, **not ADC words**. Existing SDK montage,
filtering and source transformations already apply. All doubles, including
waveform NaN/infinity, negative zero and values beyond float32 precision, remain
unchanged. Source columns can contain repeated/held values; there is no implied
independent source sample rate or resampling. Trigger rows remain in raw data and
cannot be selected as physiological getters. Canonical trigger events, additional
sensor interpretation and their exact units are separate work.

This API has no per-channel unit getter. Common signal units remain
`device-native`; no voltage conversion or calibration is inferred from examples
displaying microvolts. Callback packet times are original seconds with an
unverified origin; repetitions and regressions survive. They are not UTC,
host receipt times, verified hardware capture timestamps, or reconstructed
uniform sample times. Host `receivedTimeNs` and host sequence are separate.

## Efficient bounded acquisition

The child main thread owns **all** C calls. Foreground `Idle(h, 0)` drives the
registered callback; no SDK background acquisition thread is started. Channel
and source handles/getter functions and metadata are cached once. Each callback
reads every cached channel/source double and checks the SDK error surface once
after the complete row. A callback from another thread, another handle or an
unexpected user pointer fails closed. Exceptions are latched rather than
unwound across C.

One preallocated callback FIFO defaults to 1,024 rows, maximum 4,096, with a
4 MiB/524,288-double aggregate cap including packet-time columns. A full FIFO
fails with a visible capacity error; it never overwrites rows to keep streaming.
Reads drain queued data first, then drive one native foreground pump when empty.
There is no hidden background drain while an app holds a frame. Apps must pull
fast enough for the actual device/driver buffers; sustained loss behavior remains
unaccepted. Native overflow counters are retained without inventing a combined
device/transport loss total.

`batchSamples` defaults to 128, maximum 4,096 and at most the FIFO capacity.
Per-pull value/storage limits apply before starting and before publication.
Native reads validate decoded wire storage without deinterleaving or copying it
again. The common source owns one interleaved copy and one set of row arrays;
getters share those rows. Fixed native FIFO, SDK/kernel buffers, temporary wire
encoding, and caller history are distinct allocations, not a whole-process heap
claim. Strings have a 256 KiB aggregate metadata budget and individual 1 KiB
caps, except the 16 KiB info string.

Before requesting SDK buffer allocation, the sum of both requested durations
times the pinned rate and total channel/source rows is capped at 1,048,576
values (each duration is rounded up to full sample counts). This is a request
budget; undocumented SDK stages and actual native allocation remain external.

The existing canonical health wire v1 stays bounded to 8 MiB and 4,096 graph
nodes. Its shared Node coordinator now lives in `src/transports`, independently
of vendor folders: at most 16 queued operations and one active data read. The
dispatcher has one reader mailbox. The request deadline defaults to 30 seconds
(maximum 120), first-data wait to five seconds (maximum 120), and idle lease to
30 seconds (maximum 60); none extends the parent deadline. Import/registration
loads no native runtime. The host supplies the existing SDK and driver; neither
is downloaded or bundled.

## Cleanup and server integration

Close disables callbacks, attempts acquisition stop once, explicitly disconnects
and deletes the owned headset, then waits for actual process exit within the
bounded grace. Each outcome is independent. A native acknowledgement here means an error-free
SDK return, not verified completion of a radio command or persistence. Original SDK error bytes are copied
before clearing its process-local error slot, retained in cleanup receipts with
the operation name, and never substituted by a zero-success status. A failed
stop is not retried. A late callback after close returns without reading handles.
Callback and library references remain alive until process exit; no manual
unload occurs after an unconfirmed detach/delete.

The parent can terminate hung C work. `forced` and `processExited` remain
separate; close can return before forced OS termination settles. The module's
per-port lease releases only on actual exit, with Windows COM spelling
normalization. It is not a cross-application hardware lock. No standalone/on-card
recording state is inferred from stopping this live stream.

The existing authenticated acquisition worker and HTTP/socket server carry the
same getters, raw bytes/arrays and bigint diagnostics. A trusted acquisition
module pins host paths, port, montage, user and device. Expose native diagnostics
through an explicit command allowlist; remote setup cannot replace runtime pins
or invoke unlisted controls. No different server backend or transport format is
introduced.

## Evidence and remaining scope

The [source audit](../../evidence/audits/dsi-sdk-source-audit.json) reconciles all 115 header facts and
the 50 acquisition plus two probe signatures. Tests use original real ctypes
foreign-call trampolines and controlled pointer/error/callback cases, not a DSI
DLL or headset. They cover FIFO wrap, full source data, callback affinity,
identity/readback pins, exact counters, malformed input, abort/deadline and failed
stop. Strict core/Node consumers and authenticated worker HTTP verify the typed
common/native path. An actual offline core+Node tarball consumer checks it without
optional backends, install scripts or workspace links.

Run the focused `dsi-sdk` core tests, Node `dsi-sdk-acquisition`/HTTP tests, and
`python -B tests/dsi_sdk_acquisition_test.py`. The optional package proof is
`node scripts/check-dsi-sdk-acquisition.mjs <report.json>` with an existing
absolute `HEALTH_CODEC_DSI_PYTHON` path. [Acquisition audit](../../evidence/audits/dsi-sdk-acquisition-audit.json)
records current counts and exact scope.

Step 3 is complete for the selected baseline: [explicit idle management](DSI-MANAGEMENT.md)
adds impedance/battery/alarms/configuration/reset/logs and read-only processing
stage inspection. The final audit accounts for 90 selected bindings and 25
explicit exclusions across all 115 declarations. No native recording/export API
exists in the pinned header; exact DSI export schemas remain separate gates.
Newer SDK/ADC/accelerometer/features, access-gated TCP, optical/fNIRS and actual
runtime/driver/model/firmware/platform/calibration/timing acceptance remain
explicitly outside this selected baseline. Physical acceptance is priority 1, last.
