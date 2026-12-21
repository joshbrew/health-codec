# TMSi APEX settings and card recordings

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Compact setup and native controls](#compact-setup-and-native-controls)
- [Explicit pairing](#explicit-pairing)
- [Native stored metadata](#native-stored-metadata)
- [Stored downloads and counters](#stored-downloads-and-counters)
- [Driver events and cleanup](#driver-events-and-cleanup)
- [Servers,proofs and scope](#serversproofs-and-scope)

</details>
<!-- end guide navigation -->

`openTmsiApex` adds an explicit idle owner to `health-codec-node/tmsi/apex`.
`pairTmsiApex` performs explicit pre-open Bluetooth pairing. Live acquisition
remains a separate workflow. Nothing pairs, opens, resets, writes or downloads an
SDK when you import or register a device. The host supplies its existing Python 3,
trusted native library SHA256, paths and exact observed device/dongle identities.

This implements the APEX branch of TMSi step 3 alongside
[SAGA management](TMSI-SAGA-MANAGEMENT.md). The [final audit](TMSI-AUDIT.md) is
complete; TMSi is 3/3 selected implementation steps. Current checks use public-source facts
and synthetic foreign-function calls, not an actual driver or amplifier.
Physical/current firmware/transport acceptance is priority 1, last.

## Compact setup and native controls

```ts
import { openTmsiApex } from 'health-codec-node/tmsi/apex';

const device = openTmsiApex(host.apexOptions);

try {
  await device.ready;
  const current = await device.getConfiguration();
  await device.setConfiguration({
    ...current.configuration,
    BaseSampleRate: 1024,
  });
  const files = await device.getRecordings();
} finally {
  await device.close();
}
```

Options use the same exact device ID/recorder serial, USB1(default) or
Bluetooth6 selection as acquisition. Bluetooth open requires an already-paired
recorder and explicit dongle ID/serial. No automatic pairing, transport fallback,
busy-handle takeover or retry. Disconnect live acquisition before management;
close management before starting a newly inspected live workflow.

`ready` confirms discovery, owned open, full original native metadata and lazy
management symbols. It starts no live stream, does not reset the local data
buffer, and performs no settings write. Sixteen queued operations and one raw
stored cursor share the existing single child main thread and canonical wire.
The SDK owns its own internal buffering; there is no added host ring, settings
poller, acquisition thread or background event loop.

| Method | Native output/effect |
| --- | --- |
| `getConfiguration()` | Fresh complete descriptor:info, sampling/header/channels, cycling, references, impedance metadata |
| `setConfiguration(configuration)` | Complete `BaseSampleRate,ImpedanceLimit,LiveImpedance` native sampling config |
| `getStatus()` | Original recorder info and live-buffer host counters; stored progress is separate |
| `getPowerStatus()` / `getInterfaceStatus(interfaceId?)` | Original signed battery/power/interface words; idle status can query USB1 or Bluetooth6 without switching transport |
| `getClock()` / `setClock(clock)` | All 8 original signed civil-time fields; no host/UTC/timezone conversion |
| `getChannelConfiguration()` | Fixed and alternate name arrays plus actual returned count; native `ChanIdx` retained |
| `setChannelConfiguration(channels)` | Exact native IDs and 10-byte alternate-name arrays, no UTF truncation/padding defaults |
| `getReferenceConfiguration()` / `setReferenceConfiguration(channels)` | Original native IDs and signed reference state:-1 disabled, 0 excluded, 1 included |
| `setInterfaceConfiguration({interface,control})` | Explicit USB1/Bluetooth6 enable1/disable0; may alter connectivity after ACK |
| `getRecordingConfiguration()` / `setRecordingConfiguration(configuration)` | Full native card schedule, flags, nested civil clocks and raw annotations |
| `getCardStatus()` | Original recording count and total/available card-space words |
| `getRecordings(capacity=128)` | One C list call, returned rows, capacity and at-capacity indicator |
| `inspectRecording(fileId)` | Passive native file header+complete metadata, no start/reset/stop transfer |
| `startRecordingDownload(options)` | Explicit range/count request and stored metadata-derived channel layout |
| `readRecording()` | Actual stored tag3 and original Float32 words, one cursor |
| `getRecordingTransferStatus()` / `stopRecordingDownload()` | Host delivered progress and explicit matching file stop |
| `getEventCount()` / `getEvent()` | Driver-global queue count/pop, original event IDs and status codes |
| `resetEvents()` | Explicitly clears this loaded driver's global event queue |
| `resetCard()` | Explicitly clears the device's memory-card contents |
| `resetToFactoryDefaults()` | Explicit device factory defaults |
| `runtime()` / `stats()` / `close()` | Original driver version/hash/layouts, process bounds and cleanup/actual-exit evidence |

Writes return `{nativeStatus:0,requested}`. This is the C acknowledgement, not
atomic persistence, readback, rollback or eventual connectivity. No automatic
readback/retry/reconnect hides a partial state change. Reset and interface
effects are explicit; no reset is part of setup, inspection, download stop or
cleanup. Read back or rediscover explicitly before a subsequent workflow when
configuration/default/interface changes require it.

Sampling base rates documented by the selected SDK are 1000 and 1024. Native
signed impedance-limit/live-impedance fields remain available. Types preserve
the native widths; the actual driver/firmware remains authoritative on supported
configurations. No physical-unit scaling, signal quality or status normalization
is inferred from an acknowledged setting.

Names/references use actual `ChanIdx`, not the Python wrapper's positional list
aliases. Duplicate/unknown write IDs, wrong byte capacities and partial native
structures fail. Keep the full returned reference list when implementing an
SDK-style whole-configuration update; there is no hidden merge, and firmware
validates submitted partial lists. Full card schedules retain `StartControl`,
`EndControl`, storage flags, start/stop clocks, pre-impedance settings and 64-byte
annotations. No SAGA-only recurrence/patient fields are invented for APEX.

## Explicit pairing

```ts
import {
  discoverTmsiApex,
  pairTmsiApex,
} from 'health-codec-node/tmsi/apex';

const found = await discoverTmsiApex({ ...host.runtime, interface: 6 });
await pairTmsiApex({
  ...host.runtime,
  interface: 6,
  deviceId: selected.TMSiDeviceID,
  expectedSerial: selected.SerialNumberDataRecorder,
  dongleId: dongle.TMSiDongleID,
  expectedDongleSerial: dongle.SerialNumber,
});
```

Both IDs and serials must match a fresh discovery before the pairing call.
Pairing occurs before any interface is opened. One native `TMSiPairDevice`
call receives the selected dongle/device IDs; its status and pre-call snapshots
are returned, then the child exits. No automatic open or post-pair rediscovery
occurs. An already-paired/error status remains the original unsigned 32 failure;
it does not trigger unpairing or takeover. Discover explicitly again before
opening Bluetooth and observe its pairing/dongle state. Pairing is not a claim
that a later connection is ready. Events from the pairing child's queue are not
silently replayed into a later process.

The live/inspection baseline binds20exports. Pairing binds only one additional
export. Idle management binds all 18additional selected exports, 38total.
Acquisition does not fail because a management-only export is absent. These
are explicit runtime requirements; no driver/backend package is installed.

## Native stored metadata

Unlike SAGA's card API, APEX reports the historical file channel layout.
`inspectRecording` returns:

```text
{ header,details,channels,cyclingStates,impedanceMetadata,impedanceReports }
```

The independent core `validateTmsiApexRecordingDescriptor` validates/owns this
same source contract without a Node/Python/native dependency. It checks full
packed structures, counts, widths and channel/cycling IDs. Header counts must
match the actual returned arrays and impedance-metadata count. Capacity is 256
entries per category; excess native counts fail before output slicing.

All stored channels remain in native order, including disabled, status and
counter rows. File base rate, interface, coefficients/exponents, fixed strings and
cycling metadata are independent from today's live configuration. File
`NumberOfSamples` is unsigned 32, not signed or rounded. Names/annotations remain
original bytes and civil clocks remain source fields, not UTC timestamps.

Impedance reports retain returned `ChanIdx,ChanName,ImpedanceRe,ImpedanceIm` and
their actual count, including repeated/unknown IDs. Real/imaginary unit strings
come from independent native report metadata. No hardcoded kOhm/nF conversion,
magnitude/phase calculation or positional relabeling. APEX has a real returned
report count; this is distinct from SAGA's disclosed allocated output buffer.

Card lists default 128, max 2000slots. `atCapacity:true` means completeness is
unknown, not that the card has exactly that many recordings. The native list
call offers no pagination. Larger directories require a separate bounded-list
extension; truncation is not hidden or called complete.

## Stored downloads and counters

```ts
const start = await device.startRecordingDownload({
  fileId: selectedFileId,
  startCounter: 0,
  numberOfSamples: requestedSets,
});

try {
  const chunk = await device.readRecording();
  // chunk.channelIndices follows start.descriptor.channels,not current live rows.
} finally {
  await device.stopRecordingDownload();
}
```

Start reads the native file header/metadata, checks the selected file ID, allocates
a fixed native buffer, resets the local SDK data buffer once, and sends the
explicit `TMSiDevSetCardFileReq`. Its original request and complete descriptor
are returned. It starts no live sampler and awaits no first-data poll loop.

`StartCounter` defaults 0 and retains its original uint32 semantics. The caller
must supply `numberOfSamples` in 1..4294967295. The adapter does not reinterpret
the counter as UTC, guess offsets/wrap, clip a request to a derived date range or
equate the request with whole-file EOF. The native SDK/firmware validates the
range. The requested count is also the host delivery bound.

Reads return `{fileId, layoutProvenance:"native-file-metadata", channelIndices,
sequence, receivedTimeNs, sampleCount, dataType:3, samples:Float32Array}`.
Width/order comes from that file's native metadata, never a caller-supplied or
current live channel map. Returned counts are checked against the remaining
request budget. The actual stored tag3 is required; live tags1/2 fail. Raw words
preserve integer-format status/counters, NaN payloads, negative zero and subnormals.
No conversion, calibration, gap repair or generic live EEG projection is applied.
`sequence` is host chunk order and `receivedTimeNs` is host monotonic receipt.

`null` means an empty native buffer **or** requested delivery limit reached,
not proven file EOF. Transfer progress exposes delivered sets separately.
Reaching the requested bound does not automatically stop the native transfer.
Use caller-controlled backoff/a finite overall deadline and always stop or
close. Metadata's original total count is preserved, not silently promoted into
a completion/timing guarantee.

Batch defaults 128, max 4096 sets, up to 256stored rows and 1048576 values/4 MiB fixed
native allocation. Node returns an owned raw copy. SDK buffers, wire/JSON and
temporary copies are separate from that4 MiB bound. The existing canonical
wire caps frames at 8 MiB. No per-chunk configuration query, extra ring or poller.
Settings/card inspection/reset operations requiring idle are refused during
transfer. Explicit diagnostics can still receive state-dependent native errors.
Driver-global event operations do not implicitly change the transfer state.

## Driver events and cleanup

The queue is global to the loaded driver in the owned process. Events can
identify other recorder/dongle IDs discovered by that driver. They are not
physiological events, device timestamps or automatically attributed to the
selected user/device. `getEvent` consumes one queue entry and retains its
original `EventID,Code,TMSiDeviceID,TMSiDongleID`. No event-polling thread is added.

The source enum names `0x03001012` as no-event, while wrapper prose documents
`0x03001009`(buffer error) for an absent event. Both remain distinct nonzero
statuses with `event:null`; neither becomes success0 or a healthy-queue claim.
Other failures retain their original native code and close the owned session.
`resetEvents()` explicitly clears the driver-global queue, including other IDs.

Close attempts the matching file stop once, then one-handle interface close and
bounded child exit. Stop uses the selected file ID and the SDK's zeroed stop
counter/count fields. Failed explicit stops are not retried during cleanup.
Reports preserve separate transfer-stop/interface/forced/process-exit outcomes,
including cleanup receipts sent on failure paths. `standaloneRecordingStopped`
remains false:a stopped download is not an acknowledgement of on-card
acquisition state. Libraries are not manually unloaded while they may own
threads. Parent exit evidence comes from the OS, not from a native ACK.

## Servers,proofs and scope

The existing authenticated acquisition worker/HTTP/socket server carries the
same native DTOs, raw typed arrays and bigint receipts. A trusted host definition
pins paths, hashes and identities, and explicitly lists remote commands. The
management server fixture demonstrates settings, passive file inspection and
bounded stored reads; card reset is forbidden unless separately exposed. Scope
file IDs and driver-global events through the application's owner/access policy.
No remote setup field selects a library, dongle or runtime.

The public5.3.0.0 source audit checks27structures and all 38effective APEX export
signatures across 4hashed files, including effective argtypes/uint32 returns and
the previously reconciled power-status pointer/close-arity defects. Three
additional calibration/product structs and commented prototypes are not
represented as tested native operations. Export-file readers remain separate
from this raw card route. Actual binary ABI, driver/firmware, USB/Bluetooth,
pairing/event persistence, storage behavior and sustained timing remain physical
acceptance work, priority 1, last.

Focused checks use real ctypes foreign-call trampolines with packed pointers
and controlled failure statuses. They cover complete writes, nested clocks,
recorded/current layout differences, raw words, counts, IDs, events, pairing and
cleanup. Strict consumers, authenticated worker HTTP and offline core+Node
installations verify composition without optional backends or workspace links.

Sources:[pinned APEX source](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627/TMSiSDK/device/devices/apex),
[official APEX examples](https://artinis-medical-systems-b-v.github.io/TMSi-Documentation-Python-Interface/getting_started/examples_apex.html),
[management audit](../../evidence/audits/tmsi-apex-management-audit.json), [live acquisition](TMSI-APEX.md).

Native C hosts require Python 3.11+ for the standard-library fingerprint path.
Older interpreters fail backend-version before loading a library; the browser
source codecs and already-converted SampleData route require no Python runtime.
