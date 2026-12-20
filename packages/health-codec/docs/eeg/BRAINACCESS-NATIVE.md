# BrainAccess isolated native C acquisition

`health-codec-node/brainaccess/sdk` adds an independent binding to the published
BrainAccess **C/Python3.6.1 ABI**. It uses an explicitly selected C library in an
owned Python child process. Python's standard library is sufficient:the vendor
Python package,NumPy,MNE,matplotlib,liblsl,Koffi and BrainFlow are not required for
this route. No SDK,binary,driver or interpreter is bundled or downloaded.

**Priority6 / BrainAccess selected direct baseline3/3 implemented:** typed
callback/source handles,isolated acquisition/discovery/read-only tools and explicit
configuration/live controls. C headers and Python wrappers have been reconciled;
the C header facts are authoritative where the wrapper disagrees. Physical/current
firmware/driver/platform/sustained acceptance remains priority1,last. Direct BLE
byte decoding still needs a verified protocol;this route uses the installed C API.

## Minimal common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { brainAccessSdkDevice } from 'health-codec-node/brainaccess/sdk';

const board = createHealthApi({
  board: brainAccessSdkDevice(
    { eeg: [1, 2] },
    {
      pythonExecutable: host.pythonExecutable, // absolute installed Python3 path
      libraryPath: host.brainAccessLibrary, // absolute bacore.dll/libbacore.so3.6.1
      deviceName: selected.name,
      expectedSerial: selected.serialNumber, // exact bigint,including small serials
      source: {
        targetUserId: ownerId,
        connectionId: sessionId,
        deviceId: selected.id,
        transport: 'native',
      },
      channels: [
        { channelId: 1, label: 'C3' },
        { channelId: 2, label: 'C4' },
      ],
    },
  ),
}).device('board');

await board.start({});

try {
  const profile = await board.getProfile(); // no callback consumed
  const status = await board.api.connection().getStatus();
  for await (const result of board.stream('eeg')) {
    if (result.status !== 'ok') break;
    consume(result.data.eeg.channels, result.raw.rows);
    if (finished()) break;
  }
} finally {
  await board.disconnect();
}
```

The channel IDs and labels are explicit examples,not a default montage. The
requested channel plan,mode and nominal rate are fixed for the session. Rate
defaults to250Hz;unsupported native rates fail without fallback. Channel entries
may specify `enabled:false`,a native gain multiplier `1|2|4|6|8|12`,or one
`bias:true` measurement channel. Gains/bias require an ID within the observed
electrode count;disabled channels must be absent from the actual row map. The SDK
already scales gain in its returned data;health-codec does not multiply it again.
Unspecified gains retain native defaults. `getCapturePlan()` returns an owned copy
of the requested plan,explicitly **not** per-channel readback.

`coreConfig` can explicitly patch logging,chunk size or adapter index after core
initialization and before manager creation. Unspecified fields are preserved;the
patch is read back and checked. Chunk size is host-bounded1..100,log buffer1byte..
16MiB,and adapter index0..255. Native log paths must be absolute and fit199 UTF8
bytes. Applying logging config can create/truncate logs according to `appendLogs`.
This explicit write option is separate from the read-only `logPath` grant. No
firmware update path setter or automatic firmware action is exposed. Core init can
still perform the SDK's existing configured logging without a patch.

`impedanceMode` accepts `off` (default),`hz7_8`,`hz31_2`,or `sampleRateDiv4`.
Excitation requires one explicit enabled bias electrode. This labels metadata as
`impedance-excitation`;use a profile-only selection `{}` and raw `.api.connection().read()`.
Voltage EEG/EMG/ECG/EOG getters refuse excitation data. No impedance calculation,
medical calibration claim or unit relabeling is made.

The common [SDK source contract](BRAINACCESS-SDK.md) supplies selected EEG/EMG/ECG/
EOG/motion/profile getters. Every native callback row stays available in raw with
its original type,including sample numbers,streaming/contact flags,digital bytes
and caller-declared extra IDs. Units and clocks retain that contract. There is one
common data cursor;different getters consume different chunks. Use a single raw
chunk when measurements must cover the same callback interval.

Registration is inert. Starting creates the selected native process. Nonempty
common setup cannot replace paths,device,source,channels or permissions. Native
methods and precise return types live on `.api.connection()`;there is no second
native-tools alias. Native-only code can use `createBrainAccessSdk(options)` and
await `.ready` before `.read()` and the same native methods.

## First-time inspection and discovery

```ts
import {
  inspectBrainAccessRuntime,
  inspectBrainAccessDevice,
  discoverBrainAccessSdk,
} from 'health-codec-node/brainaccess/sdk';

