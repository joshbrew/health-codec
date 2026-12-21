# Tobii Pro screen tracker SDK dictionaries

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/TOBII-PRO.md) · [API reference and types](#api-reference-and-types)

**Read gaze and pupil measurements from a screen tracker.** Choose the tracker in the Tobii Pro SDK or use the Python host with the matching SDK.

**External resources** · [Tobii Pro SDK](https://developer.tobiipro.com/tobiiprosdk/eyetrackercompatibility.html)

<details>
<summary>Supported formats and testing limits</summary>

Screen tracker SDK2.1 source and optional isolated Python host

Synthetic acquisition/discovery/control/calibration/worker baseline checked. SDK/license/runtime and physical tracker acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Profile or device status](#setup) | App-supplied data · Core | Read, subscribe, save messages |
| [Profile or device status](#option-1) | Host session · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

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

### Profile or device status · App-supplied data · `tobiiProSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/TOBII-PRO.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`, `serial`, `address`, `streams`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tobiiProSourceDevice } from 'health-codec/local/tobii-pro';

export async function runSensor({ options }) {
  const sensor = tobiiProSourceDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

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

**What you should see** · The console shows the reading under `profile`. Look for `packageVersion`, `sdkVersion`, `pythonVersion`. The connection closes after the read.

To try gaze, change `device.getProfile()` to `device.getGaze()` in the task. Look under `result.data.gaze`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Gaze | `device.getGaze()` | `'gaze'` | `result.data.gaze` | `records`, `stream`, `clock` |
| Pupil | `device.getPupil()` | `'pupil'` | `result.data.pupil` | `unit`, `records`, `clock` |
| Video | `device.getVideo()` | `'video'` | `result.data.video` | `records`, `stream`, `clock` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `records`, `stream`, `clock` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `packageVersion`, `sdkVersion`, `pythonVersion`, `streams`, `queuePolicy` |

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
const live = device.subscribe('profile', (data) => {
  console.log(data?.packageVersion, data?.sdkVersion);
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
  for await (const reading of device.stream('profile')) {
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

[API reference and types for `tobiiProSourceDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Profile or device status · Host session · Node · tobiiProDevice</summary>

### Profile or device status · Host session · `tobiiProDevice`

#### Setup

**Node host** · `health-codec-node` requires Python with the compatible Tobii Pro SDK.

[Find the connection settings and examples](../../../docs/motion/TOBII-PRO.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `serial`, `source`, `pythonExecutable`, `address`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tobiiProDevice } from 'health-codec-node/tobii-pro';

export async function runSensor({ options }) {
  const sensor = tobiiProDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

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

**What you should see** · The console shows the reading under `profile`. Look for `packageVersion`, `sdkVersion`, `pythonVersion`. The connection closes after the read.

To try gaze, change `device.getProfile()` to `device.getGaze()` in the task. Look under `result.data.gaze`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Gaze | `device.getGaze()` | `'gaze'` | `result.data.gaze` | `records`, `stream`, `clock` |
| Pupil | `device.getPupil()` | `'pupil'` | `result.data.pupil` | `unit`, `records`, `clock` |
| Video | `device.getVideo()` | `'video'` | `result.data.video` | `records`, `stream`, `clock` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `records`, `stream`, `clock` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `packageVersion`, `sdkVersion`, `pythonVersion`, `streams`, `queuePolicy` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stats`, `close`, `metadata`, `read`, `getSystemTimeStamp`, `getAllGazeOutputFrequencies`, `getGazeOutputFrequency`, `setGazeOutputFrequency`, `getAllEyeTrackingModes`, `getEyeTrackingMode`, `setEyeTrackingMode`, `getDisplayArea`, `setDisplayArea`, `setDeviceName`, `retrieveCalibrationData`, `applyCalibrationData`, `applyLicenses`, `clearAppliedLicenses` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.packageVersion, data?.sdkVersion);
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
  for await (const reading of device.stream('profile')) {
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

[API reference and types for `tobiiProDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID:`tobii-pro`. [Guide](../../../docs/motion/TOBII-PRO.md). [Route inventory](integration.json). [Coverage](../../../evidence/coverage/tobii-pro-coverage.json).

[Types](types.ts),[bounded dictionary validation](codec.ts) and [common adapter](device.ts) expose gaze/pupil/profile plus selected GIF/auxiliary callback batches without a browser backend import. [Optional Node client](../../../../health-codec-node/src/integrations/tobii-pro/client.mjs)/[Python helper](../../../../health-codec-node/src/integrations/tobii-pro/bridge.py) own SDK2.1 subscriptions,exact serial/address,aggregate queue budgets,integrity guards and acknowledged cleanup through the existing canonical wire process transport. Vendor SDK/Python/driver are installed separately,never shipped or implicitly downloaded.

Tobii selected PythonSDK2.1 baseline3/3 audited. [Final audit](../../../evidence/audits/tobii-pro-audit.json) records all15EyeTracker methods,2module functions/__version__,18subscriptions,5methods per calibration class,SDK model/platform/runtime limits,18source hashes,73focused checks,strict types,real offline two-package install and synthetic demand throughput. No refresh alias/private SDK call or automatic reconnect. Built-in metadata is the admitted setup descriptor. Partial receive buffers release after close,including forced cleanup. SDK/device/platform acceptance remains priority1,last;priority4 EyeLink next.

<!-- generated driver guide -->

## Tobii Pro screen tracker acquisition

`health-codec/local/tobii-pro` owns the browser-safe dictionary types, validation and common adapter. `health-codec-node/tobii-pro` adds an **optional isolated Python SDK helper**. Importing or registering either entry does not start a process, discover hardware, install a dependency or alter a tracker.

All three tracked Tobii increments are audited complete for the selected Python SDK2.1 scope:acquisition, explicit discovery/configuration/licenses/calibration, and the final capability/backend/lifecycle/performance audit. [Final audit](../../../evidence/audits/tobii-pro-audit.json). This is separate from [Tobii Glasses 3](../../../docs/motion/TOBII-GLASSES3.md). No blanket consumer Eye Tracker5, EyeX, model, firmware or platform compatibility is claimed.

## Few-line workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { tobiiProDevice } from 'health-codec-node/tobii-pro';

const eyes = createHealthApi({
  eyes: tobiiProDevice({
    pythonExecutable: 'C:/Python310/python.exe',
    address: 'tet-tcp://selected-tracker',
    serial: 'SELECTED-SERIAL',
    source: {
      targetUserId: 'owner',
      connectionId: 'session',
      deviceId: 'selected-tracker',
      transport: 'native',
    },
  }),
}).device('eyes');
await eyes.start({});

try {
  for await (const r of eyes.stream('gaze')) {
    if (r.status === 'ok') saveGaze(r.data.gaze, r.raw);
  }
} finally {
  await eyes.disconnect();
}
```

The host supplies an explicit existing Python executable with `tobii-research==2.1.0` installed separately. The audited public wheel is CPython3.10/Windows-x64; actual SDK/hardware and other-platform acceptance remain unverified. The helper uses the documented SDK dictionaries, not a reverse-engineered radio protocol. No vendor code, binary, driver, license key or SDK is shipped. The public SDK's own license and model/feature entitlements remain applicable. Startup never applies a license, calibration, frequency, mode, display geometry or device-name change.

`address` is an exact SDK `tet-tcp://` or `tet-usb://` URI. Both it and `serial` must match the tracker returned by the SDK. There is no first-discovered-device fallback. Serial/address/source/runtime/options are snapshotted at registration; common setup accepts only `{}`/undefined. The serial lease is exclusive within the Node process until the child actually exits, including after forced-close deadlines. It is not a cross-process/device-wide lock or cryptographic identity check. Host-assigned ownership is never derived from a reported serial or gaze sample.

For direct use, `createTobiiPro(options)` returns a session immediately:await `.ready`, then use `.metadata()`, `.read(stream)`, `.stats()` and `.close()`. Native access through a common handle is `.api.connection()`; `.api.lastCloseResult` preserves the close receipt. Only registered streams may be read. One process request is active at a time; overlapping direct native requests reject busy. A native call also consumes data independently of the common reader, so applications should select one consuming workflow.

## Typed data and common getters

Default `streams:['gaze']` exposes `getGaze()`, `getPupil()`, `getProfile()` and their streams. Literal stream registration determines the other getter hints:

| SDK selection | Common handle | Preserved native dictionary fields |
| --- | --- | --- |
| `gaze` | `getGaze()`, `getPupil()` | Both eyes' ADCS2D gaze, UCS3D gaze points/origins, pupil diameter and all six validity flags; device/system timestamps. |
| `eyeOpenness` | `getEvents()` | Left/right openness in mm and individual validity plus device/system timestamps. No inferred blink state. |
| `externalSignal` | `getEvents()` | Native TTL value, change type and device/system timestamps. |
| `timeSynchronization` | `getEvents()` | Device timestamp and system request/response timestamps; no second drift-correction algorithm. |
| `userPosition` | `getEvents()` | Both normalized3D guide positions/validity; this callback has no sample timestamp. |
| `eyeImages` | `getVideo()` | Original GIF bytes, camera/region ID, top/left offsets, image type and native timestamps. No pixel decode or resize. |
| `notifications` | `getEvents()` | All 11 SDK2.1 notifications:calibration enter/leave/change, connection lost/restored, display/frequency/mode change, faults, warnings, buffer overflow; all raw extension fields. |
| `streamErrors` | Native fault evidence | SDK source/error/message/system timestamp; fatal diagnostic, not a successful healthy event. |

Example selection:`streams:['gaze','eyeImages','externalSignal','userPosition'] as const`. Unsupported declared capabilities or rejected SDK subscriptions fail startup; features are not silently removed. Actual availability/licensing depends on the selected tracker. Metadata retains all reported capabilities and SDK/runtime/model/firmware strings rather than a guessed compatibility table.

Gaze/video/auxiliary results are `TobiiProBatch<S>`: `{source,stream,records,clock}`. Every record retains `{stream,subscription,sequence,data}`. `data` is a bounded snapshot of the original `as_dictionary=True` callback, including unknown fields, NaN, Infinity, negative zero, int64 and original image bytes. SDK tuples become wire arrays. No eye averaging, validity filtering, coordinate clamping, imputation, resampling or sample-timestamp substitution occurs. The helper admission `sequence` is strictly increasing across callbacks; it is not a hardware sequence or proof of device continuity.

`getPupil()` projects `{unit:'mm',source,clock,records:[{sequence,deviceTime,systemTime,left,right,leftValidity,rightValidity}]}` while `raw` retains the complete peer-eye gaze dictionary. Each gaze/pupil request drains **new** samples from the same source; there is no replay cache. Consume gaze directly when both gaze and pupil are needed from the same sample. `getProfile()` returns the built-in helper's admitted initial identity/capability descriptor without draining gaze or polling the SDK. SDK setters can update their own cached fields; the admitted session snapshot remains stable. Use fresh discovery or an explicit reopen for a new descriptor. There is no invented refresh method or automatic reconnect. Auxiliary `getEvents()` drains the selected non-gaze/non-image queues round-robin and returns their native batch; it does not invent point events/timestamps for user-position data or translate to a shared clock.

Coordinates follow the SDK's explicit frames:ADCS has normalized top-left(0, 0)/bottom-right(1, 1); UCS is millimeters at the tracker front, x toward the user's right, y up, z toward the user. Pupil and eye-openness values use mm. Invalid flags, off-display values and nonfinite numbers remain available unchanged.

The SDK timestamps are microseconds from arbitrary native device/system clock origins, not Unix time. Safe integers remain numbers; larger signed 64 values remain bigint through the canonical wire. `clock` declares `{unit:'us',device:'sdk-device-clock',system:'sdk-system-clock',epoch:null}`. Source connection IDs distinguish host sessions. No `Date`, milliseconds conversion, epoch inference, blink inference or clock reset repair is added. The SDK's own synchronization data and correction remain visible native behavior.

## Explicit discovery,configuration and calibration

`findTobiiPro({pythonExecutable,bridgePath?,maxDevices?,timeoutMs?,closeTimeoutMs?,signal?})` performs one SDK enumeration in an isolated helper. It returns `{devices,packageVersion,sdkVersion,pythonVersion,complete:true,close}` only after clean release and process exit. `devices` retain the SDK's order and duplicate entries, all identity/capability fields and no inferred owner. Default `maxDevices` is 64, hard 256; aggregate descriptor graph is capped at 1 MiB. Discovery does not subscribe, apply settings, calibrate, claim a serial lease or select the first device.

```ts
import { findTobiiPro, createTobiiPro } from 'health-codec-node/tobii-pro';

const { devices } = await findTobiiPro({ pythonExecutable });
const matches = devices.filter(
  (d) => d.serial_number === requestedSerial && d.address === requestedAddress,
);
if (matches.length !== 1)
  throw new Error('Choose one unambiguous reported tracker');
const selected = matches[0];
const c = createTobiiPro({
  pythonExecutable,
  address: selected.address,
  serial: selected.serial_number,
  source,
  controls: ['configuration', 'calibration'], // Trusted host grants;default[] is read-only.
});
await c.ready;

try {
  const supported = await c.getAllGazeOutputFrequencies();
  await c.setGazeOutputFrequency(chosenFrequency);
  await c.calibration.enter('screen');
  try {
    // The application presents this target and waits for the user to focus.
    const status = await c.calibration.collect({ x: 0.5, y: 0.5 });
    const result = await c.calibration.computeAndApply();
    saveCalibrationResult(status, result); // Native failure/partial-eye statuses remain results.
  } finally {
    await c.calibration.leave();
  }
} finally {
  await c.close();
}
```

The same methods live on `eyes.api.connection()` when using the common device. `controls` grants are separate `configuration`, `calibration`, `licenses` values, snapshotted in trusted registration and visible in `metadata().controlPolicy`. They do not imply device capability or SDK entitlement. No write, discovery, calibration or license operation runs automatically at startup. Read-only methods need no write grant. Every native control rechecks exact serial/address before and after the call; identity changes fail the session rather than moving it to a different tracker.

| Native handle method | Expected result / parameters | Write grant |
| --- | --- | --- |
| `getSystemTimeStamp()` | SDK system-clock microseconds, number or exact signed 64 bigint; no epoch conversion | None |
| `getAllGazeOutputFrequencies()` / `getGazeOutputFrequency()` | Complete ordered frequency list / current Hz; duplicates preserved | None |
| `setGazeOutputFrequency(hz)` | Positive finite Hz passed to SDK; void acknowledgement, no clamping/automatic read-back | `configuration` |
| `getAllEyeTrackingModes()` / `getEyeTrackingMode()` | Ordered native mode strings / current string | None |
| `setEyeTrackingMode(mode)` | Exact native mode string, void acknowledgement | `configuration` |
| `getDisplayArea()` | All native `bottom_left`, `bottom_right`, `top_left`, `top_right`, `width`, `height` properties, UCS mm | None |
| `setDisplayArea({bottom_left,top_left,top_right})` | Exactly 3finite UCS3D corners; SDK `DisplayArea` construction, no geometry/axis repair | `configuration` + capability |
| `setDeviceName(name)` | Native device name, including empty string; no control characters, maximum 4096characters | `configuration` |
| `retrieveCalibrationData()` | Original `Uint8Array` bytes or native null; maximum 1 MiB | None |
| `applyCalibrationData(bytes)` | Explicit nonempty original bytes, maximum 1 MiB; void acknowledgement | `calibration` |
| `applyLicenses(keys)` | 1..16binary keys, total<=1 MiB; returns every native failed-license property tree | `licenses` |
| `clearAppliedLicenses()` | Explicit SDK license clear, void acknowledgement | `licenses` |
| `calibration.enter('screen' \| 'monocular')` | Enters one owned native mode; screen capability always required, plus monocular capability for monocular mode | `calibration` |
| `calibration.collect({x,y,eye?})` | Native collection status; finite normalized0..1target. Monocular requires SDK eye name; screen rejects it | `calibration` |
| `calibration.discard({x,y,eye?})` | Explicit SDK discard for the exact target/eye; void acknowledgement | `calibration` |
| `calibration.computeAndApply()` | Complete native result/status and both-eye samples; may apply calibration | `calibration` |
| `calibration.leave()` | One acknowledged exit of this session's active calibration | `calibration` |

`getDisplayArea()` retains the SDK-computed fourth corner and width/height. Native object results are projected using their documented **public property trees**, not private implementation fields:calibration results are `{status,calibration_points:[{position_on_display_area,calibration_samples:[{left_eye:{position_on_display_area,validity},right_eye:{position_on_display_area,validity}}]}]}`. Failed licenses are `{license_key:{key_string:Uint8Array},validation_result}`. Unknown SDK license-reason strings remain available. Keys are returned as caller-owned data; they are not cached in metadata, logged by the bridge or written to disk. No method accepts an arbitrary filename or filesystem path for key/calibration data.

Collection/computation retain `calibration_status_failure`, `calibration_status_success`, `calibration_status_success_left_eye` and `calibration_status_success_right_eye`. A failure status is a result, not an exception or automatic retry. Sample validity distinguishes `validity_invalid_and_not_used`, `validity_valid_but_not_used`, `validity_valid_and_used`. Invalid/NaN/Infinity/negative-zero sample positions remain untouched. Monocular eye names are `selected_eye_left`, `selected_eye_right`, `selected_eye_both`. The host presents/settles stimuli, selects target order, retries if desired and decides whether results are adequate; the bridge invents no target grid, wait, quality score or blink/saccade metric.

All controls share one existing native request slot with acquisition. Concurrent native work rejects busy; no extra command backlog is added. Calibration cannot be entered twice, and collect/discard/compute/leave require an active owned mode. Configuration, license and imported-calibration writes are blocked during that mode; read-only tools and acquisition remain available. Inputs, including binary keys/geometry, are snapshotted before awaiting readiness. Invalid input or missing grants reject locally without changing/closing the tracker. SDK/result/identity failures close the owned helper; writes may already have occurred, so there is no automatic retry or rollback.

Calibration results are capped at 64points and 512total per-point sample records; all samples are included or the whole operation fails. Frequency/mode lists are capped at 256 entries each. Binary inputs/results are capped at 1 MiB, with a1 MiB aggregate license-key bound. The canonical pipe admits bounded frames up to 8 MiB for these explicit binary operations; it preserves bytes rather than routing them through JSON numbers or an application-specific base64 format. Bounds apply before our projection/copy; they cannot prevent the SDK from allocating its own result internally.

Close first attempts to leave any owned active or partially entered calibration, then unsubscribes/releases the helper. An explicit leave that fails is **not automatically repeated**. Close receipts now include `calibrationWasActive` and `calibrationLeft`; forced exit, missing acknowledgement or failed leave stays visible. Successful native leave does not restore the previous calibration/settings/licenses. A control failure can end the helper before a clean close receipt arrives; cleanup is then reported uncertain even when the helper attempted it. Physical/runtime acceptance of these lifecycle paths remains deferred.

The standard remote server keeps setup host-pinned:unmapped client setup fields do not replace the executable, selection or grants. It does **not** expose arbitrary native control methods remotely. In a trusted application/backend, wire only the methods you intend to serve into your existing authorized request handlers; for example:

```ts
// Inside an existing authorized handler for this owner and selected device:
const status = await eyes.api
  .connection()
  .calibration.collect(requestedTarget);
return status; // Or encodeHealthWire(status) when using the canonical wire directly.
```

The SDK remains isolated in its existing helper while your HTTP/socket/business logic stays in the host or existing acquisition worker. This increment adds no network listener, server framework or automatically granted write endpoint.

## Ownership,threading and bounded failure

One explicit child owns the SDK and every subscription. Native SDK callbacks only snapshot/enqueue under a lock; they never write the pipe, perform analysis or call back into the SDK. Native calls/unsubscribe happen on the helper main thread. A raw stdin-reader thread feeds a single-command queue. The existing canonical `health-wire` process transport carries exact numbers/bytes; there is no parallel JSON format, base64 application protocol or native renderer dependency.

| Option | Default / hard limit |
| --- | --- |
| `maxBufferedRecords` | 1024 /8192 aggregate callbacks across all selected queues |
| `maxBufferedBytes` | 8 MiB /16 MiB estimated native dictionary retention; minimum 4096 |
| Per native dictionary | 1 MiB, 32768 values, depth 16; one fatal diagnostic can retain an additional256 KiB |
| `batchRecords` | 64 /64; one demanded batch targets at most 1 MiB estimated native dictionaries |
| Wire frame | Existing8 MiB/4096graph-node/depth 32 fences; no silent truncation |
| `timeoutMs` | 10000 /120000 ms startup or each native request |
| `closeTimeoutMs` | 2000 /30000 ms cleanup/exit grace |
| `leaseMs` | 30000 /60000 ms; minimum 1000 ms idle request lease |

Memory estimates are bounded native retention, not total Python/SDK/JS heap, temporary copies or encoded frame size. Inputs/outputs are snapshotted at the trust boundary; this is not a zero-copy image pipeline. No background pipe drain, application-side sample queue or sample polling timer runs while a result is yielded. Selecting a stream subscribes to it for the session lifetime, so applications must consume selected queues or close; unused streams can overflow. Native `read(stream)` returns null when that queue is empty. Common readers use the existing idle backoff.

The SDK stream-error, connection-loss and buffer-overflow guards are always subscribed **before** acquisition. Their native diagnostic dictionary is preserved on `lastFailure.nativeRecord` and the native/common close receipt when received during acquisition. They fail acquisition rather than returning apparently healthy data. Local queue/format overflow also fails closed. Setup failures may end before a diagnostic can be exposed. No automatic reconnect, retry, drop-oldest or partial healthy-data claim is made. SDK events/guards do not guarantee detection of every physical device loss.

Close unsubscribes the **exact owned callback** from every attempted registration, including partial startup, clears retained queues and releases tracker references. `{subscriptionsStopped,processExited,forced}` distinguishes acknowledged cleanup from uncertainty. A stuck request/cleanup triggers termination of only the owned helper after the grace period; its serial lease remains until actual exit. Idle lease expiry unsubscribes and exits without keeping unused acquisition alive. Native exception text/stacks are not sent over the API; documented SDK stream-error dictionaries remain native data. Cleanup also reports owned calibration exit as described above.

## Browser,server and custom hosts

Register `tobiiProDevice(options)` in an existing `createDevices()` worker/server module, with `setup:{}`. Clients keep the same `start('eyes')`, `getGaze()`/`getPupil()`/`getVideo()`/`getEvents()`/`getProfile()` flow. The browser imports the normal remote API and does not install Python or the SDK. [Server setup](../../../docs/api/SERVER.md) supplies existing authenticated ownership/access controls; this adapter adds no public network listener. `bridgePath` is an optional absolute trusted-host helper override, not a client parameter.

For another native host, use `tobiiProSourceDevice({source,serial,address,streams,connect(signal)})`. Its connection implements `metadata()`, `read(stream)`, `close()`, source and closed/optional ready. The core adapter validates expected ownership, metadata and callback shapes, snapshots outputs and enforces increasing per-stream admission sequences. There is no native SDK/WebBluetooth/WebSerial import in this browser-safe entry. It is an adapter contract, not direct browser support for the Tobii Research SDK.

## Final SDK2.1 boundaries and audit

The [version-specific compatibility list](https://developer.tobiipro.com/tobiiprosdk/eyetrackercompatibility.html) covers Spectrum, Fusion, Nano and Spark. Older X3/X2/TX300/T60/X60 families require earlier SDKs and are outside this pinned2.1 route. Glasses 2/3, Eye Tracker4C/5/5L and VR HMDs are not Pro SDK2.1 routes. Glasses 3 has its own existing integration. Generic or older supported-device pages can describe a broader historic set; the [2.1release notes](https://developer.tobiipro.com/tobiiprosdk/whatsnew.html) and current version-specific list govern this adapter. Reported model strings are retained, not rewritten into a compatibility whitelist.

SDK requirements and our acceptance evidence are distinct:

| Platform/device context | Vendor SDK requirements | Health-codec evidence |
| --- | --- | --- |
| Windows | Python 3.10, Windows 10/11 x64 | Synthetic helper/worker/HTTP/package checks on Windows-x64 with Node 22.18/Python 3.11; vendor binary not executed |
| Linux | Python 3.10, Ubuntu22.04 x64, active avahi-daemon | Host installation and real platform acceptance pending |
| macOS | Python 3.10, macOS13/14 x86_64 or ARM64 | Host installation and real platform acceptance pending |
| Spectrum | Dedicated network runtime for SDK2.x | Runtime/driver/firmware and authorized hardware acceptance pending |

Sources:[vendor platform/binding matrix](https://developer.tobiipro.com/tobiiprosdk/platform-and-language.html), [Spectrum runtime](https://developer.tobiipro.com/commonconcepts/networkruntime.html). The vendor [feature list](https://www.tobii.com/products/software/applications-and-developer-kits/tobii-pro-sdk) limits image/openness features to Spectrum/Fusion and external signals to Spectrum. Actual capabilities, licenses and subscription success still determine availability; no feature is silently synthesized or dropped. Private `_logging_*` internals are outside the public API; public stream errors, faults and warnings are supported.

The pinned wheel surface records2public module functions, `__version__`, all 15EyeTracker methods, 7identity properties, 18subscription constants and 5 methods for each calibration class. The audit tool parses AST names/signatures/constants/source hashes without importing or executing vendor code:

```sh
python packages/health-codec-node/scripts/audit-tobii-pro-sdk.py <audited-wheel> --check
node --test packages/health-codec-node/tests/tobii-pro-audit.test.mjs
```

This caught and corrected an invented `get_sdk_version()` call; the helper now reads the actual SDK `__version__` attribute. The synthetic SDK no longer defines the invented method. The redundant `refreshMetadata` handle was removed without an alias. Stream-specific callback/batch and selected auxiliary output types now discriminate their data and subscription names. Sparse, accessor and extra-property arrays reject without invoking getters; wrong-stream subscriptions, unbounded public snapshot options and invalid reported queue limits reject.

Threaded synthetic callbacks exercise concurrent demand, overflow and acknowledged unsubscribe. The shared optional process transport now releases its partial receive frame/header allocation when close settles and ignores late output afterward. Native `.stats().receiveBufferBytes` reports only those allocations and reaches0 after clean or forced close; it does not measure SDK/process/total heap. Partial-frame/oversize tests and the existing Bertec native/HTTP regressions cover that shared change.

A fresh offline install of actual core/Node tarballs ran public imports, discovery, gaze acquisition, monocular calibration and active-mode cleanup using only an original synthetic SDK. It installed exactly `health-codec` and `health-codec-node`, with no optional backends, workspace links, install scripts or vendor binaries. Reproduce with `node packages/health-codec-node/scripts/check-tobii-pro-package.mjs`.

The [recorded benchmark](../../../evidence/audits/tobii-pro-audit.json) measured6400complete native gaze dictionaries per path after 10warmup batches. The final observed maximum-demand run was6173 records/sec through the native handle and 5002through the common API on this laptop. Node CPU times were500/578 ms respectively; helper CPU was not measured. Earlier observations varied with machine load. This is not paced device timing, loss/jitter, peak-memory or physical throughput acceptance. Raw copying/validation and canonical wire overhead remain intentional trust boundaries, with no extra signal processing or mandatory backend.

```sh
node --expose-gc packages/health-codec-node/scripts/bench-tobii-pro.mjs
```

Remaining gates are explicit host SDK/runtime/driver/feature entitlements and priority 1 real device/model/firmware/platform, clock/loss/sustained-load/recovery acceptance. No consumer SDK, older Pro SDK fallback, clinical inference, automatic license/calibration/retry or remote native write endpoint is claimed.

## Sources,validation and next work

Public field/signature facts were checked against [Python SDK2.1 reference](https://developer.tobiipro.com/tobii.research/python/reference/2.1.0.3-alpha-gd8b35e1b/classtobii__research_1_1EyeTracker.html), [official setup](https://developer.tobiipro.com/python/python-getting-started.html), [coordinate systems](https://developer.tobiipro.com/commonconcepts/coordinatesystems.html), [native timing](https://developer.tobiipro.com/commonconcepts/timestamp-and-timing.html) and the [screen calibration](https://developer.tobiipro.com/tobii.research/python/reference/2.1.0.3-alpha-gd8b35e1b/classtobii__research_1_1ScreenBasedCalibration.html), [monocular calibration](https://developer.tobiipro.com/tobii.research/python/reference/2.1.0.3-alpha-gd8b35e1b/classtobii__research_1_1ScreenBasedMonocularCalibration.html), [binary license-key contract](https://developer.tobiipro.com/tobii.research/python/reference/2.1.0.3-alpha-gd8b35e1b/classtobii__research_1_1LicenseKey.html) and publisher's [2.1.0 wheel](https://pypi.org/project/tobii-research/2.1.0/). The temporary audit wheel SHA256 is recorded in [coverage](../../../evidence/coverage/tobii-pro-coverage.json); it is neither installed nor redistributed. The [current product page](https://www.tobii.com/products/software/applications-and-developer-kits/tobii-pro-sdk) distinguishes model-specific image/openness/external-signal capabilities.

Validation uses independent synthetic SDK callbacks through the actual Python helper/process/wire, common/native getters and acquisition-worker HTTP. It covers both-eye fields, all 8 callback categories, original GIFs, unknown data, nonfinite/int64 values, ownership, queues, partial startup, subscription failure/overflow/loss, abort/deadline, idle expiry and cleanup receipts. Strict public consumers and package/import checks are part of this increment. No vendor runtime/hardware acceptance is claimed; physical checks remain priority 1, last.

Latest audit:23core+50native/helper/HTTP checks=73focused checks, including 10 new audit/resource checks and 13shared Bertec regressions. Strict full core/Node public hints, build/import/package pointers, real offline tarball installation, and pinned wheel public-surface/source hashes checked. No real SDK/hardware execution or runtime dependencies added.

Tobii selected SDK2.1 baseline 3/3 is complete. Next:priority 4 EyeLink. Physical SDK/model/platform acceptance remains priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · App-supplied data · Core · tobiiProSourceDevice

`health-codec/local/tobii-pro` · [Type declarations](../../../dist/local/tobii-pro.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `tobiiProSourceDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getGaze()` | `result.data.gaze` |
| `await device.getPupil()` | `result.data.pupil` |
| `await device.getVideo()` | `result.data.video` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof tobiiProSourceDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof tobiiProSourceDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'gaze'
  | 'pupil'
  | 'video'
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Profile or device status · Host session · Node · tobiiProDevice</summary>

`health-codec-node/tobii-pro` · [Type declarations](../../../../health-codec-node/src/tobii-pro.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `tobiiProDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getGaze()` | `result.data.gaze` |
| `await device.getPupil()` | `result.data.pupil` |
| `await device.getVideo()` | `result.data.video` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `stats`, `close`, `metadata`, `read`, `getSystemTimeStamp`, `getAllGazeOutputFrequencies`, `getGazeOutputFrequency`, `setGazeOutputFrequency`, `getAllEyeTrackingModes`, `getEyeTrackingMode`, `setEyeTrackingMode`, `getDisplayArea`, `setDisplayArea`, `setDeviceName`, `retrieveCalibrationData`, `applyCalibrationData`, `applyLicenses`, `clearAppliedLicenses` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof tobiiProDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof tobiiProDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'gaze'
  | 'pupil'
  | 'video'
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
