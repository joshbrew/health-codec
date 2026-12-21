# MediaPipe browser landmark and gesture inference

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/MEDIAPIPE.md) · [API reference and types](#api-reference-and-types)

**Find pose, face or hand landmarks in camera frames.** Supply the camera frames, the MediaPipe runtime and the matching model for your task.

**External resources** · [MediaPipe API](https://ai.google.dev/edge/api/mediapipe/js/tasks-vision)

<details>
<summary>Supported formats and testing limits</summary>

Browser Tasks Vision worker for pose/hand/face/gesture

Selected typed inference/worker workflow checked. Explicit task models, runtime/camera permissions and application accuracy acceptance required.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read activity once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Activity · App-supplied frames · `mediaPipeDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/MEDIAPIPE.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `runtime`, `task`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mediaPipeDevice } from 'health-codec/local/mediapipe';

export async function runSensor({ input }) {
  const sensor = mediaPipeDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getActivity();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `activity`. Look for `kind`, `result`, `sequence`. The connection closes after the read.

To try profile or device status, change `device.getActivity()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `kind`, `result`, `sequence`, `input`, `task` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `kind`, `task`, `sdkContract`, `observedSdkVersion`, `runtime` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `infer`, `read`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.kind, data?.result);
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

[API reference and types for `mediaPipeDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID:`mediapipe`. [Guide](../../../docs/motion/MEDIAPIPE.md). [Route inventory](integration.json).

[Types](types.ts),[strict task snapshots](codec.ts),[owned client](client.ts),
[worker](worker.ts),[camera/video input](camera.ts) and [common handles](device.ts)
form one browser route. The public entry is `health-codec/local/mediapipe`;
`health-codec/workers/mediapipe-browser` is the explicit worker bootstrap.
MediaPipe1.2.0 module,WASM and selected models are host assets,loaded only at
startup. No dependency/backend/model is shipped by the API package. Pose,hands,
face,holistic and gesture outputs remain task-specific model estimates with
source clocks/native values and owned callback mask snapshots. Core-only offline
installation and real browser/model/ownership checks are documented in the guide.

<!-- generated driver guide -->

## MediaPipe browser motion and landmark inference

![MediaPipe protocol](../../../assets/integrations/mediapipe.svg)

The selected MediaPipe baseline implements pose, hands, face, holistic landmarks and
gesture recognition with the **Tasks Vision1.2.0** contract. Inference runs in an
owned module worker. The API package contains no MediaPipe module, WASM, models or
runtime dependency. Importing it or registering a device downloads nothing and
requests no camera permission. The host supplies assets; startup loads them.

```js
import { createHealthApi } from 'health-codec/api';
import {
  mediaPipeDevice,
  mediaPipeCamera,
} from 'health-codec/local/mediapipe';

const body = createHealthApi({
  body: mediaPipeDevice({
    task: 'pose',
    source: {
      targetUserId: 'owner',
      connectionId: 'session',
      deviceId: 'camera',
      transport: 'browser',
    },
    runtime: {
      moduleUrl: new URL('/ml/vision_bundle.mjs', location.href).href,
      wasmRoot: new URL('/ml/wasm', location.href).href,
      modelAssetPath: new URL('/ml/pose.task', location.href).href,
    },
    frames: mediaPipeCamera({
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { max: 15 },
    }),
  }),
}).device('body');
await body.start({});

try {
  const activity = await body.getActivity();
} finally {
  await body.disconnect();
}
```

This example expects the host to serve those selected assets. It never chooses a
CDN or model automatically. Relative asset URLs resolve against the registering
page before being sent to the worker. Public profile metadata includes the asset
locations; use host-controlled asset URLs rather than embedding credentials there.
The source owner/device IDs are host labels, not recognition or authentication of
any person in an image.

`getActivity()` returns the task's typed inference record. `getProfile()` is
nondestructive. Pose/holistic definitions with literal
`outputSegmentationMasks:true` / `outputPoseSegmentationMasks:true` also expose
`getImaging()` for owned masks. A hand definition does not advertise pose masks,
accelerometer samples, gaze, heart rate or other measurements. All native operations
stay at `body.api.connection()`; no `.specific` or convenience alias is introduced.

## Native workflow and frame sources

```js
import { createMediaPipe } from 'health-codec/local/mediapipe';

const processor = createMediaPipe({
  task: 'hand',
  source,
  runtime,
  options: { numHands: 2 },
  runningMode: 'VIDEO',
  clockId: 'camera-media-ms',
});

try {
  await processor.ready;
  const result = await processor.infer({
    image: ownedBitmap,
    timestampMs: sourceTimeMs,
  });
} finally {
  await processor.close();
}
```

Native tools are `ready`, `infer(frame)`, `read()`, `metadata()`, `stats()`,
`lastFailure`, `closed`, `close()`. `read()` requires an owned frame reader; direct
`infer()` accepts one supplied frame. Common activity/mask getters demand frames
from the configured source. Camera frames produced between demands are not all
processed; this is not a lossless video recorder and no lost-frame count is guessed.
There is no inference, frame capture, prefetch, keepalive
or periodic timer while no getter/consumer is waiting. Common getters share one
exclusive inference cursor; native callers must coordinate with that consumer.

Input is `{image,timestampMs,rotationDegrees?}`:

- `image` is an ImageBitmap, VideoFrame, or exact owned
 `{width,height,data:Uint8ClampedArray}` RGBA span. There is no pixel loop in the
  adapter. RGBA subviews, extra backing bytes, shared buffers and malformed shapes
  reject before transfer. This prevents detaching unrelated host memory.
- After admission, bitmap/VideoFrame ownership transfers to the worker and the
  worker closes it after inference. RGBA backing storage is transferred and
  becomes detached in the caller. Busy, input and capacity rejection before
  admission do not consume caller-owned input; the caller still closes/reuses it.
  A postMessage/worker failure closes uncertain session state.
- `timestampMs` is a finite nonnegative host input-clock value. VIDEO inputs must
  strictly increase; there is no automatic offset, replay, rate conversion or UTC
  inference. IMAGE mode permits repeated timestamps as source provenance. The
  timestamp passed to the API is authoritative; VideoFrame's separate internal
  timestamp is not automatically substituted.
- `rotationDegrees` is an integer clockwise multiple of 90, default 0. No implicit
  mirror, crop, coordinate rescaling or ROI is applied. ROI and live setOptions are
  outside this immutable-session baseline; reopen for different task settings.

`mediaPipeVideo(video)` creates a source factory for an already playing host video.
It owns only its pending requestVideoFrameCallback and produced bitmaps; it does
not pause the host video or stop its tracks. Timestamp comes from that callback's
`mediaTime*1000`, in the video's media timeline. Seek/restart discontinuities require
a new VIDEO session rather than invented monotonic timestamps.

`mediaPipeCamera(constraints?)` creates an inert factory. On common start it calls
getUserMedia with video constraints and `audio:false`, plays its own unattached
video and captures only demanded frames. Constraints are copied with bounded,
accessor-free validation. Disconnect, setup failure, abort and a permission grant
arriving after cancellation release owned tracks. Browser permission dialogs
cannot be programmatically dismissed; late granted streams are stopped.

A custom source is an async factory `(signal)=>({next(signal),close()})`. It opens
only during start, returns a frame or null when none is currently available, and
must scope close to its own resources. Null is not a fabricated EOF. Supply fresh
owned frames and honor cancellation. Host callbacks cannot be forcibly preempted;
the API bounds waiting, closes late image resources and reports uncertain source
cleanup. This also supports decoded files, canvas capture or another local app's
frame pipeline without changing task getters.

## Expected result formats

Every native reading is one authoritative plain snapshot:

```js
const example = {
  source: { targetUserId, connectionId, deviceId, transport: 'browser' },
  task: 'pose',
  kind: 'model-inference',
  sequence: 0,
  input: { timestampMs, clockId, width, height, rotationDegrees },
  result: { landmarks, worldLandmarks, segmentationMasks },
};
```

`sequence` is host admission order, not a camera frame counter. `result` retains
the task's declared native field names and numeric values. Empty detections remain
valid empty arrays. Raw common readings retain the complete record, including fields
unrelated to an opted-in mask projection. Input pixels are consumed and are not
retained as a duplicate video recording. SDK class instances are not transferred;
callback-owned masks have the explicit snapshot representation below.

| Task | Native result fields preserved |
| --- | --- |
| `pose` | landmarks, worldLandmarks, optional segmentationMasks |
| `hand` | landmarks, worldLandmarks, handedness, and existing SDK handednesses when present |
| `face` | faceLandmarks, faceBlendshapes, facialTransformationMatrixes |
| `holistic` | faceLandmarks, faceBlendshapes, poseLandmarks, poseWorldLandmarks, poseSegmentationMasks, leftHandLandmarks, leftHandWorldLandmarks, rightHandLandmarks, rightHandWorldLandmarks |
| `gesture` | hand fields plus gestures |

Landmark groups are arrays of native `{x,y,z,visibility?,presence?}` points.
Normalized x/y can lie outside the image; z has model-relative image-space meaning.
Missing confidence remains absent; no zero/one confidence is fabricated. Estimated
pose world landmarks use the model's hip-centred metre frame; hand world landmarks
use a hand-centred model frame. They are model estimates, not a calibrated global
tracker or measured acceleration. Face matrix units/layout remain model-defined.
No clamping, SI conversion, clinical interpretation or stable subject ID is invented.
Array positions can change between frames. Mirroring input changes handedness and
subject-left/right face expressions; the adapter does not silently mirror it.

Categories preserve `{score,index,categoryName,displayName}`. Gesture index can be
-1 and stays -1. Classifications preserve `{categories,headIndex,headName}`. Face
matrices preserve `{rows,columns,data}` as the SDK's flattened array without
transposition. Negative zero, NaN and other native number values remain native.
`handednesses` is a field in the vendor's existing result contract; it is retained
in raw data, not introduced as a new health-codec API alias.

## Callback mask ownership

Pose/holistic use the SDK's **synchronous callback overloads**. An MPMask can cease
to be usable when that callback returns. The worker reads the SDK float plane and
copies it into exact owned Float32Array storage before leaving the callback, then
transfers that storage to the caller. No native MPMask, WebGL texture or borrowed
WASM heap view escapes. The client/common projection reuses the owned plane.

Each mask is `{width,height,interpolateValues,storage:'float32',data}`. Float values
stay as returned by getAsFloat32Array; no threshold/category conversion. GPU masks
can require a GPU-to-CPU readback. Request masks only when needed; they default off.
MPMask cloning and noncallback inference can create extra SDK copies, so they are
not used for this route.

The 1.2.0 declarations claim a public `interpolateValues` boolean, but the actual
returned masks tested here do not expose that field. Its snapshot is **null** when
unavailable. No private, minified property is inspected and no interpolation policy
is guessed. Expected types explicitly include boolean|null. This runtime mismatch
is recorded in the source facts and real browser proof.

## Task settings and type hints

`options` is task-specific. The SDK's omitted settings remain SDK defaults; the
adapter does not merge another task's properties. Counts accept1–16, confidence/
suppression thresholds finite0–1. Returned values remain unmodified regardless
of those admission constraints.

| Task | Supported settings |
| --- | --- |
| pose | numPoses, minPoseDetectionConfidence, minPosePresenceConfidence, minTrackingConfidence, outputSegmentationMasks |
| hand | numHands, minHandDetectionConfidence, minHandPresenceConfidence, minTrackingConfidence |
| face | numFaces, minFaceDetectionConfidence, minFacePresenceConfidence, minTrackingConfidence, outputFaceBlendshapes, outputFacialTransformationMatrixes |
| holistic | minFaceDetectionConfidence, minFaceSuppressionThreshold, minFacePresenceConfidence, outputFaceBlendshapes, minPoseDetectionConfidence, minPoseSuppressionThreshold, minPosePresenceConfidence, outputPoseSegmentationMasks, minHandLandmarksConfidence |
| gesture | numHands, minHandDetectionConfidence, minHandPresenceConfidence, minTrackingConfidence, cannedGesturesClassifierOptions, customGesturesClassifierOptions |

Gesture classifier settings support displayNamesLocale, maxResults, scoreThreshold,
categoryAllowlist/categoryDenylist. MaxResults accepts-1 or 1–4096. Each category list
is at most 256 names; nonempty allow and deny lists cannot be combined. All outputs
remain bounded by the aggregate result policy regardless of a classifier's native
unlimited setting.

Literal `task` values select the exact result interface, options and common method
hints. Native infer results have task-specific landmarks/categories/matrices; there
is no universal unknown result blob. Consumer type checks cover valid pose masks,
face matrices, hand categories and rejected mismatched task/settings/getters.

## Worker setup,assets and cleanup

Serve the host-selected1.2.0 vision_bundle.mjs and its module WASM loader/binary,
plus the chosen compatible task model. The browser must provide module workers,
OffscreenCanvas and WebAssembly SIMD. The SDK module loader assumes SIMD; the
worker checks the SDK feature probe first and requests forVisionTasks(root, true).
Each registration owns its own task/worker/WASM runtime. Use holistic for combined
body/hand/face observations when suitable rather than launching redundant pipelines.
CPU is the explicit default delegate. GPU is opt-in; failure does not silently
change it to CPU. Camera helpers additionally need secure-context permission,
createImageBitmap and requestVideoFrameCallback. Browser safe imports and custom
RGBA input do not require camera permission.

When serving the emitted ESM directory directly, the default worker URL resolves
beside its packaged workers directory. For a bundler, emit a local worker entry:

```js
// app/mediapipe-worker.js
import 'health-codec/workers/mediapipe-browser';
// In host device options:
// workerFactory:()=>new Worker(new URL('./mediapipe-worker.js',import.meta.url),
//   {type:'module'})
```

Worker boot files are declared side effects in package metadata so that explicit
worker bootstrap imports survive tree shaking. Other modules remain tree-shakable.
Host CSP, CORS and asset serving must permit the selected module/WASM/model loads.
No SDK backend is installed by this package. The configured1.2.0 contract is not
runtime authentication:the vendor module has no version marker this boundary can
verify. Metadata reports `sdkContract` and `observedSdkVersion:null`; host-provisioned
asset integrity remains explicit. Models/custom versions must satisfy this task
contract and are not silently upgraded.

| Limit | Default | Maximum |
| --- | --- | --- |
| Frames in flight / queued | 1 /0 | 1 /0 |
| Input pixels | 2073600 | 16777216 |
| Either input dimension | — | 8192 |
| Estimated owned result bytes | 16 MiB | 64 MiB |
| Subjects / landmarks per group / total | SDK default | 16 /2048 /32768 |
| Aggregate categories / masks | — | 4096 /16 |
| Pixels per mask | — | 16777216 |
| Request/startup wait | 30s | 120s |
| Close/source-cleanup grace | 1s | 5s |

Result budgets are checked before copying a native mask. They bound admitted
outputs, not total model/WASM/GPU/SDK/transient heap or caller retention. There is
no unbounded inference queue or silent latest-frame overwrite. Startup/inference
fault, invalid worker response, deadline or abort closes uncertain session state.

Close returns `{forced,taskClosed,workerTerminated,frameSourceClosed,failure?}`.
It waits for task close acknowledgment within grace, then invokes termination of
only its owned worker and closes its owned source within grace. Browser Worker
has no exit-confirmation event:workerTerminated records invocation, not proof of
OS-thread exit. taskClosed records SDK acknowledgment; missing acknowledgments or
unconfirmed source cleanup keep forced=true. A worker object cannot be owned by
two sessions. Always await disconnect/close, including after failed readiness.

## Evidence and acceptance

[Coverage/source facts](../../../evidence/coverage/mediapipe-coverage.json) record exact package integrity,
module/type hashes, native output-field/method names and official model/image
metadata. Source bodies, SDK binaries, WASM, models and sample images are not packaged.
The [installed-browser proof](../../../evidence/reports/mediapipe-browser-validation.json) uses a real offline
core-only tarball install, then explicitly host-served test assets. It verifies
positive pose33/hand21/face478-point outputs, holistic/gesture results, masks surviving
later inference, VIDEO sequence/clock rules, IMAGE/RGBA/VideoFrame ownership, common
getter/raw identity, synthetic camera cleanup, and an explicit GPU delegate using
headless SwiftShader software WebGL. Real physical cameras are not used.

Twelve focused unit/lifecycle checks, nine real browser scenarios and the core-only
installed-package proof pass, along with strict build/consumer hints and package
boundaries. The optional browser proof requires pre-provisioned dev tools/assets:

```powershell
$env:HEALTH_CODEC_MEDIAPIPE_TOOLS='C:/absolute/test-tools'
$env:HEALTH_CODEC_MEDIAPIPE_ASSETS='C:/absolute/test-assets'
node scripts/check-mediapipe-browser.mjs mediapipe-browser-validation.json
```

The tools directory contains node_modules/playwright-core and an installed browser;
HEALTH_CODEC_BROWSER_CHANNEL defaults msedge. Assets contain the pinned SDK package
under runtime/, the five task models and pose.jpg/portrait.jpg/right_hands.jpg.
`audit-mediapipe-sdk.py` reproduces source facts from the saved public inputs.
Nothing is downloaded by the test command; SDK/model downloads are separate,
explicit host provisioning. Model quality, physical camera permissions, mobile/
Safari/other actual browsers and GPUs, and sustained application throughput remain
priority 1, last. Other MediaPipe task families and native mobile/Python routes are
outside this selected browser motion scope. Priority 5 next:**WebGazer**.

Primary references:[Tasks Vision API](https://ai.google.dev/edge/api/mediapipe/js/tasks-vision),
[pose web guide](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js),
[exact public release](https://registry.npmjs.org/@mediapipe/tasks-vision/1.2.0).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · App-supplied frames · Core · mediaPipeDevice

`health-codec/local/mediapipe` · [Type declarations](../../../dist/local/mediapipe.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `mediaPipeDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('activity', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('activity')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `infer`, `read`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof mediaPipeDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof mediaPipeDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getActivity']>;
type Reply = Awaited<ReturnType<Device['getActivity']>>;
type ActivityData = typeof result.data.activity;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'activity'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
