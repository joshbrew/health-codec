# TMSi SAGA direct C acquisition

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal workflow](#minimal-workflow)
- [Runtime pin,discovery and read-only selection](#runtime-pindiscovery-and-read-only-selection)
- [Data stage,units and native words](#data-stageunits-and-native-words)
- [Native methods and exact expected outputs](#native-methods-and-exact-expected-outputs)
- [Ownership,resource bounds and threading](#ownershipresource-bounds-and-threading)
- [Servers,proofs and remaining work](#serversproofs-and-remaining-work)
- [Explicit idle settings and card access](#explicit-idle-settings-and-card-access)

</details>
<!-- end guide navigation -->

`health-codec-node/tmsi/saga` supplies independent SAGA discovery, selected-device
inspection, live signal/impedance acquisition and read-only diagnostics. One
explicit standard-library Python child owns every C call and device handle.
There is no vendor Python/NumPy dependency, bundled driver/library, automatic path
search or SDK download. Import and registration are inert.

**Priority 6 / TMSi step 2: SAGA and [APEX](TMSI-APEX.md) acquisition implemented,
2/2 native branches; TMSi3/3 selected implementation steps.** SAGA/APEX
management/card branches and the [final audit](TMSI-AUDIT.md) are complete.
Physical/current firmware/driver/transport acceptance stays priority 1, last.

## Minimal workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { tmsiSagaDevice } from 'health-codec-node/tmsi/saga';

const board = createHealthApi({
  board: tmsiSagaDevice(
    { eeg: [0, 1] },
    {
      pythonExecutable: host.python3,
      libraryPath: host.sagaLibrary,
      librarySha256: host.approvedSagaSha256,
      deviceId: selected.TMSiDeviceID,
      expectedSerial: selected.DRSerialNr,
      expectedDockSerial: selected.DSSerialNr,
      source: {
        targetUserId: ownerId,
        connectionId: sessionId,
        deviceId: selectedId,
        transport: 'native',
      },
      sampling: {
        disableAutoswitch: true,
        disableRepairLogging: true,
        disableAverageReference: true,
      },
    },
  ),
}).device('board');

await board.start({});

try {
  const result = await board.getEeg();
  if (result.status === 'ok') {
    consume(result.data.eeg.channels); // Float32 values and exact Uint32 words
  }
  const full = await board.api.connection().getFullStatus();
  const sensors = await board.api.connection().getSensors();
} finally {
  await board.disconnect();
}
```

Channel indices are positions in the complete native descriptor, not data-row
offsets or inferred electrode labels. Supply the exact observed configuration.
The three signal sampling flags are deliberately explicit:they govern per-stream
autoswitch, repair logging and average-reference calculation. The example disables
all three; choose the behavior your acquisition requires. Starting resets the
owned SDK data buffer and starts the requested signal/impedance mode. It does not
rewrite persistent channel configuration, RTC, pairing, firmware or SD settings.

Only explicitly selected UNI/BIP channels appear in typed EEG/EMG/ECG/EOG handles.
All emitted channels, including AUX/sensor/status/counter rows, remain in raw data.
Unknown sensor calibration is not guessed. A profile-only selection `{}` is
available. The concrete native session and full diagnostic hints remain on
`.api.connection()`; there is one canonical native-tools property.

## Runtime pin,discovery and read-only selection

```ts
import {
  inspectTmsiSagaRuntime,
  discoverTmsiSaga,
  inspectTmsiSagaDevice,
} from 'health-codec-node/tmsi/saga';

const runtime = { pythonExecutable, libraryPath, librarySha256 };
const abi = await inspectTmsiSagaRuntime(runtime); // no discovery/open/device API calls
const found = await discoverTmsiSaga(runtime);
const selected = found.devices[0]; // let your app/user select the intended device
const inspected = await inspectTmsiSagaDevice({
  ...runtime,
  deviceId: selected.TMSiDeviceID,
  expectedSerial: selected.DRSerialNr,
  expectedDockSerial: selected.DSSerialNr,
});
```

The host supplies an absolute installed Python 3 path, absolute C library path and
required exact SHA256. The helper verifies the file hash **before loading** it.
This is a library selection pin, not signature verification or proof of API/model
compatibility. The public wrapper provides no SDK-version getter; runtime
`libraryVersion` is explicitly null. The profile names the audited5.3.0.0 interface
contract, not an observed library release. All actual library/driver compatibility
remains separate acceptance work. Loader-internal behavior belongs to the selected
vendor library; health-codec issues no discovery/open call during runtime inspection.

Selected ABI:64-bit little-endian Windows/Linux, cdecl, uint32 return words and
2-byte-packed structures. External loader dependencies/drivers remain host-managed.
The [declaration audit](../../evidence/audits/tmsi-saga-native-audit.json) pins3 public source files,
11 structures/11 functions and all sizes/offsets. Published wrapper `argtype`
assignments are corrected to effective ctypes `argtypes`; return statuses stay
exact unsigned 32 words, including unknown values. No vendor Python body is imported.

Discovery makes one call with default 16, max 64 sentinel slots. PC->dock is 1USB
(default) or 2network; dock->recorder is 3WiFi, 4electrical/docked(default), or 5optical.
The native unused-device sentinel is 0xffff. A completely filled table may be
capacity-limited; the API does not infer an unseen total or retry automatically.
Device ID is a current discovery result; recorder and dock serials are the durable
selection pins, not authenticated patient/wearer identities.

Acquisition rediscoveries/selects exact ID+both serials, opens one handle, checks
status/configuration identity and complete descriptor counts, then starts. An
already-open/busy status is returned as-is:the adapter never closes/reopens an
unowned handle to take it over. Read-only inspection uses the same pins, reads
status/configuration, and closes without buffer reset or start calls.

## Data stage,units and native words

This C route and [Python SampleData](TMSI-SDK.md) represent different points in the
vendor pipeline. They are not compatibility aliases. The C data documentation
describes processed float values, while the Python pipeline additionally applies
exponent scaling, sensor calibration, masks, format0x0020 word reinterpretation and
overflow replacement. This route preserves original `TMSiGetDeviceData` storage
and does not silently choose/repeat those transformations.

Common signals explicitly use `unit:'device-native'`. Each selected channel also
retains `declaredUnit`, native format/exponent/divider and the complete descriptor.
Declared unit text alone does not establish that Python-side conversion occurred.
No ADC-count, volt, microvolt or sensor-calibration equivalence is inferred. Raw
sensor metadata is accessible for an explicit separately validated conversion.

Raw `TmsiSagaChunk` contains source, increasing host sequence, bigint host receipt,
sampleCount, native dataType, and sample-major `Float32Array samples`. C tags are
1signal, 2impedance, 3stored-recording. This live route accepts only the matching1/2;
it does not reinterpret stored data as live acquisition. Readiness awaits the first
nonempty matching block. Empty reads subsequently return null.

`snapshotTmsiSagaNativeChunk` validates/copies a raw frame without row allocations.
`snapshotTmsiSagaChunk` additionally validates/copies metadata and deinterleaves
every row. Row copies use Uint32 words, so NaN payloads, integer-format STATUS/COUNTER
words, negative zero and subnormals survive exactly. `rows[i]:Float32Array` and
`words[i]:Uint32Array` share one owned row buffer. Common selected channels share
those owned arrays. Unknown words, wraps, repeats and status flags are not decoded or
repaired, and no packet-loss count is invented.

Signal rows follow native `ChanDivider>=0` order; impedance rows use `ImpDivider>=0`.
Disabled rows remain in the complete descriptor. SAGA impedance remains original
scalar storage; no ohm/kOhm conversion is guessed. Use `mode:'impedance'` without
`sampling`, a profile-only handle, and `.api.connection().read()` when consuming that
raw stream. Voltage waveform selections reject impedance mode at readiness.

Per-channel nominal frequency is `floor(BaseSampleRateHz / 2**ChanDivider)`.
Native emitted alignment/repetition is preserved; there is no resampling or invented
per-sample clock. Receipt nanoseconds are host monotonic observations, not UTC or
verified device capture timestamps.

## Native methods and exact expected outputs

| Method | Output / semantics |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `ready` | `{metadata:TmsiSagaMetadata}` after identity/configuration/start/first-data checks |
| `metadata()` / `runtime()` | Independent snapshots; mutating them cannot alter future private source/layout pins |
| `read()` | One original `TmsiSagaChunk` or null; one exclusive raw cursor |
| `getConfiguration()` | Original startup `TmsiSagaDescriptor`; cached snapshot, not a settings request during sampling |
| `getStatus()` | Original `TMSiDevStatReport`, receipt, and host read/delivery/empty/buffer counters |
| `getFullStatus()` | Full native status, battery report array, original civil clock fields, storage report and receipt |
| `getSensors()` | Up to 256 complete `TMSiDevGetSens`, including ChanNr, IOMode, SensorID and opaque128-byte SensorMetaData |
| `stats()` | Parent request/pipe/process occupancy, including max 16 pending operations |
| `close()` | Separate exact native stop/close statuses, handleClosed, forced, actual process exit and explicit standaloneRecordingStopped:false |

Public hints include every native scalar/fixed-byte field from the selected packed
structures. Fixed character arrays stay original Uint8 bytes with NUL/padding;
selected channel text uses Windows-1252 decoding without replacing the bytes.
Battery signed values, temperatures, capacity/current estimates and native statuses
are not clamped or relabeled. Full-status clock fields retain the source year-since-
1900 and month/day conventions; no local timezone/UTC conversion is applied.

The core `health-codec/local/tmsi/saga` route can also consume an explicitly owned
host C-data source/gateway via `tmsiSagaSourceDevice`. It loads no native backend.
`snapshotTmsiSagaStructure(value,name)` returns the exact named typed structure,
checks signed/unsigned widths and fixed byte lengths, and discards no fields.

## Ownership,resource bounds and threading

All C calls run on the owned child main thread, including start/stop and diagnostics.
The JavaScript UI/HTTP request thread never executes a blocking SDK call. The
helper has one bounded command-reader thread; there is no competing native poller,
callback worker pool or extra host signal queue. Native SDK internal buffering and
threads remain the vendor's responsibility.

Reads call only `TMSiGetDeviceData`. Configuration requests are excluded from the
per-chunk path, avoiding control round-trips and driver state restrictions. The
complete row map is checked before start; external controllers changing device
configuration during acquisition are not detected by an invented per-frame schema.
Native errors and data-type/count checks fail closed. Status/full-status/sensor
requests are explicit and may be rejected by a particular driver state; errors are
preserved without hidden retries.

One retained first-data block bridges startup to the first read. No data is
overwritten in a health-codec queue. Slow consumers can exhaust vendor buffering;
native errors/raw words remain available, no zero-loss guarantee is inferred.
All common metrics consume the same cursor. Separate EEG and EMG reads consume
successive blocks; use one raw reading when channels must cover the same interval.

Default batch128, max 4096 sets; max 256 descriptor rows. Default 262144/max 1048576
aggregate values and 8 MiB/max 64 MiB array-storage bound. The fixed native buffer plus
one copied frame fit the selected bound; core owned interleaved+row arrays are
checked separately at 8 bytes per value. Metadata has fixed bounded field/row counts;
these limits are not a total SDK/native/process/application heap bound. Canonical
wire frames cap at 8 MiB. One raw read and 16 queued parent operations are allowed;
excess requests fail busy without closing a healthy source.

Local storage limits and server serialization limits are separate. The default
batch fits the existing8 MiB wire ceiling; very large common/raw responses include
interleaved floats, row floats and word views and can reach that ceiling sooner
than a raw native-only read. Reduce batch size to fit the configured server/client
frame budget; the adapter does not silently drop rows to shrink a response. The
wire preserves values/object references but does not promise shared backing
buffers between distinct typed views after network decoding.

Default request deadline30s, first-data deadline5s, idle lease30s and cleanup5s.
Requests/first data cap at 120s, idle60s and cleanup30s. No keepalive, reconnect or
background polling service is started. First-data waiting uses bounded backoff;
its deadline does not extend the independent parent deadline.

Only one SAGA discovery/device probe/acquisition owner is admitted by this module
at a time; the process-local lease releases after actual child exit. It is not a
cross-application hardware lock. Close attempts the matching signal/impedance stop,
records its exact status, then closes the owned handle once. Failure/hang remains
forced; the parent can terminate the owned child after its grace. Libraries are
never manually unloaded while vendor threads might remain. Acknowledged stream
stop does not establish that standalone/SD recording stopped.

## Servers,proofs and remaining work

Use the existing [authenticated worker HTTP/socket server](../api/SERVER.md). The trusted
host module pins runtime paths/hash, selection, source and sampling flags. Native
diagnostics need explicit mappings and a separate server command allowlist. Remote
request bodies cannot select a library/device or invoke unlisted settings writes.
Original raw words/DTO bytes/receipts use the same canonical health wire; no new
transport schema is introduced.

Focused checks use actual ctypes foreign-call trampolines, packed memory/pointers
and controlled failure statuses. They cover exact data words, first-data barriers,
busy ownership, counts/identity/mode faults, full diagnostics, request bounds and
acknowledged/failed cleanup. The authenticated acquisition worker and a real
offline core+Node tarball installation exercise the whole child/server pipeline
without vendor SDK binaries, optional packages, install scripts or workspace links.
No real SAGA library or amplifier was used in these synthetic checks.

Reproduce with `python -B tests/tmsi_saga_runtime_test.py` and focused
`node --test tests/tmsi-saga.test.mjs tests/tmsi-saga-http.test.mjs` in the Node
package. Core checks are `node --test tests/tmsi-saga.test.mjs
tests/tmsi-sdk.test.mjs` after building. Source reconciliation is
`python -B scripts/reference-tmsi-saga.py <local-pinned-saga-source-folder>` in core.
The offline proof is `node scripts/check-tmsi-saga-native.mjs <report-path>` with
`HEALTH_CODEC_TMSI_SAGA_PYTHON` pointing to an existing Python 3 executable.

The primary contract is the [vendor's pinned5.3.0.0 source](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627),
specifically saga_API.py, saga_API_structures.py and saga_API_enums.py. Only public
declaration facts/hashes and independent code are packaged. SAGA/APEX acquisition
is implemented; both management branches and the [final audit](TMSI-AUDIT.md) are complete.
Actual platform/library ABI, driver, firmware, radio timing and sustained acceptance
remain priority 1, last.

Shared declaration binding and canonical-wire dispatch now live in the Node
`src/transports/process/python` folder. Model-local schemas and runtimes stay in the SAGA integration. SAGA
ABI/foreign-call/native/HTTP regressions pass after this internal consolidation.

## Explicit idle settings and card access

[Management](TMSI-SAGA-MANAGEMENT.md) now supplies openTmsiSaga for complete
configuration/civil-clock/scheduled-recording writes, card index and start-stop
metadata inspection, and bounded raw stored downloads. It shares native identity
and ownership while remaining separate from live acquisition. All 17structures
and 17selected public C exports are audited; 6control exports bind only for idle
management. TMSi is complete, 3/3 selected implementation steps; see the
[final audit](TMSI-AUDIT.md).

APEX step 3 management is now implemented alongside SAGA. See
[TMSI-APEX-MANAGEMENT.md](TMSI-APEX-MANAGEMENT.md) for explicit pairing/idle
controls, driver-global events and raw downloads using native stored metadata.
The [final cross-model/runtime/resource audit](TMSI-AUDIT.md) is complete;
physical acceptance remains priority 1, last.

Native C hosts require Python 3.11+ for the standard-library fingerprint path.
Older interpreters fail backend-version before loading a library; the browser
source codecs and already-converted SampleData route require no Python runtime.
