# WebGazer browser webcam gaze estimation

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/motion/WEBGAZER.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Estimate where someone is looking on a screen.** Use a browser camera, load WebGazer and calibrate the gaze estimate for the user.

<details>
<summary>Supported formats and testing limits</summary>

Browser webcam and explicit WebGazer3.5.3 host

Typed demand inference, calibration and worker/source checks. Camera/runtime/browser and application accuracy acceptance required.

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read gaze once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Gaze · Live camera estimates · `webGazerDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/WEBGAZER.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `runtime`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { webGazerDevice } from 'health-codec/local/webgazer';

export async function runSensor({ input }) {
  const sensor = webGazerDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getGaze();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `gaze`. Look for `prediction`, `kind`, `sequence`. The connection closes after the read.

To try profile or device status, change `device.getGaze()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Gaze | `device.getGaze()` | `'gaze'` | `result.data.gaze` | `prediction`, `kind`, `sequence`, `clockId`, `receivedTimeMs` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `kind`, `sdkContract`, `observedSdkVersion`, `runtime`, `regression` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getCurrentPrediction`, `recordScreenPosition`, `getCalibrationData`, `resetCalibration`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('gaze', (data) => {
  console.log(data?.prediction, data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Gaze** · Skip frames without a prediction. Both screen coordinates use the same elapsed time. Restart the recording if the viewport changes.

~~~js
const recording = device.record('gaze', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.prediction) return;

    return {
      clockId: data.clockId,
      timestampsMs: [data.elapsedTimeMs],
      channels: [
        { key: 'x', unit: 'px', values: [data.prediction.x] },
        { key: 'y', unit: 'px', values: [data.prediction.y] },
      ],
    };
  },
});

try {
  const batch = await recording.getBatch();
  if (batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  }
} finally {
  await recording.stop();
}
~~~

Call `await recording.getBatch()` again before stopping to get the next unread group. After the last group it returns `undefined`. [Set a deadline or read several devices](../../../docs/api/RECORDING.md#wait-for-a-batch).

#### Record numeric samples in batches

Use this for automatic updates. This example runs for up to ten seconds and keeps the latest 4,096 samples per channel in memory. Replace the log with your storage call to keep each group.

~~~js
const recording = device.record('gaze', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.prediction) return;

    return {
      clockId: data.clockId,
      timestampsMs: [data.elapsedTimeMs],
      channels: [
        { key: 'x', unit: 'px', values: [data.prediction.x] },
        { key: 'y', unit: 'px', values: [data.prediction.y] },
      ],
    };
  },

  onBatch(batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
  console.log(recording.latest(10));
} finally {
  clearTimeout(timer);
}
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('gaze')) {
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
const live = device.subscribe('gaze', {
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `webGazerDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID:`webgazer`. [Guide](../../../docs/motion/WEBGAZER.md).
[Route manifest](integration.json).

[Expected types](types.ts),[strict native snapshots](codec.ts),
[client lifecycle](client.ts),[owned frame](frame.ts),
[single-cycle SDK engine](engine.ts) and [common handles](device.ts) form the
selected WebGazer3.5.3 route. `health-codec/local/webgazer` is inert on import and
registration;`health-codec/local/webgazer-frame` exports the explicit DOM bootstrap.
SDK/models/WASM remain host-selected optional assets. A frame is not CPU-thread
offload. Native predictions/crops/calibration logs,source clocks and nullable
observations are preserved. Real-model synthetic-camera/browser and core-only
offline package evidence are linked in the guide;physical/accuracy/platform
acceptance remains priority1,last.

<!-- generated driver guide -->

## WebGazer webcam gaze

`health-codec/local/webgazer` provides a browser camera route for the selected
**WebGazer 3.5.3** contract. It owns one isolated DOM frame and one SDK instance per
session. Registering a device imports no SDK, requests no camera, creates no frame,
and starts no inference. The host explicitly supplies its SDK/model asset URLs.
There is no WebGazer/TensorFlow/MediaPipe dependency in the health-codec package.

