# Mentalab Explore

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/MENTALAB.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Explore direct BLE/USB, raw files, LSL and BrainFlow**

Independent 29-ID packet/control baseline, native liblsl and worker proofs. Actual model/current firmware/radio acceptance pending.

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

**Choose a route** · BrainFlow board session · LSL feed · Live or replayed packets · Recording or file · Live Bluetooth or serial. Expand the other options below for their setup and examples.

### BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model. Include `source`, `libraryPath` in `setup` (`BrainFlowProfileSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = brainFlowProfileDevice('mentalab-explore-4');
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
| Read once | `getEeg()`, `getAccelerometer()`, `getGyroscope()`, `getTemperature()` |
| Stream names | `eeg`, `accelerometer`, `gyroscope`, `temperature` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `accelerometer`, `gyroscope`, `temperature` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>mentalabLslDevice · LSL feed · health-codec/local/mentalab</summary>

### LSL feed · `mentalabLslDevice`

#### Setup

Supply `input`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/MENTALAB.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/MENTALAB.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `MentalabConfig { kind, uid, deviceName }`. `options` uses `MentalabDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabLslDevice } from 'health-codec/local/mentalab';

const sensor = mentalabLslDevice(input, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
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

#### Readings and data fields

| While connected | `mentalabLslDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

Match the Explore outlet type and UID. EEG, motion and marker outlets carry different channels and clocks. Use a separate inlet for each. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

</details>

<details>
<summary>mentalabDevice · LSL feed · health-codec-node/mentalab</summary>

### LSL feed · `mentalabDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/MENTALAB.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`config` uses `MentalabConfig { kind, uid, deviceName }`. `options` uses `MentalabNativeOptions { source, libraryPath }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabDevice } from 'health-codec-node/mentalab';

const sensor = mentalabDevice(config, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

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

#### Readings and data fields

| While connected | `mentalabDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

Match the Explore outlet type and UID. EEG, motion and marker outlets carry different channels and clocks. Use a separate inlet for each. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

</details>

<details>
<summary>mentalabWireDevice · Live or replayed packets · health-codec/local/mentalab/wire</summary>

### Live or replayed packets · `mentalabWireDevice`

#### Setup

Supply `selection`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/MENTALAB.md) for the accepted values.

`selection` uses `MentalabWireSelection`. `options` uses `{ profile, source, timestampBytes }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabWireDevice } from 'health-codec/local/mentalab/wire';

