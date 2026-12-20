# BrainAccess native SDK callback data

`health-codec/local/brainaccess/sdk` implements an independent, typed source
adapter for the public Python API **3.6.1** callback contract. It copies native
row values into owned JavaScript arrays, exposes familiar selected waveform and
motion getters, and retains every original row alongside them. It does not load
Python, the vendor SDK, a Bluetooth stack or liblsl. Import and registration are
inert and have no third-party runtime dependencies.

**Priority6 / BrainAccess selected direct baseline3/3 complete:** typed source
handles and the [isolated native C acquisition/control API](BRAINACCESS-NATIVE.md)
are implemented. C/Python ABI differences are reconciled in the
[header audit](../../evidence/audits/brainaccess-c-header-audit.json). This core adapter still accepts
an explicit host-owned provider;the Node factory supplies one using an explicitly
installed C library. The [Mobile/Kotlin LSL route](BRAINACCESS.md) stays separate.
Physical/runtime/firmware/platform acceptance is priority1,last.

## Common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { brainAccessSdkSourceDevice } from 'health-codec/local/brainaccess/sdk';

const source = {
  targetUserId: signedInOwner,
  connectionId: sessionId,
  deviceId: selectedDeviceId,
  transport: 'native',
};
const board = createHealthApi({
  board: brainAccessSdkSourceDevice(
    { eeg: [1, 2], gyroscope: true },
    {
      source,
      connect: (signal) => myOwnedSdkProvider.open({ source, signal }),
    },
  ),
}).device('board');

await board.start({});

