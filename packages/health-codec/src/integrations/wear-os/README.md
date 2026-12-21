# Wear OS

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/WEAR.md) · [API reference and types](#api-reference-and-types) · [Example](../../../docs/start/RECIPES.md#wear-os-and-optional-samsung-sensors)

**Collect movement samples from a paired watch.** Run the companion on the watch and use the Android phone bridge to choose an available sensor.

**External resources** · [Wear OS Health Services](https://developer.android.com/health-and-fitness/guides/health-services) · [Samsung ECG sample](https://developer.samsung.com/health/sensor/sample/ecg-monitor.html) · [Sensor permissions](https://developer.samsung.com/health/sensor/guide/permission-request.html)

<details>
<summary>Supported formats and testing limits</summary>

Foreground watch companion → Android Data Layer/phone bridge

Native/emulator and timestamp/queue checks. Actual watch/sensor/permissions and platform acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read motion once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Pair the watch, install the watch app and connect your phone bridge. Use health-codec-wear for the companion implementation.

### Motion · Paired watch session · `wearDevice`

#### Setup

Pair the watch first. Get its node ID from `client.devices()` and check that the watch offers `android.accelerometer`.

| Pass in | Where it comes from |
| --- | --- |
| `client` | The connected client for this device or account. |
| `setup` | The value passed to the connection function when the driver starts. Include `nodeId`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ client, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { wearDevice } from 'health-codec/local/wear/device';

export async function runSensor({ client, setup }) {
  const sensor = wearDevice(
    client,
    { accelerometer: ['android.accelerometer'] },
  );
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      ...setup,
      streams: ['android.accelerometer'],
    });

    // Start task
    const result = await device.getAccelerometer();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `accelerometer`. Look for `channels`, `timestamps`, `valid`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `channels`, `timestamps`, `valid`, `droppedSamples`, `clock` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stop`, `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('accelerometer', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Motion** · Use one watch stream. Subtract the first device timestamp before converting to milliseconds. Check the validity mask and keep the full data for dropped samples and original timestamps.

~~~js
let origin;

const recording = device.record('accelerometer', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.timestamps.length) return;
    origin ??= data.timestamps[0];
    const first = origin;
    const scale = data.clock === 'android-elapsed-realtime-ns' ? 1e6 : 1;

    return {
      clockId: data.clockId,
      timestampsMs: Float64Array.from(
        data.timestamps, t => Number(t - first) / scale,
      ),
      channels: data.channels,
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
let origin;

const recording = device.record('accelerometer', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.timestamps.length) return;
    origin ??= data.timestamps[0];
    const first = origin;
    const scale = data.clock === 'android-elapsed-realtime-ns' ? 1e6 : 1;

    return {
      clockId: data.clockId,
      timestampsMs: Float64Array.from(
        data.timestamps, t => Number(t - first) / scale,
      ),
      channels: data.channels,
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
  for await (const reading of device.stream('accelerometer')) {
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
const live = device.subscribe('accelerometer', {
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
5. Disconnect the session to release watch sampling. Finish an active exercise first if you need its result.

[API reference and types for `wearDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `wear-os`. [Full guide](../../../docs/wearables/WEAR.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native | implemented | [index.ts](native/index.ts), [device.ts](device.ts) | `health-codec/local/wear` |

Common handles: [wearDevice](device.ts) (`health-codec/local/wear/device`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Wear OS and Samsung sensors

The existing common `wearDevice` is also available through the isolated `health-codec/local/wear/device` entry. It delegates to the same implementation/pull coordinator and does not load another profile or native SDK. [Xiaomi Watch2/2 Pro route guidance](../../../docs/wearables/XIAOMI-LOCAL.md) demonstrates explicit nearby selection, capability/permission checks and typed callbacks; it does not establish physical model acceptance. Multi-stream callers should read one native session and dispatch by stream when they must retain every batch; common filtering reports skipped batches in `.api.stats().ignored`.

[Samsung selected software review 3/3](../../../docs/wearables/SAMSUNG-RUNNING.md) covers12 configured tracker routes, including on-demand SpO₂, skin temperature, BIA/MF-BIA and an explicit host-fed running/final-result workflow. [Live profile inputs](../../../docs/wearables/SAMSUNG-LIVE.md), bounded cancellation/cleanup and original fields remain intact. Direct phone SDK and actual proprietary SDK/watch acceptance are still separate gates.

`health-codec/local/wear` is a dependency-free JavaScript client and exact timestamp decoder. The optional sibling [health-codec-wear](../../../../health-codec-wear/README.md) supplies a native Android phone plugin, a foreground Wear OS watch app and separate Android/Samsung acquisition providers. The browser never attempts to call a phone SDK directly. No previous device-decoder package is imported.

## Access and current coverage

| Provider | Streams in this implementation | Requirements |
| --- | --- | --- |
| Android SensorManager | Accelerometer including gravity; separate linear acceleration; gyroscope; magnetometer; pressure; heart-rate estimates | Runtime sensor discovery. Health permission for heart rate. Actual model may omit sensors. |
| Samsung Health Sensor SDK | Continuous accelerometer, heart rate/IBI, three-color PPG, EDA and temperature; exclusive on-demand ECG, PPG, SpO₂, temperature, BIA/MF-BIA; separate exclusive RUNNING sweat prediction | Optional AAR, actual tracker and grants; composition/running need explicit profile. Running also needs host-owned cadence/clock mapping and finish-before-final-read. |

This is **implementation coverage, not a physical-device compatibility claim**. The watch app, phone plugin and native adapter sources compile without Samsung's proprietary AAR. The optional Samsung adapter caches reflected public SDK symbols at subscription startup, keeping vendor classes and binaries out of the base build; no reflective discovery runs per sample. Its runtime contract still requires validation with the real AAR and Galaxy Watch. Missing SDK/service/policy errors are explicit. Nothing substitutes synthetic signals when a provider is unavailable.

Samsung's official download requires a Samsung sign-in. The binary is not included here. Public SDK documentation and Samsung's [ECG sample](https://developer.samsung.com/health/sensor/sample/ecg-monitor.html) and [phone transfer code lab](https://developer.samsung.com/codelab/health/heart-rate-data-transfer.html) informed the independent adapter. Samsung says its sensor SDK does not support emulators and publicly distributed apps require partner registration. These are watch sensor APIs, separate from Samsung Health history and Health Connect.

Permissions follow both OS and target SDK versions. Samsung accelerometer access uses activity recognition. On Android 16+ with target36+, heart rate uses `READ_HEART_RATE`, both temperature modes use `READ_SKIN_TEMPERATURE`, SpO₂ uses `READ_OXYGEN_SATURATION`, and ECG/PPG/EDA/BIA/MF-BIA use Samsung's additional-health-data permission. Earlier targets/platforms use `BODY_SENSORS` for biometric trackers. Permission grants remain separate from sensor support. See Samsung's [permission table](https://developer.samsung.com/health/sensor/guide/permission-request.html).

## JavaScript

```js
import {
  createWearClient,
  wearBatchToSignalBlock,
} from 'health-codec/local/wear';
import { createCapacitorWearBridge } from 'health-codec-wear';

const wear = createWearClient(createCapacitorWearBridge());
const devices = await wear.devices(); // nearby connected nodes; select one explicitly in your UI
const nodeId = await selectWatch(devices); // your explicit device-selection UI
if (!nodeId)
  throw new Error('Connect a watch and open the Health codec companion');
const capabilities = await wear.capabilities(nodeId);
// Display capabilities, require an explicit selection, and arm the foreground watch app.
const session = await wear.start({
  nodeId,
  source: {
    targetUserId: authorizedParticipantId,
    connectionId: crypto.randomUUID(),
    deviceId: nodeId,
    transport: 'wear-data-layer',
  },
  streams: ['android.accelerometer'],
  androidPeriodUs: 20000,
});

try {
  while (!abortSignal.aborted) {
    const batch = await session.read();
    if (batch) await consume(batch); // next read waits for the consumer: one in-flight response
    await new Promise((resolve) => setTimeout(resolve, 100)); // avoid busy-polling empty sensors
  }
} finally {
  const report = await session.stop();
  // discardedQueuedSamples: samples never emitted. unacknowledgedSamples: last cached
  // response may already have reached your consumer; it is not necessarily a data loss.
  showStopReport(report);
}
```

`read()` is an explicit bounded pull, not background cloud polling. Keep only one read in flight. A lost response can be retried by calling read again: the native engine caches the last response and uses the same read index until JavaScript validates it. Retries do not consume another batch. There is no automatic reconnection/restart, sensor-rate escalation, remote upload or persistent recording. The participant identity stays in the JavaScript host; the watch receives a random session ID and selected stream names, not that participant ID. The host is responsible for authorization and storage/sharing.

## Clocks, sparse channels and quality

Each batch contains a session-scoped clock, exact `bigint[]` timestamps, Float64Array channel values, presence masks, per-stream batch and sample counters, cumulative dropped-sample count, and per-point metadata. Android's elapsed-real-time nanoseconds remain decimal strings over JSON; Samsung's original integer milliseconds retain a separate clock label. The SDK documentation specifies millisecond timestamps without sufficient clock synchronization guarantees here, so this adapter does not assert they are synchronized Unix time or align them with Android's monotonic clock. No upsampling, interpolation or cross-clock alignment happens implicitly.

Samsung ECG includes PPG only at selected points; other PPG fields stay missing (`null` on the wire, NaN and mask=0 in JavaScript). Lead-off, hardware sequence, thresholds, PPG status, heart-rate status and original IBI/status lists stay attached to their points. IBI lists are not spread over artificial beat timestamps, and HRV is never fabricated from BPM. The presence mask indicates a numeric field exists, **not physiological validity**. Inspect vendor status/lead-off flags and Android accuracy before selecting samples for analysis.

Samsung accelerometer values stay raw counts, distinct from Android's m/s². Its documented conversion is `raw * (9.81 / (16383.75 / 4))`; apply it explicitly with the affine filter and output unit `m/s2` if needed. Samsung skin temperature is not core body temperature. The nominal capability rates are documentation hints, not an assertion of uniform timestamps.

To enter uniform-rate processing, call `wearBatchToSignalBlock(batch, { sequence, sampleRateHz, toleranceMs, channels, origin })`. Choose a stable bigint origin for that stream and session, a sequence for emitted DSP blocks, an explicit rate/tolerance and only dense, quality-approved waveform channels. The function checks every timestamp against that rate, rejects non-increasing times/missing selected values and copies the selected channels. It preserves original timestamps, sample/drop counters and metadata through real processing workers. Jitter outside tolerance requires a separate, explicit resampling stage. The existing processor resets state on timing/sequence gaps; do not hide losses by fabricating times. BPM/IBI events are not dense waveforms.

## Bounds and lifecycle

- Eight selected streams maximum; 256 native queued samples per stream. Overflow drops the oldest queued point and increments a visible per-stream loss counter. This bounds retention, not physical sensor production or OS buffers.
- At most 64 samples and eight channels in one returned batch; total native response <=60 KB, batch target <=56 KB. Rich metadata batches are reduced with a bounded binary search; normal batches serialize once for budget checking. One response is retained for retry.
- Point metadata <=12 KB, callback lists <=4096 points and each IBI list <=4096 entries. Oversized/invalid native samples stop the session explicitly, rather than truncate metadata or silently skip points. JavaScript independently validates batch shapes, finite numeric fields, timestamp ranges and metadata budgets.
- Five-second read lease, checked at most one second later by the foreground watch app. Continuous foreground sessions have a ten-minute ceiling. On-demand sessions are exclusive and capped at 30 seconds; the client never automatically chains them into continuous tracking. Samsung warns that on-demand tracking can invalidate concurrent continuous data.
- Disarming, leaving the watch activity, expiry or provider failure releases subscriptions and clears queued data. Stale callbacks carry an internal generation fence, including when an application reuses a session ID. Stop reports queued/unacknowledged tails when reachable. Receipt timeout can be ambiguous: the watch lease remains the final cleanup bound.
- Phone plugin allows one operation at a time, with three-second node lookup and three-second RPC waits. A stop attempted during an outstanding native call can fail busy; stop closes JavaScript delivery immediately and the read lease still stops the unreachable watch. There is no per-sample JS bridge traffic or always-running phone timer.
- Phone/watch requests are bounded 16 KB, exercise bodies14 KB and cadence arrays200 native floats/exact epoch-ms values. Running is not a30-second on-demand tracker:it has an explicit lifecycle within the ten-minute foreground ceiling, with at most 30 seconds for final result after finish. Its motion and health grants are both required.
- JavaScript additionally enforces configurable per-call/cleanup deadlines, cooperative signals, one unsettled normal request and one independent stop slot. A bridge ignoring abort retains its slot until real settlement. Failed native unsets block restart, retain original phone/session ownership and expose an error for actual retry. See [the live guide](../../../docs/wearables/SAMSUNG-LIVE.md) for cancellation receipts and exact recovery limits.

The Data Layer requires paired Android/Wear OS apps with matching package IDs and signing certificates. Selection is restricted to nearby connected nodes, and sessions are owned by the originating node and random session ID. Google Play services manages its transport; this implementation does not promise Bluetooth-only routing. No health-provider cloud account/API key is involved. iPhone pairing, standalone watch-to-browser networking and background collection are outside this increment.

## Validation

See the progress record for the latest test counts. Native engine tests use synthetic provider callbacks; a separate instrumentation test acquires an actual emulated Android accelerometer callback. A serialized native fixture is consumed by the JavaScript tests. The actual Capacitor phone bridge is exercised from JavaScript for bounded availability/inventory handling. These checks do not establish paired Wear Data Layer throughput, watch UI behavior, Galaxy Watch compatibility, Samsung SDK runtime behavior, physical sensor accuracy, battery use or sustained acquisition performance. The only installed emulator used here is a phone image.

Primary references: [Samsung SDK overview](https://developer.samsung.com/health/sensor/guide/introduction.html), [data specifications and on-demand limits](https://developer.samsung.com/health/sensor/guide/data-specifications.html), [timestamp variations and batching](https://developer.samsung.com/health/sensor/guide/tracking-data.html), [DataPoint](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/DataPoint.html), [ECG sparse fields](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.EcgSet.html), [IBI lists](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.HeartRateSet.html), [accelerometer scaling](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.AccelerometerSet.html), [distribution registration](https://developer.samsung.com/health/sensor/guide/app-verification.html), [Data Layer clients](https://developer.android.com/training/wearables/data/client-types), [MessageClient RPC](https://developers.google.com/android/reference/com/google/android/gms/wearable/MessageClient).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Motion · Paired watch session · Core · wearDevice

`health-codec/local/wear/device` · [Type declarations](../../../dist/local/wear/device.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `wearDevice(client, { accelerometer: ['android.accelerometer'] })` | The driver to register as `sensor`. |
| `await health.start('sensor', { ...setup, streams: ['android.accelerometer'] })` | The connected `device`. Settings use `WearStartOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `device.subscribe('accelerometer', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('accelerometer')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('accelerometer', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `stop`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof wearDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  client: Parameters<typeof wearDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ client, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof wearDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getAccelerometer']>;
type Reply = Awaited<ReturnType<Device['getAccelerometer']>>;
type AccelerometerData = typeof result.data.accelerometer;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