const runtime = { pythonExecutable, libraryPath };
const abi = await inspectBrainAccessRuntime(runtime); // version/symbols;no core init
const found = await discoverBrainAccessSdk(runtime); // explicit native Bluetooth scan
const selected = await inspectBrainAccessDevice({
  ...runtime,
  deviceName: 'BA TEST 007', // replace with your selected actual broadcast name
});
saveSelection(selected.deviceInfo.serialNumber, selected.features);
```

Runtime inspection checks3.6.1,38 required exports,little endian and64-bit size_t
without initializing Bluetooth or creating a manager. The selected ABI currently
accepts64-bit Windows/Linux processes. Host-supplied32-bit callback data remains
supported by the separate core source adapter;this native loader does not claim a
32-bit or macOS ABI. Compatible CPU/OS/SDK/driver/hardware acceptance stays separate.

Discovery copies bounded original name/MAC bytes,nullable decoded UTF8 and validity
flags. They are observations,not authenticated patient/device identities. Discovery
does not provide a native serial. The explicit device inspection connects by the
selected ASCII name,awaits connection,reads serial/versions/features/configuration,
then disconnects. It does not configure channels or start acquisition. Persist and
verify the intended selection before using its serial pin. Inspection rejects
while this module owns another native source;these are process-local leases,not a
cross-application hardware lock.

Live setup connects by name,then compares the exact expected serial before
configuration or streaming. Every subsequent native operation checks connected
state and native identity/versions again. Identity drift closes the owned source.
Source owner/connection/device attribution remains host-owned and does not prove
physical wearer identity.

## Native methods and expected I/O

| Native method                    | Output and semantics                                                                                                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `metadata()`                     | Independent snapshot of the checked `BrainAccessSdkMetadata`;all observed callback IDs/indices/types and native device features                                            |
| `runtime()`                      | Pinned `BrainAccessRuntimeInfo`,core version,38 symbols,endianness,word width and structure sizes                                                                          |
| `read()`                         | One owned `BrainAccessSdkChunk` or null when empty;exact native types and host receipt;no filtering,per-sample timestamp synthesis or inferred radio-loss count            |
| `getStatus()`                    | `BrainAccessNativeStatus`:source,connected/streaming,checked device info,host monotonic receipt and bounded queue statistics                                               |
| `getBattery()`                   | `BrainAccessNativeBattery`:untouched cached uint8 level/charger/charging fields,callback updates observed and a separately copied last update                              |
| `getAnnotations({offset,limit})` | `BrainAccessAnnotationPage`:bounded records with exact bigint sample numbers,original ASCII bytes,nullable text/validity and total/page offsets;does not clear annotations |
| `getCoreConfig()`                | `BrainAccessCoreConfig`:all published configuration scalars and original fixed200-byte log/update path fields;does not open files or change settings                       |
| `readLog({offset,maxBytes})`     | `BrainAccessLogPage`:raw bytes,offsets,size/mtime and EOF only from the host-pinned `logPath` grant;no request-supplied path                                               |
| `stats()`                        | Parent pipe occupancy,received stderr byte count,receive-buffer bytes and actual process-exit state                                                                        |
| `close()`                        | Idempotent `BrainAccessNativeClose`;separate stop/disconnect/free/core-call/process-exit/forced/quarantine observations                                                    |

Native status/configuration reads serialize alongside acquisition,with at most16
pending operations. Excess requests fail with `busy` before admission and leave the
source usable. One raw reader remains exclusive;status reads never consume signal
packets. `stats().pendingOperations` reports this bounded request occupancy.

Battery reads return the SDK's cache,not a fresh device request. A zero or other
cached value must not be mistaken for a recent charge report. `freshness` remains
`cached-before-any-update` until the helper actually observes a battery callback;
then it is `callback-observed` with the last host-monotonic receipt. Original
values are not silently clamped. No automatic polling task is started.

Annotations remain native sample-counter events,not UTC timestamps. Invalid ASCII
stays available as bytes. Pages hold at most256 records/1024bytes per record,with a
4096-record native-list ceiling. An excessive native count fails before following
its pointer. No default annotation synthesis,edge detection or clearing occurs.

Core configuration preserves native size_t words as bigint even when small. Log
and firmware-update path fields retain all200 bytes,including NUL/padding;decoded
text can therefore contain NULs. Extract the native path before the first NUL when
displaying it. No firmware file is read or update invoked by this route.

`logPath` is an optional trusted-host read grant,not a change to SDK logging. Log
reads verify that the current native log path resolves to that pinned path,reject
a final symlink and require a regular file. A missing file returns `exists:false`.
Pages default to64KiB and cap at1MiB. Files may grow/truncate while read;size/mtime/
EOF are observations rather than a stable-file or append-only guarantee. Paths
cannot be changed in a remote request. Log contents remain raw bytes.

## Startup, threads and resource bounds

One main process thread owns the non-thread-safe C manager. Startup verifies the
library,initializes one core/manager,awaits connection,checks serial/features,
enables explicitly requested channels,sets voltage mode/rate,awaits load-config,
registers callbacks,awaits stream start and waits for the first copied data chunk.
Initiation status0 alone never means a transition finished. Nonzero native status
is retained in `BrainAccessNativeError.nativeStatus`;incompatible status2 fails
instead of updating firmware or accepting a partial stream.

The first chunk queries the type table through the same exported function used by
the published3.6.1 callback. Later chunk callbacks perform no manager calls:they
copy bounded row buffers while pointers are valid,append to one count/byte FIFO
and return. JSON/base64 and request handling occur outside the callback/queue lock.
There is no per-sample worker message,rolling-array shift,latest-value overwrite,
unbounded acquisition history,NumPy allocation or UI-thread native operation.

After the first chunk,setup resolves observed indices against known native IDs and
the explicit extra `channels` list. Additional active rows are retained even when
not requested as common metrics. A row whose ID cannot be resolved causes setup
to fail;it is never dropped or assigned a guessed ID. Supply the exact extra IDs
for such a source. Typed row storage is copied at the native boundary and checked
again by the existing SDK/common snapshot boundaries. These bounded memory copies
are not advertised as end-to-end zero-copy.

| Limit                              | Default | Hard ceiling |
| ---------------------------------- | ------: | -----------: |
| Native queued chunks               |     256 |         8192 |
| Queued retained storage accounting |    8MiB |        64MiB |
| Raw callback array bytes           |    1MiB |         4MiB |
| Samples per callback               |    4096 |        65536 |
| Aggregate values per callback      |  262144 |      1048576 |
| Callback rows                      |     256 |          256 |
| Canonical pipe frame               |    8MiB |         8MiB |
| Transition/first-data deadline     |  5000ms |     120000ms |
| Parent request deadline            | 30000ms |     120000ms |
| Cleanup grace                      | 15000ms |      30000ms |
| Idle request lease                 | 30000ms |      60000ms |
| Discovered devices                 |      64 |          256 |

Queue accounting charges array bytes plus conservative512-byte chunk/64-byte-row
allowances. It does not bound native SDK/driver/OS/process memory or data retained
by applications. The queue is O(1) and fails closed on overflow. `admittedChunks`
counts successfully retained chunks;it is not a native packet/sample count.
Discarded queue records are reported separately. Raw STREAMING/sample-number rows
remain authoritative and are not converted into an invented wireless-loss total.

Callbacks signal faults to the blocking request loop,so overflow/disconnect does
not require a background poll. The idle lease also closes an unused helper. There
is no hidden keepalive,reconnect or automatic restart. Extending a callback timeout
does not extend the independent parent request deadline.

## Cleanup and uncertain outcomes

Close first blocks further copies and clears queued allocations. It awaits a
successful stop callback and checks streaming state,unregisters callbacks,
disconnects,allows the pinned wrapper's5sWindows/1sLinux settling interval,checks
disconnection,frees the manager once and closes the core. The parent observes the
actual child exit before releasing its serial lease. Original close receipts stay
available through the common `.api.lastCloseResult`.

A missing callback,failed stop,deadline or uncertain transition must not free
objects still owned by native code. The helper keeps those callbacks/objects
strongly referenced and reports quarantine/forced cleanup,then exits as an owned
process. The parent can terminate a stalled helper after its grace. This does not
claim that standalone headset recording stopped:`deviceRecordingStopped:false`
is always explicit. No retry follows an uncertain operation.

`coreCloseCompleted` reports invocation completion;`coreCloseStatus` is the exact
C uint8 shutdown status,or null if not invoked. Only status0 contributes to a clean
close. A completed call with a nonzero status remains a forced outcome.

## Explicit controls and stable type hints

```ts
const definition = brainAccessSdkDevice(
  { eeg: [1, 2] },
  {
    ...pinnedOptions,
    controls: ['stream', 'annotate', 'charging'], // literal grants -> exact methods
    channels: [
      { channelId: 1, label: 'C3', gain: 8, bias: true },
      { channelId: 2, label: 'C4', gain: 8 },
    ],
    coreConfig: { chunkSize: 25, enableLogs: false },
  },
);
const board = createHealthApi({ board: definition }).device('board');
await board.start({});
const native = board.api.connection();
await native.annotate('session marker');
const paused = await native.pause();
const resumed = await native.resume();
const settings = await native.setChargingSettings({
  enabledOnWhileCharging: false,
  sleepTimeoutMinutes: 20,
});
await board.disconnect(); // use try/finally in a long-running application
```

Controls are absent at runtime unless
granted. Literal grant tuples expose exactly those methods in type hints;dynamic
grant arrays yield optional methods requiring narrowing. The backend independently
checks grants;remote mappings/allowlists must also be explicit.

| Grant              | Native methods                  | Receipt / constraints                                                                                                 |
| ------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| none               | `getChargingSettings()`         | Original bool + unsigned uint8 `sleepTimeoutMinutes`;read-only                                                        |
| `annotate`         | `annotate(text)`                | 1..1024 printable ASCII bytes;exact `nativeStatus:0`,`accepted:true`,sample-number clock;acceptance is not durability |
| `clearAnnotations` | `clearAnnotations()`            | Explicit destructive clear;`invocationCompleted:true`,`clearedVerified:false` because C returns void                  |
| `charging`         | `setChargingSettings(settings)` | Native bool acceptance,actual readback and `matchesRequested`;rejection fails with device error                       |
| `stream`           | `pause()` / `resume()`          | Idempotent receipts:changed,paused,streaming,host episode,discarded chunks and `deviceRecordingStopped:false`         |

Charging settings revert on power-off per the C documentation;timeout0 may be
normalized to1 by the device. Keep requested/readback values visible rather than
silently correcting the request. A matching readback does not verify physical
charging behavior.

Pause disables callback copying,awaits stop/state and discards explicitly counted
queued chunks. Reads return null while paused. Resume reapplies **all specified**
channel enables,gains,bias,impedance mode and nominal rate because stop clears
volatile stream configuration. It awaits config/start/first-data barriers and
rechecks the full row/type/rate map before releasing any data. Layout/rate/mode
changes require a new session so typed getters and immutable metadata remain true.
The admitted host sequence continues;`episode` is a host resume count,not a device
sample epoch or reconstructed clock. No reconnect or retry is automatic.

Two permanent future callbacks use unique bounded integer tokens. Stale/duplicate
completions cannot settle a later operation. Together with chunk,battery and
disconnect callbacks,this retains five callback objects for the manager lifetime,
including repeated pause/resume,without unbounded callback history. Unresolved
callbacks remain alive until native destruction or owned-process exit.

## C/Python reconciliation and model limits

The [C header facts and hashes](../../evidence/audits/brainaccess-c-header-audit.json) record20 headers,
41 signatures,constants and independently extracted structure layouts. The
[Python source facts](../../evidence/audits/brainaccess-sdk-source-audit.json) remain a record of what
that wrapper declares,including its errors;they do not override C declarations:

- Sampling-frequency getter returns a uint8 rate code0..6. Both the published
  Python method and this binding convert those codes to16000..250Hz. Unexpected
  codes or a different requested rate fail without fallback.
- Core close returns a uint8 status,not void.
- `CoreConfig.log_level` is uint8;the following bool offsets are209..212. The
  wrapper's c_int keeps the same total432bytes but moves those fields incorrectly.
- Charging settings are bool first,unsigned uint8 timeout second (2bytes).
- Bias setter takes manager + channel,with no polarity argument. The wrapper's
  third argument is not reproduced.

The callback dtype-table export is additionally documented by the pinned Python
source and present in the actual DLL;it is absent from this C header set. Its
original four dtype codes remain unchanged. Native64-bit Windows/Linux layouts
are the selected ABI;other architectures require separate acceptance.

Raw C model codes are0MINI_V2,1MIDI,2MAXI,3EMG,4HALO,5HALO_V2,255unknown. These are
SDK model labels,not certification of every marketing name,EXG8 variant,firmware
or available sample rate. Capabilities/row maps come from the connected device;
unknown original values remain visible and unresolved maps fail. Feature handles
are SDK-owned static objects and are not freed by this binding.

OTA is deliberately outside the acquisition/control baseline:firmware identity,
model compatibility,signed-image acceptance and rollback need a separate explicit
contract. A full-battery struct/callback is declared,but no callable full-battery
getter exists in the shipped manager header;no fabricated method is exposed.
Direct BLE framing/customer vectors and computed-impedance contracts remain
separate follow-ups. These do not hold up the selected C acquisition baseline.

## Existing servers, proofs and remaining work

Use the existing [authenticated acquisition-worker HTTP/socket server](../api/SERVER.md).
The trusted module returns this device definition and setup `{}`. For native
requests,declare both a mapping and a separate server allowlist:

```js
const commands = {
  getBattery: () => device.api.connection().getBattery(),
  getAnnotations: (page) => device.api.connection().getAnnotations(page),
  annotate: ({ text }) => device.api.connection().annotate(text), // also grant annotate locally
};
return {
  board: {
    device: { ...device, commands },
    setup: {},
    commands: Object.keys(commands),
  },
};
```

Remote clients use familiar getters or `board.command('getBattery', {})`. Runtime
paths,device selections,source attribution and file grants stay in the host module.
Native methods do not become remote capabilities automatically. The existing
canonical wire preserves all row dtypes,bigint serials/counters and raw metadata.
Its Python boundary now preserves explicitly typed bigint values even when small,
without changing the wire version or ordinary number fields.

Focused native/ctypes-lifetime tests use synthetic callbacks and actual foreign
pointer buffers,including overwritten native storage,callback barriers,serial/
dtype/rate gates,count/byte overflow,abort,uncertain cleanup and allowed log reads.
Worker HTTP proves acquisition plus explicitly allowlisted reads,annotations and
pause/resume;unmapped destructive clear remains forbidden. A real
two-package offline install proves the same pipeline without SDK binaries,optional
packages,install scripts or workspace links. The audited public Windows DLL was
used only for a version/export inspection;Bluetooth/core initialization and a real
device were not exercised. This does not certify all native structure calls,
models,firmware,platforms,radio timing or sustained throughput.

See [brainaccess-native-validation.json](../../evidence/reports/brainaccess-native-validation.json),the
[published SDK facts](../../evidence/audits/brainaccess-sdk-source-audit.json),the official
[C3.6.1 reference](https://www.brainaccess.ai/documentation/c-api/3.6.1/module.html)
and [Python3.6.1 binding source](https://www.brainaccess.ai/documentation/python-api/3.6.1/_modules/brainaccess/core/eeg_manager.html).
No vendor source bodies,binaries or recordings are redistributed.

Reproduce from the repository with `node --test tests/brainaccess-native.test.mjs
tests/brainaccess-native-http.test.mjs` in health-codec-node and
`python -B tests/brainaccess_runtime_test.py`. The optional offline check is
`node scripts/check-brainaccess-native.mjs <report-path>` with
`HEALTH_CODEC_BRAINACCESS_NATIVE_PYTHON` set to an existing absolute Python path.
The DLL is not needed for those synthetic checks. Reproduce the callback resource
proof with `python -B scripts/benchmark-brainaccess-native.py`. Its
[synthetic report](../../evidence/reports/brainaccess-native-benchmark.json) measures13-row/64-sample
owned callback copies with queue consumption and identity verification,excluding
SDK/radio/pipe/network/signal processing. It also runs1000 pause/resume cycles,
retains five callbacks and reports traced Python memory separately from native/
process memory. It is not a device-rate or end-to-end throughput guarantee.

Regenerate header facts with `python -B scripts/reference-brainaccess-headers.py
<local-C-header-folder> brainaccess-c-header-audit.json
../health-codec-node/src/integrations/brainaccess` from the core package. No vendor
body is redistributed. Selected direct baseline3/3 complete;next queue target TMSi.
Physical acceptance stays priority1,last.