try {
  const profile = await board.getProfile(); // snapshot;consumes no callback
  for await (const reading of board.stream('eeg')) {
    if (reading.status !== 'ok') break;
    consume(reading.data.eeg.channels); // original Float32Array/Float64Array uV
    inspect(reading.raw); // every contact/digital/counter/unknown SDK row
    if (finished()) break;
  }
} finally {
  await board.disconnect();
}
```

`myOwnedSdkProvider` is your explicit host bridge, not an automatically installed
backend. The example selects native channel IDs 1/2 and requires actual gyro
capability plus all three observed gyro rows. Use the actual active channels and
mapping. No montage, row index, firmware capability or device name is guessed.
`eeg`, `emg`, `ecg` and `eog` assign measurement channels to the application's
intended physiological use; the adapter does not infer that use from a waveform.

Literal selection controls the available getter types. The exact provider's native
methods remain on `.api.connection()`, including its specific diagnostic/control
types. No `.specific`, compatibility alias, untyped arbitrary method dispatcher or
second application wire format is introduced. Setup accepts only `{}` and cannot
replace the trusted provider, identity, channel selection or limits.

## Provider input and expected outputs

A newly owned provider connection implements `BrainAccessSdkConnection`:

```ts
const connection = {
  source, // same four identity fields pinned by the registration
  ready: Promise.resolve({ metadata }),
  closed: false, // getter reflecting actual lifecycle
  read: async () => callbackChunkOrNull,
  close: async () => originalNativeCloseReceipt,
};
```

The provider must own its real resources, honor the signal, settle pending I/O and
close within its own bounds. Arbitrary host promises cannot be forcibly cancelled
by this adapter. In particular, the SDK's callback arrays are borrowed native
views: **copy them before returning from the native callback**. The later JS
snapshot cannot make an expired native pointer safe. Provider-side continuous
callback buffering needs its own count/byte bounds; this demand-driven adapter
adds no background queue or native SDK thread of its own.

`ready.metadata:BrainAccessSdkMetadata` contains these fully typed fields:

| Field                       | Contract                                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `profile`, `sdkVersion`     | Exact `brainaccess-python-3.6.1` and `3.6.1`                                                                           |
| `source`                    | Explicit owner/connection/device/transport attribution;not authenticated patient identity                              |
| `deviceName`, `coreVersion` | Selected host name and original native version components                                                              |
| `deviceInfo`                | Original numeric model,hardware/firmware versions,exact `serialNumber:bigint`,samples per packet                       |
| `features`                  | Observed SDK accelerometer/gyro/bipolar flags and electrode count;not a model-name lookup                              |
| `sizeTBits`                 | Actual SDK process width,32 or64;governs counters and serial range                                                     |
| `sampleRateHz`              | Observed native rate from the seven declared3.6.1 values250 through16000Hz;not a claim every model supports every rate |
| `measurementMode`           | Explicit host provenance:`voltage`, `test-signal`, `impedance-excitation` or `unknown`                                 |
| `channels`                  | Every active callback row's `channelId`,actual contiguous `index`,native `dtype`,and host label                        |

Derive row indices using `get_channel_index` after configuration and derive the
row types from the SDK's stream-channel type table. A channel ID is not its row
offset. Changing channel layout, configuration or measurement mode requires a new
checked source; the provider must not change these silently under existing
metadata. Unknown numeric models/extra row IDs survive without invented names or
capabilities. Duplicate labels remain positional; duplicate channel IDs fail.

`read()` returns `BrainAccessSdkChunk | null`:

```ts
const chunk = {
  source,
  sequence: 0, // host delivery number;must increase across actual chunks
  sampleCount: 128,
  receivedTimeNs: 1234567890123456789n, // host monotonic receipt,not UTC
  rows: [/* every original SDK row,in observed index order */],
};
```

All rows must have `sampleCount` values. A single owned copy per row preserves the
native type and bit precision. Common projections share those owned raw arrays.
Nonfinite waveform values,negative zero and subnormal floats are retained. The
raw result adds frozen `metadata`, so all signal rows and their meaning remain
together. `getProfile()` returns that immutable metadata without reading a chunk;
its raw envelope contains `profile` and `metadata`, not fabricated sample rows.

| SDK callback type code | JavaScript row                                                    |
| ---------------------- | ----------------------------------------------------------------- |
| 0 / C `float`          | `Float32Array`                                                    |
| 1 / C `uint8`          | `Uint8Array`                                                      |
| 2 / C `size_t`         | `Uint32Array` for32-bit SDK process or `BigUint64Array` for64-bit |
| 3 / C `double`         | `Float64Array`                                                    |

The public `brainAccessSdkChannels` constants expose native start IDs:
sample number0,measurements1,positive contact513,combined contact1025,negative
contact1537,digital input2049,gyro2497,accelerometer2561,streaming2625. All rows,
including unknown rows,remain in `raw.rows`. Contact/streaming fields must retain
native binary values. Digital input bytes are not reduced to inferred edges or
events. No contact mask,interpolation,filter,streaming flag or zero-filled sample
is manufactured from the EEG values.

Waveform getters return `BrainAccessSdkSignal` with selected `{channelId,label,
values}` channels,`microvolt`,sample rate/count,mode,host receipt,sequence and
source. Enabled sample-number/streaming rows are attached without conversion;
otherwise those properties are null. Native counter repeats,wraps and regressions
remain original values. Host delivery ordering is checked separately;it is not a
device packet counter or proof of wireless sample loss.

Motion getters return typed X/Y/Z float arrays with `unit:'device-native'`,the same
receipt/source/count and nominal stream rate. This C/Python source adapter does
not import a Kotlin IMU conversion or assert an independently measured IMU rate.
The [LSL route](BRAINACCESS.md) has its own advertised physical-unit contract.

Waveform projections require explicit voltage or tagged test-signal mode. Unknown
mode and C/Python impedance excitation fail waveform readiness. They can still be
inspected through a profile-only source and native provider methods. This does not
reinterpret the C excitation waveform as Kotlin's computed electrode kOhm values
or claim an impedance-calculation pipeline.

For standalone SDK pipelines use `validateBrainAccessSdkMetadata(metadata,source)`
and `snapshotBrainAccessSdkChunk(chunk,metadata,limits,previousSequence)` directly.
The latter performs the same source/layout/value/budget checks and returns an owned
`BrainAccessSdkReading`;it does not open or drive a native device.

## Ownership, bounds and servers

All common getters share one exclusive demand-driven cursor. Successive metrics
consume successive chunks;use one `raw` result for EEG/motion/contact that must
cover the same observation. A connection object is claimed once and cannot be
borrowed or reopened by another SDK source handle. A rejected borrower never
closes the existing owner. Profile reads share the same common consumer lease.

The source is pinned before asynchronous setup. Readiness snapshots all descriptor
fields. Each pull checks the complete row map,source,dtypes,host sequence,counts,
contact/streaming states and byte budgets before delivery. Validation failures and
abort use the existing common close lifecycle. Empty reads use its existing
10–250ms backoff;there is no idle busy polling. The original close report remains
on `.api.lastCloseResult`.

| Bound                          | Default | Hard ceiling |
| ------------------------------ | ------: | -----------: |
| Samples per chunk              |    4096 |        65536 |
| Aggregate native values        |  262144 |      1048576 |
| Input backing storage          |    8MiB |        64MiB |
| Copied output row storage      |    8MiB |        64MiB |
| Callback rows                  |     256 |          256 |
| Selected electrodes per metric |      64 |           64 |

Backing allocations count once on input,while every separately owned output row
counts on output even when input rows alias. These are array-storage bounds,not
total JavaScript/provider/driver memory limits. Static metadata has separately
bounded channel,label and scalar shapes. Accessors,sparse arrays,shared buffers,
view overrides and unsupported types are rejected. No unbounded sample history,
per-row worker message or derived per-sample timestamp array is created.

Register this definition in the existing trusted `createDevices()` host module
and use the [authenticated worker HTTP/socket server](../api/SERVER.md). Source owners,
provider/runtime choices and channel maps belong to that module,not request
bodies. The existing canonical wire carries all four SDK dtypes,bigint serials/
counters,raw arrays and profile metadata. Native controls need explicit host
mappings and a separate server command allowlist;this source adapter invents none.
Browser module workers can validate/project these gateway data without a local
SDK. They do not become browser-native BrainAccess Bluetooth or liblsl clients.

## Public source audit and validation

The official [3.6.1 SDK source release](https://pypi.org/project/brainaccess/3.6.1/)
and [API source documentation](https://www.brainaccess.ai/documentation/python-api/3.6.1/_modules/brainaccess/core/eeg_manager.html)
now expose the native lifecycle,types and methods. The earlier blanket SDK-access
gate no longer applies to these published contracts. No vendor runtime or source
bodies are bundled,installed or imported by health-codec. The host installs any
native runtime separately when that later route is used.

[brainaccess-sdk-source-audit.json](../../evidence/audits/brainaccess-sdk-source-audit.json) records the
source archive digest,19 file hashes,26 manager method signatures,enum values,
native structures and callback types. Reproduce with the repository-only
`python scripts/reference-brainaccess-sdk.py <extracted-3.6.1-source>
brainaccess-sdk-source-audit.json`;it inspects public API facts without importing
the vendor package or loading a DLL.

The audit records two published wrapper defects:start/stop callbacks refer to
`_callback_start_stream_mix`/`_callback_stop_stream_mix`,while initialization creates
`_mtx` attributes. The future isolated backend must establish its own checked
native callback lifecycle rather than rely on those paths. Connection initiation
and stream-start initiation must not be mistaken for completed transitions;code2
also indicates an incompatible stream. No automatic firmware update is performed.

Twenty focused source checks cover data/types/identity,bounds,shared buffers,
raw/common ownership,mode/capability gates,empty reads,exclusive cursors,abort,
failed readiness and canonical-wire fidelity. Existing LSL tests remain separate.
The actual authenticated worker HTTP and [browser/offline proof](../../evidence/reports/brainaccess-sdk-browser-validation.json)
use synthetic providers,not a physical headset or a loaded native SDK.

Reproduce after building with `node --test tests/brainaccess-sdk.test.mjs`. The
repository's optional browser check is
`node scripts/check-brainaccess-sdk-browser.mjs brainaccess-sdk-browser-validation.json`
with `HEALTH_CODEC_BRAINACCESS_SDK_TOOLS` pointing to an already-installed Playwright
tools directory. It installs only a local core tarball offline,without scripts,
optional backends or workspace links.

The [native C route](BRAINACCESS-NATIVE.md) now supplies isolated setup,discovery,
acquisition and read-only device/battery/annotation/log access. Still tracked next:
documented explicit controls/configuration and the final ABI/model/resource audit. Direct BLE packet decoding still needs the referenced
customer `PROTOCOL.md` and golden vectors. Physical acceptance stays priority1.
