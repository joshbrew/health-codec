# Muse Bluetooth and Athena native

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/sensors/DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Earlier Muse BLE plus Athena BrainFlow native profile**

Independent earlier formats and actual Athena SDK playback. Newer direct BLE, firmware and physical/platform acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · Live Bluetooth · BrainFlow board session. Expand the other options below for their setup and examples.

### Live Bluetooth · `profileBleDevice`

#### Setup

**Bluetooth** · Use Web Bluetooth on HTTPS or localhost from a button, or inject a compatible adapter.

Choose the device from a user action. The stream names in the mapping must match the notifications selected at startup. Supply the firmware settings from the profile. Use the signed-in wearer’s ID for `targetUserId`. This sends the profile’s start command when you connect. Omit the third argument if your device is already sending samples. This resumes the current preset on a classic Muse. [Choose a preset](../../../docs/sensors/DEVICE-PROFILES.md) first if needed. For Muse S Athena use the BrainFlow example below.

~~~js
import { createHealthApi } from 'health-codec/api';
import { profileBleDevice } from 'health-codec/api/local/profile-ble';

const sensor = profileBleDevice(
  'muse',
  { eeg: ['eeg0'] },
  { startOnSetup: true },
);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {
    targetUserId,
    connectionId: crypto.randomUUID(),
    streams: ['eeg0'],
  });

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data.eeg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `profileBleDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `write`, `read`, `start`, `stop`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `packet`, `sequence`, `receivedTimeMs`, `profileId`, `stream` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.packet, data?.sequence);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

~~~js
let elapsedMs = 0;

const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const samples = data.packet.samples;
    if (!samples || !('TP9' in samples)) return;
    const values = samples.TP9;
    const rate = data.packet.nominalSampleRateHz;
    const unit = data.packet.units?.TP9;
    if (!values?.length || !rate) return;

    const startTimeMs = elapsedMs;
    elapsedMs += values.length * 1000 / rate;

    return {
      clockId: 'nominal-elapsed',
      startTimeMs,
      sampleRateHz: rate,
      channels: [{ key: 'TP9', unit, values }],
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
  for await (const reading of device.stream('eeg')) {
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
const live = device.subscribe('eeg', {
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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>brainFlowProfileDevice · BrainFlow board session · health-codec-node/profiles</summary>

### BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model. Include `source`, `libraryPath` in `setup` (`BrainFlowProfileSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = brainFlowProfileDevice('muse-s-athena');
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data.eeg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `brainFlowProfileDevice` |
| --- | --- |
| Read once | `getEeg()`, `getNirs()`, `getAccelerometer()`, `getGyroscope()` |
| Stream names | `eeg`, `nirs`, `accelerometer`, `gyroscope` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `nirs`, `accelerometer`, `gyroscope` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('eeg', {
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
  for await (const reading of device.stream('eeg')) {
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
const live = device.subscribe('eeg', {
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

#### Device commands

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Stop the recorder before closing the board session. A reader finishing can leave acquisition active until disconnect.

</details>

Bluetooth streams · `eeg0`, `eeg1`, `eeg2`, `eeg3`, `eeg4`, `ppg0`, `ppg1`, `ppg2`, `gyroscope`, `accelerometer`, `telemetry`, `control`

<!-- end overview -->

Integration ID: `muse`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

The older Bluetooth profile/decoder below is distinct from Athena.
[Muse S Athena native workflow](../../../docs/eeg/MUSE-ATHENA.md) adds EEG, motion and
raw optical/NIR processing through the optional version-gated BrainFlow
profile; the13/14 multiplexed Athena characteristics are not the earlier data format.

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| codec | implemented | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Common handles: [profileBleDevice](../../api/local-profile-ble.ts) (`health-codec/api/local/profile-ble`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