const sensor = mentalabWireDevice(selection, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEcg();

  if (result.status === 'ok') {
    console.log(result.data.ecg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `mentalabWireDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `metadata`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| `profile` | `profile`, `timestampBytes`, `acquisition`, `latestInfo` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.channels, data?.unit);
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
  for await (const reading of device.stream('ecg')) {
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
const live = device.subscribe('ecg', {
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

</details>

<details>
<summary>mentalabRecordingDevice · Recording or file · health-codec/local/mentalab/wire</summary>

### Recording or file · `mentalabRecordingDevice`

#### Setup

Supply `selection`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/MENTALAB.md) for the accepted values.

`selection` uses `MentalabWireSelection`. `options` uses `{ profile, source, timestampBytes, bytes }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabRecordingDevice } from 'health-codec/local/mentalab/wire';

const sensor = mentalabRecordingDevice(selection, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEcg();

  if (result.status === 'ok') {
    console.log(result.data.ecg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `mentalabRecordingDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `metadata`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| `profile` | `profile`, `timestampBytes`, `acquisition`, `latestInfo` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.channels, data?.unit);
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
  for await (const reading of device.stream('ecg')) {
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
const live = device.subscribe('ecg', {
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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>mentalabNativeDevice · Live Bluetooth or serial · health-codec/local/mentalab/wire</summary>

### Live Bluetooth or serial · `mentalabNativeDevice`

#### Setup

Supply `selection`, `input` when creating the driver. See the [driver guide](../../../docs/eeg/MENTALAB.md) for the accepted values.

`selection` uses `MentalabWireSelection`. `input` uses `{ profile, transport, source, timestampBytes }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabNativeDevice } from 'health-codec/local/mentalab/wire';

const sensor = mentalabNativeDevice(selection, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEcg();

  if (result.status === 'ok') {
    console.log(result.data.ecg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `mentalabNativeDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `metadata`, `close`, `setSamplingRate`, `setImpedanceMode`, `setTestSignal`, `formatMemory`, `resetSettings` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| `profile` | `profile`, `timestampBytes`, `acquisition`, `latestInfo`, `native` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.channels, data?.unit);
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
  for await (const reading of device.stream('ecg')) {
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
const live = device.subscribe('ecg', {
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

</details>

<!-- end overview -->

Integration ID: `mentalab`. [Full guide](../../../docs/eeg/MENTALAB.md). [Machine-readable routes](integration.json).

Owned explorepy profile: [types](types.ts), [metadata](metadata.ts), [common factory](device.ts). Public `health-codec/local/mentalab` and optional `health-codec-node/mentalab`. Exact ExG,motion and canonical string-marker contracts use shared LSL XML/ownership/batch and pull mechanisms. Native tools use only `.api`.

Existing BrainFlow4/8 model metadata remains in the [Node integration folder](../../../../health-codec-node/src/integrations/mentalab/README.md) through `health-codec-node/profiles`;see [BrainFlow profiles](../../../docs/eeg/BRAINFLOW-PROFILES.md). The two acquisition routes do not imply blanket model/physical acceptance.

Imports are inert. No vendor SDK/runtime/code or device recordings are bundled. Physical/current publisher/firmware/platform acceptance and remaining verified-contract gates remain separate.

[Independent packet/file/host-feed guide](../../../docs/eeg/MENTALAB-WIRE.md): `health-codec/local/mentalab/wire` owns [types](wire/types.ts), [decoder](wire/codec.ts), [passive client](wire/client.ts), [recording cursor](wire/recording.ts) and [common handles](wire/device.ts). The selected direct Mentalab baseline is complete 3/3 with all 29 pinned public packet IDs, owned BLE/USB acquisition/control receipts and the [final audit](../../../evidence/audits/mentalab-native-audit.json). Source clocks/raw samples stay distinct from LSL publisher clocks and rounded values. Exact reduced-channel/time/marker/memory-transfer contracts and physical acceptance remain explicit limits in the native guide.

[Native BLE/USB/control guide](../../../docs/eeg/MENTALAB-NATIVE.md) covers [native types](wire/native-types.ts), [configuration](wire/native-config.ts), [transport bindings](wire/native-port.ts), [live owner](wire/native.ts), [common factory](wire/native-device.ts) and [command encoder](wire/commands.ts). Literal grants expose only their native methods; the existing byte owner fences writes before releasing transport ownership.

<!-- generated driver guide -->

## Mentalab Explore: raw packets, BrainFlow and LSL

<img src="../../../assets/icons/mentalab.svg" width="28" height="28" alt="Mentalab Explore">

[Independent raw packet/recording/host-feed API](../../../docs/eeg/MENTALAB-WIRE.md) is implemented for the pinned 29-ID packet grammar, with exact ADC/status/metadata/motion/environment/calibration/events and device ticks. The selected Mentalab direct baseline is complete 3/3: [owned BLE/USB acquisition and explicit control receipts](../../../docs/eeg/MENTALAB-NATIVE.md) reuse the raw decoder and common/native API, and the [final audit](../../../evidence/audits/mentalab-native-audit.json) records exact scope and remaining contracts. No SDK/backend is bundled. Physical acceptance remains priority 1, last. The rest of this guide describes the existing LSL acquisition route.

The checked publisher profile adds typed ExG, orientation and marker handles to the existing isolated LSL backend. Existing BrainFlow Explore4/8 profiles remain available through `health-codec-node/profiles`; they are separate acquisition routes. The new route checks the publisher schema, rather than assuming a marketing model, electrode montage, radio transport or hardware identity.

Public imports: `health-codec/local/mentalab` for browser/host gateways and `health-codec-node/mentalab` for an explicitly installed Node/liblsl host. All source-specific implementation lives in `src/integrations/mentalab/`. [Coverage and evidence](../../../evidence/coverage/mentalab-coverage.json), [route manifest](integration.json), [shared LSL setup](../../../docs/api/BRIDGES.md).

## Quick start

Enable the publisher's LSL workflow in your separately installed explorepy application. Obtain the exact outlet UID using the existing `resolveLslStreams({ libraryPath })` discovery function from `health-codec-node`. Discovery and device setup are explicit operations; registration/imports do not load liblsl, install Python or connect to a headset.

```js
import { createHealthApi } from 'health-codec/api';
import { mentalabDevice } from 'health-codec-node/mentalab';

const board = createHealthApi({
  board: mentalabDevice(
    {
      kind: 'exg',
      uid: observedUid,
      deviceName: 'Explore_1234',
      sampleRateHz: 250,
      channelNames: ['C3', 'C4'],
      eeg: [0, 1],
    },
    {
      libraryPath: '/explicit/path/to/liblsl',
      source: {
        targetUserId: 'owner',
        connectionId: 'session',
        deviceId: 'selected-headset',
        transport: 'lsl',
      },
    },
  ),
}).device('board');
await board.start({});
const result = await board.getEeg();
if (result.status === 'ok') {
  consume(result.data.eeg.channels); // typed Float32Array values, native uV
  inspect(result.raw.batch, result.raw.mentalab); // every row, exact XML and timing provenance
}
await board.disconnect();
```

`channelNames` lists **every active channel in the order actually announced**, after explorepy applies its reversed ADC mask. `eeg`, `emg`, `ecg` and `eog` assign zero-based active row indices to the common getter names. At least one assignment is required. Names may repeat; selection remains positional. Assignments within one metric cannot duplicate a row. Assignments across metrics may overlap if your application intentionally interprets the same row in multiple ways. Metadata's `ExG` type cannot establish physiological meaning. Active channels, nominal rate and all names/units/types must match the explicit configuration.

Only configured getters appear in TypeScript and capabilities. No `getHeartRate()` is inferred from ECG or ExG, and no battery, impedance, contact quality, raw ADC/status packets, recording logs or publisher configuration APIs are invented.

## Outlet contracts

Profile `mentalab-explorepy-e0263d7` is pinned to vendor explorepy commit [`e0263d7af468c85e9661d337a82b03a2a1646835`](https://github.com/Mentalab-hub/explorepy/tree/e0263d7af468c85e9661d337a82b03a2a1646835), specifically `LslServer` in [tools.py](https://github.com/Mentalab-hub/explorepy/blob/e0263d7af468c85e9661d337a82b03a2a1646835/src/explorepy/tools.py) and conversion/marker contracts in [packet.py](https://github.com/Mentalab-hub/explorepy/blob/e0263d7af468c85e9661d337a82b03a2a1646835/src/explorepy/packet.py). No vendor code, recordings, SDK or runtime assets are redistributed.

| Configuration | Exact name / source_id suffix | Type / format / rate | Output |
| --- | --- | --- | --- |
| `kind:'exg'` | `_ExG` / `_ExG` | `ExG` / float32 / configured positive Hz | Assigned EEG/EMG/ECG/EOG, native `uV` |
| `kind:'orientation',channelCount:9` | `_ORN` / `_ORN` | `ORN` / float32 /20Hz | Accelerometer, gyroscope, magnetometer; quaternion absent |
| `kind:'orientation',channelCount:13` | `_ORN` / `_ORN` | `ORN` / float32 /20Hz | Same motion plus quaternion `w,x,y,z` |
| `kind:'markers'` | **`_Marker` / `_Markers`** | `Markers` / string /0Hz irregular | Canonical events with every original string |

`deviceName` is the publisher's `device_info.device_name`, with no suffix. The source version stores an optional `stream_name` argument but constructs outlets from `device_name`; a caller's friendly alias cannot substitute for the observed name. Exact UID/name/source_id/type/format/rate and XML envelope are checked. Publisher metadata is a claim, not authenticated hardware identity.

ExG/motion XML stores channel names in **`name`**, rather than `label`. The shared native LSL reader now uses `label`, then `name`, then its existing fallback; full original XML remains intact. Publisher manufacturer must be `Mentalab`. ExG rows must have type `ExG` and unit `uV`. These are **publisher-converted, rounded voltages**, not original24-bit samples; the receiver does not undo ADC scaling, remove a reference, apply filters or restore discarded status packets.

Orientation XML always describes13 rows, even on a9-channel data outlet. The profile validates all13 descriptions and marks each as `transmitted` according to the explicitly pinned native count. It retains the extra descriptions in `raw.mentalab.channels` and the full XML. It never reads nonexistent quaternion samples or infers a model/firmware from this discrepancy.

| Rows | Names | Native unit | Getter / property |
| --- | --- | --- | --- |
|0–2|`ax,ay,az`|`mg`|`getAccelerometer()` → `x,y,z`|
|3–5|`gx,gy,gz`|`mdps`|`getGyroscope()` → `x,y,z`|
|6–8|`mx,my,mz`|`mgauss`|`getMagnetometer()` → `x,y,z`|
|9–12|`quat_w,quat_x,quat_y,quat_z`|`1`|`quaternion.w/x/y/z` on each13-row motion result|

Motion values have already been scaled upstream. In both audited packet versions explorepy flips the magnetometer X sign. The receiver preserves those values; it makes no coordinate-frame, handedness, quaternion normalization or clinical interpretation claim. A9-row configuration's quaternion property is typed `undefined`; a13-row configuration's quaternion is fully typed with Float32Array components.

```js
const motion = mentalabDevice(
  {
    kind: 'orientation',
    uid: motionUid,
    deviceName: 'Explore_1234',
    channelCount: 13,
  },
  hostOptions,
);
const markers = mentalabDevice(
  {
    kind: 'markers',
    uid: markerUid,
    deviceName: 'Explore_1234',
  },
  markerHostOptions,
);
// Register these definitions in createHealthApi alongside the ExG definition.
```

Use a distinct connectionId for each host registration. Each definition owns **one outlet and one exclusive cursor**. Sequential motion getters consume subsequent native pulls; they are not repeated views of one acquisition. Each motion result includes all three selected axes, quaternion if transmitted, and all native rows in `raw.batch`. Use those arrays for simultaneous analysis rather than creating another reader. Joining outlets is an explicit application operation; the package adds no hidden resampling, fusion queue or timestamp match.

## Marker events and original timing

Marker outlets have no manufacturer/channel description, one string channel and nominal rate0. The original native fallback label/unit (`Channel 1`, `unknown`) are checked. String values, empty strings, Unicode and repeated marker codes survive unchanged. The API does not parse marker prefixes as integers or treat a held/repeated code as a duplicate edge.

`getEvents()` returns the same canonical batch used by other integrations:

```js
if (result.status === 'ok') {
  const events = result.data.events;
  // events.data.events: {clock,code:{system:'Mentalab-explorepy-marker',value:string},channel}[]
  // events.raw: {value,timestamp,clockId,channel:'channel:0'}[]
  // events.done: false (a live outlet has no checked recording EOF)
  // result.raw.batch: original strings, timestamps, source and native queue diagnostics
}
```

The audited publisher calls `push_chunk`/`push_sample` **without supplying packet timestamps**. LSL therefore uses publisher push time; regular chunks reconstruct preceding timestamps from nominal rate. `raw.mentalab.clock` states `publisher-push-time-no-utc`. Upstream device capture times, packet counters and transport delay are not available on these outlets. Returned source times can be repeated or regress; they remain unchanged. They are neither UTC nor a hardware synchronization guarantee.

The explicit native session remains available at `board.api.connection()`, including full readiness metadata and `clockCorrection()` evidence. Correction is never automatically applied. Calling its native `read()` directly also consumes the cursor; do not mix it with a common reader. `.api` refers to the native LSL tools, not the separately running explorepy application or its headset control API.

## Browser, server and resource behavior

In a browser, use `mentalabLslDevice(config,{connect:(input,signal)=>ownedLslConnection})` from `health-codec/local/mentalab`. The structural connection supplies `source`, `ready:{descriptors}`, `read()`, `closed` and `close()`. It must match the existing LSL bridge batch contract. Browser metadata parsing and projections are dependency-free and worker-safe; browsers do not acquire a native liblsl inlet themselves.

For remote applications, export `createDevices()` from a host module returning `{board:{device:mentalabDevice(config,hostOptions),setup:{}}}`, then use the existing `startHealthDemoWorker` and authenticated `connectHealthServer` workflow in [SERVER.md](../../../docs/api/SERVER.md). The host pins UID/device name/source ownership; client setup cannot replace them. No separate Mentalab server or wire format is necessary.

Imports/registration are inert. Acquisition runs in the existing isolated native backend after explicit setup. The shared reader adds no prefetch/background drain or keepalive; empty reads use demand-driven10–250ms backoff. Getters/streams share the existing consumer lease and support its cancellation/deadline cleanup. A single-use inlet cannot be borrowed across profiles.

Default pull limits:4096 samples,262144 values and8MiB retained/owned storage; configurable upper limits65536 samples,1048576 values and64MiB. Whole backing buffers are counted, including oversized buffers behind small views. String arrays count8bytes per slot plus2bytes per UTF16 code unit, excluding engine-specific object overhead. Arrays are copied once before publication; raw and projections share owned numeric storage. Source identity, row/type/rate/clock, increasing batch sequence and native queue diagnostics are checked on every nonempty pull. Signal NaN/Infinity is retained; nonfinite timestamps, shared memory, receiver DSP, partial/sparse rows and source drift fail visibly. Queue saturation is preserved; liblsl does not provide an exact dropped-sample count here.

## Verification and remaining work

19 new core tests,2 Node tests and4 actual liblsl outlet/inlet tests pass.45 existing DSI/TMSi/BrainAccess core tests plus the actual BrainAccess native test pass after the shared metadata/batch changes. Strict public compiler consumers verify exact getters, native tools, string markers and quaternion presence. Actual browser module workers exercise all four layouts; authenticated worker HTTP preserves all three outlet kinds without optional backends. A development-only probe executes the pinned vendor LslServer definitions against synthetic settings/pylsl sinks:36 configurations confirm masked/custom channel names,9/13-row motion and omitted push timestamps. It imports no vendor SDK and performs no hardware acquisition. Installed-archive evidence is tracked in [mentalab-coverage.json](../../../evidence/coverage/mentalab-coverage.json).

Physical headsets, current application/firmware variations, sustained throughput, Bluetooth/USB/platform behavior and device-level timing remain unverified. Independent raw packet decoding, finite binary recordings and passive host feeds are now implemented in [MENTALAB-WIRE.md](../../../docs/eeg/MENTALAB-WIRE.md). Selected [owned BLE/USB acquisition and explicit controls](../../../docs/eeg/MENTALAB-NATIVE.md) are now implemented. Full physical pairing/firmware/platform acceptance, computed impedance, remaining device storage/SDK/clock/marker contracts and publisher launch/stop remain separate work. No blanket Explore/Explore+/ExplorePro model support or medical validation is asserted. [SMARTING's separate access audit](../../../docs/eeg/SMARTING.md) records why it has no guessed vendor profile.
