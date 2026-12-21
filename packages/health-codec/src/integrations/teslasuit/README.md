# Teslasuit contracts, common handle and estimated native I/O

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/TESLASUIT.md) · [API reference and types](#api-reference-and-types)

**Read suit signals such as muscle activity and movement from your app.** Provide an authorized host that supplies the samples. The direct vendor SDK connection remains unverified.

**External resources** · [Teslasuit SDK](https://documentation.teslasuit.io/docs/apis/c/introduction/getting-started)

<details>
<summary>Supported formats and testing limits</summary>

Supplied host raw/native data, codec/common/server

Synthetic host and bounded lifecycle checks. Approved native SDK ABI/runtime, real suit and output acceptance remain gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read profile or device status once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

For the experimental Node SDK binding install koffi@3.3.3 and provide the approved vendor runtime.

### Profile or device status · App-supplied data · `teslasuitDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/TESLASUIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `host`, `streams`, `sourceId`, `selection`, `expectedSdkVersion`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { teslasuitDevice } from 'health-codec/local/teslasuit';

export async function runSensor({ options }) {
  const sensor = teslasuitDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. The connection closes after the read.

To try muscle activity (emg), change `device.getProfile()` to `device.getEmg()` in the task. Look under `result.data.emg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Beat intervals or variability (HRV) | `device.getHrv()` | `'hrv'` | `result.data.hrv` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Optical pulse (PPG) | `device.getPpg()` | `'ppg'` | `result.data.ppg` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Magnetometer | `device.getMagnetometer()` | `'magnetometer'` | `result.data.magnetometer` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Body composition | `device.getBodyComposition()` | `'bodyComposition'` | `result.data.bodyComposition` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind`, `data`, `device`, `sequence`, `receivedMonotonicNs` |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.kind, data?.data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Device commands

Request `status` through the shared command API.

~~~js
const response = await device.command('status');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `teslasuitDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Complete setup,field schemas,getters,native tools,ownership and remaining stages](../../../docs/haptics/TESLASUIT.md).

integration.json owns route/common-handle pointers. source.json pins vendor web references and separates software status from statusCodes. types.ts/schema.ts/reader.ts/catalog.ts own14 native copied records and138 C declarations. device-types.ts owns the authored nine-family native getter aggregation. device-validation.ts validates native availability/counts and stream ownership without copying sample subtrees. device.ts owns canonical teslasuitDevice over the shared callback bridge/private native-record snapshot engine.

Selected estimated software stages1–4/4 are complete. Source UUID bytes remain private,SDK/selection/stream modes are fixed,paired producers share ownership,and BIA can only attach. Generic getters and events retain full native values/statuses/64-bit arrays;reserved status preserves terminal data. [Independent optional Node entries](../../../../health-codec-node/src/integrations/teslasuit/README.md) provide138 native methods,nine-family copying,SDK ownership,finite local output and fixed read-only process/server bootstrap. Application main threads and ordinary server workers can use createTeslasuitProcessHost with the same teslasuitDevice. native-source.json,streams-source.json,owner-source.json,output-source.json and final-source.json distinguish source/software evidence. Vendor ABI/status/thread-affinity/quiescence and hardware acceptance remain gated. No vendor SDK/device validation is inferred.

<!-- generated driver guide -->

## Teslasuit coverage

Priority 10, selected estimated software stages1–4/4 complete:public C contracts, copied records, canonical `teslasuitDevice`, optional native binding/copying/SDK owner, finite local output profiles and fixed read-only process/server bootstrap. The 2026-11-03 web snapshot describes138 native functions, 14 records/49 fields, 13 enum groups and 10 named callbacks plus one anonymous slot. Nine callback families retain generic getters and exact native tools. All native layers use an explicitly estimated Windows x64 ABI. Overall device coverage remains partial/gated for vendor ABI/thread-affinity/quiescence and physical acceptance. Wearable validated selected routes remain5/9; Senso is next.

For an application main thread or ordinary server worker, use `createTeslasuitProcessHost` from `health-codec-node/teslasuit/process` with the existing `teslasuitDevice`; it forks the fixed read-only SDK runner on start. `health-codec-node/teslasuit/server` adds a pinned authenticated HTTP/socket registry and reserved diagnostics. Neither import loads Koffi or the vendor SDK. See the [complete setup, ownership and deployment guide](../../../../health-codec-node/src/integrations/teslasuit/README.md). Observed process exit can end a software callback lifetime while preserving the original unverified SDK receipt; it never certifies physical shutdown.

## Minimal copied-data use

```ts
import {
  decodeTeslasuitRecord,
  classifyTeslasuitStatus,
} from 'health-codec/local/teslasuit';

const frame = decodeTeslasuitRecord('TsMocapSensor', copiedSensorRecord);
const timestamp = frame.data.timestamp; // Exact bigint;no guessed epoch or tick unit.
const original = frame.raw.value; // Same owned record,including unknown source metadata.
const status = classifyTeslasuitStatus(nativeStatus);
```

Inputs are already copied JavaScript named-field DTOs from an explicitly supplied bridge, archive or test fixture. They are not native addresses, ABI buffers, Bluetooth/WiFi packets, JSON text or SDK callbacks whose memory has not been copied. Native callback containers are opaque and deliberately excluded from the record decoder. The common host below can be started when an application supplies a real provider; these copied-record helpers themselves start no source.

`raw.documentationSnapshot:'2026-11-03'` identifies the reviewed web contract. It is not an installed SDK version. The vendor [setup page](https://documentation.teslasuit.io/docs/apis/c/introduction/getting-started) lists SDK2.5.1+ and hardware4.5+ as prerequisites and places native headers/library inside Teslasuit Studio. It states Control Center owns device connection and calibration; enumeration/opening a handle does not replace that workflow. Default Windows Studio locations were absent in this environment. No vendor SDK installer or binary was downloaded or executed. The new raw binding was tested only against an original synthetic C++ library.

## Optional estimated native binding

`health-codec-node/teslasuit/sdk` independently selects all 138 native methods and 14 estimated record layouts. It requires Windows x64 in a dedicated forked Node process with IPC, an explicitly chosen `estimated-windows-x64` profile, and a host-controlled absolute binary path with SHA256. Koffi 3.3.3 stays an optional dependency and loads only after these checks. The core/browser import never selects this backend.

The binding exposes the original typed methods through `.api`, keeps exact bigint pointer/int64/uint64 inputs, and never implicitly marshals C strings or JavaScript callbacks. Loads coalesce; libraries remain retained until process exit. It calls no SDK export automatically and owns no sensor callback, SDK session or actuator. Raw native output methods remain local and available; the separate output entry supplies the explicit finite controller described below.

`health-codec-node/teslasuit/streams` now adds `startTeslasuitStreams(sdk,{device,streams,initializedOutputStatuses,successfulCommandStatuses,onFrame,...})` over a caller-owned initialized/open handle. All nine native callback families copy their complete selected getter outputs into the existing `TeslasuitStreamData` types before returning borrowed memory. A reused bounded arena, per-frame call/count bounds, and an independently bounded awaited consumer queue avoid per-getter native allocation and unbounded callback delivery. Explicit motion/joint and EMG channel IDs prevent guessed sensor enumeration; native statuses, measurement validity, zero values, independent sample/timestamp counts and signed/unsigned 64-bit arrays remain exact.

Shared mocap and PPG/HRV producers start/stop once; attached producers are never stopped and BIA never starts excitation. Async native registration/start/stop keep the event loop available even when native code joins a callback thread. Close fences delivery, waits for an in-progress start before stopping owned producers, and retains callbacks/handle leases because vendor unregister/drain semantics are unverified. It deliberately reports `callbacksDrained:false` and does not close the borrowed handle or SDK. This is a copier/producer layer, not an automatic core host or a confirmed core cleanup receipt.

Thirty-three focused synthetic native cases cover all nine families through the common getters, foreign/native-joining threads, startup aborts, failed starts/stops, retained late callbacks, by-value EMG configuration, consumer/diagnostic backpressure and count/arena/call/queue bounds. Strict selected callback hints and offline core+Node import/type proofs require no optional backend. See the [complete native stream setup and ownership guide](../../../../health-codec-node/src/integrations/teslasuit/README.md#selected-native-sensor-callbacks).

## Native SDK owner for the existing common handle

`health-codec-node/teslasuit/host` exports `createTeslasuitHost(sdk,policies)` for `teslasuitDevice({host,...})`; the factory is inert. Starting the common device checks the exact native SDK version, initializes an exclusively owned session, registers global device events, enumerates with a fixed bound, opens the exact UUID, and verifies the returned UUID/product/side/optional serial before rechecking enumeration and starting selected sensor callbacks. There is no first-device fallback or implicit reconnection. Name/serial copying is byte-bounded and strict UTF8 under the estimated profile; null native metadata stays null.

The application supplies separate actual SDK policies for exclusive initialization, initialized output and successful commands. Unknown/AlreadyInitialized results are not treated as permission to tear down another SDK owner. A selected terminal event bypasses an awaited sensor consumer and reaches the core's cached terminal status before cleanup. Events for other UUIDs are ignored; malformed event identity never creates a selected-device event. Canonical envelopes preserve the original `callbackReceivedMonotonicNs` alongside monotonic coordinator delivery time and untouched device timestamps.

Close waits for late initialization/opening, stops owned producers once, closes the owned handle and uninitializes only an owned initialization. The complete core receipt still reports `forced:true,callbacksDrained:false,deviceEventCallbackReleased:false`; callbacks, small native input records and SDK ownership remain retained/quarantined until process exit. SDK close/shutdown call completion is software evidence. Native `.api` remains exact; the concrete local connection adds typed `handle`, `stats()` and owner cleanup details.

Thirty-six new synthetic native cases exercise full SDK ownership and all nine sensor families through the common handle, identity/enumeration/string failures, Unicode data paths, late cancellation, concurrent owners, terminal-event priority, foreign-device filtering, private UUID snapshots, failed starts/stops and teardown callbacks. No vendor SDK was obtained or executed. [Minimal common-handle example and setup limits](../../../../health-codec-node/src/integrations/teslasuit/README.md#sdk-owner-and-common-device-handle).

## Optional finite output profiles

`health-codec-node/teslasuit/output` supplies `createTeslasuitOutput(connection,policy)` over that verified owner. Construction sends no command. Fixed named host profiles cover touch parameters with Mapping API channels, preloaded nonlooping finite assets, and Glove2 force configurations. Requests select a profile and finite hold; they cannot replace targets, parameters or pointers. One cue runs at a time without a positive command queue. Setup/hold deadlines, abort and priority stop fence later positives and wait for late native responses before scoped cleanup.

The controller queries initialized existence/loop/duration before playback, retains exact uint64 IDs(including 0), and stops/removes only its created playable or disables only its configured bones. It never changes global player/mute/pause/power/multipliers or clears all playables. Native buffers are reused and restored from the immutable policy each cue. Fresh identity verification precedes positive and negative commands. Unknown status/output or failed/uncertain cleanup quarantines further activation. Full original native `.api` access stays available.

Owner close and actual parent IPC loss clean up output before closing the device/SDK. Receipts preserve original statuses, initialized scalar outputs, typed native inputs and separate stop/remove evidence. Every receipt keeps `vendorValidated:false,physicalConfirmation:'not-reported'`; a JS force-hold watchdog and successful SDK stop cannot certify physical cessation. No calibration or clinical limit is inferred. Forty-two focused synthetic native cases plus 36 owner/33 callback/8 binding checks pass, including late activation, cancellation, mutable native inputs, stop failures, core receipt copying and real IPC disconnect. [Profiles, limits, cleanup and full typed I/O](../../../../health-codec-node/src/integrations/teslasuit/README.md#optional-finite-output-profiles).

Eight focused tests against an original MSVC x64 synthetic DLL cover138 symbol bindings, 14 compiler record sizes, 49 field offsets, 19 rejected argument cases, exact64-bit extrema, negative zero, hash checks and process isolation. **This proves internal compiler agreement, not Teslasuit ABI compatibility.** The SDK is unavailable and the user requested an estimate; all metadata reports `vendorValidated:false`. Installed header packing/widths/calling conventions and callback drain/cleanup still require vendor validation. See the [Node setup, I/O and limitations guide](../../../../health-codec-node/src/integrations/teslasuit/README.md) and [native source audit](native-source.json).

## Records and complete source fields

| Record | Copied fields and scope |
| --- | --- |
| `TsVersion` | `major,minor,patch,build`, all uint32. The version-function prose mentions three components while the structure lists four; the structure's build field is preserved. |
| `TsDevice` | `uuid`, exactly 16 owned bytes in Uint8Array. No serial string/UUID formatting or missing-device sentinel is invented. |
| `TsVec2f` | `x,y`, original floating values. |
| `TsVec3f` | `x,y,z`, original floating values. |
| `TsQuat` | `w,x,y,z`, without normalization, reordering or coordinate conversion. |
| `TsMocapBone` | `position:TsVec3f,rotation:TsQuat`. No host bone index is fabricated. |
| `TsMocapSensor` | `quat9x,quat6x,accel,gyro,magn,linear_accel,timestamp`. Timestamp is uint64 bigint; both source quaternions are retained. |
| `TsForceFeedbackConfig` | `bone,angle,hardness_percent,lock_direction`; uint8 hardness and signed copied enum values. Validation never enables a motor or treats the record as an approved command. |
| `TsHapticParam` | `type,value`; uint32 parameter kind and exact uint64 bigint value. Native electrical/thermal semantics are not converted to vibration strength. |
| `TsHapticParamMultiplier` | `type,value`; uint32 parameter kind and original float multiplier. |
| `TsEmgOptions` | `lower_bandwidth,upper_bandwidth,sampling_frequency,sample_size`; uint32 fields and uint8 sample size. No filter/sampling configuration is sent. |
| `TsBiaConfig` | `channels,number_of_channels,start_frequency,frequency_step,number_of_steps`. The DTO replaces the native channels pointer with a complete owned uint32 array or Uint32Array and checks the count matches. This copied representation is not an FFI layout. |
| `TsComplex` | `real_value,im_value`, copied signed 32 components; no impedance scaling/calibration. |
| `TsHrv` | `mean_rr,sdnn,sdsd,rmssd,sd1,sd2,lf_hf`, original floats. Window, validity and unit conversions are not inferred from field names. |

The [common type reference](https://documentation.teslasuit.io/docs/apis/c/core/ts-types) is the source for these structures. The [motion concepts](https://documentation.teslasuit.io/docs/apis/c/concepts/mocap) name acceleration in m/s², gyro in rad/s and magnetometer in µT; these codecs preserve original numbers and names. That page marks9-axis mode experimental, so preserving `quat9x` does not authorize selecting it. No source clock is relabeled UTC and no missing source timestamp is added to HRV records.

Every required field is checked without defaults, number/string/bool coercion or float32 rounding. IEEE NaN, infinities and signed zeros remain observable. uint64 values always use bigint0..2^64−1, even when a small value could fit a JavaScript number. Unknown fields/enum integers are retained within the declared scalar/budget bounds. These are observational validators, so physical command ranges and semantic relationships such as an EMG bandwidth are not silently repaired.

One existing private snapshot engine provides owned data without importing another integration. It copies only selected typed-array view bytes, freezes plain trees and leaves copied typed arrays mutable. `data` and `raw.value` share that same owned tree. Class values, accessors, symbol/unsafe keys, cycles, sparse/custom arrays, shared/detached views and executable fields reject before returning a record. Errors contain only input/format/capacity codes, never source values. The decoder does not mutate upstream memory or perform zero-copy access to a native callback's temporary buffer.

`TeslasuitDecodeOptions` bounds logical bytes (default 1 MiB, max 16 MiB), values (default 65536, max 1000000), depth (default 32, max 64), and array/view length (default 4096, max 65536). Unknown extensions count toward every applicable limit. These are software snapshot budgets, not measured native device capacities. Complete BIA channel copies require exact count equality; partial pointer buffers are rejected.

## Original native API and I/O hints

```ts
import { teslasuitNativeFunctions } from 'health-codec/local/teslasuit/catalog';
import type {
  TeslasuitNativeApi,
  TsHrv,
  TsMocapSensor,
} from 'health-codec/local/teslasuit';

const declaration = teslasuitNativeFunctions.ts_ppg_raw_get_green_data;
// Exact return/parameter C types,directions,preconditions and primary source URL.
```

The separately selected catalog contains every documented function from these eight reference families:

| Family | Native functions | Data/control coverage |
| --- | --- | --- |
| Core | 5 | Version, initialization/custom path, shutdown, status-message lookup. |
| Device | 9 | Enumeration and capacity count, event registration, open/close, ID/name/serial/product/side. |
| Mapping | 15 | Mapping/version/layout, bone/side/content enumeration and polygon points. |
| Asset | 4 | Path/binary loading, type lookup and unload. No asset parser or implicit filesystem access. |
| Motion | 9 | Solved/raw-sensor callbacks, start/stop, calibration, bone extraction, biomechanical angles and foot contacts. |
| Biometry | 51 | EMG options/nodes/channels/int64 samples/node timestamps; processed PPG validity/rate/timestamp; HRV; raw infrared/red/blue/green samples; BIA frequency/complex values; current feedback. |
| Haptics | 38 | Player/playable/touch/material lifecycle, channels, multipliers, pause/mute/loop, time/duration, global power and multiplier callback. |
| Force feedback | 7 | Enable/disable, position callback/streaming and flexion/abduction angle extraction. |

`TeslasuitNativeApi` exposes the original `ts_*` names with typed C scalar returns, exact64-bit bigint arguments, record returns and branded native pointer tags. Catalog directions distinguish input/output/inout when published; three parameters with no explicit direction stay `unspecified`. A raw status return is separate from the native memory filled by an output pointer. Buffer counts/capacities retain their original uint32/uint64 types. No invented `{success,data}` native method response replaces them.

`TeslasuitNativePointer<T>` is an opaque bigint address tag, not a typed array, copied DTO or wire pointer. Native char/string addresses require a bounded copy under the actual SDK encoding/lifetime. Aliases such as `TsPpgData` and skeleton containers stay opaque; only matching native getters can extract their fields during a valid callback lifetime. The 10 named callback typedefs describe their native arguments; API registration slots require owned native callback addresses rather than accepting an unowned JS function as if it were a trampoline. The anonymous haptic multiplier callback slot is cataloged without inventing a named vendor typedef.

The native declarations are type-only. They do not certify calling convention, packing, enum/int/bool width, pointer ownership, callback thread or unregister/drain behavior. In particular, a void close/uninitialize call does not establish callback quiescence or physical output stop. A future optional backend needs matching platform headers/runtime and confirmed cleanup before releasing native callbacks. The web snapshot must not be mixed silently with older public example wrappers or an arbitrary installed SDK.

## Status values and output boundaries

The type reference declares `TsStatusCode` as C int but describes success/error through the 32-bit high bit. `classifyTeslasuitStatus` accepts copied signed int32 or unsigned uint32 forms, preserves the original number in `raw`, and exposes the unsigned bits plus `succeeded`. Negative signed results therefore do not become successful merely because they compare below the published positive hex boundary. It rejects fractional/nonfinite/out-of-range values. `Good:0` and `Bad:0x80000000` are the only explicitly numbered anchors on that page; other named categories are recorded without inventing consecutive numeric codes. A good-family status is not proof of ready output memory, native release, wearer calibration or physical cessation.

The [haptic concepts](https://documentation.teslasuit.io/docs/apis/c/concepts/haptic) explain electrical stimulation and per-wearer calibration. BIA acquisition can also involve excitation, and glove force-feedback methods can constrain movement. Those workflows need distinct source-specific policies, ownership and finite/cancellation/cleanup behavior. This copied-record stage invokes none of them. A layout/mapping/parameter enum's presence does not imply the selected hardware supports that capability; for example, an ECG layout enum is not an implemented ECG sensor API.

## Implementation queue and verification

1. Public contracts and bounded copied records — implemented here.
2. Canonical selected passive host, concrete native tools and feasible common sensor getters — implemented below.
3. Optional isolated native backend/explicit output policies — requires established native contracts; never a forced core dependency.
4. Final worker/server/source/ownership/authorization/package review — follows the selected implementation.

Focused checks cover all 14 record shapes, 49 fields, exact uint64/UUID/BIA copies, status sign interpretation, unknown metadata, source IEEE values and hostile/capacity boundaries. Strict consumer types cover native pointer tags, callback ownership, source-specific record hints and expected out-buffer types. Browser/module-worker and core-only offline installation checks use copied fixtures only; no SDK, Control Center, physical device or output is executed. Physical/runtime/model/firmware acceptance remains priority 1, last.

## Selected common host

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { teslasuitDevice } from 'health-codec/local/teslasuit';

// host is an explicitly supplied TeslasuitHost. Stage3 ships the feasible optional native backend.
const api = createHealthApi({
  suit: teslasuitDevice({
    host,
    sourceId: 'workstation-sdk',
    selection: {
      device: { uuid: selectedUuidBytes },
      productType: 1,
      deviceSide: 0,
    },
    expectedSdkVersion: configuredSdkVersion, // All four actual configured components.
    streams: {
      mocapSensors: 'owned',
      ppg: 'owned',
      hrv: 'owned',
      rawPpg: 'owned',
      emg: 'owned',
    },
  }),
});

const suit = await api.start('suit');
await consumeHealthStream(suit.stream('events'), async (reading) => {
  if (reading.status === 'ok') await handleSourceFrame(reading.data.events);
  return false; // One callback in this example;omit to continue.
});
await api.close();
```

Construction performs no SDK/worker/device/output operation. Setup calls only the supplied host's captured `open()` method and pins the exact16 UUID bytes, product family(Suit1/Glove2), side(Undefined0/Right1/Left2), optional copied serial, four SDK version components and nonempty stream/mode tree. UUID bytes are copied privately and separately into the provider request; mutating application/provider buffers cannot retarget the wrapper's expected identity. The version pin is explicit because the web snapshot is not a detected SDK or ABI. No first-device selection, discovery loop, firmware/backend switch, calibration or output occurs implicitly.

`owned` permits the provider to start/stop the selected passive producer under exclusive native ownership. `attached` forwards callbacks from an independently owned producer and must detach only this host's callbacks. `mocapSensors`/`mocapSkeleton` share one native motion producer; `ppg`/`hrv` share one processed-PPG producer. When both sources in a pair are selected, their modes must agree. The provider coalesces their native start/stop operations. Raw PPG is a separate declared source; this API does not assert every hardware/SDK supports every requested combination simultaneously. A provider must fail readiness for an unsupported combination rather than silently switch modes or omit a selected source.

`bia` accepts only `attached`:this passive host cannot start/configure BIA excitation. Current-feedback and force-position sources observe data; selecting them does not enable stimulation or lock a motor. The provider must not add calibration, actuator, excitation, global haptic or asset operations as hidden startup side effects. Original specialized methods remain available locally on `.api.native`; applications using them own their separate policies and lifetimes.

The provider returns an own-data `descriptor` with source/session IDs, a logical `handleId`, actual SDK/device/product/side, nullable copied serial/name, exact selected streams, and `attached:true`. `handleId` is a serializable provider lifetime token, not the C pointer or a patient identity. The provider verifies actual Control Center attachment and native source readiness before resolving. This descriptor does not certify wearer calibration or clinical/device validity. Provider-specific descriptor fields and native connection methods retain concrete editor hints. `getProfile()` returns its verified cached snapshot without polling native getters; owned typed-array views remain mutable as described above, while private target matching uses a separate copy.

## Generic getters and callbacks

| Selected source | Familiar handles | Full native data retained |
| --- | --- | --- |
| `mocapSensors` | `getAccelerometer/getGyroscope/getMagnetometer/getActivity` | Explicit bone indices and `TsMocapSensor` getter results, including both quaternions, all source vectors and exact timestamp. |
| `mocapSkeleton` | `getActivity` | Bone poses, biomechanical-angle indices/values and original left/right native int contact flags. |
| `ppg` | `getPpg/getHeartRate` | uint8 node count/IDs, per-node uint32 heart rate, bool validity and uint64 timestamp. |
| `rawPpg` | `getPpg` | uint8 node count/IDs; per-node uint64 size, infrared/red/blue/green BigUint64Array outputs and timestamp. |
| `hrv` | `getHrv` | Original seven-field `TsHrv` result; no fabricated node index, timestamp or HRV units. |
| `emg` | `getEmg` | Frame-scoped options, uint8 node enumeration, per-node uint64 channel/sample/timestamp counts, BigInt64Array channel samples and separate BigUint64Array timestamps. |
| `bia` | `getBodyComposition` | Attach-only raw impedance channel IDs, frequency lists and `TsComplex` results. This is raw BIA, not estimated body fat/body-composition quantities. |
| `currentFeedback` | `getEvents/stream('events')` | Native uint64 node/channel counts, uint8 node IDs, uint32 channel IDs/values, without current-unit scaling. |
| `forcePositions` | `getActivity` | Explicit joint indices, source flexion/abduction float results. No force command. |
| Device attach/detach | `getEvents/stream('events')` | Original signed event enum and complete source envelope; detach2 or any unknown event ends acquisition. |

Only the selected sensor getters/streams are registered. Concrete literal stream selections narrow editor hints; for example, a raw-only PPG definition exposes the raw optical variant through `getPpg`. All configured observations are available through `events`, including current feedback and lifecycle callbacks. `.api.native` is the exact original host tool object, and `.api.connection()` returns the original typed provider connection. Neither is replaced by copied command stubs or exposed as a remote SDK-pointer interface.

Every sensor getter returns the complete selected envelope in both its generic metric slot and `raw`, sharing one owned tree:

```ts
const ppgEvent = {
  sourceId,
  sessionId,
  device: { uuid },
  sequence,
  receivedMonotonicNs,
  kind: 'rawPpg',
  data: {
    number_of_nodes,
    node_indexes,
    nodes: [/* native getter results */],
  },
};
```

`sequence` is positive and strictly increasing across all forwarded callback kinds. `receivedMonotonicNs` is a nondecreasing host bigint receipt clock0..uint64max. Sensor timestamps stay inside native results without comparison to that clock or conversion to UTC. Unknown owned fields are retained. The nine `TeslasuitStreamData` shapes aggregate copied native getter outputs; they are authored provider I/O contracts, not vendor structs or a serialized opaque callback container. A provider copies/extracts native callback memory under its valid lifetime before passing a complete envelope to this wrapper.

Each getter output is `TeslasuitValue<T>`:

```ts
const availableResult = {
  status: originalNativeStatus,
  available: true,
  value: copiedOutput,
};
// or
const unavailableResult = {
  status: originalNativeStatus,
  available: false,
  value: null,
};
```

Availability is independent of native success-family and physiological validity. A bad-family status cannot contain available output. A good-family status may still have `available:false` when the SDK did not initialize output memory; the provider must establish that fact using its actual SDK contract. Native `is_heart_rate_valid` remains a separate getter result, so an invalid measurement is not silently removed. The host must retain actual native statuses rather than invent success/unsupported codes for calls it did not perform. Unknown status bits remain visible. No null output becomes zero, an empty synthetic channel or a guessed timestamp.

Node/channel/frequency enumeration order and counts are checked against copied output arrays and explicit entry IDs. Counts stay their native uint8 or uint64 types, with bigint comparison to actual lengths. Raw PPG and EMG sample arrays require exact BigUint64Array/BigInt64Array types and matching reported sizes. Native EMG timestamp counts are validated separately from sample counts; no undocumented one-to-one relationship is imposed. Repeated BIA frequencies are preserved in source order. Motion/force arrays retain explicit queried indices; they do not assert every possible physical bone was queried or supported. Complete original native methods remain accessible when an application needs a different topology/query workflow.

One snapshot of each provider envelope owns all data and validates native subtrees without a second wrapper copy. A native provider may still need its own copy/transfer before callback memory expires; this API does not claim zero-copy access to borrowed SDK buffers. Per-envelope decode budgets include all unknown metadata. Plain records/arrays are frozen; owned sample views are mutable. Native addresses/trampolines must stay in the provider's local tool tree; unknown copied extensions are preserved, so a provider remains responsible for what it forwards as metadata.

## Credit,ownership and cleanup

One common consumer owns callback credit per acquisition. Await `callbacks.push()` in a pausable producer. An unpausable native callback thread needs its own bounded copied queue and must observe rejection through `callbacks.fail()`. Do not await initial delivery credit before resolving `open()`; consumption starts after descriptor verification. Count/byte overflow closes the source rather than dropping data silently.

`maxBufferedReadings` defaults 4, max 64, including the reading held by an awaited consumer. `maxBufferedBytes` defaults 1 MiB, max 64 MiB. Decode budgets independently bound each complete envelope. Only one latest device event is cached outside the delivery queue, within the same per-envelope bound; there is no sensor/log history cache, fanout, background polling or idle getter timer. The callback bridge's `ignored` counter shows frames skipped by a metric-specific selector. When several callback families are needed together, consume `stream('events')` and route by `kind`; parallel metric readers do not create independent native subscriptions. Existing `getData()` performs separate source reads rather than an atomic synchronized sensor snapshot.

Only optional `{signal}` is accepted by common setup and sensor queries; native identity, bone/node filters, streams and SDK paths cannot be supplied there. Select them in the host/factory workflow. A startup signal detaches after readiness and cannot accidentally become the permanent acquisition cancellation token. The provider receives a separate lifetime signal and must report native loss through callbacks, not merely change `connection.closed` while a consumer waits.

`command('status')` is the sole common command. It uses the reserved lane independently of an occupied sensor read and returns the cached descriptor, `closed`, latest device event, sanitized failure, cleanup receipt and counters. A terminal native event is retained there even when immediate source shutdown clears the delivery queue. Status is available after successful setup until common disconnect invalidates the generation. No native query/output or sensor cache is created by reading it. Failed setup has no ready command context; its checked native cleanup remains available locally under `.api.lastCloseResult` for later server supervision.

The complete structural contracts and editor hints are defined in [device-types.ts](device-types.ts); [device-validation.ts](device-validation.ts) owns the availability/count/ownership validation. These are the single authored host formats, not alternate wrappers around a second provider schema.

The native provider's idempotent `close()` reports this authored receipt:

```ts
const closeReport = {
  sourceId,
  sessionId,
  device: { uuid },
  handleId,
  streams: [{ subsystem, mode, callbacksDrained, ownedStreamingStopped }],
  callbacksDrained,
  deviceEventCallbackReleased,
  deviceHandleClosed,
  sdkReleased,
  forced,
};
```

Motion callback kinds share one `mocap` release record, and processed PPG/HRV share one `ppg` record. Other groups are `rawPpg,emg,bia,currentFeedback,forcePositions`. Exactly the requested groups/modes are required. A clean receipt matches exact source/session/UUID/known handle ID, has all owned callback/handle/SDK release flags true, and `forced:false`. Each owned producer reports its own stop; an attached producer requires `ownedStreamingStopped:null` and must only release this host's callbacks. Attached BIA therefore cannot claim to have stopped someone else's excitation. `handleId:null` is accepted only when failed startup never acquired a known handle. Extra provider receipt fields retain their types and raw values.

These flags are host observations, not additional vendor API returns or physical stop certification. The provider owns SDK-global device-event registration, callback drain/quiescence, shared-producer reference counting and native initialization/release. It must not uninitialize another owner's SDK or stop attached producers. Same-host JavaScript markers exclude parallel acquisition before native open; they are not SDK-global, OS or distributed locks. Separate host objects/processes require provider-level ownership.

`closeTimeoutMs` defaults 5000, max 30000. Missing, malformed, rejected, forced or timed-out cleanup cannot release the marker. Genuine late startup is still cleaned after cancellation/deadline or malformed descriptors; only an actual checked clean receipt can clear uncertainty and permit reuse. Genuinely late cleanup can update the last receipt. Getter accessors are never executed as descriptor/close/open-error release evidence; captured prototype data methods retain their original receiver. Old callbacks cannot enter a reopened generation. Source diagnostics contain sanitized codes rather than native exception text.

Stage 2 has 48 focused checks plus the 24 copied-record checks. Strict concrete/provider/remote hints, actual browser module workers and core-only offline Node/module-worker installs exercise all nine families with simulated hosts. The later estimated native owner, IPC-loss and output cases described above are separate evidence. These historical copied-data/browser proofs do not claim vendor SDK or Control Center/device acceptance; actual runtime acceptance remains priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · App-supplied data · Core · teslasuitDevice

`health-codec/local/teslasuit` · [Type declarations](../../../dist/local/teslasuit.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `teslasuitDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEmg()` | `result.data.emg` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getHrv()` | `result.data.hrv` |
| `await device.getPpg()` | `result.data.ppg` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getMagnetometer()` | `result.data.magnetometer` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getBodyComposition()` | `result.data.bodyComposition` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('status')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof teslasuitDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof teslasuitDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'emg'
  | 'heartRate'
  | 'hrv'
  | 'ppg'
  | 'accelerometer'
  | 'gyroscope'
  | 'magnetometer'
  | 'activity'
  | 'bodyComposition'
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