This is webcam gaze **estimation**, with explicit calibration. It does not expose
measured pupil diameter, hardware eye-tracker confidence, fixations, medical
interpretations, or calibrated physical screen coordinates. See the
[coverage/source audit](../../../evidence/coverage/webgazer-coverage.json) and
[installed-package browser proof](../../../evidence/reports/webgazer-browser-validation.json).

## Common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { webGazerDevice } from 'health-codec/local/webgazer';

const gaze = createHealthApi({
  camera: webGazerDevice({
    source: {
      targetUserId: 'signed-in-user-id',
      connectionId: 'this-browser-session',
      deviceId: 'webcam-gaze',
      transport: 'browser',
    },
    runtime: {
      scriptUrl: new URL('/optional/webgazer/webgazer.js', location.href)
        .href,
      solutionPath: new URL(
        '/optional/webgazer/mediapipe/face_mesh',
        location.href,
      ).href,
    },
  }),
}).device('camera');

await gaze.start({}); // SDK assets, one camera permission, one model warmup
try {
  // Display a calibration target here and ask the user to look at it before recording.
  await gaze.api.connection().recordScreenPosition({ x: 300, y: 200 });
  const result = await gaze.getGaze();
  if (result.status === 'ok') {
    console.log(result.data.gaze.prediction); // native x/y, eyeFeatures, all;or null
    console.log(result.raw); // same reading object, not a rewritten second response
  }
} finally {
  await gaze.disconnect(); // stop owned tracks, pause SDK, remove owned frame
}
```

The point above only demonstrates the API. A useful calibration UI collects
deliberate samples at multiple visible locations and evaluates accuracy separately.
A successful method call or a full training ring does not establish accuracy.
Coordinates are client/viewport CSS pixels: a DOM target's
`getBoundingClientRect()` centre is suitable. Do not pass page/scroll coordinates,
physical monitor pixels, device-pixel-scaled coordinates, or a target the user has
not been asked to look at. Native `click` is the default; `move` explicitly uses
the SDK's short-lived trail training path. No click/mousemove listener is added to
the host application. SDK listeners inside the owned offscreen frame are removed
after each SDK cycle and cannot observe host-page interactions.

`getProfile()` reads configuration without inference. `gaze.stream('gaze')` uses
the existing demand-driven common stream. Each `next()` requests one inference;
there is no extra prefetch/backlog. Returning an iterator releases its reader;
disconnect ends acquisition. Retain the iterator and call `return()` when breaking
out manually. Standard common API abort/deadline failures still close the owned
session. A common handle that is already ready retains the common API's existing
idempotent `start()` behavior. Host registration pins ownership/runtime/camera
options; nonempty setup input on an unopened definition is rejected before I/O.

## Native tools and types

`gaze.api.connection()` returns `WebGazerSession`, with complete output hints:

| Method                                     | Expected I/O and behavior                                                                                                                                                                       |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getCurrentPrediction()`                   | One fresh native resume/callback/pause cycle; returns `WebGazerReading`, including a nullable prediction.                                                                                       |
| `recordScreenPosition({x, y, eventType?})` | One fresh inference, then SDK `recordScreenPosition` while that cycle is active. Returns the original inference and a calibration-request receipt. Target must lie within the current viewport. |
| `getCalibrationData()`                     | Owned snapshot of upstream `getRegression()[0].getData()`: click rows only, maximum 50, with native `eyes`, `screenPos:[x, y]`, `type:'click'`. No extra history or synthetic event timestamps. |
| `resetCalibration()`                       | Calls native regression `init()` for this session; clears its in-memory training/filter state. Does not touch browser storage.                                                                  |
| `metadata()`                               | Copied `WebGazerProfile`, including selected runtime/options, limits, and explicit missing confidence/version information.                                                                      |
| `stats()`                                  | Submitted/completed inference counts and whether an operation holds the exclusive native lease. Logs/profile/reset are not counted as inference.                                                |
| `close()`                                  | Idempotent bounded cleanup returning `WebGazerCloseResult`.                                                                                                                                     |

