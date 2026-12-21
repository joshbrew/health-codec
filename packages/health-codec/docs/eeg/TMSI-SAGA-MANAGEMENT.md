# TMSi SAGA settings and card recordings

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Short setup and familiar native handles](#short-setup-and-familiar-native-handles)
- [Configuration with few lines and explicit choices](#configuration-with-few-lines-and-explicit-choices)
- [Card list and metadata semantics](#card-list-and-metadata-semantics)
- [Stored samples remain explicitly stored](#stored-samples-remain-explicitly-stored)
- [Cleanup and servers](#cleanup-and-servers)
- [Scope and evidence](#scope-and-evidence)

</details>
<!-- end guide navigation -->

`openTmsiSaga` opens an explicitly selected **idle** device owner in
`health-codec-node/tmsi/saga`. It shares runtime pinning, device+dock serial
checks, one child main thread, request bounds and ownership with live acquisition.
It does not start a live signal or impedance stream. Six control/card exports
are bound only for management; the 11-export acquisition baseline remains usable
without those additional symbols. All 17 selected native structures are typed.

The SAGA and [APEX](TMSI-APEX-MANAGEMENT.md) management/card branches of step 3
and the [final cross-model audit](TMSI-AUDIT.md) are complete (3/3 selected
implementation steps). Actual vendor library,
firmware, recording layout, device and transport acceptance stays priority 1, last.
Tests use synthetic packed C calls, not physical hardware.

## Short setup and familiar native handles

```ts
import { openTmsiSaga } from 'health-codec-node/tmsi/saga';

const device = openTmsiSaga({
  pythonExecutable: host.python3,
  libraryPath: host.sagaLibrary,
  librarySha256: host.sagaSha256,
  deviceId: observed.TMSiDeviceID,
  expectedSerial: observed.DRSerialNr,
  expectedDockSerial: observed.DSSerialNr,
});

try {
  await device.ready;
  const configuration = await device.getConfiguration();
  const recordings = await device.getRecordings();
} finally {
  await device.close();
}
```

Disconnect a live common handle before opening management. Close management
before starting live acquisition with the resulting configuration. There is no
implicit stop/reconfigure/restart sequence, another owner's handle takeover or
automatic retry. The live common handle continues to expose its concrete
read-only connection at `.api.connection()`; it cannot silently become a settings
session. An idle owner has no generic EEG/EMG getter.

| Method | Native contract |
| --- | --- |
| `ready` | Exact discovery identity, open, status/full channel descriptor, and six lazy control symbols; no stream/reset/write |
| `getConfiguration()` | Fresh status and full configuration/channel queries; refused during transfer |
| `getStatus()` | Fresh native identity/status and live-buffer counters; stored progress remains separate |
| `setConfiguration({configuration,channels})` | Complete `TMSiDevSetConfig` and every unique native `TMSiDevSetChCfg` position |
| `getFullStatus()` / `getSensors()` | Same complete battery/civil-clock/storage/opaque sensor DTOs as acquisition |
| `setClock(clock)` | All 8 native civil clock fields, without host time/UTC conversion |
| `getRecordingConfiguration()` | Full `TMSiDevRecCfg`, including nested civil clocks, intervals, patient/annotation bytes |
| `setRecordingConfiguration(configuration)` | Full original ambulatory/scheduled config; no host scheduler |
| `getRecordings(capacity=128)` | One native list query; actual returned count and `atCapacity` |
| `inspectRecording(fileId)` | Native transfer start and stop to obtain details/allocated impedance buffer; no sample reads |
| `startRecordingDownload(options)` | Explicit card-file transfer with declared recorded row order, width, batch and delivery limit |
| `readRecording()` | One raw stored cursor, actual tag3 and original Float32 words |
| `getRecordingTransferStatus()` | Cached host declaration, delivered sets and sequence; not EOF/loss/recording-state inference |
| `stopRecordingDownload()` | Matching file-transfer stop, original acknowledgement |
| `stats()` / `runtime()` / `close()` | Bounded process counters, bound exports/ABI/hash and actual cleanup/exit receipts |

Writes return `{nativeStatus:0,requested}`. This acknowledges the C call, not
atomic persistence, readback, rollback, clock synchronization or eventual state.
Read back explicitly where appropriate. An interface/default/reset/logging
change may change connectivity or device behavior even if later queries fail.
The adapter never rolls it back or retries it on the assumption it failed.

## Configuration with few lines and explicit choices

The pure core helper preserves observed fields and complete native channel names:

```ts
import { createTmsiSagaConfiguration } from 'health-codec/local/tmsi/saga';

const request = createTmsiSagaConfiguration(
  await device.getConfiguration(),
  {
    PinKey: host.pinBytes,
    StoreAsDefault: 0,
    PerformFactoryReset: 0,
    WebIfCtrl: 0,
    SetBaseSampleRateHz: 4096,
  },
);
await device.setConfiguration(request);
```

The four required choices are write-only fields absent from `GetConfig`; the
helper cannot recover them. It injects no PIN, persistence, factory reset or web
control default. The caller can override sample rate, interface, triggers,
reference/automatic reference, synchronization and repair logging explicitly.
Recorded metadata does not prove a stale descriptor is current. The method
copies bytes and validates the resulting complete native request.

For per-channel changes, replace selected entries in `request.channels` using
their native `ChanNr`; keep the complete unique0..NrOfChannels-1 list.
`ChanDivider:-1` disables a channel. `AltChanName` is exactly 10 raw bytes.
`PinKey` is exactly 4 raw bytes; bytes above127 preserve their original bits in
the signed C storage. No Unicode truncation, default name or zero filling hides
an incorrectly sized input. All native scalar widths are checked; unknown
fields and accessor inputs are rejected rather than evaluated.

`PerformFactoryReset` is a native flag whose nonzero value makes the device
ignore the other settings. `StoreAsDefault` is the caller's explicit persistent
startup choice. `SetRepairLogging` can disable ambulatory recording. These
native effects are retained, not treated as harmless partial-update fields.

The configuration getter and setter have distinct native field names and
capabilities. Fields such as dock synchronization are not invented as writable
when absent from `TMSiDevSetConfig`. Clock and recording configuration use
their complete native DTOs. To alter a schedule, read the existing config,
create a copy with the desired nested fields, and submit the full object:

```ts
const current = await device.getRecordingConfiguration();
await device.setRecordingConfiguration({
  ...current,
  PreImp: 1,
  PreImpSec: 10,
});
```

Original schedule flags, intervals, civil-time conventions, status words and
patient/annotation bytes remain accessible. The adapter starts no timer or
background polling service. Header/driver/firmware restrictions remain native
errors; host receipt time never becomes a device timestamp.

## Card list and metadata semantics

Discovery IDs, durable recorder/dock serials and card file IDs are separate.
`TMSiDevRecList.RecFileID` is unsigned 16; `TMSiDevRecDetails.RecFileID` is signed 16.
Selection accepts0..65535 and verifies the same16 bits, without replacing either
original returned field. Names are 32 raw bytes and patient/annotation fields
remain raw bytes. Both start/stop civil clocks retain original signed 16 fields.
No UTC, timezone or normalized filename is synthesized.

List capacity defaults 128, max 2000. Native returned counts above capacity fail
before output copying. `atCapacity:true` means completeness is unknown, not that
the device has exactly that many files. This public SDK call provides no
pagination. Larger directories need an explicit future bounded packed-list
extension; the adapter does not hide truncation or claim an exhaustive list.

`inspectRecording` is not a passive metadata getter. The native API obtains
`TMSiDevRecDetails` by starting a selected file transfer and stopping it with
the same file ID. Both operations are explicit in the result's `transferStop`.
No samples are read. Failed stop remains an error and cleanup receipt; it is
never presented as a completed inspection.

`impedanceBuffer` is the entire allocated native `TMSiDevImpReport` output.
There is no returned validity count; `impedanceCapacity` discloses its size,
chosen from current enabled impedance channels as in the reviewed API call.
Keep `metadata.ImpAvailable`, native `ChanNr` and float32 impedance values.
Do not infer that every allocated entry is valid or that the current capacity
proves the historical impedance/signal layout. No physical unit is guessed.

## Stored samples remain explicitly stored

```ts
const details = await device.startRecordingDownload({
  fileId: selectedFileId,
  channelIndices: savedRecording.activeChannelIndices,
  layoutProvenance: 'host-declared-recording-layout',
  maxSampleSets: requestedSampleLimit,
});

try {
  const chunk = await device.readRecording();
  // Original sample-major chunk.samples and actual chunk.dataType === 3.
} finally {
  await device.stopRecordingDownload();
}
```

The native metadata has no historical channel descriptor/row count. A trusted
saved recording configuration must provide the exact original emitted row
order and width. The adapter does not substitute today's active channels.
`layoutProvenance` records that this is a **host declaration**, not a device
attestation. A wrong declared width cannot be validated by this API and may
misinterpret data even when buffer/count checks pass. Retain the original
saved configuration next to captured files. If it is unavailable, metadata
inspection remains available but this route must not guess a download layout.

Start resets the SDK's local data buffer once, starts the selected transfer and
returns its metadata plus the declared layout. It does not await first data or
start live sampling. Reads use `TMSiGetDeviceData` with actual tag3; tag1/2 is
rejected. Raw status/counter words, NaN payloads, negative zero and subnormals
survive. No exponent/sensor conversion, gap repair, physical scaling or live EEG
projection is applied. `receivedTimeNs` is host monotonic receipt, not a stored
recording timestamp; `sequence` counts delivered host chunks.

`readRecording():null` means the native buffer was empty **or** the explicit
host delivery limit was reached. It never means proven file EOF.
`getRecordingTransferStatus()` distinguishes delivered-set progress from the
host limit. Metadata `NoOfSamples` stays the original signed 32 word; it is not
silently trusted as a layout or automatic completion signal. Polling/backoff
and a finite overall application deadline belong to the caller. Always stop
the transfer explicitly or close the session; there is no hidden read loop.

Batch defaults 128, max 4096 sets, 1..256 unique declared channels, at most 1048576
values/4 MiB fixed native buffer. The host must choose `maxSampleSets` in
1..2147483647. Each pull limits native capacity to the remaining host budget;
excess returned counts fail. Allocation stays fixed over the transfer. Node
returns an owned raw copy. Frame/JSON/temporary copies and the SDK's own buffer
are separate from this4 MiB array bound. Canonical wire remains capped at 8 MiB.
No additional channel-row copies, ring, per-chunk configuration poller or SDK
acquisition thread is added.

Settings/metadata/list operations that require idle state are refused during
a transfer. Optional status/sensor queries may also be rejected by real driver
states. Native failures close the owned session; no automatic retry, state
switch, takeover or rollback. The request coordinator admits16queued operations
and one stored read; excess caller requests fail busy without a native call.
Existing deadline, idle lease and close bounds are unchanged.

## Cleanup and servers

Closing an active file transfer attempts its matching stop once, then closes
the native interface and waits for actual child exit. A failed explicit stop
is retained and is not retried during cleanup. Reports add
`recordingTransferStopStatus, recordingTransferStopAttempted,
recordingTransferStopped` to existing stop/interface/forced/process receipts.
`standaloneRecordingStopped:false` always means this workflow has not
established on-card acquisition state. A completed file transfer stop is not
an acknowledgement that standalone recording was stopped.

Child failure responses now preserve their cleanup receipt over the existing
canonical health wire. Parent process-exit evidence still comes from the OS;
a child receipt cannot invent an exited process. Hung calls remain in the
killable child and no library is unloaded while vendor threads may remain.

Use the existing authenticated acquisition worker/server with a trusted host
definition and explicit command allowlist. The management server fixture shows
`defineHealthDevice`, empty setup, an owned session, profile and named commands;
host paths/hash/serial selection never come from HTTP. Commands can expose
native request/response DTOs while preserving canonical typed arrays, bigints
and source-specific bytes. Only explicitly authorized commands are reachable.
Remote file IDs should be scoped by the application's owner/access policy;
record metadata can contain patient identifiers.

## Scope and evidence

The pinned public Python 5.3.0.0 C wrapper actually binds17SAGA exports:all 11
acquisition/read-only exports plus 6management/card exports. The AST/layout
audit reconciles17structures and all 17effective signatures against3hashed
source files without vendor execution. Additional repair, calibration,
diagnostic logging, firmware/product/network functions appear as commented C
prototypes rather than effective wrapper bindings. They are not represented
as tested operations here; native headers/runtime-specific contracts and
separate implementation are required. Poly5/XDF export-file readers are also
separate from this raw card transfer route; existing XDF support retains its
own declared scope.

Focused synthetic foreign-call checks cover exact bytes/nested structs,
identity, optional symbol binding, acknowledged writes, readback timing, busy
states, unsigned/signed IDs, raw tag3 words, buffer/count limits and failed stops.
Core/Node strict consumers expose concrete fields and selected method hints.
Worker HTTP and offline tarball installations check real process/server
composition without optional backend packages, install scripts or workspace
links. No actual SAGA SDK binary, driver or amplifier was used.

Sources:[pinned SAGA source](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627/TMSiSDK/device/devices/saga),
[official SAGA examples](https://artinis-medical-systems-b-v.github.io/TMSi-Documentation-Python-Interface/getting_started/examples_saga.html),
[management audit](../../evidence/audits/tmsi-saga-management-audit.json), [live acquisition](TMSI-SAGA.md).

Native C hosts require Python 3.11+ for the standard-library fingerprint path.
Older interpreters fail backend-version before loading a library; the browser
source codecs and already-converted SampleData route require no Python runtime.
