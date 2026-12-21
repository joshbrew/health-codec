# TMSi APEX direct C acquisition

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Common workflow](#common-workflow)
- [Native tools and exact output](#native-tools-and-exact-output)
- [Complex impedance](#complex-impedance)
- [USB and Bluetooth ownership](#usb-and-bluetooth-ownership)
- [Compute,bounds and cleanup](#computebounds-and-cleanup)
- [Layer choice and evidence](#layer-choice-and-evidence)
- [Explicit idle management](#explicit-idle-management)

</details>
<!-- end guide navigation -->

`health-codec-node/tmsi/apex` provides independent discovery, read-only selected
inspection, live signals, complex impedance and native diagnostics. Registration
does no I/O. An explicitly configured standard-library Python 3 child loads an
explicit trusted C library after SHA256 verification. No TMSi Python, NumPy,
driver, SDK binary, installer or optional native backend is bundled or downloaded.

**Priority 6, TMSi direct step 2 acquisition is implemented for SAGA and APEX.**
TMSi is complete, 3/3 selected implementation steps. SAGA/APEX management/card
branches and the [final audit](TMSI-AUDIT.md) are complete. Actual device
acceptance is priority 1, last.
Current evidence uses public source and synthetic foreign-call trampolines,
not an actual APEX driver or device.

## Common workflow

First discover/inspect explicitly to obtain the observed device ID, recorder
serial and native channel IDs. The host supplies paths and the trusted hash.

```ts
import { createHealthApi } from 'health-codec/api';
import { tmsiApexDevice } from 'health-codec-node/tmsi/apex';

const board = createHealthApi({
  board: tmsiApexDevice(
    { eeg: [8] },
    {
      pythonExecutable: host.python3,
      libraryPath: host.apexLibrary,
      librarySha256: host.apexSha256,
      deviceId: observed.TMSiDeviceID,
      expectedSerial: observed.SerialNumberDataRecorder,
      source: {
        targetUserId: userId,
        connectionId: 'apex',
        deviceId: 'board',
        transport: 'native',
      },
      sampling: {
        disableLiveImpedance: true,
        disableAverageReference: true,
      },
    },
  ),
}).device('board');
await board.start({});

try {
  const result = await board.getEeg();
  const power = await board.api.connection().getPowerStatus();
} finally {
  await board.disconnect();
}
```

`8` is an illustrative **native `ChanIdx`**, not a guaranteed APEX channel and
not an array index. Select actual observed enabled UNI/BIP channels. Literal
`{eeg,emg,ecg,eog}` selection determines which getters/types exist; duplicate IDs
across metrics are rejected. Status, counter, AUX, unknown and disabled channels
stay in raw data and cannot be claimed as physiological waveforms. Empty setup
cannot override host paths, identity, flags or source. Start confirms discovery,
identity, full metadata, local SDK buffer reset, start status and the first
nonempty matching native frame. It does not acknowledge remote browser use
before acquisition is ready.

The same raw cursor is consumed by every getter and native read; there is no
fan-out cache or independent per-metric recorder. Use one raw capture and
project channels together when multiple metrics must share a batch. `null`
means no currently buffered native data, not EOF. Common polling uses the
existing cancellation/backoff lifecycle.

## Native tools and exact output

| Handle | Output and behavior |
| --- | --- |
| `inspectTmsiApexRuntime(options)` | Hash/export/layout checks and actual driver/libusb version words and fixed bytes; no discovery/open |
| `discoverTmsiApex(options)` | One device-list and one dongle-list call, actual returned counts/at-capacity flags, then child exit |
| `inspectTmsiApexDevice(options)` | Exact selected identity plus full descriptor; no reset/start/settings write |
| `createTmsiApex(options)` | Owned session with `ready`, `source`, `closed`, `lastFailure` |
| `read()` | Signal raw Float32 storage or original packed impedance bytes; one exclusive cursor |
| `getImpedance()` | Same cursor, in impedance mode, with IDs and signed complex components |
| `metadata()` / `runtime()` | Owned copies after readiness |
| `getConfiguration()` | Owned startup descriptor snapshot; no repeated settings query |
| `getStatus()` | Explicit fresh device-info query plus host read/delivery/empty/allocation counters and monotonic receipt |
| `getPowerStatus()` | All 11 original signed 16 battery/power fields |
| `getInterfaceStatus()` | Original signed 8 control/status for the selected interface |
| `getClock()` | All 8 original signed 16 civil time fields; no UTC synthesis |
| `getCardStatus()` | Native recording count, total and available space words; no file download |
| `stats()` / `close()` | Bounded coordinator counters and separate stop/close/process-exit outcomes |

Read-only diagnostics are explicit C calls and may be rejected by the actual
driver in a streaming state. Native failures preserve unsigned 32 status and
close the owned session; there is no hidden retry, state switch or takeover.
Applications needing an idle diagnostic should use an explicit inspection
workflow. `getConfiguration()` is cached and works without a fresh native query.

The descriptor contains every selected declaration field in
`info,configuration,header,channels,cyclingStates,references,impedanceChannels`.
Types and JSDoc show concrete field names, widths and byte capacities. All
fixed strings retain full owned bytes including NUL/padding. Generic names and
declared-unit hints are decoded separately as Windows 1252. Native channel
IDs, reference states, format, conversion coefficients, exponents, cycling state
metadata, firmware strings and counts remain available unchanged.

Signal chunks contain `{source, sequence, receivedTimeNs, sampleCount, mode:"signal",
dataType:1, samples:Float32Array}`. Width is the complete interface-specific
header/metadata channel count, including disabled rows. Core snapshots add
`rows:Float32Array[]` and word-exact `words:Uint32Array[]`. Status/counter
integer-format words can look like NaNs as floats. Deinterleaving copies words
without numeric conversion, so NaN payloads, negative zero, subnormals and large
counters survive. Stored-data tag3 is rejected in this live route.

Generic values use `unit:"device-native"`, original `declaredUnit` and the
channel descriptor. The reported nominal channel rate is
`floor(header.BaseFS / 2**ChanDivider)`. No coefficient/exponent scaling,
sensor calibration, overflow handling, status masks, signal quality inference,
gap filling or device-clock conversion is silently applied. Cycling state
coefficients remain separate. Choose explicit interpretation downstream.

## Complex impedance

```ts
import { createTmsiApex } from 'health-codec-node/tmsi/apex';

const session = createTmsiApex({
  ...hostAndIdentity,
  source,
  mode: 'impedance',
});

try {
  await session.ready;
  const reading = await session.getImpedance();
  // reading.records.channelIndices:uint16[],real:int16[],imaginary:int16[]
} finally {
  await session.close();
}
```

Do not supply signal-only `sampling` flags in impedance mode. The C structure
is pack1, six bytes per record:little-endian `ChanIdx:uint16,Re:int16,Im:int16`.
Raw chunks contain `mode:"impedance",recordsPerSet,packedRecords:Uint8Array`.
There is no native impedance `DataType` result, so no tag is invented.

Core `snapshotTmsiApexChunk` and native `getImpedance()` retain the packed bytes
and add flat sample-major `records:{channelIndices,real,imaginary,knownMetadata}`.
All record IDs survive, including reordered, repeated and unknown IDs.
`knownMetadata[i]` is 1 only when that ID exists in startup impedance metadata;
it is not a validity, ordering or quality guarantee. Match units by native
`ChanIdx`; real and imaginary unit strings are independent. No positional
relabeling, magnitude, phase, ohm normalization or missing-record inference.
Impedance cannot be exposed as generic EEG. A profile-only common definition
`tmsiApexDevice({}, options)` keeps concrete impedance tools under `.api.connection()`.

## USB and Bluetooth ownership

USB interface1 is default; the C open call uses the native no-dongle sentinel.
Bluetooth interface6 requires `dongleId` and `expectedDongleSerial` in addition
to `deviceId` and `expectedSerial`. Both discovery lists must match, recorder
pairing status must be paired, and its dongle serial must equal the selected
dongle. No pairing, unpairing, automatic device choice, USB fallback or busy-handle
takeover occurs. USB rejects dongle-selection fields.

One coordinator per Node module realm owns APEX discovery/selection/acquisition.
Other processes/realms still require application coordination; native busy
status fails instead of forcibly closing another owner. SAGA and APEX have
separate native contracts and leases. A session cannot be borrowed by two
common handles. A release waits for actual child exit.

## Compute,bounds and cleanup

One child main thread owns all C calls. A daemon reader only queues framed
requests, with a one-item mailbox. No additional SDK acquisition thread, periodic
configuration query or host ring is added. The SDK owns its internal device
buffer. One nonempty first frame is cached; subsequent reads fetch on demand.
Initial empty reads back off1–50 ms until the first-data deadline. After
readiness, empty reads return promptly for caller-controlled polling.

Defaults:128 sets per native buffer(max 4096), 262144 values/records(max 1048576),
8 MiB retained-array budget(max 64 MiB), 5s first data(max 120s), 30s request
deadline(max 120s), 5s close(max 30s), 30s idle lease(max 60s), 16queued operations,
16discovery slots(max 64), 256metadata entries per category. Signal array
storage is bounded at 8 bytes per scalar for retained raw+deinterleaved views;
impedance at 13 bytes per record for packed bytes+ID/Re/Im/known arrays. Backing
buffers are checked, including a small view into an oversized buffer. Shared,
detached, subclass and wrong-width array sources fail before copying. These
are adapter array limits, not a claim about total SDK/process heap.

The canonical process/HTTP wire has its own8 MiB frame limit and typed arrays
may have separate backing after transport. Metadata/envelope overhead and
duplicated output views count toward frames; reduce batches when exposing large
common/impedance responses. There is no zero-copy or post-network alias promise.
Use the existing authenticated demo acquisition worker and explicit command
allowlist; server examples are in Node tests. Do not accept host paths, hashes,
pairing identities or runtime overrides from remote users.

`close()` attempts the matching signal/impedance stop once, then one-handle
`TMSiCloseInterface`, and waits for actual process exit. Reports retain
`samplingStopStatus, deviceCloseStatus, samplingStopAcknowledged, handleClosed,
forced, processExited`. Failed stop and failed interface close are distinct.
Child termination is bounded when a C call hangs; the library is not manually
unloaded while it may own threads. `standaloneRecordingStopped:false` always
means this workflow has not established on-card recording state.

## Layer choice and evidence

| Entry | Actual stage |
| --- | --- |
| `health-codec/local/tmsi` + Node `/tmsi` | Existing exact selected LSL publisher/inlet route |
| `health-codec/local/tmsi/sdk` | Host-provided Python SampleData, already converted Float64 |
| `health-codec/local/tmsi/saga` + Node `/tmsi/saga` | Independent raw SAGA pack2 C acquisition |
| `health-codec/local/tmsi/apex` + Node `/tmsi/apex` | Independent raw APEX pack1 C acquisition |

These are distinct source stages, with one canonical health wire. The APEX
browser/core entry can validate/project a trusted host's source without
installing Node, Python or an SDK in the browser; direct C loading remains local
to the explicitly configured Node host.

Reviewed source:public Python interface5.3.0.0, commit
`a681b36e4ba7eb8c64a78453f740fad654dc1627`, four hashed files. The independent
AST audit checks27structures, 38selected exports, pack/offsets, core facts and effective
argument/return widths without importing vendor code. It reconciles three
wrapper issues:inert `.argtype` becomes effective `.argtypes`; power-status
pointer uses the actual `TMSiDevPowerStatus` allocation/call rather than the
copied `InfoReport` declaration; close follows the one-argument API/ordinary
close instead of a stale takeover branch. Native version words are retained
and never inferred from the Python release.

Synthetic tests call real ctypes foreign-function trampolines with packed
pointers. They check lifecycle, readiness, counts, budgets, pairing identity, raw
words, complex tags, diagnostics and cleanup. Strict core/Node consumers and
authenticated worker HTTP check typed/public handles. An offline tarball
consumer installs only core+Node without optional dependencies or workspace
links. This evidence does not validate an actual installed driver binary,
firmware, transport, signal timing, loss behavior or physical calibration.

Sources:[pinned APEX source](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627/TMSiSDK/device/devices/apex),
[official APEX examples](https://artinis-medical-systems-b-v.github.io/TMSi-Documentation-Python-Interface/getting_started/examples_apex.html),
[machine-readable ABI audit](../../evidence/audits/tmsi-apex-native-audit.json).

## Explicit idle management

[APEX management](TMSI-APEX-MANAGEMENT.md) now implements the step 3APEX branch:
separate openTmsiApex and pairTmsiApex, complete native controls/schedules/resets,
driver-global events and metadata-driven original stored tag3 samples. The live
connection remains read-only and uses the same canonical diagnostics checks.
Twenty base exports stay independent from 18lazy controls; all 27selected structs
are typed. SAGA management and the [final audit](TMSI-AUDIT.md) are complete.

Native C hosts require Python 3.11+ for the standard-library fingerprint path.
Older interpreters fail backend-version before loading a library; the browser
source codecs and already-converted SampleData route require no Python runtime.
