# MANUS glove SDK, common data and optional native owner

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/MANUS.md) · [API reference and types](#api-reference-and-types)

**Inspect connected gloves and read hand movement.** Start the MANUS runtime and choose the glove through its SDK or the companion host.

**External resources** · [MANUS SDK](https://docs.manus-meta.com/3.2.0/Plugins/SDK/getting%20started/)

<details>
<summary>Supported formats and testing limits</summary>

Selected SDK3.2.1 supplied/native host and process/server

Typed callbacks, finite controls and synthetic SDK/worker proof. Vendor runtime, gloves, licensing and hardware pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read profile or device status once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

Use the MANUS runtime and a configured host. The companion package is health-codec-manus.

### Profile or device status · App-supplied data · `manusDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/MANUS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `host`, `expectedSdkVersion`. |
| `setup` | The value passed to the connection function when the driver starts. Include `gloves`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { manusDevice } from 'health-codec/local/manus';

export async function runSensor({ options, setup }) {
  const sensor = manusDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

To try devices, change `device.getProfile()` to `device.getDevices()` in the task. Look under `result.data.devices`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |
| Devices | `device.getDevices()` | — | `result.data.devices` | See format below |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `stream`, `sequence`, `receivedMonotonicNs`, `gloves` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('output', input)`, `device.command('stop', input)`, `device.command('outputStatus')` |
| `device.api` | `connection`, `readNative`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.stream, data?.sequence);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('activity')) {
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

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('activity', {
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `manusDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Data contracts,limits and remaining stages](../../../docs/haptics/MANUS.md). [Native setup and callback ownership](../../../docs/haptics/MANUS-NATIVE.md).

integration.json owns the routes and access classification. source.json pins public SDK3.2.1 header hashes. types.ts scopes all native names in ManusSdk;constants.ts retains numeric enums/capacities;schema.ts and reader.ts validate caller-owned named-field DTOs. native-types.ts describes native callback/connection/close envelopes. catalog.ts is a separate inert declaration reference. Core public leaves are health-codec/local/manus and health-codec/local/manus/catalog.

Stage2 adds the independent optional health-codec-manus C++17 source package with one SDK-control worker,explicit startup/connection policy,all11 callback families and bounded canonical wire output. Core does not depend on it. The application supplies its own SDK headers/library;no vendor SDK,implementation,binary or license key is shipped. The [common JavaScript data handle](../../../docs/haptics/MANUS-DEVICE.md) is implemented in stage3,including all11 native envelope readers and four selected glove activity projections. The [native finite controls and typed receipts](../../../docs/haptics/MANUS-HAPTICS.md) are implemented;the [JavaScript output/stop/status bridge](../../../docs/haptics/MANUS-COMMANDS.md) is implemented and the stock native gateway is implemented;final stage4 source/server/package review is complete. Real SDK/model acceptance remains pending.

The [stock native gateway](../../../docs/haptics/MANUS-GATEWAY.md) is implemented as stage3:select health-codec-node/manus explicitly and provide the separately built executable/authorized SDK. Final stage4 source review is complete.

<!-- generated driver guide -->

## MANUS glove SDK data contracts

Priority 10, MANUS source stages1–4/4 implemented. `health-codec/local/manus` provides inert SDK3.2.1 named-field DTO types, validated snapshots, numeric enums/capacities and pure five-finger power validation. All 103 structs, 410 fields, 41 enums/346 members, 54 numeric limits, 135 native function declarations and 11 callbacks are inventoried. `health-codec/local/manus/catalog` is a separate optional declaration reference. The separate source-only [native owner](../../../docs/haptics/MANUS-NATIVE.md) provides C++ acquisition and all 11 callback families without adding a core dependency. The [common selected JavaScript data bridge](../../../docs/haptics/MANUS-DEVICE.md) is implemented as part of stage 3. The [native finite haptic owner](../../../docs/haptics/MANUS-HAPTICS.md) is implemented; its [JavaScript command bridge](../../../docs/haptics/MANUS-COMMANDS.md) is implemented and the [stock native gateway](../../../docs/haptics/MANUS-GATEWAY.md) is implemented; this is not a proprietary hardware packet decoder.

## Use the data tools

~~~ts
import {
  decodeManusStruct,
  manusEnums,
  manusFingerPowers,
} from 'health-codec/local/manus';
import type { ManusSdk } from 'health-codec/local/manus';

// Supply a named-field copy produced by your authorized native host/recording.
const frame = decodeManusStruct('RawDeviceData', nativeDto);
const pose: ManusSdk.ManusTransform | undefined = frame.data.sensorData[0];
const clock = decodeManusStruct(
  'ManusTimestamp',
  '{"time":18446744073709551615}',
);
// clock.data.time is 18446744073709551615n,not a lossy number or a Date.
const left = manusEnums.Side.Side_Left;
const powers = manusFingerPowers([0, 0.2, 0.5, 0, 1]);
// Validation only;this does not send powers,create a cue or provide a native duration.
~~~

`decodeManusStruct(name,input,options?)` accepts a plain named-field object, JSON text or UTF-8 Uint8Array. It is a synchronous bounded parser suitable for an application worker; it opens no transport or worker itself. Native struct names select concrete TypeScript return hints in `ManusSdkTypes`. Namespace `ManusSdk` preserves native names such as `ManusSdk.ErgonomicsStream`, `ManusSdk.RawSkeletonInfo` and `ManusSdk.GloveLandscapeData` without global name collisions. Field hints explain native capacities, counted arrays, float preservation and uint64/timecode semantics. SDK-required fields stay required; the reader does not invent absent sensor values.

The single canonical `data` representation uses native field names, `bigint` for uint64, readonly ordinary arrays and decoded strings. The `raw` sidecar retains an owned copy of supplied fields, unused native array slots and unknown extensions; byte input also keeps owned bytes and exact decoded text. This is caller-provided DTO/JSON provenance, not an alleged original MANUS network packet. Neither raw metadata nor a numeric glove ID proves device ownership or patient consent.

| Area | Preserved contract |
| --- | --- |
| Landscape | Full gloves/dongles/users/skeletons/trackers, firmware/hardware versions, IMU calibration, license features and terms, status/network seat data, timecode and unknown fields |
| Ergonomics | All 40 SDK-indexed positions:20 left then20 right; glove-vs-user identity flag and native publish time; no angle normalization |
| Raw device | Up to 5 native sensor transforms plus device quaternion; native `sensorCount`, exact scale/position/rotation fields; no synthetic accelerometer/PPG stream |
| Skeletons | Raw glove identity vs retargeted skeleton identity, node IDs/parents, counts, transforms and native timestamps; coordinate interpretation remains explicit |
| Trackers | String IDs, user association, quality/point/type, pose and native update/publish times |
| Gestures | Chunk count vs total count, identity mode and unchanged probability values; no percent/fraction inference |
| Calibration/setup | Native step indices, title/description and signed duration, coordinate systems, skeleton/chains/colliders/mesh/profile and temporary-session DTOs |
| Diagnostics | SDK return codes, system messages, version/host data, unknown numeric enums and extensions |

Counted array input may contain exactly the active prefix or the full native capacity. `data` always contains only the validated active prefix; `raw.value` retains any inactive padding. The sibling count must be an in-range integer and input length must match either count or capacity. Unused padding is retained without treating it as sensor data. Fixed arrays such as40 ergonomics values and 6 IMU calibration records keep their complete SDK order. No hidden slice is applied to uncounted fields.

Standard typed numeric arrays are accepted as nested source fields and copied into an owned typed `raw` array; canonical `data` arrays remain ordinary readonly arrays. Raw typed buffers are mutable owned copies, so mutating one cannot change a validated known numeric data field. Custom typed-array properties/subclasses and shared mutable typed buffers are rejected. Byte input is copied using intrinsic typed-array access, without consulting caller iterators or shadowed getters. The library does not read concurrently mutating SharedArrayBuffer data as an atomic SDK snapshot.

Native floats retain IEEE754 NaN/infinities and signed zero from object input, without clamping, rounding to float32 or invented units. Haptic powers are a separate finite0..1 validation path. Strict JSON itself cannot encode NaN/infinity. Lossless JSON uint64 input uses integer numeric lexemes; decimal strings and unsafe exponent/fraction integer spellings are rejected. Use native bigint/object DTOs or the shared lossless RPC codec when moving SDK data between workers/backends. Large integer JSON lexemes remain bigint in raw; an SDK float field projects them to its JS IEEE754 number representation. Unknown enum int32 values remain representable; they do not grant a capability or output permission.

Native `ManusTimestamp.time` is an unsigned 64-bit compressed SDK clock. The library does not assume Unix units or manufacture an ISO date. Use the SDK timestamp conversion tools in a native host when needed. `ManusTimestampInfo.fraction` means frames for timecode and milliseconds otherwise; zero date components can be intentional timecode fields. Quaternions preserve named `w,x,y,z`. Skeleton transforms can be local or global depending on the coordinate initialization; the parser performs no axis/handedness/unit conversion.

## Bounds and failures

| Option | Default | Accepted maximum |
| --- | --- | --- |
| maxBytes | 4 MiB | 16 MiB |
| maxValues | 100000 | 1000000 |
| maxDepth | 32 | 64 |

All options are positive safe integers. Text/byte input length and logical retained payload have separate checks. Values and depth include unknown fields and inactive padding; the budget is not a measurement of total JS heap or prior caller allocation. Plain objects/arrays must have enumerable own data properties:accessors, symbols, hidden fields, sparse arrays, cycles, unsupported prototypes and scalar coercion reject. Repeated noncyclic source references are independently copied under the same budget. UTF-8 fields enforce SDK byte capacities including space for NUL; embedded NUL and malformed Unicode reject. Integers enforce the native bit width; arrays enforce the recorded native capacities.

`ManusDataError.code` is `input`, `format` or `capacity`. Errors contain no source payload, host/user name or native log message. The read either returns a complete record or throws; no partial valid sensor object is returned. Callers processing a sequence own their stop/retry/logging policy.

## Native startup and output

[MANUS Getting Started](https://docs.manus-meta.com/3.2.0/Plugins/SDK/getting%20started/) distinguishes Remote and Integrated SDK modes. Remote mode uses MANUS Core; Integrated mode talks to hardware and makes calibration, pairing and tracker management the application's responsibility. Windows and Linux support and feature access depend on the supplied SDK/runtime/license. A browser cannot load this native C++ SDK directly. No Bluetooth/serial protocol is inferred from a model name or from a host-discovery port.

The [optional native owner](../../../docs/haptics/MANUS-NATIVE.md) initializes one explicitly selected SDK mode, registers only needed data callbacks before connection, and configures an explicit coordinate system. `CoreSdk_LookForHosts` is blocking and belongs off the UI/HTTP thread. Discovery is an intentional setup step, not permission to connect to the first network host. A host must pin its selected endpoint and exact glove/family/side identity. Separate SDK session/glove IDs, user IDs and patient attribution must remain distinct.

The SDK callback pointers are temporary. The owner copies required records and callback-local indexed getter results before returning; application callbacks run outside native callback threads. Gesture data can require multiple64-item chunks. Schema/runtime/family/version changes must be observable. The common handle uses start/setup, getters/stream/commands/disconnect and canonical `.api`, with typed native access alongside generic data projections.

The [official haptics example](https://docs.manus-meta.com/3.2.0/Plugins/SDK/C%2B%2B/SDK%20Client/#haptics) specifies five vibration powers in thumb/index/middle/ring/pinky order. Powers remain in effect until replaced; stopping requires zeros. The native worker must therefore own finite holds, paired zero writes, cancellation, identity checks and uncertain-cleanup quarantine independently of parent callbacks. A source/API return code cannot be promoted into physical confirmation. Pairing, calibration, firmware/license writes, user assignment and global shutdown also require deliberate host permissions; they will not become automatic setup side effects.

The [MANUS OpenXR finger extension](https://docs.manus-meta.com/3.2.0/Plugins/OpenXR/Haptics/) has a different signature, session/hand scope and nanosecond duration. It is a separate planned host route; its duration must not be silently attached to the SDK's persistent glove vibration call. Header family IDs include Prime1/2/X/3, Metaglove, Pro/Precision/Haptics, Air/AirHaptic, Virtual andTopModule variants. These identifiers are data vocabulary; current marketed model support and live capability checks require their own acceptance evidence.

## Source and completion tracking

Primary source:the vendor's [3.2.1 Windows SDK archive](https://static.manus-meta.com/resources/manus_core_3/sdk/MANUS_Core_3.2.1_SDK_Windows.zip), linked from [official downloads](https://docs.manus-meta.com/latest/Resources/). `source.json` records exact byte hashes for all three public headers and the root license. The public examples/API documentation used here is version 3.2.0; the pinned3.2.1 headers own differences such as additional family/license/network-seat fields. A development reference reader extracts functional declarations only. Vendor headers, comments, examples, implementation, license text, binaries and credentials are not shipped in this package. No SDK or native backend is installed or initialized by an import/check.

1. ✅ SDK source/model/data contracts and pure bounded snapshots.
2. ✅ Optional native acquisition owner, explicit SDK startup, callback copies, bounded queues and observable cleanup.
3. ✅ Implemented: selected common data handles, getters/streams/native `.api`;✅ native finite haptics/receipts;✅ JavaScript output commands;✅ stock native gateway.
4. ✅ Final source/ownership/server/browser/offline package review.

Source stages1–4 are implemented. Wearable selected vendor completions are 4/9; physical SDK/runtime/model/firmware/OS/license acceptance is deferred to priority 1, last. Current checks are software/reference proofs only.

Development commands:build; `check-manus.mjs --tests` / `--bundles`; `check-manus-reference.mjs` with `HEALTH_CODEC_MANUS_INCLUDE_DIR` pointing to existing pinned headers; `check-manus-installed.mjs` with the explicit host TypeScript compiler path; `check-manus-browser.mjs` with an existing host Playwright path. Reference checking compares every schema/catalog declaration with the pinned source and compiles assertions against the actual headers; it links no vendor library and calls no SDK function. Offline package checking installs only health-codec, validates concrete native data hints, and runs the same snapshots in a real module worker. No check downloads a vendor runtime or a browser.

Native stage 2 checks: `check-manus-native.mjs` with existing pinned headers; `check-manus-source-package.mjs` checks the independent23-file source archive and absence of dependencies/install hooks/vendor SDK. These use a simulated SDK and do not prove real runtime or hardware behavior.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · App-supplied data · Core · manusDevice

`health-codec/local/manus` · [Type declarations](../../../dist/local/manus.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `manusDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `ManusSelection`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('activity', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('activity')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('output', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stop', input)` | Check `status` before using the command’s `data`. |
| `await device.command('outputStatus')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `readNative`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof manusDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof manusDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof manusDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'profile'
  | 'devices'
  | 'activity'
>['data'];

type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
