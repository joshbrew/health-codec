# RealSense direct SDK sensor callbacks

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/REALSENSE.md) · [API reference and types](#api-reference-and-types)

**Record depth, video and movement or replay a session.** Run the supported RealSense SDK on the camera host and choose a camera or file.

**External resources** · [RealSense SDK releases](https://github.com/realsenseai/librealsense/wiki/Release-Notes)

<details>
<summary>Supported formats and testing limits</summary>

Selected SDK2.59.1 live callbacks, recording and paused playback

Synthetic SDK, recording receipts, full-HD worker and offline package proof. Vendor runtime/model and physical acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Events](#setup) | App-supplied data · Core | Read, subscribe, save messages |
| [Events](#option-1) | Host session · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read events once](#connect-and-read-once). Check the console for the result.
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

### Events · App-supplied data · `realSenseSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/REALSENSE.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`, `serial`, `streams`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { realSenseSourceDevice } from 'health-codec/local/realsense';

export async function runSensor({ options }) {
  const sensor = realSenseSourceDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `records`. The connection closes after the read.

To try imaging, change `device.getEvents()` to `device.getImaging()` in the task. Look under `result.data.imaging`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `records` |
| Video | `device.getVideo()` | `'video'` | `result.data.video` | `records` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `records` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `records` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `records` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `acquisition`, `serial`, `sdkVersion`, `hostByteOrder`, `deviceInfo` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.records);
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `realSenseSourceDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Events · Host session · Node · realSenseDevice</summary>

### Events · Host session · `realSenseDevice`

#### Setup

**Node host** · `health-codec-node` requires Python with pyrealsense2.

[Find the connection settings and examples](../../../docs/motion/REALSENSE.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `serial`, `streams`, `source`, `pythonExecutable`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { realSenseDevice } from 'health-codec-node/realsense';

export async function runSensor({ options }) {
  const sensor = realSenseDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `records`. The connection closes after the read.

To try imaging, change `device.getEvents()` to `device.getImaging()` in the task. Look under `result.data.imaging`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `records` |
| Video | `device.getVideo()` | `'video'` | `result.data.video` | `records` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `records` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `records` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `records` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `acquisition`, `serial`, `sdkVersion`, `hostByteOrder`, `deviceInfo` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `listOptions`, `getOption`, `setOption`, `playbackStatus`, `playbackPause`, `playbackResume`, `recordingPause`, `recordingResume`, `stats`, `close`, `metadata`, `read` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.records);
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `realSenseDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID:`realsense`. [Guide](../../../docs/motion/REALSENSE.md). [Route inventory](integration.json).

[Types](types.ts),[strict codec](codec.ts) and [common handles](device.ts) remain
browser-safe. The optional [Node client](../../../../health-codec-node/src/integrations/realsense/client.mjs),
[SDK helper](../../../../health-codec-node/src/integrations/realsense/bridge.py) and
[bounded CPython buffer copy](../../../../health-codec-node/src/integrations/realsense/buffers.py)
use the shared canonical wire/process transport. Exact serial/profile selection,
independent image/IMU callbacks,full padded bytes/calibration/clocks,notifications,
aggregate queue bounds and owned cleanup are implemented. No SDK/runtime/NumPy is
bundled or auto-installed. Selected baseline3/3 complete:optional owned recording with post-exit publication receipts,
paused file playback/initial seek/native status and explicit scalar option grants.
[Control client](../../../../health-codec-node/src/integrations/realsense/control-client.mjs),
[SDK controls](../../../../health-codec-node/src/integrations/realsense/controls.py) and
[file publication](../../../../health-codec-node/src/integrations/realsense/files.mjs)
stay in the same vendor folder. Final source/model/runtime/resource audit,full-HD buffer/HTTP proof and real offline
core+Node install proof complete. Required acquisition provenance distinguishes
live/recording/playback/injected data. See the guide for exact model/ABI/format
boundaries;physical acceptance remains priority1,last.

<!-- generated driver guide -->

## RealSense direct sensor API

![RealSense local SDK](../../../assets/integrations/realsense.svg)

Priority 5 RealSense **selected baseline 3/3** implements a pure typed snapshot/common adapter and
an optional isolated direct-sensor SDK backend, owned recording/playback and scalar
option controls. No RealSense SDK, driver, NumPy, GUI,
GPU runtime or vendor source is bundled or installed. The exact selected backend
is `pyrealsense2==2.59.1.11053`; the vendor labels SDK2.59.1 a beta in its
[release notes](https://github.com/realsenseai/librealsense/wiki/Release-Notes).
This version pin is an audited implementation baseline, not a device certification.

```js
import { createHealthApi } from 'health-codec/api';
import { realSenseDevice } from 'health-codec-node/realsense';

const camera = createHealthApi({
  camera: realSenseDevice({
    pythonExecutable: '/absolute/path/to/python',
    serial: 'YOUR_SELECTED_SERIAL',
    source: {
      targetUserId: 'owner',
      connectionId: 'session',
      deviceId: 'camera',
      transport: 'native',
    },
    streams: [
      {
        sensorIndex: 0,
        stream: 'depth',
        index: 0,
        format: 'z16',
        width: 640,
        height: 480,
        fps: 30,
      },
    ],
  }),
}).device('camera');
await camera.start({});

try {
  const depth = await camera.getImaging();
} finally {
  await camera.disconnect();
}
```

The profile in this example is an explicit requested fingerprint, not an assertion
that every camera supports it. Inspect the actual device first. `getImaging` exposes
selected depth; `getVideo` selected color/IR; `getAccelerometer`/`getGyroscope` selected
IMU streams; `getEvents` SDK notifications; `getProfile` initial admitted calibration
and selected stream metadata. Literal selections give only those getter hints.
Native acquisition, option, recording/playback, `metadata`, `stats`, `lastFailure` and `close` remain at
`camera.api.connection()`. Pure host-injected handles use `realSenseSourceDevice`
from `health-codec/local/realsense`; that entry is safe in browsers without a backend.

## Explicit selection and inspection

```js
import {
  findRealSenseDevices,
  inspectRealSense,
} from 'health-codec-node/realsense';

const runtime = { pythonExecutable: '/absolute/path/to/python' };
const found = await findRealSenseDevices(runtime); // SDK-reported info,not owner assignment
const page = await inspectRealSense({
  ...runtime,
  serial: 'YOUR_SELECTED_SERIAL',
  sensorIndex: 0,
  offset: 0,
  limit: 128,
});
// Iterate offset while needed;choose supported profile.selection for acquisition.
```

Inspection is finite and returns only after the owned helper closes/exits. It opens
no sensors and changes no options. Device order/duplicates stay native. A sensor
profile page contains original UID, stream/format enum ID+name, index, fps and a typed
`selection` for implemented formats; unsupported offerings have `selection:null`.
No profile is silently removed from a page. `total`, `offset`, `sensorCount` and
`sensorIndex` allow explicit pagination. Pages default 128/hard 256; SDK profile lists
hard 8192; devices64; sensors16. Discovery returns supported camera_info name/string
pairs, which may include device/port identifiers; the host decides who can see them.

Live setup requires exactly one matching SDK serial, then exactly one profile per
`{sensorIndex,stream,index,format,width,height,fps}` fingerprint (motion omits size).
Sensor index is local to that device's `query_sensors()` list; UID is an SDK-context
identifier, not a stable cross-session registration key. No wildcard, default profile,
resolution fallback, software syncer, alignment, color conversion or automatic reconnect.
Up to 8 unique selected logical streams can span multiple sensors on one device.

The first selected format set is:

| Stream | Implemented format/data |
| --- | --- |
| Depth | Z16 bytes, geometry/stride, bits per pixel, per-frame metres-per-value |
| Color/infrared | Y8, Y16, RGB8, BGR8, RGBA8, BGRA8 and advertised supported Z16 layout; original bytes |
| Accel/gyro | MOTION_XYZ32F12-byte SDK payload plus XYZ numbers; SDK m/s² and rad/s |
| Notifications | Category/severity enum, description, serialized data, arrival timestamp |

These are D400/D500-style SDK contracts, not blanket claims for every product or
transport. Actual model/firmware/profiles, USB/Ethernet/DDS dependencies, platform and
driver permissions remain host-specific. Pose/T-series earlier SDKs, packed/compressed
and framed payloads, combined motion, perception/GPU extensions, point clouds and
calibration writes are outside this first selected route. Such native offerings
remain visible in inspection when returned by the installed SDK.

## Expected raw output

One `read()` returns null when idle or `{source,records}`. Each record has a strictly
increasing host `sequence`, which is callback acquisition order, not sorted sensor
time. Narrow `kind` for exact video/motion/notification hints. A frame includes:

- `profileIndex` into admitted profiles, unaltered number/bigint `frameNumber`;
- SDK millisecond `timestamp` and numeric/string `timestampDomain`;
- opt-in metadata `{id,name,supported,value}`; unsupported is explicitly false/null;
- complete owned `Uint8Array` bytes;
- video stream/format, width, height, stride, bitsPerPixel and depthUnits or null;
- motion stream/format, XYZ and its SDK unit.

Metadata values retain signed/unsigned 64 integers with bigint when necessary.
Metadata units vary by SDK field and are not all milliseconds. Hardware/system/
global timestamp domains are preserved independently; no UTC epoch, cross-camera
synchronization, alignment, interpolation or drift estimate is invented. Notifications
retain arrival timestamps without asserting a frame clock domain. Native nonfinite
numbers, signed zero, unknown/missing calibration and enum labels remain unchanged.
No frame-counter gap is converted to an estimated lost sample count or validity score.

The profile captures SDK camera_info strings, host byte order, all selected profile
UIDs/enums, video intrinsics (including five distortion coefficients), motion3x4
scale/bias matrix and noise/bias variances. Every selected pair has an extrinsic
entry:SDK column-major3x3 rotation and metre translation, or null if unavailable.
Unavailable intrinsic calibration is null, never a fabricated identity/default.
The descriptor is the initial admitted snapshot, not a live mutable calibration query.
Its required `acquisition` discriminant is `live`, `recording`, `playback` or
`injected`. The Node adapter checks it against the pinned setup; injected producers
must declare it explicitly. There is no implicit live default. Serial and original
frame timestamps remain untouched; use a separate source connection identity for replay.

Raw means **SDK getter snapshots and complete SDK buffers**, not unprocessed USB
packets or ADC counts. SDK factory calibration, unit conversion and existing device
defaults may already affect SDK outputs. The default adapter changes no scalar
options. Explicit allowlisted `setOption` writes follow native device semantics;
no filters, calibration/reset/firmware writes or implicit option restoration are applied.

## Buffer and threading behavior

The backend uses direct `sensor.open(profiles)`/`sensor.start(callback)` instead of
pipeline `poll_for_frames()`, whose
[documented latest-frame behavior](https://realsenseai.github.io/librealsense/python_docs/_generated/pyrealsense2.pipeline.html)
drops frames between polls. Main-thread setup/stop/close is separate from SDK frame
and notification callbacks. Callbacks serially snapshot into one bounded O(1) deque;
they never write the pipe or call JS. No hidden SDK frame_queue/syncer or overwrite
policy is added. The SDK can still drop frames before callback delivery; physical
sustained-rate and loss acceptance is priority 1, last.

RealSense's buffer exporter describes logical pixels with native row strides.
`memoryview.tobytes()` alone would discard padding. The independent buffer helper
uses CPython's public Py_buffer protocol, validates dimensions/strides/extent, holds
the SDK export alive, and bulk-copies the SDK's checked `get_data_size()` bytes once.
This relies specifically on the audited SDK exporter using that same frame data
pointer and allocation size. It is not a generic arbitrary-pointer reader. Only
the selected fixed uncompressed layouts are admitted; framed/compressed payloads
are not guessed. No NumPy dependency or per-pixel Python loop is needed.

The supported helper runtime is standard-GIL CPython3.11–3.14, with the matching host-installed
SDK/driver/wheel. Padded16-bit rows are tested using real CPython strided exports
over original test allocations; no vendor SDK is executed. Other runtimes are not
assumed ABI-compatible.

The common layer validates headers and **borrows immutable owned byte buffers**,
avoiding another large image copy. Injected producers must supply fresh buffers,
never recycle/mutate them after return, and consumers must treat them as immutable.
Views are charged for their full backing allocation; SharedArrayBuffer and Buffer
pool subclasses are rejected. Node's private wire decoder supplies detached owned
Uint8Arrays. The existing canonical health-wire v1 carries bytes using base64;
its encoding/decoding still allocates and is not a zero-copy GPU transport. Actual
large-image throughput and final performance/package audit remain step 3.

## Bounds and ownership

| Option | Default / hard limit |
| --- | --- |
| `metadata` | [] /64 SDK ids; no per-frame query cost for unrequested metadata |
| `maxBufferedRecords` | 128 /8192 aggregate callback records |
| `maxBufferedBytes` | 16 MiB /128 MiB estimated aggregate retained bytes |
| `maxFrameBytes` | 8 MiB /32 MiB raw frame; large profiles need explicit budgets |
| `batchRecords` | 16 /32 per demanded pull |
| `batchBytes` | 4 MiB /32 MiB target; one larger admitted frame may be returned alone |
| `leaseMs` | 30s /1–60s without a new request; no background keepalive |
| `timeoutMs` | 10s /1–120s startup/request deadline |
| `closeTimeoutMs` | 2s /1 ms–30s cleanup grace, then owned helper termination |

Private wire messages are capped at 64 MiB/4096 object nodes/depth 32. Source callback
limits are admission estimates, not total SDK/process heap or an OS memory quota.
Overflow, malformed frames, wrong selection and device removal fail closed; buffered
records are not delivered as a successful partial read after a fatal fault. The
last bounded native notification can accompany `lastFailure.nativeNotification`.

Only the selected serial and explicit sensor profiles are opened. The JS serial
lease remains until actual helper process exit; SDK exclusive sensor.open governs
other processes. Partial start attempts are tracked before invoking the SDK so
cleanup attempts stop and close even partially initialized sensors. Cleanup never
holds the queue lock while stopping the SDK. Callback references are replaced,
then owned sensors closed. `close()` is idempotent and reports `sensorsStopped`,
`sensorsClosed`, `callbacksReleased`, `forced`, `processExited` and observed failure.
A failed cleanup stays explicit. Forced termination cannot prove external hardware
state was restored; no reset/takeover/retry is invented.

The four host source identities are checked before common readiness and on every
batch; no patient is inferred from a serial or camera image. Source/serial/runtime/
stream selections are pinned at registration. Common setup accepts only `{}` or
undefined. Native SDK logging is redirected away from the private data pipe before
import, including Windows STD_OUTPUT_HANDLE.

## Common server

Return `{camera:{device:realSenseDevice(hostOptions),setup:{}}}` from an existing
trusted `createDevices()` module. The same `startHealthDemoWorker` and browser
`connectHealthServer` helpers provide authenticated HTTP or optional sockets. No
second server, wire format or SDK download is needed. Remote setup cannot replace
host selections or load code; worker cleanup uses the existing native session registry.

Generic getters share one destructive cursor. Profiles do not consume frames;
other getters select matching records and preserve the complete delivered batch in
`raw`. No replay cache or prefetch exists. To retain every delivered mixed record,
consume each raw batch or use one native reader without simultaneous common reads.
Nonmatching-only batches have the existing bounded skip policy; common idle pulls
back off10–250 ms. Pause duration must fit the explicit callback budgets. The demo server/browser client
uses an8 MiB encoded reply budget; native 32 MiB frame allowance does not expand this
HTTP budget. Choose image sizes/batches that fit, or use an explicitly hosted native
pipeline. Oversize replies fail rather than truncating images.

## Scalar sensor options

Native tools stay on `camera.api.connection()` after `camera.start({})`:

```js
const native = camera.api.connection();
const page = await native.listOptions({
  sensorIndex: 0,
  offset: 0,
  limit: 32,
});
const state = await native.getOption({
  sensorIndex: 0,
  optionId: YOUR_NATIVE_OPTION_ID,
});
// To permit writes,pin writableOptions:[{sensorIndex:0,optionId:YOUR_NATIVE_OPTION_ID}]
// in realSenseDevice(hostOptions) BEFORE starting. Default[] permits no writes.
const applied = await native.setOption({
  sensorIndex: 0,
  optionId: YOUR_NATIVE_OPTION_ID,
  value: 20,
});
```

`listOptions` returns `{sensorIndex,offset,total,options:[{id,name}]}` in original
SDK order (page1–128, total at most 1024), with no guessed option-name aliases. Reads
and writes address only sensors selected and opened by this session. `getOption`
and `setOption` return `{sensorIndex, option:{id, name}, readOnly, value, description,
valueDescription, range:{min, max, step, default}}`. Original native floats, including
NaN/negative zero, stay untouched; nullable value descriptions remain null. No
inferred units, percentages or normalization. Option IDs are the pinned SDK's
`option` enum, not a stable cross-vendor ID list.

A write requires an exact host-pinned sensor/option grant, finite input, and a
writable option with finite native range bounds containing that value. The SDK
checks its own step/grid, model/mode and option dependencies. Readback is the actual
applied value, which may differ from the request. One write is attempted; no retry,
transaction, rollback or close-time restore. A native error fails/closes the
session because a partially applied setting is uncertain. Invalid/unsupported or
ungranted requests that are rejected before a write leave acquisition usable.
Settings may affect exposure/emission/SDK queues and persist according to device
semantics; the host must choose appropriate grants. Initial profile calibration
remains an initial snapshot, not a refresh after writes.

This route handles the SDK's scalar float option interface. New structured/string
`option_value`, composite options, ROI, advanced-mode JSON, calibration/reset/firmware
and raw USB commands are not exposed through an arbitrary dispatcher. Native IDs
can remain visible in the page even when their data contract is outside this route.

## Owned recording and file receipts

```js
const options = {
  ...hostOptions,
  recording: {
    directory: '/absolute/existing/host-recordings',
    fileName: 'session.bag',
    container: 'ros1-bag',
    compression: false,
    maxBytes: 1024 * 1024 * 1024,
  },
};
const c = createRealSense(options);

try {
  await c.ready; // recorder wraps only this selected device BEFORE sensor open
  const first = await c.read();
  await c.recordingPause(); // file pause only;live callbacks continue
  await c.recordingResume();
} finally {
  const closed = await c.close(); // publication/hash waits for helper exit
  // closed.recording.status === 'published' or 'unpublished'
}
```

Import `createRealSense` from `health-codec-node/realsense`; the same options work
with `realSenseDevice` and the common getters. Recording starts with the selected
owned streams; no other application's sensor session is stopped. Pause/resume
return `{paused:boolean}`, acknowledging the native method, not a saved-frame count.

The pinned Python recorder has no public close/flush method. Cleanup stops and
closes the owned sensors, releases recorder/sensor references, and exits the helper.
Only an acknowledged clean close, zero-code unsignaled process exit and no known
operation failure admit file publication. Always await native `close()` or common
`disconnect()`, including after failed readiness. Registry/process shutdown alone
does not publish files. A clean stop requested by disconnect/abort after readiness
may finalize the recorded interval; it does not imply the planned session finished.

The SDK writes into a unique private staging directory under the pinned existing
output directory. The public basename is never overwritten. After exit, the host
requires a single regular recording file with no sidecars, checks size and requested
container signature, hashes in 64 KiB chunks,
and publishes with an atomic no-replace hard link. Unsupported filesystem/link
behavior fails explicitly. Output is one of:

- `{status:'published',path,container,bytes,sha256,stagingRemoved}`. If staging cleanup
  fails, the successful file remains published and `stagingRemoved:false` reports it.
- `{status:'unpublished',stagingPath,stagingDirectory,reason}` with `unclean-close`, `capacity`,
 `format`, `ownership` or `backend`. Existing targets remain intact; any staged data
  stays for host recovery. The path may not yet exist if startup failed early.
  This also makes close `forced:true`; inspect the recording reason for file failure.

Compression is explicitly false by default. `maxBytes` is post-exit admission:
64 GiB default, 1TiB hard ceiling. It is **not a live disk quota**, SDK writer-memory
bound or throughput guarantee. Host filesystem permissions/quota govern recording
storage. Hashing is incremental asynchronous I/O after SDK exit, so large file
finalization can outlast the SDK request/close deadline.

The v2.59.1 factory chooses its writer at SDK **build time**:with `BUILD_ROSBAG2`
it selects ROS2 regardless of filename; without it, `.db3` recording is rejected and
ROS1 is used otherwise. Therefore the host chooses `container:'ros1-bag'`/`.bag`
or `container:'ros2-db3'`/`.db3` to match the installed build. `#ROSBAG V2.0` versus
`SQLite format 3` is checked after exit; the API never relabels unexpected bytes.
Uncheckpointed SQLite WAL/journal files or other sidecars leave the entire private
staging directory unpublished, so no required sidecar data is silently discarded.
The receipt proves structural admission/hash/no-replace publication, not recording
content completeness, clinical validity or zero SDK-internal loss. ROS2 wheel/build
and physical writer behavior still require acceptance; no SDK was run here.

## Playback with the same device workflow

```js
const replay = createRealSense({
  ...hostOptions,
  source: { ...hostOptions.source, connectionId: 'recorded-session' },
  playback: {
    path: '/absolute/host-recordings/session.bag',
    realTime: false,
    startUs: 0,
  },
});

try {
  await replay.ready; // initially PAUSED,even before selected sensors open
  const initial = await replay.playbackStatus();
  await replay.playbackResume();
  const data = await replay.read(); // same typed depth/video/IMU/native timestamps
  await replay.playbackPause();
} finally {
  await replay.close();
}
```

`inspectRealSense({...runtime,serial,playback:{path},sensorIndex,offset,limit})`
loads the selected file paused, inspects its native profile page, unloads it, and
returns after helper exit. The recorded serial must match the explicit serial pin;
there is no live-camera fallback. Playback uses a file-path lease, so it is separate
from a live device with the same serial. Keep the host recording immutable for the
session; SDK file parsing remains a trusted local backend operation. Host source
identity must distinguish replay from live acquisition; original device/serial and
frame clock values are deliberately preserved, not rewritten as current time.

Playback is mutually exclusive with recording and all option-write grants.
`playbackStatus`, `playbackPause`, `playbackResume` return
`{status:{id,name},positionNs,durationUs,realTime}`. Position is native unsigned 64
nanoseconds (`number|bigint`). The Python chrono binding exposes duration/seek
through `timedelta`, so duration and initial `startUs` use integer microseconds;
sub-microsecond precision is unavailable. Initial seek occurs before opening
sensors. Reopen with another `startUs` and a distinct session identity to restart
at a new point; no midstream seek mixes already admitted old/new frames or resets
host sequence numbers. Pause retains already queued data. No repeat/automatic
reconnect is enabled. Native `stopped` is reported without inventing an EOF/error
classification; empty reads remain null, so hosts should inspect status and decide
when to close.

Non-real-time (`false`, default) makes the SDK wait for each callback to finish;
it does not wait for each JavaScript consumer pull. The same aggregate queue
still fails closed on overflow; size budgets and consume promptly. Real-time mode
may drop SDK frames. No callback sleeps, per-image Python pixel loops, second wire
format or NumPy dependency is introduced. Current model/build/EOF/recovery and
sustained playback acceptance remain priority 1, last.

## Pinned runtime and model audit

The [machine-readable audit](../../../evidence/audits/realsense-audit.json) distinguishes SDK capability,
public distribution availability and exercised implementation. The exact PyPI
release lists13 wheel files. Within this adapter's standard-GIL CPython3.11–3.14
policy, Windows x64 and Linux glibc x64 wheels cover3.11–3.14; Linux AArch64 has a3.12
wheel. This release lists no macOS wheel. Package `Requires-Python` metadata is not
a claim that a wheel exists for every Python/platform/architecture combination.

A supported standard-GIL CPython runtime is checked **before SDK import/context
creation**, including finite discovery. Free-threaded builds and PyPy are outside
this ABI policy. The host must install the exact versioned distribution for its
ABI; bare copied SDK binaries without distribution metadata are not admitted.
Windows x64 CPython3.11 was exercised with original simulated SDK classes, not a
vendor binary. Other ABI/platform/native driver acceptance remains priority 1.

| Family/route | Implemented admission | Explicit boundary |
| --- | --- | --- |
| D400 USB, including D405/D435i/D435if/D455 examples | Actual offered Z16, fixed color/IR, separate XYZ32F IMU profiles | Exact offered sensor/profile selection; not every model has every stream |
| D457 GMSL/FAKRA | Same implemented SDK profile contracts | Host provides the matching driver/SDK transport; no independent GMSL decoder |
| D500/D555 PoE/DDS | Actual profiles exposed by host SDK/build/config | `transport:'native'` does not imply USB or browser-native networking |
| D401 packed RAW10, GPU/perception, pose/combined motion | Native inspection descriptors remain visible | Unsupported grammar gets `selection:null`; no silent conversion |
| L500/T265 and SDK1-era F200/R200/LR200/ZR300 | No selected historical backend claim | Requires a separately implemented matching SDK/model route |
| Browser/mobile | Pure typed/common layer and authenticated gateway | No direct browser USB camera SDK or automatic mobile backend installation |

The SDK context inherits its own host configuration by default, including
build-enabled network discovery; SDK network/statistics policies remain
vendor/host-owned. This package does not add a telemetry uploader or modify those
global policies. SDK RUM hooks and driver/discovery behavior are documented in the
pinned context source. Do not infer a network-free SDK session merely from this
package's inert imports.

## Resource and installed-package proof

The original full-HD fixture uses one callback producer thread and a reused
1920x1080 Z16 buffer with 64 padding bytes per row:4,216,320 bytes/frame. Tests prove
that callback buffer reuse cannot mutate admitted bytes, complete padding survives
native/common/authenticated HTTP paths, and common/raw projections share their
byte array within each batch. Per-frame and aggregate overflow fail closed; close
clears retained transport receive allocations. Native queues/SDK heap remain
separate from sampled parent memory.

A maximum notification with non-BMP Unicode is charged by UTF16 bytes, including
surrogate pairs. The first-record allowance covers its full148,480 estimated
bytes even with a small frame/batch budget. No notification text is shortened.
Close receipts include actual `exitCode` and `signal`; nonzero/signaled exit is
forced for acquisition and finite inspection even after a close acknowledgment.

[Benchmark output](../../../evidence/reports/realsense-benchmark.json) records12 timed synthetic frames per
mode after warmup. The observed native path improved from 13.50 to 92.69 MiB/s and
common from 12.37 to 92.72 MiB/s after replacing the canonical wire decoder's per-byte
string iterator/callback with an indexed byte projection. This removes transient
per-character work while retaining the exact existing format and browser-safe
code. Common handling makes no additional image-byte copy. Timing varies; the
benchmark includes production Python buffer copy, IPC, wire decoding and validation,
not a real camera, USB/DDS, SDK decode, HTTP, recording or sustained-rate proof. RSS
samples exclude the helper/SDK and are not a heap bound. Reproduce from the Node
package with `node scripts/benchmark-realsense.mjs <optional-output.json>`.

`node scripts/check-realsense-package.mjs` in the Node package creates real core
and Node tarballs, installs them offline with scripts/optional dependencies disabled
and no workspace links, then exercises discovery/profile inspection, scalar control,
common acquisition/padded bytes, owned recording publication and paused playback.
Only the two health-codec packages are installed; the SDK is an original test
double copied outside the installed packages. No vendor binary/source is bundled,
imported or executed by this proof.

## Evidence and next work

[Official Python SDK](https://github.com/realsenseai/librealsense/tree/v2.59.1/wrappers/python),
[sensor API](https://realsenseai.github.io/librealsense/python_docs/_generated/pyrealsense2.sensor.html),
[frame API](https://realsenseai.github.io/librealsense/python_docs/_generated/pyrealsense2.frame.html),
[CPython buffer protocol](https://docs.python.org/3/c-api/buffer.html) and
[vendor IMU units](https://support.realsenseai.com/hc/en-us/community/posts/9489403831059-d435i-gyro-data-unit).
Reproduce the static audit with `python scripts/audit-realsense-sdk.py <SDK source root> <facts.json>`; it reads source only. Fourteen pinned SDK source hashes and factual API names live in the independent
[surface fixture](../../../tests/fixtures/realsense-sdk-surface.json). The SDK's
`get_serialized_data()` notification method is bound to severity in the inspected
version; the adapter uses the correctly bound `serialized_data` property.

The selected baseline is complete3/3. The
[record/playback bindings](https://github.com/realsenseai/librealsense/blob/v2.59.1/wrappers/python/pyrs_record_playback.cpp),
[options bindings](https://github.com/realsenseai/librealsense/blob/v2.59.1/wrappers/python/pyrs_options.cpp),
[build-specific file factory](https://github.com/realsenseai/librealsense/blob/v2.59.1/src/media/ros_factory.cpp),
[SDK model/runtime guidance](https://github.com/realsenseai/librealsense/tree/v2.59.1) and
[exact distribution inventory](https://pypi.org/project/pyrealsense2/2.59.1.11053/)
inform the explicit audit scope.32focused RealSense/process/package checks cover
6core, 20original simulated-SDK process, 2authenticated worker HTTP, 3shared process
and 1offline installed-package proof.10canonical wire regressions additionally
cover all typed formats, exceptional floats, int64, reference ownership, invalid inputs
and the new multi-megabyte byte projection. Full core build/consumer types and
strict Node hints pass. Vendor SDK not installed/executed/bundled.

Priority 5 next:MediaPipe and WebGazer; Orbbec selected baseline 4/4 is complete. Actual cameras, driver/platform/
firmware, clock/loss/recovery and sustained throughput acceptance remain priority 1, last.

The canonical recording-file publication helper is shared with Orbbec; each vendor
keeps its own setup/container policy. Unpublished receipts retain the owned
`stagingDirectory`, including any SDK-renamed error file, for explicit recovery.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · App-supplied data · Core · realSenseSourceDevice

`health-codec/local/realsense` · [Type declarations](../../../dist/local/realsense.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `realSenseSourceDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getVideo()` | `result.data.video` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof realSenseSourceDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof realSenseSourceDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'imaging'
  | 'video'
  | 'accelerometer'
  | 'gyroscope'
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Events · Host session · Node · realSenseDevice</summary>

`health-codec-node/realsense` · [Type declarations](../../../../health-codec-node/src/realsense.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `realSenseDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getVideo()` | `result.data.video` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `listOptions`, `getOption`, `setOption`, `playbackStatus`, `playbackPause`, `playbackResume`, `recordingPause`, `recordingResume`, `stats`, `close`, `metadata`, `read` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof realSenseDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof realSenseDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'imaging'
  | 'video'
  | 'accelerometer'
  | 'gyroscope'
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