For native-only use, `createWebGazer(options)` returns the same session; await its
`ready` and always await `close()` in `finally`. There is one canonical native
surface, `.api`, on the common device. Native prediction and common getters use
the same connection/lease. Concurrent native operations fail `busy` without
queuing, training twice, or closing a healthy operation. Common profile reads are
independent of the gaze reader. If a native calibration/prediction already owns the
connection, the common gaze reader waits with the existing bounded empty-pull
backoff;it does not fault-close the other operation or queue another SDK cycle. There is no arbitrary SDK method dispatcher that
can replace the callback, start another loop, acquire another camera, or overwrite
the owned regression.

`WebGazerReading` contains:

- `source`: exact host `targetUserId`, `connectionId`, `deviceId`, `transport` identity.
- `kind:'webcam-gaze-estimate'`, `sequence`: zero-based accepted reading number.
- `prediction`: native `{x, y, eyeFeatures:{left, right}, all:[{x, y}|null]}` or `null`.
- `elapsedTimeMs`, `clockId:'webgazer-begin-ms'`: upstream callback time since SDK
  `begin`, sampled **before** asynchronous inference. This is not UTC, exposure time,
  media time, or the time the result becomes available.
- `receivedTimeMs`: parent `performance.now()` on receipt, a separate clock.
- `viewport:{width, height, devicePixelRatio}`: current parent layout viewport in CSS
  pixels; DPR is provenance, not a multiplier applied to prediction coordinates.
- `trackerPositions`: latest native `[x, y, z]` camera/model-pixel triples or `null`.
  These can remain stale after face loss. They are not gaze, 3D world coordinates,
  iris measurements, or a confidence proxy.
- `calibration`: `null`, or the requested target, `recordRequested:true`, and native
  click counts before/after. Counts saturate at 50; move rows do not increment the
  click count. The receipt does not assert a new row, fixation, or valid gaze.

Each eye has original `imagex`, `imagey`, `width`, `height` and a `patch` snapshot:
`{width, height, data:Uint8ClampedArray, colorSpace?}`. Bytes are native RGBA crops,
not compressed images or reconstructed pupil features. All documented callback
fields and the single selected regression's `all` output remain available. Native
floating values, including -0 and nonfinite model outputs, are preserved; no
clamping, unit conversion, display-dot smoothing, or invented validity bit is applied.
Treat nonfinite outputs as unavailable for application calculations. `null` is
returned as an observation rather than an endless wait for a trained face.

The SDK retains eye patches in its training ring. health-codec copies those pixels
once before transfer and never detaches that native history. The frame transfers
exact owned buffers; parent validation/common projection reuse those arrays.
Keeping an earlier reading across a later inference is safe. Mutating the returned
arrays remains the consumer's responsibility. Calibration logs preserve the SDK
ring's physical array order; no invented chronological reordering occurs after
wraparound. The SDK doesn't include capture timestamps/viewports in those rows.
Reset and recalibrate after changes to viewport size/zoom, video geometry, camera,
head pose, or user when appropriate for your application; no silent remapping of
existing rows is attempted.

## Runtime deployment and execution

