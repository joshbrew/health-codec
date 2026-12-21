# SenseGlove SGCore native gloves

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/SENSEGLOVE.md) · [API reference and types](#api-reference-and-types)

**Read hand pose and movement from a supported glove.** Connect the vendor runtime and choose the exact glove before reading or requesting feedback.

**External resources** · [SenseGlove API](https://github.com/Adjuvo/SenseGlove-API/tree/31900b320aa0e84cb976ebef976dac6330f73fac)

<details>
<summary>Supported formats and testing limits</summary>

Supplied DK1/Nova/Nova2 SDK transport and native worker

Typed glove/IMU/pose/raw and finite feedback workflow. Host SDK/SenseCom/SGConnect, R1 and physical output acceptance required.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read profile or device status once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Connect the vendor runtime through your own bridge or health-codec-senseglove.

### Profile or device status · Host session · `senseGloveDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/SENSEGLOVE.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `host`, `model`. |
| `setup` | The value passed to the connection function when the driver starts. Include `deviceId`, `hand`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { senseGloveDevice } from 'health-codec/local/senseglove';

export async function runSensor({ options, setup }) {
  const sensor = senseGloveDevice(options);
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
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `model`, `connected`, `hostTimeMs`, `packetsReceivedPerSecond`, `packetsSentPerSecond` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('output', input)`, `device.command('stop')`, `device.command('calibration', input)`, `device.command('sensorMode', input)` |
| `device.api` | `connection` |
| `device.api.connection()` | `close`, `read`, `output`, `stop`, `devices`, `calibration`, `sensorMode` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button. Pass the `activity` stream options as `streamRequest`.

~~~js
let count = 0;
const live = device.subscribe(
  'activity',
  (data) => {
    console.log(data?.model, data?.connected);
    return ++count < 10;
  },
  streamRequest,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('activity', streamRequest)) {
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
}, streamRequest);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `senseGloveDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Setup, expected I/O, model differences and native ownership](../../../docs/haptics/SENSEGLOVE.md).

integration.json owns routes and common-handle pointers. source.json pins the public headers. Runtime files: types.ts, input.ts, host.ts, client.ts, device.ts; public entry health-codec/local/senseglove. Separate optional source package: health-codec-senseglove, never imported by core. No SDK/driver/backend is automatically installed. Selected SDK scope is DK1/Nova/Nova2; R1 and physical/platform acceptance remain explicit.

<!-- generated driver guide -->

## SenseGlove SGCore

Selected source support for the published DK1, Nova and Nova 2 SDK classes. Core import: health-codec/local/senseglove. Optional C++ source: packages/health-codec-senseglove. No native SDK, SenseCom, SGConnect, driver, binary, server, worker or package download is triggered by importing or constructing a definition. The app supplies a matching native runtime and an authenticated transport to the source binding. This is native SDK interop, not a browser BLE decoder or a stock Node addon.

## Setup and minimal workflow

1. Obtain a matching platform SGCore SDK. On desktop, connect the gloves with SenseCom, or explicitly manage your own SGConnect runtime. On Android the app manages SGConnect using the vendor platform instructions and permissions. The adapter never launches or disposes that shared runtime.
2. Build the optional native source with your selected SDK headers/library. Instantiate one Service for that SDK. It owns one worker for all selected gloves.
3. Expose the eight typed request handlers through your existing local IPC, native bridge, HTTP or socket transport. Preserve numeric values, nullable out-parameters and typed bytes; authenticate callers, bind session tokens to the caller, and revoke owned tokens when a receiver disconnects. The native package README gives the exact mapping.
4. Discover the selected supported classes through host.devices(). Select an exact SDK deviceId, model and handedness. There is no implicit first glove, hand fallback, private IPC-address guess, automatic calibration, motor test or pairing prompt.
5. Start the common handle, read native hand activity, and submit explicitly authorized output. Inspect calibrationState/instruction and sensorState before interpreting tracking. Use explicit reset/end/load-profile commands when your application intends to change calibration.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  createSenseGloveHost,
  senseGloveDevice,
} from 'health-codec/local/senseglove';
import { nativeRpc } from './my-authorized-native-transport.js'; // app implements the typed dispatcher

const host = createSenseGloveHost(nativeRpc);
const available = await host.devices(); // exact SDK identity and reported waveform support
const api = createHealthApi({
  right: senseGloveDevice({ host, model: 'nova2' }),
  // Register another chosen glove or other device definitions here; only selected backends are needed.
});
const right = await api
  .device('right')
  .start({ deviceId: chosenDeviceId, hand: 'right' });
try {
  const reading = await right.getActivity(); // data.activity + original native bridge DTO in raw
  await right.command('output', {
    holdMs: 200,
    forceLevels: [0, 0.2, 0.2, 0, 0],
    squeezeLevel: 0.1,
  });
  await right.command('stop');
} finally {
  await api.close();
}
~~~

The five force values are SDK level fractions ordered thumb to pinky, not newtons or a claim of five independently measured force sensors. Squeeze is Nova 2 strap position fraction, not force. Setup acquires no output and does not automatically calibrate. All submitted managed output completely replaces haptics on the selected glove: it first calls that glove's StopHaptics and checks SendHaptics/connectivity, then queues the requested channels and sends them. Therefore your application must own that glove's output; the SDK cannot identify and cancel only one foreign application's contributions. No global DeviceList.Dispose, global SGConnect shutdown or other-device stop is used.

## Typed data, raw results and model distinctions

Concrete model literals retain their sensor output types in getters, commands and native connection hints. Nova 2 accepts squeeze; a DK1 definition rejects squeeze in TypeScript and at runtime. Native booleans are retained, including false queue/send/mode results; the wrapper never retries a cue or changes to a different actuator.

| Data | Contents and interpretation |
| --- | --- |
| Profile | Exact deviceId, hand, SDK deviceType, hardware/firmware strings and numeric versions, public address/index/connection type, wireless/battery flags, runtime/backend versions, and the eight actual SupportsCustomWaveform results |
| SDK model/geometry | Original GetGloveInfo and BasicHandModel serialization strings; preserved as SDK text, not assigned an invented JSON/firmware schema |
| HandPose | isRight, joint positions, XYZW joint rotations, hand-angle vectors, uncapped native normalized-flexion values, original SDK serialization. Normally positions/rotations are 5x4 and hand angles 5x3, ordered thumb to pinky and proximal to distal |
| DK1 sensor data | Every public sensor-data getter: nested sensorAngles, flattened angleSequence, parsed count, IMU quaternion/parsed flag, SDK text and serialization |
| Nova sensor data | Native vector sensorValues, sensorState, parsed count, IMU/parsed flag, battery level/charging, SDK text and serialization |
| Nova 2 sensor data | Nested vector sensorValues, sensorState, parsed count, IMU/parsed flag, battery/charging and SDK text. It has no public SensorData. Serialize in the pinned header, so none is fabricated |
| DK1 GlovePose | Separate exoskeleton joint positions/rotations, gloveAngles, thimble positions/rotations, totalGloveAngles and serialization; not merged with anatomical HandPose |
| Normalized input | Actual Nova/Nova2 GetNormalizedInput result. DK1 returns unavailable; this library does not synthesize or normalize it |
| Runtime status | Connectivity, packets received/sent per second, native calibration state/instruction, battery getter result, charging and the latest owned watchdog/explicit stop receipt/reason |
| Raw sensor bytes | Optional app-supplied RawSensorReader result, copied as Uint8Array. Without that reader the stock binding returns unavailable, not guessed bytes |

Native getter/out-parameter results use a discriminated union: ok:true with the actual value, or ok:false with value:null. Parsed counts, enum numbers, sensor-state flags, negative battery sentinels and native IEEE754 values are retained. A successful sensor read can still contain imuParsed:false; inspect the flag. The nullable rawSensor field is distinct from SDK pose/model serializations. The public SGDevice IPC address is protected in the pinned SDK: profile.ipcAddress is explicitly null. No protected-member casts, guessed IPC names, or unbounded SGConnect char-buffer reads are used.

Positions in HandPose follow the native wrist-relative millimeter coordinate system; angles are native radians and rotations remain native XYZW. There is no automatic world-space wrist tracking: Nova 2 relies on a separate tracking source. Sensor values can represent raw or normalized data depending on sensorState; they are not universally relabeled as radians. sensorMode raw/normalized is an explicit Nova 2 SDK command. This SDK reads latest values; pose, IMU, sensor and raw-reader calls are separate reads and do not establish one simultaneous acquisition.

hostTimeMs is the native host steady clock at completion of the read. It is not UTC, hardware sample time, sample index, or a guarantee of fresh data. The common coordinator separately supplies its receipt time. Repeated latest values and missed intermediate samples are possible. No sample rate, dropped-packet total, accelerometer, world pose, patient identity or activity classification is inferred. The activity metric is this native hand/sensor frame.

The bridge snapshots replies and retains additional plain DTO fields. It rejects accessors/unsupported objects and malformed structural contracts. Reply limits: 100,000 values, depth 16, array length 4,096, each string/byte block at most 1Mi units, aggregate strings/bytes 4Mi units. Float NaN/Infinity remain floats where the native fields are floats. An HTTP/JSON transport must use a lossless typed-number/byte encoding, such as the existing health-codec wire contract; ordinary JSON.stringify changes nonfinite values and typed bytes. The C++ DTO-to-wire mapper is part of your chosen transport.

## Streaming, callbacks and concurrency

~~~js
for await (const result of right.stream('activity', { intervalMs: 20 })) {
  if (result.status === 'ok')
    await onFrame(result.data.activity, result.raw);
  // Break to stop this stream; disconnect/close when the session is no longer needed.
}
~~~

The interval is explicitly selected, 1..60,000 ms; SDK latency and consumer work add to it. There is no polling before a stream is requested and no prefetch or timer while a result is yielded. Waiting for your callback provides backpressure. Abort cancels a pending cadence wait immediately. Stream cancellation does not extend output holds. This is a pull of latest SDK values, not a lossless hardware event subscription. The app may instead publish selected native reads from its own gateway callbacks.

Default maximum in-flight operations per selected glove is 4, configurable 1..16 through maxPendingRequests. This allows feedback alongside tracking; the native worker serializes SDK calls. The canonical haptics owner retains its default of one for other protocols. There is no unbounded JS queue. Different exact gloves can share one canonical host/dispatcher and native worker. Reuse createSenseGloveHost with the same RPC object; creating facades does not establish independent physical ownership.

Direct use is connectSenseGlove(options,{deviceId, hand}, signal), then read/output/stop/devices/calibration/sensorMode/close. The common definition's api.connection() returns it. connection.api.host retains the concrete host and, with createSenseGloveHost, its full typed rpc extensions. A custom native feature can use Service.withNative on the same owner thread; examples are in the native README. Native SDK functions remain available to the embedding application, without a second alias.

## Output, duration, stop and ownership contracts

An output contains holdMs plus forceLevels, vibrationLevels, Nova2 squeezeLevel and/or up to eight unique-location custom waveforms. Logical finger arrays have exactly five finite 0..1 values. They do not imply equal hardware resolution; the SDK can implement on/off force and return false for unsupported requests.

Waveforms retain amplitude, EWaveformType1..6, attack/sustain/decay seconds, start/end Hz, frequency-switch time/factor and positive repeatAmount. Published Nova limits are enforced before I/O: amplitude0..1; attack/decay0 or 0.01..1s; sustain0.01..1s; frequencies10..500 Hz; switch fraction0..1; factor1..3 with switched frequency within500 Hz. Repeats1..10,000; total requested time must fit holdMs. Managed infinite/zero-repeat effects are rejected. SDK per-motor validation can change a waveform: every sent waveform returns its actual effective getters, infinite flag, effect time, total time, frequency-jump flag and native send boolean. No common intensity-unit conversion is applied.

Receipts retain replacement-stop, each queue result, send result, per-waveform effective data and rollback-stop. accepted:true means the selected SDK operations reported success; physicalOutput remains unknown. An unsuccessful stage stops further wave dispatch and requests rollback on that glove. It is not retried. stop reports StopHaptics invocation, actual SendHaptics result and connected-state observations. sdk-stop-dispatched means software submission to SenseCom, not hardware acknowledgement.

Defaults: request timeout5,000 ms, close timeout2,000 ms, maxHoldMs5,000 ms and idleTimeoutMs15,000 ms; configurable 1..60,000 ms. The host must enforce equal or stricter hold/idle bounds and report nativeWatchdog:true. The native worker waits until work or a deadline; it does not spin or poll idle devices. Hold expiry stops owned output independently of JavaScript and keeps a clean session available. Reads renew only idle lifetime, never output lifetime. Idle expiry, receiver revocation and shutdown end sessions. A paused consumer can therefore outlive its native idle lease: explicitly disconnect then start fresh when resuming; start alone reuses common readiness.

One native SDK owner worker serves up to 16 sessions, with 64 ordinary jobs and reserved close/revocation. An SDK provider is owned by one service; device-ID leases span services in the same linked module. Native output validates inputs again, rechecks identity/connectivity/expiry and guards each queue/send. Close revokes admission immediately, even when an ordinary request is blocked or the queue is full, and stops dirty output before releasing its resource. A failed or disconnected stop retains a resource quarantine with no timed unlock. Recent128 native close receipts are retained; the JS connection caches its own close result indefinitely. Each JS host retains at most 128 active or unconfirmed device scopes. Confirmed cleanup retires a scope only after all earlier native work settles; a late acknowledgement can retire it later. Cleanly closed IDs do not consume a lifetime quota, and stale close calls cannot release a newer owner. This bookkeeping limit is separate from the native worker's16-session limit.

Aborting or timing out an in-flight managed native operation closes that device scope, including other pending operations. Ending a stream at a yielded frame leaves the device open; abort during its cadence wait ends only the stream. Inspect closeResult and disconnect/start after a scope closes.

The native watchdog runs on the SDK owner thread, not a hard real-time hardware controller. A blocked vendor SDK call cannot safely be interrupted; cleanup runs when it returns. Native destruction joins that worker. Process loss, OS scheduling, Bluetooth/SenseCom failures, independent SDK copies and external applications require real-runtime/physical acceptance. No software receipt claims otherwise. The embedding transport must authenticate and scope every token, use a cryptographically random service nonce, revoke caller-owned sessions on loss, and authorize output/calibration separately from reading. No server or account permissions are silently granted by this entry.

## Source and acceptance

Pinned public SDK: [Adjuvo/SenseGlove-API](https://github.com/Adjuvo/SenseGlove-API/tree/31900b320aa0e84cb976ebef976dac6330f73fac), commit31900b320aa0e84cb976ebef976dac6330f73fac. Exact headers, hashes and proof scope are in src/integrations/senseglove/source.json and senseglove-audit.json. Also reviewed the [official native introduction](https://senseglove.gitlab.io/SenseGloveDocs/native/core-api-intro.html), [architecture](https://senseglove.gitlab.io/SenseGloveDocs/native/core-api-arch.html) and [hand-pose guide](https://senseglove.gitlab.io/SenseGloveDocs/native/handpose-core.html). Header method names take precedence over older QueueCmd examples.

R1/Rembrandt is marketed in current vendor documentation but has no class/device enum in this pinned public SDK. Its exact native contract remains an explicit follow-up; no R1, all-firmware, native Node addon, stock gateway, mobile-runtime or physical acceptance is claimed. Source proofs use original JS fixtures and actual native owner threads, plus compilation against vendor headers. They do not run the vendor SDK or hardware. No vendor SDK headers/binaries, SenseCom, SGConnect, recording or credential are redistributed.

Development checks: build, check-senseglove-tests.mjs, check-senseglove.mjs --bundles, check-senseglove-browser.mjs and check-senseglove-installed.mjs. For the native check set HEALTH_CODEC_SENSEGLOVE_INCLUDE_DIR to your matching include directory; no download occurs. The recorded audit guard is check-senseglove.mjs. Source-package boundaries are checked with --source-package. Browser and installed checks use the existing explicit host Playwright/TypeScript development paths.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · Host session · Core · senseGloveDevice

`health-codec/local/senseglove` · [Type declarations](../../../dist/local/senseglove.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `senseGloveDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('activity', callback, streamRequest)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('activity', streamRequest)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('output', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stop')` | Check `status` before using the command’s `data`. |
| `await device.command('calibration', input)` | Check `status` before using the command’s `data`. |
| `await device.command('sensorMode', input)` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `close`, `read`, `output`, `stop`, `devices`, `calibration`, `sensorMode` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof senseGloveDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof senseGloveDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof senseGloveDevice>;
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
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
