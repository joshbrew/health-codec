# DSI native controls and final selected SDK audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal explicit workflow](#minimal-explicit-workflow)
- [Typed native methods](#typed-native-methods)
- [Messages, ownership and resource bounds](#messages-ownership-and-resource-bounds)
- [Recording, file formats and SDK extension boundary](#recording-file-formats-and-sdk-extension-boundary)
- [Reproducible validation and remaining gates](#reproducible-validation-and-remaining-gates)

</details>
<!-- end guide navigation -->

The selected public C **1.13.1 baseline is complete, 3/3 steps**: explicit
[runtime inspection](DSI-SDK.md), [foreground acquisition](DSI-NATIVE.md), and
idle native management with this final audit. This means 90 reviewed bindings
and a documented disposition for all 115 declarations. The remaining 25
alternate, debug, background-acquisition and custom processing functions are
listed individually in [the audit](../../evidence/audits/dsi-sdk-final-audit.json). Newer SDKs and
physical headset acceptance remain separate work.

## Minimal explicit workflow

```ts
import { openDsiSdk } from 'health-codec-node/dsi/sdk';

const headset = openDsiSdk(host.dsiManagementOptions);

try {
  await headset.ready;
  const configuration = await headset.getConfiguration();
  await headset.startImpedance();
  await headset.pump(2); // Explicit foreground SDK processing; no hidden poller.
  const impedance = await headset.getImpedance();
  await headset.stopImpedance();
  const messages = await headset.readMessages();
  consume(configuration, impedance, messages);
} finally {
  const cleanup = await headset.close();
  retainCleanupEvidence(cleanup);
}
```

`DsiSdkManagementOptions` requires an existing absolute `pythonExecutable`,
`libraryPath`, trusted lowercase SHA256 `librarySha256`, exact
`expectedApiVersion: '1.13.1'`, explicit `port`, uint32 `expectedSerial`, and
`source: { targetUserId, connectionId, deviceId, transport }`. No environment
lookup, default port, device chooser or serial guess is used. Host runtime paths
and wearer identity belong in trusted server configuration. `bridgePath` is
optional trusted executable code, intended for a host-supplied bridge/test host.
Never accept those fields from a remote request.

Import is inert. Calling `openDsiSdk` launches one stdlib-Python C owner;
`ready` connects, checks serial, subscribes to per-headset messages and reads
current metadata. It does not choose a montage/reference, reallocate or flush
buffers, start acquisition, start impedance, or reset hardware. An empty idle
montage and unknown native sample rate are preserved. Live signal publication
still requires a nonempty layout and a finite positive rate.

Close an idle owner before opening live acquisition through `createDsiSdk` or
`dsiSdkDevice`; both share the same process-local per-port lease. The lease is
released only on actual helper exit. Independent applications/processes are
outside this lease. There is no automatic mode switch. Common live getters use
the same typed `.api.connection()` route documented in [DSI-NATIVE](DSI-NATIVE.md).

## Typed native methods

All fields and return shapes are declared in
[`management.d.ts`](../../../health-codec-node/src/integrations/dsi/sdk/management.d.ts),
reexported from `health-codec-node/dsi/sdk`. Native indices refer to the current
SDK snapshot, and are refreshed after layout/name/reference changes.

| Methods | Inputs and returned evidence |
| --- | --- |
| `metadata`, `runtime`, `stats` | Admitted metadata, pre-open runtime inspection and host process counters; `runtime().deviceOpened` describes the probe, not current connection state. |
| `getConfiguration`, `getStatus` | Fresh native channel/source/reference/filter/mode metadata; exact bigint headset/channel buffer counts. |
| `startImpedance`, `pump(seconds)`, `getImpedance(sourceIndices?)`, `stopImpedance` | Explicit start/event processing/read/stop. Default selection is current referential EEG sources; explicit indices retain caller order. Per-source outputs and the separate common-mode fault metric remain `device-native`. No quality grade, stabilization assumption or unit conversion. |
| `queryBattery`, `getBattery(batteryIndices)` | Query and passive read are separate. Indices are mandatory signed native integers; levels, text bytes and Bluetooth status retain native sentinels. No inferred pack count or percentage. |
| `getAlarms`, `readAlarm({ remove })`, `clearAlarms` | Bigint before/after queue counts, original signed alarm code, `null` for empty; `remove: false` peeks and `true` explicitly consumes. Code zero remains a code. |
| `getSourceNames(selection)` | Explicit native bit mask; immutable `dsiSdkSourceSelections` provides the header's 13 named values. Original C-string bytes and strict nullable UTF8. |
| `setMontage({ montage, reference, autoswap })`, `addMontageSource({ sourceIndex })`, `addMontageExpression({ expression, autoswap })`, `forgetMontage()` | Explicit native layout requests with fresh observed metadata. Empty montage after forget is valid idle state. |
| `setDefaultReference({ expression, autoswap })`, `setTraditionalReference({ autoswap })` | Explicit native reference choices. Traditional reference retains returned original text as well as fresh observed metadata. |
| `useNamingScheme({ scheme })`, `renameSource({ from, to })`, `addSourceAliases({ aliases })`, `setChannelName({ channelIndex, name })`, `setSourceName({ sourceIndex, name })` | Vendor-native naming syntax and return codes; full metadata refreshed. Source aliases here are an actual SDK feature. |
| `setVerbosity({ level })`, `setBufferDurations({ signalSeconds, impedanceSeconds })`, `flushBuffers()`, `configureBatch({ sampleCount, targetDelaySeconds })`, `configureBufferingController({ secondsBetweenUpdates, smoothing, P, I, D })` | Explicit bounded finite settings. No automatic tuning or flush. Native duration requests require a valid observed rate and the acquisition request-size budget. |
| `startAnalogReset`, `lockAnalogReset`, `releaseAnalogReset`, `shutdown` | Explicit native control requests. Shutdown can lose connection; its return does not establish power-off. |
| `getSignals()` | Successive channel/source getters, including SDK-calculated raw signal; not an aligned callback frame and not ADC words. |
| `readBufferedChannel({ channelIndex, maxSamples })`, `flushChannelBuffer({ channelIndex })` | Destructive native single-channel FIFO, up to 4096 original doubles; exact before/after/capacity/overflow counters. No reconstructed timestamps or alignment. |
| `getProcessingStages()` | Read-only stage/channel names and expressions, up to 64 stages and 256 total channels. No custom callbacks, native pointers or arbitrary memory access. |
| `readMessages(maxRecords?)`, `close()` | Bounded original message records and explicit cleanup evidence described below. |

Input text is printable ASCII, at most 256 characters, with empty values allowed
only for the documented reference/name fields. Montage-expression semantics are
interpreted by the SDK. No JavaScript evaluation or automatic clinical montage
is applied. Mutation of a caller's input after queuing does not change a request.

Write receipts include `requested`, `nativeReturned: true` and `nativeResult`
(`null` for C void, original integer/text where returned). Layout/name writes
also include `observed`, freshly queried after the native call. This establishes
an error-free SDK return, not radio completion, persistence, rollback, or an
atomic configuration transaction. Original native errors remain byte-preserving.

## Messages, ownership and resource bounds

The log callback copies at most 4096 original bytes per message, returns the
SDK's continue value 1, and calls no SDK function. It may run on a vendor thread;
a short separate lock protects the bounded FIFO. Native acquisition callbacks
remain restricted to the foreground C owner. Log `receivedTimeNs` is host
monotonic receipt time, not a headset clock or UTC.

Each record includes bigint sequence, receipt time, signed native debug level,
and `{ bytes: Uint8Array | null, utf8: string | null }`. NULL, empty and invalid
UTF8 remain distinct. `observedMessages`, `droppedMessages`, `oversizedMessages`
and `copyErrors` count host-observed callbacks; they do not establish complete
hardware log delivery. Full queues drop whole new messages; oversized strings
are rejected whole. `readMessages` drains records, and close returns remaining
records so undrained messages are not silently discarded.

| Resource | Default / maximum |
| --- | --- |
| Message FIFO | 128 / 256 records; 256 KiB / 1 MiB bytes; minimum byte cap 4096 |
| Message drain | 128 / 256 records per call |
| Foreground pump | Explicit 0..5 seconds; no timer or background poll |
| Idle lease | 30 / 60 seconds; no automatic keepalive |
| Request coordinator | 16 queued operations, one native request at a time |
| Metadata | At most 256 combined montage channels and sources; original text aggregate capped at 256 KiB |
| Processing stages | 64 stages, 256 total channels; same aggregate text cap |
| Native channel FIFO read | 4096 doubles, 32768 sample bytes per response |
| Private process frame | 8 MiB canonical health wire v1; server transport limits are separate |

Cleanup detaches owned callbacks, stops an owned impedance start, releases an
owned analog reset, then disconnects and deletes the handle. It does not stop an
unowned pre-existing impedance mode automatically. Explicit failed stops/releases
are retained and not retried. Distinct receipt flags record attempts and native
acknowledgements; handle deletion is not proof that a prior command succeeded.
Unconfirmed cleanup sets `forced: true`, original error bytes survive, and the
lease remains until OS exit. Late callbacks are inert; callback storage remains
alive until process exit. `standaloneRecordingStopped` remains false because it
has not been established. Caller-retained history, driver/library/native buffers,
logging threads and other applications are outside the listed host bounds.

## Recording, file formats and SDK extension boundary

| Route | Verified implementation boundary |
| --- | --- |
| Direct C1.13.1 | Header declares no recording, file download or export API. No native recording command is invented. |
| Capturing returned data | Applications can persist the existing canonical health wire v1 DTOs, including provenance, raw doubles, clock limitations and metadata. No alternate DSI recording format is introduced. |
| DSI-Streamer CSV or vendor export | Requires exact versioned schema and fixtures before claiming a decoder. The official C tutorial writes application CSV; it is not an SDK file API or evidence of synchronized lossless export. |
| EDF/EDF+ | Existing generic `health-codec/files/edf` reader remains independent. Exact DSI export labels, units, clocks and annotations need verified fixtures. |
| Custom processing graph | 25 excluded declarations are fully enumerated in the audit. Unsafe pointer/custom callback lifetime contracts and alternate background loops are not exposed through JSON. Host-side DSP remains separate from the original SDK data. |

The current [official reference](https://support.wearablesensing.com/api/quick_reference.html)
and [C tutorial](https://support.wearablesensing.com/api/getting_started/start_c.html)
inform workflow boundaries. They describe newer features and a double-returning
`WaitForBatch`, whereas the pinned header declares void. No version blending,
unreviewed ADC/accelerometer feature calls or unit assumptions are made.

## Reproducible validation and remaining gates

[Final audit](../../evidence/audits/dsi-sdk-final-audit.json) records the pinned header digest, all 115
declaration facts, 90 effective signatures, 25 exclusions, focused checks and
offline package evidence. Tests use original ctypes foreign-call trampolines,
including native logging threads, malformed identity/metadata, callback failures,
FIFO overflow, caller mutation, failed detach/stop/release, abort and OS-exit
ownership. These are synthetic tests, not a vendor DLL or headset run.

Run `node --test tests/dsi-sdk-management.test.mjs tests/dsi-sdk-management-http.test.mjs`
in `health-codec-node`, and the Python `dsi_sdk_*test.py` tests. The isolated
package proof is `node scripts/check-dsi-sdk-management.mjs <report.json>` with
an existing absolute `HEALTH_CODEC_DSI_PYTHON`. It installs only the core and
Node tarballs offline without optional backends, install scripts or workspace
links, then exercises an authenticated acquisition worker with an explicit
command allowlist. Runtime paths and shutdown/reset tools are not remotely
enabled by default.

Windows/Linux little-endian 64-bit and Python 3.11+ are the selected host ABI
scope; synthetic execution here was on Windows. No vendor SDK/source/binary,
Python package, NumPy, LSL or hardware backend is bundled or downloaded. Actual
licensed binary/header matching, OS/driver/model/firmware behavior, signal units
and calibration, sustained throughput, radio/control timing and physical
acceptance remain priority 1, last. Current SDK features, access-gated TCP,
optical/fNIRS and exact export schemas require separate reviewed contracts.