The source contract is pinned to the public
[3.5.3 package](https://www.npmjs.com/package/webgazer/v/3.5.3) and
[source commit b12701d](https://github.com/brownhci/WebGazer/tree/b12701dd7b6d7b00d4b8dbebf87fdec840c24999).
Host that release's `dist/webgazer.js` and its complete
`dist/mediapipe/face_mesh/` directory as optional static assets. SDK scripts,
FaceMesh WASM, data and graph files are loaded only when the session starts. No CDN,
package manager, cloud account, API key, or WebGazer service is selected automatically.
The bundle exposes no trustworthy release marker; `sdkContract` records the
expected contract and `observedSdkVersion` remains `null`. The host must pin/check
its deployed bundle and assets; audit metadata is not remote attestation.

This SDK is DOM-dependent. The owned **same-origin frame** isolates its singleton,
video/canvas elements, listeners, training state and lifetime. It is trusted application
code, not a security boundary against a malicious SDK. It shares the browser's main
thread and origin storage; it is **not** a Web Worker, OS process, or CPU offload.
Inference pauses after the one startup warmup and each demanded cycle. Only pending
animation callbacks inside this owned frame are tracked/cancelled after the SDK's
cycle settles, so its queued loop cannot race the next demand. No host animation
callback is replaced or cancelled. Video capture can continue while inference is
idle until disconnect; the adapter does not process/record every camera frame.

Supported regressions are `ridge` (default) and `weightedRidge`; native Kalman
filtering is explicitly `applyKalmanFilter:true` (default false). There is no second
health-codec smoother. Upstream `threadedRidge` has a hardcoded relative worker
URL, shared weight state and no exposed owned-worker teardown; it is excluded from
this baseline rather than presented as safe worker offload. Multiple/custom
regressions/trackers, continuous SDK callbacks, interactive preview overlays, static
video overrides, arbitrary SDK plugins, persistence and external model restore are
outside this selected route. The separate [MediaPipe adapter](../../../docs/motion/MEDIAPIPE.md) uses
a real module worker for its supported landmark tasks; it is not a WebGazer gaze
model or a way to reuse WebGazer calibration across backends.

Browser HTTPS/localhost, DOM, MessageChannel, camera permissions and SDK-compatible
WebGL/WASM are required. Audio is always false. Default video hints are640 × 480,
ideal 10/max 15 fps, facingMode user. `video` accepts a copied, bounded
`MediaTrackConstraints` tree; browsers may choose different dimensions. Track
settings and the decoded video dimensions are checked against the pixel limit.
Higher resolution increases inference/crop/transport cost. Existing host video
tracks, SDK globals and DOM are never adopted. Each new session owns a new runtime
and camera; use one device handle for consumers that should share acquisition.

The default iframe uses `srcdoc` and a module script importing
`health-codec/local/webgazer-frame`. Its emitted bootstrap URL is beside the public
client. With a bundler, emit that bootstrap module explicitly and pass
`bootstrapUrl`, or provide `frameUrl` for a same-origin hosted HTML page:

```html
<!doctype html>
<script type="module" src="/assets/health-gaze-frame.js"></script>
```

```js
// health-gaze-frame.js:bundle this as the explicit frame entry.
import { serveWebGazerFrame } from 'health-codec/local/webgazer-frame';

serveWebGazerFrame();
```

```js
webGazerDevice({
  source,
  runtime,
  frameUrl: new URL('/health-gaze-frame.html', location.href),
});
```

The bootstrap import is inert; it must be invoked inside the child document. A
custom `frameUrl` is useful when CSP prohibits the default inline module script.
Configure the host's CSP/frame-src/script-src and Permissions Policy for these
explicit assets/camera. Cross-origin frame URLs are rejected. Parent/source/origin
are checked before a private transferred MessagePort is accepted; commands do not
use a public general-purpose window-message RPC. Frame/SDK URLs must be HTTP(S)
without URI credentials. Sandbox policies that remove the frame's same-origin
identity/camera permission are not supported by this route.

## Ownership, limits and failure

| Bound                                        |       Default |       Allowed maximum |
| -------------------------------------------- | ------------: | --------------------: |
| Startup/operation deadline                   |       30000ms | 120000ms (minimum100) |
| Cleanup grace                                |        1000ms |    5000ms (minimum10) |
| Estimated raw result/log bytes               |          8MiB |   64MiB (minimum1KiB) |
| Decoded camera area                          | 2073600pixels |        16777216pixels |
| Native prediction regressions                |             1 |                     1 |
| Tracker positions                            |           478 |                   478 |
| Native click log                             |            50 |                    50 |
| Pending native operation / inference backlog |         1 / 0 |                 1 / 0 |

Result limits include copied eye pixels and bounded structure accounting, not
JSON/base64 transport expansion, total SDK/WASM/GPU heap, browser capture buffers, or
readings the application keeps. Eye dimensions are bounded to 8192 each;pixel span
must exactly match RGBA geometry. Calibration requests, SDK outputs and constraints
reject unknown fields, sparse arrays, accessors, shared buffers and invalid ownership
spans as appropriate. Chromium's memoized native `ImageData.data` data property is
handled without executing caller-supplied accessors. Error codes expose no raw
camera error text, URLs, training pixels or credentials.

Aborts/deadlines/backend/format/capacity errors close the owned session. A `busy`
or rejected local target does not disturb a healthy operation. Cleanup stops every
captured owned track, removes SDK mouse/callback hooks, pauses inference and invokes
SDK `end` after active startup/inference settles. This fixes the upstream `end()`
behavior that leaves its video stream running. The parent waits only its configured
grace, then removes the frame and closes its port even when startup/model work hangs.
A browser permission prompt cannot be forcibly dismissed; a late grant is stopped
inside the owned frame when it still exists, and frame destruction tears down its
browsing context.

`close()` reports `forced`, `frameRemoved`, `cameraTracksStopped`, and
`runtimeEndCalled`, plus a sanitized failure code when applicable. Cleanup fields
are `null` if the frame did not acknowledge them. Frame removal is not a hardware
release acknowledgment, immediate graphics-memory reclamation, or a process-exit
confirmation. SDK `end` may be unavailable before failed permission/startup creates
its DOM; that is reported as false. No `clearData()` is called:upstream clears the
origin's shared localforage store. Persistence is disabled before `begin`, and
training reset uses only owned in-memory regressions.

## Evidence and remaining acceptance

Focused tests cover strict snapshots/config/expected types, one-cycle demand,
native calibration timing, busy ownership, close during active inference, limits,
native patch lifetime and missing data. The optional browser proof executes
the actual 3.5.3 bundle/FaceMesh assets in headless Edge 156 with synthetic portrait
camera streams and Chromium's synthetic camera. It exercises positive 468-point
tracking/gaze, both regressions/Kalman, common raw identity/streams, two independent
sessions, no idle inference/no host mouse training/no localforage persistence,
reset, late permission cleanup, capacity, deadline and invalid-frame failures. It also
installs the actual core tarball offline with no workspace links or optional
backends. [The recorded report](../../../evidence/reports/webgazer-browser-validation.json) identifies these
separately from physical acceptance. No actual webcam/user calibration accuracy,
medical validity, mobile/Safari/Firefox support, hardware GPU or sustained performance
is claimed by this proof. Those remain priority 1, last.

Run `node --test tests/webgazer.test.mjs` after the normal core build. Optional
browser proof requires already-present Playwright-Core/browser and an audited SDK
asset folder: set `HEALTH_CODEC_WEBGAZER_TOOLS` and
`HEALTH_CODEC_WEBGAZER_ASSETS`, then run
`node scripts/check-webgazer-browser.mjs webgazer-browser-validation.json`.
The asset root has `package/dist` from the pinned tarball and adjacent
`../mediapipe-audit/portrait.jpg` from the existing dev-only portrait fixture.
These commands do not download/install optional tools/models. Static source facts
can be reproduced with
`python scripts/audit-webgazer-sdk.py <audit-folder> <report.json>`;the audit folder
contains the public registry JSON, tarball and extracted package. The static audit
does not execute the SDK or distribute its source/runtime bodies.

Upstream [WebGazer licensing](https://github.com/brownhci/WebGazer/blob/b12701dd7b6d7b00d4b8dbebf87fdec840c24999/LICENSE.md)
is GPL-3.0-or-later;the host must follow the terms applicable to its optional SDK
deployment. SDK/WASM/weights and vendor source are not redistributed in this API.
[The project README](https://github.com/brownhci/WebGazer/tree/b12701dd7b6d7b00d4b8dbebf87fdec840c24999)
states official maintenance ended in February 2026;the selected, verified contract is
explicit rather than an automatic future-release compatibility promise.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Gaze · Live camera estimates · Core · webGazerDevice

`health-codec/local/webgazer` · [Type declarations](../../../dist/local/webgazer.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `webGazerDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getGaze()` | `result.data.gaze` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('gaze', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('gaze')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('gaze', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `getCurrentPrediction`, `recordScreenPosition`, `getCalibrationData`, `resetCalibration`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof webGazerDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof webGazerDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getGaze']>;
type Reply = Awaited<ReturnType<Device['getGaze']>>;
type GazeData = typeof result.data.gaze;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'gaze'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~
