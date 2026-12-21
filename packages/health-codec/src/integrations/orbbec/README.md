# Orbbec SDK depth and IMU sensors

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/ORBBEC.md) · [API reference and types](#api-reference-and-types)

**Capture depth, video and available motion readings.** Choose a supported Orbbec SDK and camera, or open a recording for playback.

**External resources** · [Orbbec SDK](https://github.com/orbbec/OrbbecSDK_v2#readme)

<details>
<summary>Supported formats and testing limits</summary>

Selected SDK v1/v2 supplied/native host, recording and playback

Synthetic SDK, full-HD worker and offline package proofs. Vendor runtime/model/ABI and physical acceptance pending.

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

### Events · App-supplied data · `orbbecSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/ORBBEC.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`, `serial`, `streams`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { orbbecSourceDevice } from 'health-codec/local/orbbec';

export async function runSensor({ options }) {
  const sensor = orbbecSourceDevice(options);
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
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `sdk`, `wrapperVersion`, `sdkVersion`, `acquisition`, `hostByteOrder` |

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

[API reference and types for `orbbecSourceDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Events · Host session · Node · orbbecDevice</summary>

### Events · Host session · `orbbecDevice`

#### Setup

**Node host** · `health-codec-node` requires Python with the matching Orbbec SDK.

[Find the connection settings and examples](../../../docs/motion/ORBBEC.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `pythonExecutable`, `sdk`, `source`, `serial`, `streams`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { orbbecDevice } from 'health-codec-node/orbbec';

export async function runSensor({ options }) {
  const sensor = orbbecDevice(options);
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
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `sdk`, `wrapperVersion`, `sdkVersion`, `acquisition`, `hostByteOrder` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `listProperties`, `getProperty`, `setProperty`, `getDeviceState`, `playbackStatus`, `playbackPause`, `playbackResume`, `playbackSetRate`, `recordingPause`, `recordingResume`, `stats`, `close`, `metadata`, `read` |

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

[API reference and types for `orbbecDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID:`orbbec`. [Guide](../../../docs/motion/ORBBEC.md).
[SDK-v1/OpenNI compatibility](../../../docs/motion/ORBBEC-V1.md).
[Route inventory](integration.json).

[Types](types.ts),[strict snapshots](codec.ts) and [common handles](device.ts) are
browser-safe. The [Node client](../../../../health-codec-node/src/integrations/orbbec/client.mjs)
selects explicit [SDK-v1](../../../../health-codec-node/src/integrations/orbbec/sdk-v1/bridge.py)
or [SDK-v2](../../../../health-codec-node/src/integrations/orbbec/sdk-v2/bridge.py)
only at startup. One shared [runtime](../../../../health-codec-node/src/integrations/orbbec/runtime.py),
[capsule copy](../../../../health-codec-node/src/integrations/orbbec/buffers.py) and
[SDK controls](../../../../health-codec-node/src/integrations/orbbec/controls.py)
own bounded callbacks,source data and cleanup. Native contract differences stay
in their own family folders. No vendor SDK/driver/backend is bundled or selected
automatically. Node control/file validation remains in control-client.mjs/files.mjs;
recording publication uses the shared transport helper.

Selected baseline4/4 complete:both-family acquisition/discovery/calibration/property/native/common/
HTTP contracts,plus v2 recording/playback. V1 missing fields stay null;the host pins
its compiled extension hash. [Final model/runtime/resource/package audit](../../../evidence/audits/orbbec-audit.json),
[benchmark](../../../evidence/reports/orbbec-benchmark.json) and real offline two-package proof
complete the selected scope. Physical/vendor-runtime acceptance remains priority1,last.

<!-- generated driver guide -->

## Orbbec local device API

![Orbbec SDK protocol](../../../assets/integrations/orbbec.svg)

Priority 5 Orbbec **selected baseline 4/4 complete** implements exact SDK-v2 profile acquisition, discovery,
calibration, owned scalar controls, direct IPv4 network access and recording/playback.
Common/native handles retain typed data and source provenance. The host-selected optional backend is
`pyorbbecsdk2==2.1.3` with native SDK`2.10.6`; the import name is `pyorbbecsdk`.
SDK-v1 and SDK-v2 are incompatible selected routes, not automatic fallbacks.
The [SDK-v1/OpenNI compatibility guide](../../../docs/motion/ORBBEC-V1.md) covers its
host-pinned binary, model/driver routes and nullable fields; the workflow below
describes SDK-v2 unless a family is named.

```js
import { createHealthApi } from 'health-codec/api';
import { orbbecDevice } from 'health-codec-node/orbbec';

const camera = createHealthApi({
  camera: orbbecDevice({
    sdk: 'v2',
    pythonExecutable: '/absolute/host/python',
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
        format: 'Y16',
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

This example is a requested fingerprint, not a promise that every model offers
that profile. Inspect the actual device first. The same handles expose:

| Common method | Selection/data |
| --- | --- |
| `getImaging()` | Selected depth records |
| `getVideo()` | Selected color/left/right color and IR/left/right IR |
| `getAccelerometer()` | Selected SDK accel XYZ, temperature and original bytes |
| `getGyroscope()` | Selected SDK gyro XYZ, temperature and original bytes |
| `getEvents()` | Original SDK state mask/message and playback status callbacks |
| `getProfile()` | Initial device identity, selected profiles/calibration and provenance |

Literal stream selections give only their common getter hints. Native `read()`,
`metadata()`, `stats()`, `lastFailure`, `closed` and `close()` remain at
`camera.api.connection()`. All expected shapes and limits have TypeScript/JSDoc
hints. No `.specific`, compatibility alias, second application wire format or SDK
download is introduced. `health-codec/local/orbbec` is browser-safe and also exports
`orbbecSourceDevice` for trusted injected sources; their descriptor must explicitly
declare `acquisition:'injected'` or their original known acquisition provenance.

## Explicit discovery and profile selection

```js
import { findOrbbecDevices, inspectOrbbec } from 'health-codec-node/orbbec';

const runtime = { sdk: 'v2', pythonExecutable: '/absolute/host/python' };
const found = await findOrbbecDevices(runtime);
const page = await inspectOrbbec({
  ...runtime,
  serial: 'YOUR_SELECTED_SERIAL',
  sensorIndex: 0,
  offset: 0,
  limit: 128,
});
// Repeat pages/sensor indexes as needed;choose page.profiles[n].selection.
```

`findOrbbecDevices` returns finite native list information without opening a device:
`{sdk,wrapperVersion,sdkVersion,devices:[{name,serial,uid,connectionType,pid,vid}],close}`.
Native list order and duplicates remain visible. No patient/account/source owner
is inferred. Discovery is capped at 64 devices and returns only after owned exit.

Inspection selects exactly one serial and opens it with explicit
`OB_DEVICE_EXCLUSIVE_ACCESS`; it does not start a sensor stream. The native access
mode is effective only on SDK/device transports that implement it; it is not an
OS-wide USB ownership guarantee. It returns
`{acquisition, sdk, wrapperVersion, sdkVersion, device, sensorCount, sensorIndex, nativeSensor, offset,
total, profiles:[{nativeStream, nativeFormat, selection}], close}`. Pages are 1–256
profiles, with at most 8192 native profiles per sensor and 16 sensors/device.
Unsupported formats remain visible with `selection:null`. No wildcard selector,
fps/range fallback, duplicate serial match or automatic source association is used.

Video selections contain `{sensorIndex,stream,format,width,height,fps}`. Implemented
formats are Y16/Z16 depth and fixed Y8/Y16/Z16/RGB/BGR/RGBA/BGRA video. The stream
names are `depth`, `color`, `colorLeft`, `colorRight`, `infrared`, `infraredLeft`,
`infraredRight`, `accel` and `gyro`. Each selected sensor gets one exact profile;
at most 8 sensors can be selected.

Motion selections contain `{sensorIndex, stream:'accel'|'gyro', format:'ACCEL'|'GYRO',
sampleRate, fullScaleRange}`. Rate/range values are **native enum IDs**, not Hz or
physical ranges guessed from their numeric IDs. They come from the native offered
profile; unknown/default rate/range sentinels are not admitted. The adapter starts
that profile object directly. Get model-specific enum
meaning from the pinned SDK rather than treating the ID as a physical quantity.

## Native data and calibration

Each batch is `{source,records}` with the four host-pinned source identities.
Records share strictly increasing host admission `sequence` values in callback
arrival order. This does not imply physical sensor synchronization or loss-free
SDK/transport delivery. SDK frame indexes are retained without deriving lost counts.

Every frame retains `profileIndex`, `nativeFrameType:{id,name}`, native unsigned 64
`frameIndex`, `deviceTimestampUs`, `systemTimestampUs`, `globalTimestampUs`, opted-in
scalar `metadata` and complete `bytes:Uint8Array`. Integer values beyond JavaScript
safe integers are `bigint`. SDK device/host/global clock values stay in microseconds;
they are not rewritten as UTC. Global timestamp0 can mean conversion is disabled;
no validity, epoch or cross-device alignment is inferred.

Video additionally retains reported width/height, pixel type, available bit count,
`depthScaleMm` and optional `rawMetadata`. Depth scale is the original SDK value in
mm/count, not metres; retain `pixelType` when interpreting depth/disparity. It is null
for nondepth streams. No host scaling, alignment, debayer, compression or filtering is
applied. Native buffers may already contain SDK calibration/conversion/processing;
these are SDK outputs, not raw USB packets or electrical ADC samples.

The pinned Python video binding has **no stride getter**. `strideBytes:null` is
deliberate. The full SDK buffer is preserved, including any padding, without deriving
stride from `data_size/height` or falsely asserting packed rows. Fixed-format payloads
must contain at least their minimum pixel byte count; extra bytes stay intact.
Consumers need a separately established device/buffer-layout contract before
addressing rows. Packed/compressed/video-codec, raw phase, confidence, point-cloud and
LiDAR formats are not interpreted by these fixed-format routes.

Motion retains `xyz`, `temperatureCelsius`, `unit:'sdk-native'` and original bytes.
The wrapper headers do not establish a universal per-model axis unit. The audited
native IMU path calls SDK gravity/DPS calculators and can apply SDK filters, so
the API does not relabel every result as m/s² or rad/s or reinterpret its byte
layout as exactly three floats. Numbers, NaN and negative zero stay native.

State events are `{kind:'state',sequence,state,message}`. The original unsigned 64
mask and message (including NUL/Unicode) are preserved, not classified as clinical
quality/severity. Events have no fabricated acquisition timestamp. They share the
same bounded cursor/queue as image/IMU records. SDK diagnostics written to stdout
are redirected away from the private wire; stderr is counted, not returned wholesale.

The initial profile descriptor contains the exact wrapper/native SDK version,
`acquisition:'live'|'recording'|'playback'`, host byte order, device identity, firmware/hardware strings, state,
selected native sensor/stream/format descriptors and calibration. Video intrinsic
fields are width/height/fx/fy/cx/cy. Distortion retains k1–k6, p1/p2 and its model enum.
Motion calibration retains noise density, random walk, reference temperature, bias,
optional accel gravity, and native 9-value scale-misalignment/temperature-slope arrays.
All selected profile pairs include native 3x3 extrinsic rotation and translation in
**millimetres**, or null when the SDK call is unavailable. Missing calibration is
null, never an identity matrix/default. This is an initial snapshot, not a mutable
live calibration query. SDK array-valued calibration getters may require NumPy;
small fixed arrays use `tolist()` to preserve Python primitive values through the
canonical wire, including signed zero and nonfinite native floating-point values.

## Metadata and bounded memory

`metadata:[nativeIds]` defaults to[] and admits at most 64 distinct pinned
`OBFrameMetadataType` IDs. Unsupported on a particular frame is explicit
`{id,name,supported:false,value:null}`; supported native signed 64 values are retained.
`rawMetadata:true` additionally returns bounded opaque video metadata bytes, at most
64 KiB. It defaults false. This optional SDK getter allocates a small NumPy array
before the host snapshot; the full-frame pixel getter is never used.

| Resource | Default | Hard maximum |
| --- | --- | --- |
| Aggregate queued records | 128 | 8192 |
| Estimated queued bytes | 16 MiB | 128 MiB |
| Raw bytes per frame | 8 MiB | 32 MiB |
| Records per demanded batch | 16 | 32 |
| Batch byte target | 4 MiB | 32 MiB |
| Opaque video metadata | off | 64 KiB/frame |
| Private canonical wire message | — | 64 MiB/4096 nodes/depth 32 |
| Idle helper lease | 30s | 1–60s |
| Request/startup deadline | 10s | 1 ms–120s |
| Close grace | 2s | 1 ms–30s |

Callbacks hold one lock while checking limits, snapshotting and appending to an
O(1) deque. Overflow faults the session; no silent oldest/latest overwrite. Raw
native frame bytes are copied once from the pinned named `frame_data_pointer`
capsule, while the callback's SDK shared_ptr still owns the frame. An invalid capsule
name/null pointer is rejected. No arbitrary numeric address API is exposed. The
usual SDK `get_data()` getter copies the frame into NumPy; this route avoids that
extra full-image allocation. Common validation borrows immutable owned arrays
without another image copy. Injected producers must not recycle admitted arrays.

Budgets count backing ArrayBuffers rather than just small views, header/metadata
estimates and optional metadata bytes. They are not a bound on SDK internal memory,
decoder queues or total process heap. Base64 canonical wire allocation remains.
SharedArrayBuffer, accessor/sparse payloads and mismatched ownership are rejected.
One larger admitted record may be returned alone despite the batch target.

## Ownership,threading and server integration

SDK setup, start/stop and context lifecycle stay on the helper main thread; SDK
callbacks perform bounded snapshots. Only this helper's started sensors, registered
change-callback token and state callback are cleaned up. Stop never holds the frame
lock. Failed/partial starts still get owned cleanup attempts; failed stop remains
explicit. Device removal faults reads before stale queued data can be returned.
Inspection and acquisition share the serial/file lease in the calling JavaScript
runtime until actual process exit. Register one host device ID per physical device; separate workers/processes
do not share that in-memory lease. Native SDK/driver access arbitration remains
necessary. There is one pending IPC
request, no unbounded command queue, and no speculative common prefetch.

The pinned binding releases the GIL for sensor stop but **not for sensor start**.
No stronger start/callback scheduling guarantee is invented. A stuck native start
is bounded by the parent deadline/close grace; only the owned helper is terminated.
Actual vendor startup/stop/driver behavior remains in the final acceptance matrix.

`close()` returns `{forced, processExited, exitCode, signal, sensorsStopped,
callbacksReleased, referencesReleased, failure?, recording?}`. Nonzero/signaled/unconfirmed exit
is forced even after an acknowledgment. Orbbec has no sensor `close()` equivalent
in this selected wrapper; the receipt reports released references, not an invented
native close method. Always await native close or common disconnect, even after
failed readiness. Aborts, deadlines, idle lease and helper failure settle owned work.

Return `{camera:{device:orbbecDevice(hostOptions),setup:{}}}` from the existing
trusted server `createDevices()` module. `startHealthDemoWorker` and browser
`connectHealthServer` provide the same authenticated HTTP/optional socket workflow.
Remote setup cannot replace SDK family, interpreter/code/config paths, serial, source
selected streams, network endpoints, recording paths or property-write grants. CPU-heavy SDK acquisition stays in the helper; the demo puts
wire/projection work in its existing worker. No second server/application format.
The demo's8 MiB encoded reply cap is independent of the 32 MiB native frame allowance.

Getters share one destructive mixed cursor. Profiles do not drain it. Metric getters
project matching records while `raw` retains the full delivered mixed batch. Use
each raw batch or one native reader to retain all delivered record kinds; do not
mix concurrent native/common readers. Idle common pulls back off10–250 ms. There
is no automatic rate polling when no getter/stream consumer is waiting.

## Owned SDK-v2 controls

After common `start({})`, use `const native=camera.api.connection()` for the native
methods. Property access is demand-driven; there is no property polling or cache.

```js
const page = await native.listProperties({ offset: 0, limit: 128 });
const readable = await native.getProperty({
  propertyId: YOUR_NATIVE_PROPERTY_ID,
});
// Register this exact grant in host options before starting the device:
// writableProperties:[{propertyId:YOUR_NATIVE_PROPERTY_ID,kind:'int'}]
const actual = await native.setProperty({
  propertyId: YOUR_NATIVE_PROPERTY_ID,
  kind: 'int',
  value: YOUR_VALUE,
});
```

`listProperties` returns `{offset, total, properties:[{id, name, nativeType:{id, name},
permission:{id, name}, kind:'bool'|'int'|'float'|null}]}`. Native order, type and
permission enums remain visible, including structured/unknown properties with
`kind:null`. Offset 0–4096, page size1–128, total at most 4096; each request reads a fresh
native catalog rather than assuming stable capabilities across a configuration change.

`getProperty` and successful `setProperty` return `{property, value, range:{current,
min, max, step, default}}`. Boolean values/ranges are booleans; int/float are numbers.
The SDK bool range's `cur` field maps to `current`; numeric ranges use native
`current`. Getter and range are separate SDK reads, not an atomic snapshot. Native
readback may differ from the requested value. Nonfinite native float values and
negative zero are retained; setters accept finite floats, int32 integers or actual
booleans. No rounding or guessed property units are applied by health-codec.

Writes default disabled. The host can grant at most 64 exact unique IDs/kinds in
`writableProperties`; the request must match a grant and actual readable/writable
scalar kind/range. Write-only or structured properties remain unsupported by this
wrapper. SDK step, mode and dependency rules are authoritative. A rejected input,
grant or unsupported operation does not mutate acquisition. An exception from a
native mutation closes uncertain state; there is no retry, rollback or close-time
restore. Some native properties control emitters or other device behavior:grant
only the IDs the host intends to expose. No reboot, firmware, IP forcing, structured
write, preset or arbitrary SDK method dispatcher is provided.

`getDeviceState()` returns `{state:number|bigint}` with the original unsigned 64
mask. All controls share the existing one-pending-request boundary with `read()`;
concurrent calls reject busy instead of creating an unbounded command queue.

## Direct network selection

Add `network:{address:'192.0.2.10',port:8090}` to host device or inspection options,
using the actual device port. This requests `Context.create_net_device` directly
with explicit exclusive access; no discovery enumeration is needed to choose the
endpoint. Only literal IPv4 and integer port1–65535 are accepted; no DNS, IPv6 or
IP reconfiguration. The opened device must still match the explicit serial and
selected UID where available. Native transport/device access arbitration remains
SDK-dependent. `networkDevices:false` is the default enumeration setting; the
SDK context itself can perform startup network activity before that toggle.

Network may be combined with owned recording, not playback. Remote client setup
cannot replace this host-selected endpoint or any write/file grants.

## Owned ROS1 recording

```js
import { createOrbbec } from 'health-codec-node/orbbec';

const native = createOrbbec({
  ...hostOptions,
  recording: {
    directory: '/absolute/existing/recordings',
    fileName: 'session.bag',
    compression: false,
    maxBytes: 64 * 1024 ** 3,
  },
});

try {
  await native.ready;
  // Demand frames normally;recording attaches before selected sensors start.
  await native.recordingPause(); // {paused:true};live frames continue
  await native.recordingResume(); // {paused:false}
} finally {
  const receipt = await native.close();
  // receipt.recording is published or retains its private recovery directory.
}
```

SDK `RecordDevice` attaches to the selected device; it is a separate recorder,
not the acquisition Device and has no Python `close()` method. Cleanup stops owned
sensors, then drops the recorder, then waits for process exit. The recorded profile
has `acquisition:'recording'`. Native pause/resume acknowledgments do not assert a
saved-frame count or retroactively drain writer queues.

The shared Orbbec/RealSense recording-file helper creates a private staging
directory inside the pinned existing output directory. After clean native cleanup
and exit, it admits one regular ROS1 bag with `#ROSBAG V2.0` magic, checks ownership,
file size and stable identity, hashes in 64 KiB chunks, and publishes with a no-replace
hard link. Existing files and destination races are never overwritten. Only the
owned staging directory is eligible for cleanup; unrelated paths are untouched.

Close includes one typed receipt:

- `{status:'published',path,container:'ros1-bag',bytes,sha256,stagingRemoved}`.
- `{status:'unpublished',stagingPath,stagingDirectory,reason}` with reason
 `unclean-close`, `capacity`, `format`, `ownership` or `backend`. Preserve the
  directory for recovery:the SDK may rename an errored file with `_error`, so the
  originally requested stagingPath may no longer exist. Unexpected sidecars or
  additional files prevent publication. A failed publication is explicit/forced.

Filename is a simple ASCII `.bag` basename. `maxBytes` is a **post-exit admission**
limit, default 64 GiB/hard 1TiB, not a running disk quota. Container magic/hash do not
prove bag index validity, frame completeness or clinical correctness. No overwrite,
file repair, partial publication or automatic replay of a failed recording.

Compression defaults false; explicit true requests native LZ4. The pinned native
recorder **clones frames** and has its own **65535-frame queue per sensor**. The
host callback byte/count budget does not bound that writer memory or driver queues.
Its writer skips zero device timestamps and flags device-timestamp spans of six
hours or more as an error, which can cause `_error` rename. Recording therefore has
additional native memory/disk/timestamp constraints and is explicitly opt-in.

## Paused recorded-device playback

```js
const file = createOrbbec({
  ...hostOptions,
  playback: {
    path: '/absolute/existing/session.bag',
    rate: 1,
    startMs: 0,
  },
});

try {
  await file.ready; // selected recorded profiles are opened while paused
  const status = await file.playbackResume();
  const batch = await file.read();
  await file.playbackPause();
} finally {
  await file.close();
}
```

The existing host file is canonicalized before helper launch. The SDK
`PlaybackDevice` is created directly, without constructing a live Context. Its
recorded serial must match the explicit serial pin; inspect the file with
`inspectOrbbec({...runtime,serial,playback:{path},sensorIndex:0})` before selecting
exact profiles. Inspection reports `acquisition:'playback'` and does not start
sensors. Playback cannot combine network, network enumeration=true, configPath,
recording or property-write grants. Its owner lease uses the canonical file path;
live camera and file sessions remain distinct source identities.

Playback starts paused. Optional rate is finite0.01–16, default 1. `startMs` is a
relative nonnegative integer millisecond position, default 0, max 9223372036854 and
not beyond native duration. Initial seek happens before sensors start. The pinned
SDK can silently swallow a seek error, so a nonzero seek must also report an
observed position at least the requested point and no greater than duration.
Nearest later recorded frames can be selected; this is not an exact-frame seek
contract. Reopen for another initial cursor; no live seek/queue purge is invented.

`playbackStatus()`, `playbackPause()`, `playbackResume()` and `playbackSetRate(rate)`
return `{status:{id,name},positionMs,durationMs}`. Times are original unsigned 64
**milliseconds**, number or bigint. These are playback positions, not UTC or the
microsecond clocks on individual frame records. No rate readback is fabricated.
Native callbacks are `{kind:'playback',sequence,status:{id,name}}` on the same
bounded mixed cursor and common `getEvents()` as state events; they have no invented
timestamp, severity or EOF/completeness guarantee.

Pausing retains already admitted callback records. Native playback also has its
own ten-frame queues and can lose data before the host callback; there is no
non-real-time/lossless playback mode here. Host bounded-queue fail-closed behavior
and raw bytes remain unchanged. Playback descriptors explicitly identify the
acquisition route; file data is never presented as a live physical camera.

## Runtime,models and remaining steps

No SDK, driver, Python, NumPy, OpenCV, AV, Open3D, GUI or firmware tool is bundled, downloaded
or loaded by importing either public entry. The host supplies an absolute
standard-GIL CPython3.11–3.14 interpreter and the exact versioned SDK distribution.
Unsupported interpreter builds are rejected before SDK context construction.
The official wheel declares viewer/example dependencies; this package does not add
them as Node/core dependencies. Hosts can provision a dedicated environment and
choose explicit wheel/dependency installation themselves. Array calibration and
optional opaque metadata may require NumPy; this is not a claim that every SDK
operation works without it. No vendor binary was installed/imported/executed here.

`networkDevices` defaults false and explicitly toggles SDK enumeration after
context construction. It does not promise zero native SDK startup network activity.
Optional absolute host `configPath` selects the SDK's XML configuration. Defaults,
firmware processing and transport behavior remain SDK/host-owned. No IP forcing,
automatic firmware/protocol upgrade or device-wide clock synchronization is applied.

The vendor separates v2-compatible Gemini/Femto/Astra/UVC firmware from historical
v1 routes. The same marketed model can need different firmware/protocol handling.
Astra+, Astra Pro Plus and Gemini2XL are specifically tracked in the v1 guide;
they use the explicit [SDK-v1 route](../../../docs/motion/ORBBEC-V1.md), not this v2 route. All model/firmware and
sensor/format availability must come from actual SDK inspection. See the
[vendor support comparison](https://github.com/orbbec/OrbbecSDK_v2#readme).

1. **Implemented:** typed v2 acquisition/discovery/selected calibration/common/HTTP.
2. **Implemented:** explicitly owned v2 controls, network and recording/playback workflows.
3. **Implemented:** explicit SDK-v1/OpenNI compatibility/model routes, typed missing fields and host binary fingerprint.
4. **Implemented:** final model/ABI/capability/resource/performance and offline installed-package audit.

Physical cameras, current firmware, actual SDK/driver/platform/USB/network behavior,
clock/loss/recovery and sustained throughput acceptance stays priority 1, last.

## Final model/runtime/resource audit

The selected baseline is **4/4 implemented**. The machine-readable
[audit](../../../evidence/audits/orbbec-audit.json) records exact public model/platform/runtime/distribution
facts; [coverage](../../../evidence/coverage/orbbec-coverage.json) owns expected SDK-source facts and limits.
This is exact-profile admission, not certification of every sensor/format on every
marketed model. The current [vendor family comparison](https://orbbec.github.io/pyorbbecsdk/source/1_overview/Introduction.html)
and pinned SDK2.10.6 support table separate newer Gemini/Femto/Astra routes from
earlier Astra+/Astra Pro Plus/Gemini2XL and original OpenNI firmware.

The pinned SDK2.10.6 table advertises27 models. Twenty-five are candidates for
actual supported fixed RGB-D/IMU profile inspection; Pulsar SL450/ME450 advertise
LiDAR capabilities outside this grammar. Their presence in vendor marketing does
not imply decoded range/point-cloud coverage. Native compressed/H26x/MJPG, packed,
confidence/raw-phase, perception/pose/filter/alignment pipelines and structured/
write-only/preset/firmware/IP controls remain outside the selected baseline.
The earlier guide records the separate firmware/driver/model qualifications.

Runtime policy is standard-GIL CPython3.11–3.14, with matching host ABI/SDK libraries.
The exact pyorbbecsdk2 2.1.3 release metadata contains28wheel descriptors; 16target
this adapter's Python versions. Windows x64 and Linux x64/AArch64 have CP311–314
wheels, with Linux manylinux_2_27 tags. macOS CP311–313 are tagged11.0 universal2;
CP314 is tagged**26.0 ARM64**, so a generic claim of every macOS/Python combination
would be incorrect. Wheel tags and requiresPython metadata do not prove actual
camera/driver compatibility. V1 remains a host-built/hashed source-contract route.
No Windows 32/ARM64, LinuxARM32, PyPy, free-threaded CPython or mobile SDK route is
claimed here. These are SDK/ABI choices, not a restriction on browser-safe injected
snapshots or browser access to the existing authenticated local server.

The pinned SDK guide notes Windows metadata registration can affect device
timestamps, and Linux permissions can require host udev setup. This API performs
no registry/driver/permission/firmware changes. Original clocks remain unedited;
zero/global-disabled values are not converted into synchronization or validity.
Actual builds, SDK/driver lifecycles, devices and platforms remain priority 1, last.

Full-HD tests use one reused native 4216320-byte depth buffer:1920x1080 with 64
padding bytes per row. Both SDK families preserve its first pixels, padding, clocks,
unknown stride and common/raw byte identity through native and authenticated
worker HTTP delivery. Native max-frame/count/estimated-byte overflows fail closed;
maximum 8192-UTF16-character state events retain full surrogate-pair accounting.
Unsupported runtime gates precede Context, and nonzero helper exit remains forced
even after a close acknowledgment. Queue limits exclude SDK/driver/writer queues
and transient JSON/base64/IPC allocations. The default 16 MiB callback budget holds
at most three such images before allowing for other records/metadata; the 128-record
count limit does not override the byte budget.

The HTTP server's **8 MiB encoded reply limit** is independent of the native 32 MiB
frame limit. A single test full-HD frame fits; larger frames or multi-image batches
may require lower profile/batch settings or native consumption. No automatic
truncation, downsampling or limit escalation is applied.

[Observed benchmark](../../../evidence/reports/orbbec-benchmark.json):12timed full-HD frames per SDK-family/
native-common mode, after warm-up, on this Windows x64 Node 22.18 host. Bulk host
Buffer or native Uint8Array base64 operations now avoid per-byte JS conversion
when available; the portable browser fallback and canonical version 1 format remain.
Fresh exact decoded buffers are rewrapped without a second frame copy; small pooled
Buffer subranges are copied to exact owned arrays. Eleven wire checks verify all
typed formats, native values, references, subranges, invalid inputs and portable/bulk
capability parity.

One short comparison improved the payload path from 90.84–93.28 MiB/s to
105.90–107.12 MiB/s (roughly 14–18% by mode). This is a synthetic callback/copy/IPC/
validation measurement, not camera/SDK decoding/recording/HTTP or sustained rate.
Parent RSS samples exclude helper/native memory and do not bound peak heap.
Thirty such padded frames/second alone require120.63 MiB/s, above this observed
short-run rate. Select profiles and consumption rates accordingly; larger queues
only delay overflow when a producer persistently outruns its consumer.

```sh
node --test tests/orbbec-resources.test.mjs tests/orbbec-resources-server.test.mjs
node scripts/benchmark-orbbec.mjs ../health-codec/orbbec-benchmark.json [baseline.json]
node scripts/check-orbbec-package.mjs
```

These commands run from health-codec-node and use original SDK simulators. The
package proof builds actual core/Node tarballs, installs offline with scripts and
optional dependencies disabled, checks exactly two physical package directories
without workspace links, and runs both families' discovery/inspection/common/raw/
property/cleanup workflows plus v2 recording/publication/paused playback. It shares
one install harness with the RealSense proof; vendor workflows stay separate.
No vendor SDK executable/source body is shipped or executed by these proofs.

The selected Orbbec total is 39focused checks:4core, 23simulated acquisition/control
process, 4resource process, 4authenticated HTTP, 3shared process and 1offline package
proof. Eleven canonical-wire checks, twoPython-wire andoneaffected RealSense offline
proof bring the focused total to 53. Core build/consumer hints, strict Node types,
source reproduction and package/artifact/credential boundaries also pass.
Priority 5 now proceeds to **MediaPipe**, then WebGazer. Physical/live-account
acceptance remains priority 1, last.

## Evidence

Pinned [Python wrapper2.1.3](https://github.com/orbbec/pyorbbecsdk/tree/4d01233f1ac6a3dc03ac702cc976c8886ed670cf),
[native SDK2.10.6](https://github.com/orbbec/OrbbecSDK_v2/tree/575347ca742d219ef61b1e214e97043f17f48d23),
[frame binding](https://github.com/orbbec/pyorbbecsdk/blob/4d01233f1ac6a3dc03ac702cc976c8886ed670cf/src/pyorbbecsdk/frame.cpp),
[sensor binding](https://github.com/orbbec/pyorbbecsdk/blob/4d01233f1ac6a3dc03ac702cc976c8886ed670cf/src/pyorbbecsdk/sensor.cpp) and
[official package](https://pypi.org/project/pyorbbecsdk2/2.1.3/) define this scope.
Twenty-three wrapper/header/config and seven native frame/IMU/record/playback source hashes are recorded
as facts/API names in [coverage](../../../evidence/coverage/orbbec-coverage.json). Reproduce with
`python scripts/audit-orbbec-sdk.py <pinned-source-root-or-flat-folder> <facts.json> [native-source-root]`.
No vendor code body is redistributed. Original simulated SDK tests exercise the
production capsule copy, queue, wire, ownership, cleanup and authenticated worker HTTP.
32focused Orbbec checks (4core+15v2 simulated process+8v1 simulated process+2HTTP
+3shared process), full core build/consumer types and strict Node hints pass.
The earlier contract adds 19wrapper/header/build+6document metadata hashes. Actual SDK/device acceptance is separate.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · App-supplied data · Core · orbbecSourceDevice

`health-codec/local/orbbec` · [Type declarations](../../../dist/local/orbbec.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `orbbecSourceDevice(options)` | The driver to register as `sensor`. |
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
  options: Parameters<typeof orbbecSourceDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof orbbecSourceDevice>;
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
<summary>Events · Host session · Node · orbbecDevice</summary>

`health-codec-node/orbbec` · [Type declarations](../../../../health-codec-node/src/orbbec.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `orbbecDevice(options)` | The driver to register as `sensor`. |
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
| `device.api.connection()` | Connection members · `listProperties`, `getProperty`, `setProperty`, `getDeviceState`, `playbackStatus`, `playbackPause`, `playbackResume`, `playbackSetRate`, `recordingPause`, `recordingResume`, `stats`, `close`, `metadata`, `read` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof orbbecDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof orbbecDevice>;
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
