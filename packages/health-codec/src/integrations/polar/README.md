# Polar

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/POLAR.md) · [API reference and types](#api-reference-and-types)

**Read saved workouts or stream live signals such as ECG.** Choose AccessLink for synced history. For live readings, pair a compatible sensor and enable its signals.

**External resources** · [Polar BLE SDK](https://github.com/polarofficial/polar-ble-sdk/tree/166122155cd5011783e884de28933c073d799dc8) · [AccessLink API](https://www.polar.com/accesslink-api/)

<details>
<summary>Supported formats and testing limits</summary>

Selected PMD BLE streams and AccessLink cloud

Independent local formats and synthetic cloud/polling/export checks. Actual models, firmware, OAuth and scopes acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Saved workouts and health records](#setup) | Cloud request · Core | Request records |
| [Live electrical, optical or motion signals](#option-1) | Live Bluetooth · Core | Read, subscribe, collect samples |
| [Time between detected pulses](#option-2) | Live Bluetooth · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read sleep once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Sleep · Cloud request · `polarAccessLinkDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/wearables/POLAR.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`, `userId`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { polarAccessLinkDevice } from 'health-codec/api/sources/polar';
import { createPolarAccessLinkClient } from 'health-codec/cloud/polar';

export async function runSensor({ clientOptions }) {
  const client = createPolarAccessLinkClient(clientOptions);
  const sensor = polarAccessLinkDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getSleep();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `nights`. The connection closes after the read.

To try activity, change `device.getSleep()` to `device.getActivity()` in the task. Look under `result.data.activity`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `result.data.sleep` | `nights` |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `polar_user`, `date`, `heart_rate_samples` |
| Activity | `device.getActivity()` | `result.data.activity` | `length` |
| Steps | `device.getSteps()` | `result.data.steps` | `length` |
| Heart electrical signal (ECG) | `device.getEcg()` | `result.data.ecg` | `length` |
| Temperature | `device.getTemperature()` | `result.data.temperature` | `length` |
| Oxygen saturation | `device.getOxygenSaturation()` | `result.data.oxygenSaturation` | `length` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `birthdate`, `gender`, `weight`, `height` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `user`, `register`, `unregister`, `physicalInfo`, `exercises`, `exercise`, `exportExercise`, `activities`, `activity`, `activitySamples`, `activitySamplesForDate`, `sleep`, `sleepForDate`, `availableSleep`, `nightlyRecharge`, `nightlyRechargeForDate`, `continuousHeartRate`, `continuousHeartRateForDate`, `cardioLoad`, `cardioLoadForDate`, `cardioLoadRange`, `cardioLoadDays`, `cardioLoadMonths`, `alertness`, `circadianBedtime`, `bodyTemperature`, `skinTemperature`, `skinContacts`, `ecg`, `spo2` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getSleep();
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  sleep: undefined,
  activity: undefined,
});

console.log(batch.results.sleep);
console.log(batch.results.activity);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `polarAccessLinkDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Live electrical, optical or motion signals · Live Bluetooth · Core · polarDevice</summary>

### Optical pulse (PPG) · Live Bluetooth · `polarDevice`

#### Setup

Use the settings advertised by the connected model. Include ppg in config for this example. Only the configured signals can stream.

[Find the connection settings and examples](../../../docs/wearables/POLAR.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Call it from your Connect button with `await runSensor({ config, targetUserId })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { polarDevice } from 'health-codec/api/local/polar';

export async function runSensor({ config, targetUserId }) {
  const sensor = polarDevice(config);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    // Start task
    const result = await device.getPpg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `ppg`. Look for `channels`, `startTimeMs`, `sampleRateHz`. The connection closes after the read.

To try heart electrical signal (ecg), change `device.getPpg()` to `device.getEcg()` in the task. Look under `result.data.ecg`.

**No data?** Wake the device, check that another app is not using it, then pair from a button on HTTPS or localhost.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `startTimeMs`, `sampleRateHz`, `polar`, `streamId` |
| Optical pulse (PPG) | `device.getPpg()` | `'ppg'` | `result.data.ppg` | `channels`, `startTimeMs`, `sampleRateHz`, `polar`, `streamId` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `channels`, `startTimeMs`, `sampleRateHz`, `polar`, `streamId` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `channels`, `startTimeMs`, `sampleRateHz`, `polar`, `streamId` |
| Magnetometer | `device.getMagnetometer()` | `'magnetometer'` | `result.data.magnetometer` | `channels`, `startTimeMs`, `sampleRateHz`, `polar`, `streamId` |
| Pressure | `device.getPressure()` | `'pressure'` | `result.data.pressure` | `channels`, `startTimeMs`, `sampleRateHz`, `polar`, `streamId` |
| Temperature | `device.getTemperature()` | `'temperature'` | `result.data.temperature` | `channels`, `startTimeMs`, `sampleRateHz`, `polar`, `streamId` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `setSdkMode`, `settings`, `start`, `stop`, `startPpi`, `stopPpi`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ppg', (data) => {
  console.log(data?.channels, data?.startTimeMs);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Optical pulse (PPG)** · Use the configured measurement’s start time and sample rate. Each batch keeps one array per channel. Start a new recording when switching measurements.

~~~js
const recording = device.record('ppg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,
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
const recording = device.record('ppg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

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
  for await (const reading of device.stream('ppg')) {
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
const live = device.subscribe('ppg', {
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `polarDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Time between detected pulses · Live Bluetooth · Core · polarPpiDevice</summary>

### Heart rate · Live Bluetooth · `polarPpiDevice`

#### Setup

**Bluetooth** · Use Web Bluetooth on HTTPS or localhost from a button, or inject a compatible adapter.

| Pass in | Where it comes from |
| --- | --- |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module.

~~~js
import { createHealthApi } from 'health-codec/api';
import { polarPpiDevice } from 'health-codec/api/local/polar';

export async function runSensor({ targetUserId }) {
  const sensor = polarPpiDevice();
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `intervalMs`, `heartRateBpm`, `sampleCount`. The connection closes after the read.

Add `<button id="connect">Connect</button>` to your page. Put this below the function in the same module. Use your own user ID in place of `demo`, click Connect and choose the device. Open the browser console to see the result.

~~~javascript
document.querySelector('#connect').addEventListener('click', async () => {
  await runSensor({ targetUserId: 'demo' });
});
~~~

**No data?** Wake the device, check that another app is not using it, then pair from a button on HTTPS or localhost.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `intervalMs`, `heartRateBpm`, `sampleCount`, `streamId`, `sequence` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `setSdkMode`, `settings`, `start`, `stop`, `startPpi`, `stopPpi`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.intervalMs, data?.heartRateBpm);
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
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `polarPpiDevice`](#api-3)

</details>

<!-- end overview -->

Integration ID: `polar`. [Full guide](../../../docs/wearables/POLAR.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-polar-accesslink.ts](cloud/expected-polar-accesslink.ts), [polar-accesslink.ts](cloud/polar-accesslink.ts), [device.ts](device.ts) | `health-codec/cloud/polar` |
| bluetooth | implemented | [client.ts](bluetooth/client.ts), [index.ts](bluetooth/index.ts), [protocol.ts](bluetooth/protocol.ts), [bluetooth-device.ts](bluetooth-device.ts) | `health-codec/local/polar` |

Common handles: [polarAccessLinkDevice](device.ts) (`health-codec/api/sources/polar`); [polarDevice](bluetooth-device.ts) (`health-codec/api/local/polar`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

[polarPpiDevice](bluetooth-device.ts) supplies native interval/BPM/quality output;[extended native format inventory](../../../evidence/coverage/polar-local-coverage.json) pins the source audit.

<!-- generated driver guide -->

## Local Polar acquisition

For Polar Flow cloud history, account polling and biosensing test records, use the separate [Polar AccessLink cloud guide](../../../docs/wearables/POLAR-ACCESSLINK.md). This page describes local BLE PMD streaming.

`health-codec/local/polar` is an independent JavaScript implementation of selected Polar Measurement Data (PMD) live streams. It has no runtime dependency on Polar's SDK, device-decoder or a BLE wrapper. It uses Web Bluetooth directly or an explicitly supplied structural GATT implementation. The existing `createCapacitorBluetooth` transport can supply the same GATT boundary for an installed Capacitor BLE client; it is separate from the native HealthKit/Health Connect store plugin. Physical browser/mobile/firmware acceptance remains pending.

The implementation is tested with synthetic protocol fixtures and transport simulations, including the actual browser processing worker. **Physical Polar devices have not been tested here.** This is protocol coverage, not a claim that every Polar model or firmware supports these streams. Connection exposes advertised capabilities; settings are requested from the device, never inferred from a model name.

## Direct API

```js
import { connectPolar } from 'health-codec/local/polar';
import { createBrowserSignalProcessor } from 'health-codec/browser';

const dsp = createBrowserSignalProcessor(
  {
    channels: {
      ecg: [{ type: 'bandpass-range', lowHz: 0.5, highHz: 40, order: 4 }],
    },
  },
  { maxInFlight: 1 },
);
await dsp.ready;

// Invoke connectPolar directly inside a user's click handler to open the chooser.
const sensor = await connectPolar({
  targetUserId: authorizedParticipantId,
  connectionId: crypto.randomUUID(),
  async onBlock(block) {
    // Transferring explicitly gives up ownership of the raw arrays.
    const processed = await dsp.process(block, { transfer: true });
    consumeLocally(processed);
  },
  onError: showError,
  onDisconnect: showDisconnect,
});
// Connecting does not start a stream.
console.log(sensor.features);
const advertised = await sensor.settings('ecg');
// Example only: the host must let the user select values from `advertised`.
await sensor.start({
  measurement: 'ecg',
  sampleRateHz: 130,
  resolutionBits: 14,
});
// Later:
await sensor.stop('ecg');
await sensor.close();
dsp.close();
```

`settings`, `start` and `stop` are serialized explicitly: concurrent control calls reject with `PolarBusyError` instead of accumulating commands. Await one before issuing another. Each `start` refreshes available settings and rejects missing, unadvertised or unsupported channel selections. Required advertised fields (`sampleRateHz`, `resolutionBits`, `range`, `rangeMilliunit`, `channels`) must be chosen explicitly. No maximum-rate selection runs automatically. `FACTOR` is response-only. Read the sensor's selections rather than assuming the example's values are available.

Simultaneous ECG, accelerometer and PPG streams, where advertised, use separate stream IDs, sequence counters, channel groups and sample rates. `activeStreams` returns a fresh immutable snapshot. Stop is idempotent. Restart creates a new clock identity for DSP state reset while retaining increasing block sequences.

For a composition tree: `createHealthCodec({local:{bluetooth:{polar:{connect:connectPolar}}}})`. Direct imports avoid pulling this adapter into unrelated API branches.

## Covered wire formats

| Measurement | Accepted PMD formats | Output |
| --- | --- | --- |
| ECG | Raw0 signed 24-bit; raw1/2 masked ADC plus contact/impedance/pacing tags; raw3 two signed 24-bit data fields/status | Native units/codes; packed words retained for 1/2; type3 fields remain `count` |
| Acceleration | Raw types 0/1/2 (8/16/24-bit); compressed types 0/1 (16-bit references) | `accX`, `accY`, `accZ`, `mg` |
| PPG | Raw/compressed type0; compressed7/8/10/13, signed 24-bit references | Four-channel PPG/ambient, 16/24 optical channels, red/green/IR groups or two optical channels; separate `ppgStatus` code where present |
| Gyroscope | Compressed0 (int16 reference), 1 (IEEE float-bit int32 reference) | `gyroX/Y/Z`, `deg/s` |
| Magnetometer | Compressed0/1 (int16 references) | `magX/Y/Z`, `Gauss`; type1 adds unscaled `magCalibrationStatus` |
| Pressure | Raw/compressed0 (IEEE float32) | `pressure`, `bar`; this is not blood pressure |
| Temperature / skin temperature | Raw/compressed0 (IEEE float32) | Explicit `temperature` or `skinTemperature`, `degC` |
| PPI | Raw0, six bytes per irregular observation | Native BPM, PP interval, error estimate, flags and optional exact interval-based device times; no sample rate |
| PPG metadata | Raw4/5/6/9/14 | Separate gains/integration-time bytes, operation modes, sport IDs; original bytes retained |

Compression is a reference sample followed by **all** delta blocks, with signed 1–32-bit values packed least-significant bit first. Each block restarts at a byte boundary. Validation counts samples before allocating channel arrays. Truncation, unsupported formats and integer accumulation overflow fail explicitly. DataView byte offsets are respected and output owns its Float64Arrays.

Response FACTOR is applied once to compressed values. Compressed acceleration type 0's factor expresses G, so the output additionally converts to milliG. Fractional scaled values are retained instead of truncating them to integer SDK outputs. Raw values retain their specified physical units/counts. Selected resolution does not replace the wire format's byte width.

Other PPG layouts, location, derived measurements, offline recording/files, device-clock writes and firmware updates are not implemented. The SDK source contains an unreachable raw PPG type10 helper; no raw type10 support is inferred from that helper. Unsupported active formats close acquisition explicitly. Standard BPM/RR remains available separately through `health-codec/local`; stored BPM is not substituted for raw ECG or beat intervals.

The [extended format inventory](../../../evidence/coverage/polar-local-coverage.json) pins official source revision `18638ca1dcff594cd2d12de521da8b837b7ac531`. Float delta reconstruction adds signed deltas to IEEE bit patterns with 32-bit wrap, then reads finite float32 values. Status/calibration code channels bypass physiological FACTOR scaling. Magnetometer type1 converts milliGauss to Gauss while retaining the separate raw calibration code. Metadata is not passed through the waveform clock or DSP as an optical sample. Runtime imports remain dependency-free.

## Irregular PPI and metadata

```js
import { connectPolar } from 'health-codec/local/polar';

const sensor = await connectPolar({
  targetUserId,
  connectionId,
  onBlock: consumeUniformSignals,
  onPpi: consumeNativeIntervals,
  onPpgMetadata: recordNativeMetadata,
});
if (sensor.features.ppiSupported) await sensor.startPpi();
// Later: await sensor.stopPpi(); await sensor.close();
```

`startPpi` sends the documented setting-free PPI start; it does not query a fictitious sample rate. `ppiActive` is separate from `activeStreams`, which lists uniform stream settings. PPI callbacks receive a `PolarPpiBlock`: immutable source identity, sequence, host receipt time, exact bigint device endpoint, `heartRateBpm`, `intervalMs`, `errorEstimateMs`, raw `flags`, and separate `blocker`, `skinContactStatus`, `skinContactSupported` arrays. No observation is silently filtered. Reserved flag bits, zero values and native uncertainty survive.

A zero native endpoint means unavailable time: `sampleTimesNs` contains nulls. Otherwise bigint times are reconstructed backward from the endpoint using the native intervals, as in the audited vendor parser; underflow and non-increasing nonzero packet endpoints fail explicitly. Host receipt time is not substituted for missing sensor time. Blocker/contact flags remain evidence for application-specific quality policy; Polar documents motion sensitivity and unreliable contact flags on some older optical models. These optical intervals are not ECG R-R intervals or already computed HRV.

For the common workflow, `polarPpiDevice()` from `health-codec/api/local-sources` supplies `getHeartRate` / `stream('heartRate')` returning the complete interval/BPM/quality block. It intentionally adds no `getHrv` that could mislabel the source data. Its `.api.connection()` retains all native controls and diagnostics. No sample settings are needed for this PPI-only registration.

`polarDevice({...})` now also registers `gyroscope`, `magnetometer`, `pressure` and `temperature` with actual advertised settings. Choose `{temperature:{measurement:'skinTemperature',sampleRateHz:...}}` for skin temperature through the existing `getTemperature` lexicon. Settings and raw measurement labels still distinguish skin temperature from the other temperature stream.

PPG raw metadata types4/9/14 retain native integration/gain bytes; type5 retains unsigned operation mode; type6 retains one exact uint64 sport ID. They are returned by `decodePolarPpgMetadata` and optionally delivered to `onPpgMetadata`. Without a metadata observer, `latestPpgMetadata` retains only the latest frame for each of the five types, not a complete metadata log. PPG restart and connection close clear that view. Metadata packets have a4096-byte limit and configured sample budget; they never advance a uniform waveform timestamp.

`onBlock`, `onPpi` and an installed `onPpgMetadata` observer share the same bounded delivery queue, including pre-acknowledgement packets. Awaiting any observer applies backpressure to delivery; radio overflow still closes instead of silently dropping data. The common PPI handle additionally counts all retained typed-array allocations and bigint timestamp storage in its byte budget. Native observers may feed the existing workers/server without a new worker per event.

`setSdkMode(enabled)` is an explicit global device-mode command, available only when advertised and while all uniform/PPI streams are stopped. It is serialized with other controls and never runs on connection or stream startup. `sdkModeState` is the last acknowledged local command state (`unknown` initially), not a status read or proof of current remote state. The host owns restoring an explicitly changed device mode. Model-specific SDK-mode/PPI and watch training-view restrictions still apply; this adapter does not infer them from a model name or override a native command rejection.

This PMD connection does not subscribe to the standard heart-rate service. The existing `connectHeartRate` factory also requires exclusive GATT ownership, so it cannot share this same browser GATT session. Combined PMD + standard BPM/RR acquisition on one connection remains follow-up work; do not open both factories against the same connected device.

## Clocks and signal processing

Every block includes original `polar.deviceTimeNs` and `polar.clockOriginNs` as **bigint**, plus separate host `receivedTimeMs`. The original nanosecond value is not converted through an epoch-size JavaScript Number. The first received endpoint establishes a connection-relative origin; blocks use a labeled device clock, never an assumed Unix clock. For JSON persistence, encode bigint values explicitly as decimal strings.

`startTimeMs` is estimated at the negotiated nominal rate, ending at the packet's exact device endpoint. This policy is labeled `nominal-rate-ending-at-device-timestamp`. It does not stretch samples between adjacent packet timestamps, interpolate missing samples or synchronize devices. A later stream can start before the connection's origin in relative time. Device timestamps must increase within each active stream; a regression requires reconnection. A relative difference beyond JavaScript's safe integer nanosecond range (about 104 days) requires a new session.

PMD does not supply a packet sequence number for these frames. The adapter's increasing `sequence` counts received valid blocks; it cannot establish radio loss. Endpoint gaps remain visible and the existing DSP processor reports/reset state on timestamp gaps, sequence gaps or format/clock changes. Causal filters may alter waveform timing and morphology; these tests establish implementation behavior rather than clinical signal validity.

## Bounded acquisition and ownership

The default is 4096 samples per channel per packet (configurable up to 65,536), a hard 4096-byte notification limit, and four pending blocks shared between asynchronous consumers and packets arriving before a start acknowledgement. One additional block may be in a consumer callback. Startup packets are copied before the browser reuses its buffer, then decoded using the acknowledged factor. Control responses allow at most 64 fragments / 4096 payload bytes. These are guards, not throughput promises.

`onBlock` can be synchronous or return a promise. Synchronous consumers have no asynchronous delivery queue; asynchronous consumers are awaited in receive order. A slow consumer cannot backpressure the peripheral's radio stream. Overflow closes the connection and reports an error, without silently discarding packets and continuing. Only a bounded current/pending set is retained. Application storage, aggregation or longer windows need their own explicit capacity policy.

Every GATT operation/control transaction has a default ten-second deadline (configurable 1–60,000 ms). The chooser remains user-paced and can be aborted; the browser's chooser UI itself may remain open. A missing/malformed/mismatched response or failed write closes the link because PMD has no transaction IDs to safely correlate a late acknowledgement with a retry. An acknowledged device rejection, including already-in-state, rejects the operation without adopting a stream started elsewhere. No automatic command retry/reconnect or idle polling runs.

The connection requires exclusive ownership and rejects already-connected GATT servers. Abort, disconnect, close and setup failures remove listeners, clear owned queues, reject pending work and disconnect owned GATT. Late successful connects are released too. The host owns any already-running consumer work and processing worker; it should close/release them when done. Routing metadata is immutable but the host remains responsible for participant authorization.

## Validation and example

2026-10-23 extended pass: **26 new focused checks plus 33 affected regressions (59 total)** pass, including 17 independently generated Python vectors and all 512 packed ECG flag combinations. Browser-style GATT and the actual Capacitor wrapper with synthetic BleClient callbacks cover PPI lifecycle, source ownership and cleanup. Existing HTTP/socket wire encoding preserves typed interval/quality arrays, null sensor times and uint64 metadata. Strict public main/Node declarations pass. No new physical/radio/vendor SDK validation or full-suite run is claimed.

Open `examples/polar.html` through the local server after building. It supports explicit connection/settings/start/stop and a separate synthetic ECG replay through a real browser module worker. Only the first channel is charted, keeping up to four seconds / 8192 points locally and drawing at most about ten times per second. It reuses the example-only **uplot-webgpu** renderer. No chart library is a runtime API dependency. Synthetic replay does not open Bluetooth or establish physical device compatibility.

### Physical BLE acceptance

From the repository root, build the package and serve the lab on loopback.

```sh
npm --prefix packages/health-codec run build
python -m http.server 4176 --bind 127.0.0.1 --directory packages/health-codec
```

Open `http://127.0.0.1:4176/examples/polar.html` in a browser with Web Bluetooth. With the sensor available for a BLE connection, use **Choose Polar sensor** and select it. Record the model, firmware, browser or mobile host, and the measurements shown by the lab.

1. Choose a measurement, read its advertised settings, and pick the values explicitly. Start it and check that the lab receives blocks with a native device timestamp.
2. Stop the stream and start it again with the same settings. Verify delivery resumes. Disconnect and confirm the chooser becomes available again.
3. During a separate stream, interrupt the sensor link. Verify the lab reports disconnection and restores the connection controls. Record the outcome and sample counts. Keep raw samples on the test device unless they are needed separately.

The lab serializes control actions and labels the advertised PMD measurements. The Windows preflight passed 59 focused tests and an Edge lab run with synthetic GATT. That run exercised a temperature stream and the processing worker's ECG replay. Physical radio, firmware and notification behavior remain open.

The Polar increment passed a 101-test JavaScript suite, including 26 Polar protocol/lifecycle tests and one new real Node-worker integration test. See `../../docs/device-api-progress.json` for the current overall count. Ten deterministic fixtures come from an independent Python standard-library bit-string encoder (`scripts/generate-polar-fixtures.py`), not a vendor SDK or hardware capture. Tests cover multi-block deltas, signed boundaries, TLVs, continuation fragments, factor/start races, immutable routing, timing gaps, abort/setup cleanup, queue bounds, device errors and late responses. The browser replay processed 520 samples in 65 blocks with zero invalid values and rendered the GPU chart. Run `npm run test:health-codec` from the root; `npm --prefix packages/health-codec run bench:polar` measures synthetic parser CPU with output allocation, not radio throughput or battery use.

## Primary protocol references

Reviewed Polar's official repository at commit [`166122155cd5011783e884de28933c073d799dc8`](https://github.com/polarofficial/polar-ble-sdk/tree/166122155cd5011783e884de28933c073d799dc8), particularly `PmdMeasurementType`, `PmdSetting`, `PmdControlPointResponse`, `PmdDataFrame`, `AccData`, `EcgData`, `PpgData`, `PmdTimeStampUtils` and the [time-system guide](https://github.com/polarofficial/polar-ble-sdk/blob/166122155cd5011783e884de28933c073d799dc8/documentation/TimeSystemExplained.md). These define capabilities, settings, wire layouts, scaling and device-time semantics. No vendor implementation is imported or bundled. This private, unpublished package does not relicense vendor code or establish a release license.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Saved workouts and health records · Cloud request · Core · polarAccessLinkDevice

`health-codec/api/sources/polar` · [Type declarations](../../../dist/integrations/polar/device.d.ts) · [Client types](../../../dist/cloud/polar-accesslink.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createPolarAccessLinkClient(clientOptions)` | The client to pass to `polarAccessLinkDevice`. |
| `polarAccessLinkDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep()` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getSteps()` | `result.data.steps` |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `user`, `register`, `unregister`, `physicalInfo`, `exercises`, `exercise`, `exportExercise`, `activities`, `activity`, `activitySamples`, `activitySamplesForDate`, `sleep`, `sleepForDate`, `availableSleep`, `nightlyRecharge`, `nightlyRechargeForDate`, `continuousHeartRate`, `continuousHeartRateForDate`, `cardioLoad`, `cardioLoadForDate`, `cardioLoadRange`, `cardioLoadDays`, `cardioLoadMonths`, `alertness`, `circadianBedtime`, `bodyTemperature`, `skinTemperature`, `skinContacts`, `ecg`, `spo2` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createPolarAccessLinkClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof polarAccessLinkDevice>;
type ClientOptions = Parameters<typeof createPolarAccessLinkClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getSleep']>;
type Reply = Awaited<ReturnType<Device['getSleep']>>;
type SleepData = typeof result.data.sleep;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'sleep'
  | 'heartRate'
  | 'activity'
  | 'steps'
  | 'ecg'
  | 'temperature'
  | 'oxygenSaturation'
  | 'profile'
>['data'];

type Native = Device['api'];
~~~

<a name="api-2"></a>

<details>
<summary>Live electrical, optical or motion signals · Live Bluetooth · Core · polarDevice</summary>

`health-codec/api/local/polar` · [Type declarations](../../../dist/integrations/polar/bluetooth-device.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `polarDevice(config)` | The driver to register as `sensor`. |
| `await health.start('sensor', { targetUserId, connectionId: crypto.randomUUID() })` | The connected `device`. Settings use `PolarSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getPpg()` | `result.data.ppg` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getMagnetometer()` | `result.data.magnetometer` |
| `await device.getPressure()` | `result.data.pressure` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('ppg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ppg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('ppg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `setSdkMode`, `settings`, `start`, `stop`, `startPpi`, `stopPpi`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  config: Parameters<typeof polarDevice>[0];
  targetUserId: string;
};
~~~

The typed function starts with `export async function runSensor({ config, targetUserId }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof polarDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getPpg']>;
type Reply = Awaited<ReturnType<Device['getPpg']>>;
type PpgData = typeof result.data.ppg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'ecg'
  | 'ppg'
  | 'accelerometer'
  | 'gyroscope'
  | 'magnetometer'
  | 'pressure'
  | 'temperature'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-3"></a>

<details>
<summary>Time between detected pulses · Live Bluetooth · Core · polarPpiDevice</summary>

`health-codec/api/local/polar` · [Type declarations](../../../dist/integrations/polar/bluetooth-device.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `polarPpiDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', { targetUserId, connectionId: crypto.randomUUID() })` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `setSdkMode`, `settings`, `start`, `stop`, `startPpi`, `stopPpi`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  targetUserId: string;
};
~~~

The typed function starts with `export async function runSensor({ targetUserId }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof polarPpiDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
