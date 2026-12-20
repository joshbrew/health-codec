# Wear OS

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../docs/wearables/WEAR.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md) · [Example](../../../docs/start/RECIPES.md#wear-os-and-optional-samsung-sensors)

**Foreground watch companion → Android Data Layer/phone bridge**

Native/emulator and timestamp/queue checks. Actual watch/sensor/permissions and platform acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Pair the watch, install the watch app and connect your phone bridge. Use health-codec-wear for the companion implementation.

## Set up and read once

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

Connect the phone bridge to the paired watch. Use stream IDs reported by that watch for both the mapping and the startup request. Include `nodeId`, `source`, `streams` in `setup` (`WearStartOptions`). Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

~~~js
import { createHealthApi } from 'health-codec/api';
import { wearDevice } from 'health-codec/local/wear/device';

const sensor = wearDevice(client, mapping);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `wearDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stop`, `read`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

Choose a metric and its request from the active configuration. This loop stops after ten readings or at the end of the stream.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Choose a stream enabled in this configuration');
}

let count = 0;
for await (const reading of device.stream(metric, request)) {
  if (reading.status !== 'ok') {
    console.error(reading.status);
    break;
  }

  console.log(reading.data);
  if (++count === 10) break;
}
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Integration ID: `wear-os`. [Full guide](../../../docs/wearables/WEAR.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native | implemented | [index.ts](native/index.ts), [device.ts](device.ts) | `health-codec/local/wear` |

Common handles: [wearDevice](device.ts) (`health-codec/local/wear/device`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Wear OS and Samsung sensors

The existing common `wearDevice` is also available through the isolated `health-codec/local/wear/device` entry. It delegates to the same implementation/pull coordinator and does not load another profile or native SDK. [Xiaomi Watch2/2 Pro route guidance](../../../docs/wearables/XIAOMI-LOCAL.md) demonstrates explicit nearby selection,capability/permission checks and typed callbacks;it does not establish physical model acceptance. Multi-stream callers should read one native session and dispatch by stream when they must retain every batch;common filtering reports skipped batches in `.api.stats().ignored`.

[Samsung selected software review3/3](../../../docs/wearables/SAMSUNG-RUNNING.md) covers12 configured tracker routes,including on-demand SpO₂,skin temperature,BIA/MF-BIA and an explicit host-fed running/final-result workflow. [Live profile inputs](../../../docs/wearables/SAMSUNG-LIVE.md),bounded cancellation/cleanup and original fields remain intact. Direct phone SDK and actual proprietary SDK/watch acceptance are still separate gates.

`health-codec/local/wear` is a dependency-free JavaScript client and exact timestamp decoder. The optional sibling [health-codec-wear](../../../../health-codec-wear/README.md) supplies a native Android phone plugin, a foreground Wear OS watch app and separate Android/Samsung acquisition providers. The browser never attempts to call a phone SDK directly. No previous device-decoder package is imported.

## Access and current coverage

| Provider | Streams in this implementation | Requirements |
| --- | --- | --- |
| Android SensorManager | Accelerometer including gravity; separate linear acceleration; gyroscope; magnetometer; pressure; heart-rate estimates | Runtime sensor discovery. Health permission for heart rate. Actual model may omit sensors. |
| Samsung Health Sensor SDK | Continuous accelerometer,heart rate/IBI,three-color PPG,EDA and temperature;exclusive on-demand ECG,PPG,SpO₂,temperature,BIA/MF-BIA;separate exclusive RUNNING sweat prediction | Optional AAR,actual tracker and grants;composition/running need explicit profile. Running also needs host-owned cadence/clock mapping and finish-before-final-read. |

This is **implementation coverage, not a physical-device compatibility claim**. The watch app, phone plugin and native adapter sources compile without Samsung's proprietary AAR. The optional Samsung adapter caches reflected public SDK symbols at subscription startup, keeping vendor classes and binaries out of the base build; no reflective discovery runs per sample. Its runtime contract still requires validation with the real AAR and Galaxy Watch. Missing SDK/service/policy errors are explicit. Nothing substitutes synthetic signals when a provider is unavailable.

Samsung's official download requires a Samsung sign-in. The binary is not included here. Public SDK documentation and Samsung's [ECG sample](https://developer.samsung.com/health/sensor/sample/ecg-monitor.html) and [phone transfer code lab](https://developer.samsung.com/codelab/health/heart-rate-data-transfer.html) informed the independent adapter. Samsung says its sensor SDK does not support emulators and publicly distributed apps require partner registration. These are watch sensor APIs, separate from Samsung Health history and Health Connect.

Permissions follow both OS and target SDK versions. Samsung accelerometer access uses activity recognition. On Android16+ with target36+,heart rate uses `READ_HEART_RATE`,both temperature modes use `READ_SKIN_TEMPERATURE`,SpO₂ uses `READ_OXYGEN_SATURATION`,and ECG/PPG/EDA/BIA/MF-BIA use Samsung's additional-health-data permission. Earlier targets/platforms use `BODY_SENSORS` for biometric trackers. Permission grants remain separate from sensor support. See Samsung's [permission table](https://developer.samsung.com/health/sensor/guide/permission-request.html).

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
- Phone/watch requests are bounded16KB,exercise bodies14KB and cadence arrays200 native floats/exact epoch-ms values. Running is not a30-second on-demand tracker:it has an explicit lifecycle within the ten-minute foreground ceiling,with at most30 seconds for final result after finish. Its motion and health grants are both required.
- JavaScript additionally enforces configurable per-call/cleanup deadlines,cooperative signals,one unsettled normal request and one independent stop slot. A bridge ignoring abort retains its slot until real settlement. Failed native unsets block restart,retain original phone/session ownership and expose an error for actual retry. See [the live guide](../../../docs/wearables/SAMSUNG-LIVE.md) for cancellation receipts and exact recovery limits.

The Data Layer requires paired Android/Wear OS apps with matching package IDs and signing certificates. Selection is restricted to nearby connected nodes, and sessions are owned by the originating node and random session ID. Google Play services manages its transport; this implementation does not promise Bluetooth-only routing. No health-provider cloud account/API key is involved. iPhone pairing, standalone watch-to-browser networking and background collection are outside this increment.

## Validation

See the progress record for the latest test counts. Native engine tests use synthetic provider callbacks; a separate instrumentation test acquires an actual emulated Android accelerometer callback. A serialized native fixture is consumed by the JavaScript tests. The actual Capacitor phone bridge is exercised from JavaScript for bounded availability/inventory handling. These checks do not establish paired Wear Data Layer throughput, watch UI behavior, Galaxy Watch compatibility, Samsung SDK runtime behavior, physical sensor accuracy, battery use or sustained acquisition performance. The only installed emulator used here is a phone image.

Primary references: [Samsung SDK overview](https://developer.samsung.com/health/sensor/guide/introduction.html), [data specifications and on-demand limits](https://developer.samsung.com/health/sensor/guide/data-specifications.html), [timestamp variations and batching](https://developer.samsung.com/health/sensor/guide/tracking-data.html), [DataPoint](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/DataPoint.html), [ECG sparse fields](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.EcgSet.html), [IBI lists](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.HeartRateSet.html), [accelerometer scaling](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.AccelerometerSet.html), [distribution registration](https://developer.samsung.com/health/sensor/guide/app-verification.html), [Data Layer clients](https://developer.android.com/training/wearables/data/client-types), [MessageClient RPC](https://developers.google.com/android/reference/com/google/android/gms/wearable/MessageClient).
