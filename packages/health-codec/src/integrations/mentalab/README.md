# Mentalab Explore

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/MENTALAB.md) · [API reference and types](#api-reference-and-types)

**Stream Explore signals or replay a saved recording.** Choose the direct Bluetooth or USB connection, a recording, an LSL feed or a BrainFlow profile.

**External resources** · [ExplorePy](https://github.com/Mentalab-hub/explorepy/tree/e0263d7af468c85e9661d337a82b03a2a1646835)

<details>
<summary>Supported formats and testing limits</summary>

Explore direct BLE/USB, raw files, LSL and BrainFlow

Independent 29-ID packet/control baseline, native liblsl and worker proofs. Actual model/current firmware/radio acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [mentalab-explore-4](#setup) | BrainFlow board session · Node | Read, subscribe, collect samples |
| [Your selected channels](#option-1) | LSL feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-2) | LSL feed · Node | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-3) | Live or replayed packets · Core | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-4) | Recording or file · Core | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-5) | Live Bluetooth or serial · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read brain activity (EEG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Brain activity (EEG) · BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Use this setup for 'mentalab-explore-4'. Check the [board settings](../../../docs/reference/SUPPORT.md#brainflow-model-profiles) before starting.

| Pass in | Where it comes from |
| --- | --- |
| `libraryPath` | Full path to the native library on the computer that runs Node. |
| `targetUserId` | The ID your app uses for the person who owns these readings. |
| `deviceId` | The ID of the device or store you selected. |
| `params` | The connection settings for this board, such as its serial port or IP address. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ libraryPath, targetUserId, deviceId, params })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

export async function runSensor({ libraryPath, targetUserId, deviceId, params }) {
  const setup = {
    libraryPath,
    params,
    source: {
      targetUserId,
      deviceId: deviceId,
      connectionId: crypto.randomUUID(),
      transport: 'brainflow',
    },
  };
  const sensor = brainFlowProfileDevice('mentalab-explore-4');
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEeg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

To try motion, change `device.getEeg()` to `device.getAccelerometer()` in the task. Look under `result.data.accelerometer`.

**No data?** Check the BoardController path and the model settings. Close any other app using the board.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
| Temperature | `device.getTemperature()` | `'temperature'` | `result.data.temperature` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('eeg', {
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

[API reference and types for `brainFlowProfileDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · LSL feed · Core · mentalabLslDevice</summary>

### Choose a reading · LSL feed · `mentalabLslDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/MENTALAB.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `kind`, `uid`, `deviceName`. |
| `options` | Settings for this driver. `MentalabDeviceOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabLslDevice } from 'health-codec/local/mentalab';

export async function runSensor({ input, options, setup, metric, request }) {
  const sensor = mentalabLslDevice(input, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ input, options, setup, metric, request })`.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Match the Explore outlet type and UID. EEG, motion and marker outlets carry different channels and clocks. Use a separate inlet for each.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `mentalabLslDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Your selected channels · LSL feed · Node · mentalabDevice</summary>

### Choose a reading · LSL feed · `mentalabDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

[Find the connection settings and examples](../../../docs/eeg/MENTALAB.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `kind`, `uid`, `deviceName`. |
| `options` | Settings for this driver. Include `source`, `libraryPath`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ config, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabDevice } from 'health-codec-node/mentalab';

export async function runSensor({ config, options, metric, request }) {
  const sensor = mentalabDevice(config, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ config, options, metric, request })`.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Match the Explore outlet type and UID. EEG, motion and marker outlets carry different channels and clocks. Use a separate inlet for each.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `mentalabDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Heart electrical signal (ECG) · Live or replayed packets · Core · mentalabWireDevice</summary>

### Heart electrical signal (ECG) · Live or replayed packets · `mentalabWireDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/MENTALAB.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `MentalabWireSelection`. |
| `options` | Settings for this driver. Include `profile`, `source`, `timestampBytes`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selection, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabWireDevice } from 'health-codec/local/mentalab/wire';

export async function runSensor({ selection, options }) {
  const sensor = mentalabWireDevice(selection, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEcg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `ecg`. Look for `channels`, `unit`, `sampleCount`. The connection closes after the read.

To try brain activity (eeg), change `device.getEcg()` to `device.getEeg()` in the task. Look under `result.data.eeg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `profile`, `timestampBytes`, `acquisition`, `latestInfo` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `metadata`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `mentalabWireDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Heart electrical signal (ECG) · Recording or file · Core · mentalabRecordingDevice</summary>

### Heart electrical signal (ECG) · Recording or file · `mentalabRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/MENTALAB.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `MentalabWireSelection`. |
| `options` | Settings for this driver. Include `profile`, `source`, `timestampBytes`, `bytes`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selection, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabRecordingDevice } from 'health-codec/local/mentalab/wire';

export async function runSensor({ selection, options }) {
  const sensor = mentalabRecordingDevice(selection, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEcg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `ecg`. Look for `channels`, `unit`, `sampleCount`. The connection closes after the read.

To try brain activity (eeg), change `device.getEcg()` to `device.getEeg()` in the task. Look under `result.data.eeg`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `profile`, `timestampBytes`, `acquisition`, `latestInfo` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `metadata`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `mentalabRecordingDevice`](#api-5)

</details>

<a name="option-5"></a>

<details>
<summary>Heart electrical signal (ECG) · Live Bluetooth or serial · Core · mentalabNativeDevice</summary>

### Heart electrical signal (ECG) · Live Bluetooth or serial · `mentalabNativeDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/MENTALAB.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `MentalabWireSelection`. |
| `input` | The data or connection your app gives the driver. Include `profile`, `transport`, `source`, `timestampBytes`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selection, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mentalabNativeDevice } from 'health-codec/local/mentalab/wire';

export async function runSensor({ selection, input }) {
  const sensor = mentalabNativeDevice(selection, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEcg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `ecg`. Look for `channels`, `unit`, `sampleCount`. The connection closes after the read.

To try brain activity (eeg), change `device.getEcg()` to `device.getEeg()` in the task. Look under `result.data.eeg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `unit`, `sampleCount`, `counts`, `channelIndices` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `profile`, `timestampBytes`, `acquisition`, `latestInfo`, `native` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `metadata`, `close`, `setSamplingRate`, `setImpedanceMode`, `setTestSignal`, `formatMemory`, `resetSettings` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `mentalabNativeDevice`](#api-6)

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
| `kind:'orientation',channelCount:9` | `_ORN` / `_ORN` | `ORN` / float32 /20 Hz | Accelerometer, gyroscope, magnetometer; quaternion absent |
| `kind:'orientation',channelCount:13` | `_ORN` / `_ORN` | `ORN` / float32 /20 Hz | Same motion plus quaternion `w,x,y,z` |
| `kind:'markers'` | **`_Marker` / `_Markers`** | `Markers` / string /0 Hz irregular | Canonical events with every original string |

`deviceName` is the publisher's `device_info.device_name`, with no suffix. The source version stores an optional `stream_name` argument but constructs outlets from `device_name`; a caller's friendly alias cannot substitute for the observed name. Exact UID/name/source_id/type/format/rate and XML envelope are checked. Publisher metadata is a claim, not authenticated hardware identity.

ExG/motion XML stores channel names in **`name`**, rather than `label`. The shared native LSL reader now uses `label`, then `name`, then its existing fallback; full original XML remains intact. Publisher manufacturer must be `Mentalab`. ExG rows must have type `ExG` and unit `uV`. These are **publisher-converted, rounded voltages**, not original24-bit samples; the receiver does not undo ADC scaling, remove a reference, apply filters or restore discarded status packets.

Orientation XML always describes13 rows, even on a9-channel data outlet. The profile validates all 13 descriptions and marks each as `transmitted` according to the explicitly pinned native count. It retains the extra descriptions in `raw.mentalab.channels` and the full XML. It never reads nonexistent quaternion samples or infers a model/firmware from this discrepancy.

| Rows | Names | Native unit | Getter / property |
| --- | --- | --- | --- |
| 0–2 | `ax,ay,az` | `mg` | `getAccelerometer()` → `x,y,z` |
| 3–5 | `gx,gy,gz` | `mdps` | `getGyroscope()` → `x,y,z` |
| 6–8 | `mx,my,mz` | `mgauss` | `getMagnetometer()` → `x,y,z` |
| 9–12 | `quat_w,quat_x,quat_y,quat_z` | `1` | `quaternion.w/x/y/z` on each 13-row motion result |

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

Marker outlets have no manufacturer/channel description, one string channel and nominal rate 0. The original native fallback label/unit (`Channel 1`, `unknown`) are checked. String values, empty strings, Unicode and repeated marker codes survive unchanged. The API does not parse marker prefixes as integers or treat a held/repeated code as a duplicate edge.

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

Imports/registration are inert. Acquisition runs in the existing isolated native backend after explicit setup. The shared reader adds no prefetch/background drain or keepalive; empty reads use demand-driven10–250 ms backoff. Getters/streams share the existing consumer lease and support its cancellation/deadline cleanup. A single-use inlet cannot be borrowed across profiles.

Default pull limits:4096 samples, 262144 values and 8 MiB retained/owned storage; configurable upper limits65536 samples, 1048576 values and 64 MiB. Whole backing buffers are counted, including oversized buffers behind small views. String arrays count 8 bytes per slot plus 2 bytes per UTF16 code unit, excluding engine-specific object overhead. Arrays are copied once before publication; raw and projections share owned numeric storage. Source identity, row/type/rate/clock, increasing batch sequence and native queue diagnostics are checked on every nonempty pull. Signal NaN/Infinity is retained; nonfinite timestamps, shared memory, receiver DSP, partial/sparse rows and source drift fail visibly. Queue saturation is preserved; liblsl does not provide an exact dropped-sample count here.

## Verification and remaining work

19 new core tests, 2 Node tests and 4 actual liblsl outlet/inlet tests pass.45 existing DSI/TMSi/BrainAccess core tests plus the actual BrainAccess native test pass after the shared metadata/batch changes. Strict public compiler consumers verify exact getters, native tools, string markers and quaternion presence. Actual browser module workers exercise all four layouts; authenticated worker HTTP preserves all three outlet kinds without optional backends. A development-only probe executes the pinned vendor LslServer definitions against synthetic settings/pylsl sinks:36 configurations confirm masked/custom channel names, 9/13-row motion and omitted push timestamps. It imports no vendor SDK and performs no hardware acquisition. Installed-archive evidence is tracked in [mentalab-coverage.json](../../../evidence/coverage/mentalab-coverage.json).

Physical headsets, current application/firmware variations, sustained throughput, Bluetooth/USB/platform behavior and device-level timing remain unverified. Independent raw packet decoding, finite binary recordings and passive host feeds are now implemented in [MENTALAB-WIRE.md](../../../docs/eeg/MENTALAB-WIRE.md). Selected [owned BLE/USB acquisition and explicit controls](../../../docs/eeg/MENTALAB-NATIVE.md) are now implemented. Full physical pairing/firmware/platform acceptance, computed impedance, remaining device storage/SDK/clock/marker contracts and publisher launch/stop remain separate work. No blanket Explore/Explore+/ExplorePro model support or medical validation is asserted. [SMARTING's separate access audit](../../../docs/eeg/SMARTING.md) records why it has no guessed vendor profile.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### mentalab-explore-4 · BrainFlow board session · Node · brainFlowProfileDevice

`health-codec-node/profiles` · [Type declarations](../../../../health-codec-node/src/profiles.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainFlowProfileDevice('mentalab-explore-4')` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `BrainFlowProfileSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `await device.command('describe')` | Check `status` before using the command’s `data`. |
| `await device.command('insertMarker', input)` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats`, `profile` |
| `device.api.connection()` | Connection members · `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof brainFlowProfileDevice<'mentalab-explore-4'>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  libraryPath: string;
  targetUserId: string;
  deviceId: string;
  params: NonNullable<Exclude<Settings, { playback: true }>['params']>;
};
~~~

The typed function starts with `export async function runSensor({ libraryPath, targetUserId, deviceId, params }: SensorInputs) {`.

Change `const setup =` to `const setup: Settings =`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof brainFlowProfileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'accelerometer'
  | 'gyroscope'
  | 'temperature'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · LSL feed · Core · mentalabLslDevice</summary>

`health-codec/local/mentalab` · [Type declarations](../../../dist/local/mentalab.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `mentalabLslDevice(input, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof mentalabLslDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof mentalabLslDevice>[0];
  options: Parameters<typeof mentalabLslDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof mentalabLslDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-3"></a>

<details>
<summary>Your selected channels · LSL feed · Node · mentalabDevice</summary>

`health-codec-node/mentalab` · [Type declarations](../../../../health-codec-node/src/mentalab.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `mentalabDevice(config, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  config: Parameters<typeof mentalabDevice>[0];
  options: Parameters<typeof mentalabDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ config, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof mentalabDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Heart electrical signal (ECG) · Live or replayed packets · Core · mentalabWireDevice</summary>

`health-codec/local/mentalab/wire` · [Type declarations](../../../dist/local/mentalab-wire.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `mentalabWireDevice(selection, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEmg()` | `result.data.emg` |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getEog()` | `result.data.eog` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `metadata`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selection: Parameters<typeof mentalabWireDevice>[0];
  options: Parameters<typeof mentalabWireDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof mentalabWireDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'emg'
  | 'ecg'
  | 'eog'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-5"></a>

<details>
<summary>Heart electrical signal (ECG) · Recording or file · Core · mentalabRecordingDevice</summary>

`health-codec/local/mentalab/wire` · [Type declarations](../../../dist/local/mentalab-wire.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `mentalabRecordingDevice(selection, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEmg()` | `result.data.emg` |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getEog()` | `result.data.eog` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `metadata`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selection: Parameters<typeof mentalabRecordingDevice>[0];
  options: Parameters<typeof mentalabRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof mentalabRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'emg'
  | 'ecg'
  | 'eog'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-6"></a>

<details>
<summary>Heart electrical signal (ECG) · Live Bluetooth or serial · Core · mentalabNativeDevice</summary>

`health-codec/local/mentalab/wire` · [Type declarations](../../../dist/local/mentalab-wire.d.ts) · [Setup example](#option-5)

| Call | What you get |
| --- | --- |
| `mentalabNativeDevice(selection, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEmg()` | `result.data.emg` |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getEog()` | `result.data.eog` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `metadata`, `close`, `setSamplingRate`, `setImpedanceMode`, `setTestSignal`, `formatMemory`, `resetSettings` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selection: Parameters<typeof mentalabNativeDevice>[0];
  input: Parameters<typeof mentalabNativeDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof mentalabNativeDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'emg'
  | 'ecg'
  | 'eog'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
