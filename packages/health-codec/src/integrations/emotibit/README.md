# EmotiBit

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/biofeedback/EMOTIBIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Compare pulse, movement, skin conductance and temperature.** Choose BrainFlow or the supported Wi-Fi data feed. You can also work from recorded packets.

<details>
<summary>Supported formats and testing limits</summary>

BrainFlow plus selected native WiFi/OSC and recordings

Independent tag/packet and worker paths implemented. Physical firmware, radio, timing and controls acceptance pending.

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [emotibit](#setup) | BrainFlow board session · Node | Read, subscribe, collect samples |
| [Your selected channels](#option-1) | Host session · Core | Read, subscribe, save messages |
| [Your selected channels](#option-2) | Network feed · Node | Read, subscribe, save messages |
| [Your selected channels](#option-3) | Network feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-4) | Network feed · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read optical pulse (PPG) once](#connect-and-read-once). Check the console for the result.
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

### Optical pulse (PPG) · BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Use this setup for 'emotibit'. Check the [board settings](../../../docs/reference/SUPPORT.md#brainflow-model-profiles) before starting.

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
  const sensor = brainFlowProfileDevice('emotibit');
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

**What you should see** · The console shows the reading under `ppg`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

To try motion, change `device.getPpg()` to `device.getAccelerometer()` in the task. Look under `result.data.accelerometer`.

**No data?** Check the BoardController path and the model settings. Close any other app using the board.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Optical pulse (PPG) | `device.getPpg()` | `'ppg'` | `result.data.ppg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
| Magnetometer | `device.getMagnetometer()` | `'magnetometer'` | `result.data.magnetometer` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
| Skin conductance (EDA) | `device.getEda()` | `'eda'` | `result.data.eda` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |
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
const live = device.subscribe('ppg', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Optical pulse (PPG)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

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
<summary>Your selected channels · Host session · Core · emotiBitDevice</summary>

### Choose a reading · Host session · `emotiBitDevice`

#### Setup

[Find the connection settings and examples](../../../docs/biofeedback/EMOTIBIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `metrics` | An array of the measurements you want to enable. `readonly EmotiBitMetric[]`. |
| `input` | The data or connection your app gives the driver. Include `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ metrics, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { emotiBitDevice } from 'health-codec/local/emotibit';

export async function runSensor({ metrics, input, metric, request }) {
  const sensor = emotiBitDevice(metrics, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ metrics, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose optical, heart rate, motion, EDA or temperature signals available on this transport. A packet can contain several values for one metric. Preserve the packet timing.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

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

[API reference and types for `emotiBitDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Your selected channels · Network feed · Node · emotiBitWifiDevice</summary>

### Choose a reading · Network feed · `emotiBitWifiDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/biofeedback/EMOTIBIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `metrics` | An array of the measurements you want to enable. `readonly EmotiBitMetric[]`. |
| `options` | Settings for this driver. Include `source`, `wifi`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ metrics, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { emotiBitWifiDevice } from 'health-codec-node/emotibit';

export async function runSensor({ metrics, options, metric, request }) {
  const sensor = emotiBitWifiDevice(metrics, options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ metrics, options, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose optical, heart rate, motion, EDA or temperature signals available on this transport. A packet can contain several values for one metric. Preserve the packet timing.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('setPower', input)`, `device.command('startRecording', input)`, `device.command('stopRecording')` |
| `device.api` | `connection`, `stats`, `wifi` |
| `device.api.connection()` | `read`, `stats`, `close` |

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

[API reference and types for `emotiBitWifiDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Your selected channels · Network feed · Core · emotiBitOscDevice</summary>

### Choose a reading · Network feed · `emotiBitOscDevice`

#### Setup

[Find the connection settings and examples](../../../docs/biofeedback/EMOTIBIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `metrics` | An array of the measurements you want to enable. |
| `input` | The data or connection your app gives the driver. Include `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ metrics, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { emotiBitOscDevice } from 'health-codec/local/emotibit';

export async function runSensor({ metrics, input, metric, request }) {
  const sensor = emotiBitOscDevice(metrics, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ metrics, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose optical, heart rate, motion, EDA or temperature signals available on this transport. A packet can contain several values for one metric. Preserve the packet timing.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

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

[API reference and types for `emotiBitOscDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Your selected channels · Network feed · Node · emotiBitOscUdpDevice</summary>

### Choose a reading · Network feed · `emotiBitOscUdpDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/biofeedback/EMOTIBIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `metrics` | An array of the measurements you want to enable. |
| `input` | The data or connection your app gives the driver. Include `source`, `udp`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ metrics, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { emotiBitOscUdpDevice } from 'health-codec-node/emotibit';

export async function runSensor({ metrics, input, metric, request }) {
  const sensor = emotiBitOscUdpDevice(metrics, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ metrics, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose optical, heart rate, motion, EDA or temperature signals available on this transport. A packet can contain several values for one metric. Preserve the packet timing.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats`, `udp` |
| `device.api.connection()` | `read`, `stats`, `close` |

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

[API reference and types for `emotiBitOscUdpDevice`](#api-5)

</details>

<!-- end overview -->

[Route manifest](integration.json) · [Direct Wi-Fi/native packet guide](../../../docs/biofeedback/EMOTIBIT.md) · [Existing BrainFlow presets](../../../docs/eeg/BRAINFLOW-PROFILES.md)

The direct codec owns types.ts,tags.ts,codec.ts and control.ts. OSC framing/patches/common getters live in osc.ts;firmware sidecar/EM observation types in metadata.ts. Native and OSC connections share datagrams.ts ownership/deadline/close handling;client.ts/device.ts provide native getters. Public entry:`health-codec/local/emotibit`.

The optional `health-codec-node/emotibit` entry points to integration-owned `wifi.mjs/.d.ts` for selected three-channel pairing,keepalive,time servicing and explicit power/SD controls,plus `udp.mjs/.d.ts` for passive ingress. `emotiBitWifiDevice` composes the same common data/raw getters and existing worker/HTTP host. Trusted examples live in the Node package. No backend download,scan or implicit SD recording.

The same Node entry exposes `emotiBitOscUdpDevice` from the integration-owned osc.mjs/.d.ts and shared UDP receiver. OSC and firmware sidecar examples are in the guide;native headers absent from OSC are never fabricated. Existing three-preset BrainFlow acquisition remains separate through `health-codec-node/profiles`. Native tools use `.api`;physical/custom-firmware,additional logs and durability acceptance remain pending.

<!-- generated driver guide -->

## EmotiBit Wi-Fi, OSC and firmware metadata

`health-codec/local/emotibit` independently reads the EmotiBit native six-field, LF-delimited packet format. It exposes typed PPG, EDA, temperature, motion, heart-rate and oxygen-saturation packet families plus canonical events. Each native packet keeps its own header, sample count, reliability and raw bytes. The existing BrainFlow three-preset route remains separately selectable through `health-codec-node/profiles`.

The optional Node route independently pairs with a selected EmotiBit, owns its advertising/control/data channels, services keepalives and native time requests, and exposes explicit power/SD recording commands. Passive native packets and Oscilloscope OSC relays are separately selectable. A typed firmware sidecar reader supplies explicitly selected units/rates/setup metadata; it does not guess a universal sensor profile. Wi-Fi credential provisioning, broadcast discovery and physical firmware/radio acceptance remain outside the validated boundary.

## Direct device setup

```js
import { createHealthApi } from 'health-codec/api';
import { emotiBitWifiDevice } from 'health-codec-node/emotibit';

const definition = emotiBitWifiDevice(['ppg', 'eda', 'events'], {
  source: { targetUserId, connectionId, deviceId, transport: 'wifi' },
  wifi: {
    localAddress: selectedLocalIp,
    device: { address: selectedDeviceIp, deviceId: nativeDeviceId },
  },
});
const sensor = createHealthApi({ sensor: definition }).device('sensor');
await sensor.start({}); // HE/HH → EC → incoming TCP + matching PO → MN
try {
  const result = await sensor.getPpg();
  if (result.status === 'ok') consume(result.data.ppg, result.raw);
  // Explicit local control;receipt confirms the host write only.
  const receipt = await definition.api.wifi().setPower('low');
  archive(receipt.raw);
} finally {
  await sensor.disconnect();
}
```

The host and device must already share a reachable Wi-Fi network. Supply canonical IPv4 literals and the exact native DI device ID. The source's `deviceId` is your application's source key; `wifi.device.deviceId` is the manufacturer's pairing ID. No scan, DNS, credential login or automatic reconnect runs. IPv6, wildcard/multicast/broadcast endpoints and taking over a busy device are excluded by this profile. The peer must be able to initiate TCP to the host's selected interface and send UDP to its data port; firewall/subnet routing must permit those channels.

The default startup mode explicitly requests normal acquisition (`MN`) only after pairing. Set `startupMode:'unchanged'` to leave power unchanged. Neither option starts SD recording. Startup is triggered by `sensor.start()`; importing the registration binds no sockets. Direct `openEmotiBitWifi(options)` begins its selected workflow immediately and exposes a `ready` promise.

`definition.api.wifi()` exposes the full typed session: `info()`, `stats()`, `readControl()`, `setPower()`, `startRecording()`, `stopRecording()` and `close()`. The last session remains accessible after shutdown for diagnostics. `.api.connection()` is the common native data reader, and `.api.lastCloseResult` forwards its live close result. Common getters retain the same selected family types as the passive route. Avoid competing readers on one source.

## Pairing, control and time service

Three channels follow the pinned manufacturer implementation: unicast advertising UDP (device port3131 by default), a host TCP listener that the device connects to, and host data UDP. `dataPort` and `controlPort` default to OS allocation. The device sends data from the advertised data port on its own IP; that sender IP/port is checked. For deployment, explicit fixed ports can simplify firewall rules.

Readiness requires all of: selected DI in an available `HH` reply (`DP,-1`), incoming TCP from the selected IP, and a `PO` confirming the advertised data port. A busy HH fails without sending EC or startup controls. The audited firmware emits HH with `dataLength:0` despite its DP/DI payload; the keyed control decoder handles that boundary anomaly and retains the exact native bytes. These checks establish protocol consistency, not cryptographic device/patient identity. The source protocol supplies no TLS or authentication.

HE/EC retries default to250ms within a5s whole-startup deadline. After readiness, one500ms ping service checks for PO; the host closes after3s without a pong, below the audited firmware's10s timeout. Pings/time servicing continue without a data reader; samples are never polled. Queue overflow, malformed selected input, deadline, lost TCP or abort terminate the session without reconnect or ownership takeover.

Native RD time requests are serviced on the data socket before a consumer read. By default, only the correlated `AK,<requestNumber>,RD` is sent: no host wall clock or sensor synchronization is invented. An explicit `timeSource({requested,packet,signal})` may supply requested `TL`/`TU` strings in native `YYYY-MM-DD_HH-MM-SS-ffffff` form. The request packet is an independent raw-preserving snapshot. Responses must finish within `timeReplyTimeoutMs` (default75ms, maximum95ms) against the firmware's100ms wait. The provider must honor cancellation and avoid blocking; a timer cannot preempt synchronous JavaScript. Elapsed-time checks prevent late clock writes after a CPU stall. Actual OS/radio timing still needs hardware acceptance. No returned host clock is remapped onto sensor samples.

Time requests are bounded to eight retained jobs; identical native timestamp/packet-number/payload requests coalesce while pending; completed entries expire one second after their first receipt. A duplicate does not trigger ACK retransmission. Original data datagrams, including duplicates, remain unchanged in the data stream. There is no lossless-delivery guarantee or hidden sample deduplication.

Power modes are `normal`/MN, `low`/ML, `maximum-low`/MM, `wireless-off`/MO and `hibernate`/MH. MO/MH release the local session after writing. `startRecording(name)` sends RB with a safe ASCII basename; the firmware adds its extensions and may append/replace existing files. `stopRecording()` sends RE. All command receipts have `{data:{tag,written:true,acknowledged:false},raw}`: a successful host write is not confirmation of device state, SD acceptance or recording completion. Check later native status/logs and the physical device. No recording is started implicitly.

Normal close and caller abort send ED only to a confirmed owned session when no uncertain TCP write is pending. Fault cleanup closes local channels without an extra physical command. ED releases the connection; it does not prove acquisition or SD recording stopped. `close()` is bounded (default2s) and reports `forced`, `disconnectSent`, `nativeAcquisitionStopped:false`, `recordingMayContinue:true`, `recordingRequested`, discarded datagram count and discarded bytes. Existing SD activity may predate this session and is not confirmed stopped. `recordingRequested` tracks whether this session attempted RB; it remains true after writing RE because the protocol provides no reliable SD acknowledgement. Native closes and in-flight work must settle before the process-local IP/advertising-port lease is released; forced/unsettled cleanup quarantines that lease for the process lifetime. Other applications/processes are not coordinated by that lease.

The active data queue defaults to256 datagrams/1MiB, maximum65507 bytes per datagram and256 packets per datagram. TCP native logs are incrementally LF-framed with a fixed65507-byte assembly bound and separate64-record/256KiB queue. Read them with `readControl()` when used; a full queue faults instead of silently dropping old logs. `info()` retains latest raw HH/PO and a copied latest outgoing advertisement. `stats()` includes peer rejections, queue usage, pings, EC attempts and time jobs. Native reads are demand-driven with no idle data-read timer; the core connection still enforces its own15s demanded-read deadline. Pinned source comments mention512-byte UDP chunks, but the audited sender writes complete datagrams; no speculative fragment-joining is added.

## OSC relay setup

```js
import { createHealthApi } from 'health-codec/api';
import { emotiBitOscUdpDevice } from 'health-codec-node/emotibit';

const sensor = createHealthApi({
  sensor: emotiBitOscUdpDevice(['ppg', 'eda', 'accelerometer'], {
    source: { targetUserId, connectionId, deviceId, transport: 'osc' },
    udp: {
      localAddress: '127.0.0.1',
      localPort: 12345,
      remote: { address: selectedOscilloscopeIp },
    },
  }),
}).device('sensor');
await sensor.start({});

try {
  const result = await sensor.getPpg();
  if (result.status === 'ok') consume(result.data.ppg, result.raw);
} finally {
  await sensor.disconnect();
}
```

Enable OSC output in the existing Oscilloscope application and configure its `oscOutputSettings.xml` destination to this receiver. The pinned default destination is localhost:12345; the receiver itself requires an explicit local address/port and selected sender IP. Sender port filtering is optional because the relay may use an ephemeral source port. `.api.udp()` exposes actual receiver ports and queue diagnostics. The [trusted relay registration](../../../../health-codec-node/examples/emotibit-osc-devices.mjs) uses `HEALTH_CODEC_EMOTIBIT_OWNER`, `_DEVICE`, `_OSC_SENDER_ADDRESS` and optional `_OSC_LOCAL_ADDRESS`/`_OSC_LOCAL_PORT`/`_OSC_SENDER_PORT`.

Browser/other hosts may use `emotiBitOscDevice(metrics,{source,openDatagrams})` with an explicitly supplied datagram port; the browser does not acquire a native UDP socket. `connectEmotiBitOsc()` exposes all raw messages, including unmapped addresses, through `.api.connection().read()`. The existing worker/HTTP server and familiar getters are unchanged. The relay route never pairs with, controls or enables output on the tracker/Oscilloscope.

`emotiBitOscDefaultPatch` contains all20 exact entries in the pinned vendor XML: PPG red/IR/green, HR, EDA, SCR amplitude/rise/frequency, humidity, XYZ acceleration/gyro/magnetometer, TH and T0. Default addresses start `/EmotiBit/0/`; that literal0 is not a device identifier. T1,EL,ER,O2,BI and original marker/status/log packets are not supplied by that default patch. The source forwards only channels in its plotting/input configuration, even when an output patch exists. Actual firmware/channel availability must be checked separately.

Pass `patch:{'/your/exact/address':'PI', ...}` for a modified upstream patchboard. It replaces the defaults, is snapshotted at definition construction, and supports at most256 exact addresses. Patterns and automatic device-index rewriting are excluded. Unknown addresses and non-float payloads stay raw and are skipped by common signal projections. There is no fabricated `getEvents()` for original markers that the source did not forward.

The pinned sender calls `addFloatArg` for each scalar and emits a message per native packet/output address. Header timestamp, packet number, native dataLength, reliability and original lexical values are discarded upstream. OSC `samples` therefore use Float32Array, with separate Uint8Array `finite` masks, `clock:'native-sensor-clock-not-forwarded'` and `unit:'native-unspecified'`. Finite values do not prove original packet reliability or calibration. Host receipt is separate. No six-field packet header, cross-axis alignment, sample period, loss estimate or original NaN payload is reconstructed.

`decodeEmotiBitOscDatagram()` independently checks big-endian float32/message framing, ASCII strings/zero padding, exact float argument length, bare messages and nested bundles. Message offsets/raw slices point into one owned datagram snapshot. Every enclosing bundle's unsigned64-bit time word is retained as bigint in outer→inner order; `1n` is the OSC immediate sentinel. These are relay scheduling metadata, not measured sensor sample times. The receiver does not schedule invocation, expand NTP eras, validate nested time ordering, synchronize clocks or convert time words to UTC. It is a receive codec for this data profile, not a general OSC method-dispatch server. Type payloads other than all-`f` are opaque and **not argument-validated**; they are never coerced to sensor values.

Default bounds: maximum65507 datagram bytes,256 total packet elements (messages and bundle containers, including empty ones/root), eight nested levels and4096 float arguments per message. Configurable maxima are4096 elements,16 nested levels and16384 arguments. The existing UDP queue, peer filtering, ownership, deadlines and close semantics apply. It does no idle polling, forwarding, replay or fragment stitching. Original datagrams may be lost, duplicated or reordered. A selected malformed float packet or capacity breach fails explicitly; opaque future argument payloads remain visible only as raw.

## Firmware metadata and observed mode

```js
import {
  decodeEmotiBitInfoJson,
  emotiBitChannelInfo,
} from 'health-codec/local/emotibit';

const info = decodeEmotiBitInfoJson(selectedInfoFileBytes);
const ppg = emotiBitChannelInfo(info, 'PI');
console.log(ppg?.units, ppg?.nominal_srate, ppg?.setup);
// Supply info alongside source/wifi/udp in any native or OSC device definition.
// The host must select the sidecar for the intended recording/device.
```

The firmware's `printConfigInfo()`/`writeInfoJson()` writes `*_info.json` to the SD card at recording start. This is **external file metadata**, not live negotiation through the Wi-Fi/OSC session. No sidecar is fetched or selected automatically. Pass `info` explicitly to native datagram, direct Wi-Fi or OSC factories to attach matching `metadata` to projected signals and the complete `info` file to raw batches. Connection setup revalidates/snapshots its bytes. The host is responsible for file/device/recording association; sidecar identifiers and network peers do not authenticate that association.

Typed source fields cover device/source/hardware/SKU/firmware/variant/MAC/creation values; all14 optional channel groups in the audited branches; typeTags/channel counts/formats; declared nominal rates/units; IMU ranges/bandwidth; PPG averaging/LED/ADC/pulse settings; temperature sensor identifiers; and both older EDA reference/resistance/filter settings and newer EDA transform slope/intercept. Fields are optional where omitted by hardware/firmware. Native nulls, zero/absent rates, unknown fields and spellings such as `degrees celcius`, `microteslas` and `mS` are preserved. A thermopile branch writes `oversampling_rate` outside setup; that location is retained.

The reader accepts at most256KiB,128 records,16384 JSON values/keys and16 levels. It rejects duplicate JSON keys, unsafe numeric integers, invalid UTF-8, malformed known fields, duplicate channel tags and inconsistent channel counts. Structured JSON is frozen with null-prototype objects; complete original bytes remain under `raw`. No paths, links or external references in JSON are followed. Do not use nominal rates to manufacture per-sample time or apply setup calibration to already-converted firmware values. Projected `unit` stays `native-unspecified`; explicit sidecar declarations remain separate under `metadata`.

`emotiBitModeStatus(packet)` projects observed native EM packets as `recording:{state:'RB',filename}` or `{state:'RE'}`, plus native power code and the unchanged packet. Firmware reports `dataLength:4` even when an RB filename adds a fifth token; that source anomaly is checked without rewriting raw. This observation is not a correlated command acknowledgement or proof that SD buffers flushed. Other time/marker/composite/log payloads remain raw until their individual contracts are implemented.

## Passive native feed setup

```js
import { createHealthApi } from 'health-codec/api';
import { emotiBitDevice } from 'health-codec/local/emotibit';
import { openEmotiBitUdpReceiver } from 'health-codec-node/emotibit';

const sensor = createHealthApi({
  sensor: emotiBitDevice(['ppg', 'eda', 'events'], {
    source: { targetUserId, connectionId, deviceId, transport: 'udp' },
    openDatagrams: (signal) =>
      openEmotiBitUdpReceiver({
        localAddress: selectedLocalIp,
        localPort: selectedLocalPort,
        remote: { address: selectedSenderIp, port: selectedSenderPort },
        signal,
        readTimeoutMs: null,
      }),
  }),
}).device('sensor');
await sensor.start({});

try {
  const result = await sensor.getPpg();
  if (result.status === 'ok') {
    for (const packet of result.data.ppg) {
      consume(packet.tag, packet.samples, packet.finite, packet.header);
    }
    archive(result.raw); // Complete unmodified datagram and every native packet.
  }
} finally {
  await sensor.disconnect();
}
```

Select only the families your application expects. Literal selections retain specific tag unions and output hints. Each getter consumes a different next relevant datagram. To correlate all families carried in one datagram, call `sensor.api.connection().read()` once and project that same batch. A datagram containing different tags is not evidence that their samples share timestamps, rates or indices.

Common getters skip datagrams without a matching interpretable family, including exclusively truncated/future-version scalar data; skipped reads are bounded and counted on `.api.stats()`. To inspect or journal every packet, consume the low-level reader instead of alternating it with common getters. There is no hidden replay cache or durable journal.

Setup is empty and host-pinned: callers cannot retarget a participant or endpoint. The current protocol does not authenticate a person/device. IP/port filtering and host source attribution do not establish patient identity. The common server's existing authorization/owner policy applies when exposed over HTTP.

## Typed sensor coverage

| Common getter       | Native tags                      | Meaning retained                                                                                       |
| ------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| getPpg              | PI, PR, PG                       | Independent infrared, red and green native PPG arrays                                                  |
| getEda              | EA, EL, ER, SA, SF, SR           | EDA, level, response, response amplitude/frequency/rise-time remain separate tagged packets            |
| getTemperature      | T0, T1, TH                       | Distinct native temperature/thermopile outputs; no assumption that every channel is calibrated degrees |
| getAccelerometer    | AX, AY, AZ                       | Independent axis packet arrays                                                                         |
| getGyroscope        | GX, GY, GZ                       | Independent axis packet arrays                                                                         |
| getMagnetometer     | MX, MY, MZ                       | Independent axis packet arrays                                                                         |
| getHeartRate        | HR                               | Native heart-rate output; no pulse detection or recomputation                                          |
| getOxygenSaturation | O2                               | Native output when firmware supplies it; availability/clinical validation not implied                  |
| getEvents           | Non-scalar protocol1 packet tags | Existing HealthEvent rows; native text/control/log payload remains in raw                              |

`emotiBitSignal(packet)` additionally supports BI (native inter-beat intervals), H0 (humidity), BV/B% (battery) and SD (card usage). BI does not create a derived HRV getter. The 23 common signal tags and five additional scalar tags retain exact source meaning and `unit:'native-unspecified'`: this packet header has no per-channel unit/calibration contract. Apply a separately verified firmware/model binding before converting values or assigning units.

Scalar output is a Float64Array with a separate Uint8Array `finite` mask. Explicit native NaN/Inf tokens are retained; zero is not substituted. Malformed numeric tokens and scalar count mismatches reject. One optional terminal comma is excluded only when the declared scalar count matches. All original tokens remain on the packet. Clipping/overflow packets and the header reliability field stay separate from this lexical finite mask.

## Native packet contracts

The packet source is the manufacturer's [EmotiBit_XPlat_Utils](https://github.com/EmotiBit/EmotiBit_XPlat_Utils/tree/0312eaa57a61ba0ae0185cdea2b4bb851f948713) revision `0312eaa57a61ba0ae0185cdea2b4bb851f948713`, especially `EmotiBitPacket.h/.cpp` and `EmotiBitComms.h`. The active workflow/OSC relay is independently implemented against [ofxEmotiBit](https://github.com/EmotiBit/ofxEmotiBit/tree/ce0018c5a0838f3d1827dc2f817a75f5feaaf649) revision `ce0018c5a0838f3d1827dc2f817a75f5feaaf649` and [EmotiBit_FeatherWing](https://github.com/EmotiBit/EmotiBit_FeatherWing/tree/47f981cef55dd1e0c012b85c7473624a2492c765) revision `47f981cef55dd1e0c012b85c7473624a2492c765`. OSC framing follows the [OSC1.0 specification](https://opensoundcontrol.stanford.edu/spec-1_0.html); the optional bare/bundle sender was also audited against [openFrameworks0.12.1](https://github.com/openframeworks/openFrameworks/tree/0.12.1/addons/ofxOsc/src). The [machine inventory](../../../evidence/coverage/emotibit-coverage.json) pins file hashes and source vocabulary. Vendor sources are research references only; no upstream runtime or SDK is imported or packaged.

The six native fields are `timestamp,packetNumber,dataLength,typeTag,protocolVersion,dataReliability`, followed by an optional comma and payload, then LF. Timestamp is uint32, packet number and payload length uint16, version/reliability uint8. The firmware's header creator uses millis(); host-created records may have another origin. All values are retained without wrap extension, UTC conversion or inferred sample periods. Type tags are two native characters. Header timestamps cannot locate every sample within a packet.

The format is not RFC4180 CSV. Text/composite/user-note/control payloads are preserved as their native substring and tokens; their dataLength is not forced into a numeric sample-count rule. There is no guessed character-count, timestamp-pair or label/value normalization. Unknown tags and newer protocol versions remain raw without signal/event interpretation. Native End-of-Medium0x19 marks truncated payloads; those packets remain visible but are not promoted to numeric signals.

`decodeEmotiBitPacket(bytes)` accepts one complete or externally delimited line and reports `terminated`. `decodeEmotiBitDatagram(bytes)` requires a nonempty LF-terminated datagram with complete packet boundaries. It never joins tails from separate UDP messages, which may be lost, duplicated or reordered. CRLF is not silently substituted for the source LF protocol. UTF-8 decoding is strict. The source packet format has no checksum; framing/count checks do not establish complete, authentic or lossless capture.

`connectEmotiBit({source,openDatagrams})` owns a structural datagram port with `ready/read/close`. It does no prefetch. One demanded read returns `EmotiBitBatch`: all native packets, the exact whole datagram, host receipt time, optional actual sender address/port and received-datagram index. `stats()` counts received datagrams/packets. `close()` is bounded and reports `nativeAcquisitionStopped:false`; it cannot claim to have stopped a physical sensor or another application's recording.

## One event/data model

Common getters use the existing `{data,raw}` envelope; transport and storage use the existing health wire codec. `getEvents()` returns `HealthEvent` rows in `data.events`. `emotiBitEvents(batch)` provides the existing `HealthEventBatch` convenience shape with native packets under `raw` and `done:false` for a live feed. Event codes use system `emotibit:packet-type`; the clock is the native header counter with explicit `native-header-tick` units and source clock ID. Host receipt is not substituted for native acquisition time. Exact marker text, device logs, clipping/overflow/status and control payloads stay raw. No internal earlier schema, alias, invented event interpretation or packet-to-clinical code translation is introduced.

## Optional UDP backend and workers

`health-codec-node/emotibit` uses only Node's built-in dgram/net modules and the selected dependency-free codec. Importing it binds nothing. `openEmotiBitUdpReceiver()` requires explicit matching-family IP literals; no DNS or broadcast discovery. Specify the sender port when known; omitting it explicitly accepts any port on the chosen sender IP. The local port can be0 for an OS-assigned port, available through `address()` after `ready`; configure the upstream sender/forwarder separately.

UDP cannot pause the sender. Received datagrams are copied into an owned bounded queue; a full queue closes with a capacity fault rather than silently evicting samples. Defaults: 256 datagrams, 1MiB buffered raw bytes, maximum65507 bytes per datagram. Configurable limits are1–4096 datagrams and32bytes–16MiB queue bytes. Parsing allows at most256 native packets per datagram by default (maximum4096). Malformed packet/UTF-8/size failures remain explicit.

Native receiver read timeout defaults to15s, startup to15s and close to2s; a null read timeout permits idle reads. The core session separately has a15s whole-operation deadline. Abort/timeout/fault closes the owned port. Only one reader is allowed. Native close and in-flight reads must settle before a clean lease is released; forced/unsettled closes quarantine the port object. Late opens after cancellation are cleaned without stealing another owner's port. No timer polls when idle.

Place the same trusted registration in the existing `startHealthDemoWorker` host so UDP I/O, parsing and projections run outside the UI/HTTP control thread. Browsers call the existing `connectHealthServer()` and the same common getters. No Python, BrainFlow, liblsl, OSC library, WebSocket backend or vendor installation is pulled into this route. The existing BrainFlow/LSL adapters remain independent options with their own native clocks and lifecycle.

The included [passive server registration](../../../../health-codec-node/examples/emotibit-devices.mjs) reads `HEALTH_CODEC_EMOTIBIT_OWNER`, `_DEVICE`, `_LOCAL_PORT`, `_SENDER_ADDRESS`, and optional `_LOCAL_ADDRESS`/`_SENDER_PORT`. The [direct Wi-Fi registration](../../../../health-codec-node/examples/emotibit-wifi-devices.mjs) instead reads `_OWNER`, `_DEVICE`, `_LOCAL_ADDRESS`, `_DEVICE_ADDRESS` and `_VENDOR_ID` under the same prefix. Pass its module URL and `deviceIds:['sensor']` to the existing worker host. Importing either registration binds nothing; explicit device startup owns that workflow.

The direct definition also exposes typed common commands `setPower({mode})`, `startRecording({name})` and `stopRecording()`. Remote commands require an explicit registration allowlist such as `commands:['setPower']`; the example exposes none by default. SD mutation is a separate host authorization decision. Owner/token checks continue to use the existing server policy. Browser consumers use `sensor.command('setPower',{mode:'low'})` after an authorized start; they do not open the device sockets themselves. Local native access remains `definition.api.wifi()`.

## Validation and remaining work

The OSC/metadata increment adds21 focused core checks and one actual UDP/module-worker/HTTP check,including independent Python binary vectors,Buffer subranges,exact64-bit bundle words,opaque messages,sidecar shape/limits/bindings and the EM count anomaly. All156 affected checks pass:22 new,57 existing EmotiBit,24 shared API/wire and53 BIDS JSON/resolver regressions. The installed-archive proof exercises the OSC worker route with optional backends absent. It is synthetic;no physical Oscilloscope relay or new firmware acceptance is claimed.

Focused parser/common/lifecycle tests cover native integer boundaries, every selected tag family, nonfinite tokens, raw text/composite/truncated/future-version packets, exact datagram boundaries and canonical events. Actual loopback tests cover passive UDP and independent three-channel firmware emulation: pairing order, busy/mismatched identity/ports, retry, keepalive loss, native command receipts, time deadlines/duplicates, TCP logs, queue bounds, abort and exclusivity. Module-worker/HTTP tests carry typed arrays, NaN/quality masks, raw bytes, events and allowlisted controls end-to-end. Installed-archive checks exercise the same selected direct route without optional backends. Strict core and Node consumer declarations pass. The simulator hand-encodes native frames independently of the host codec. No physical EmotiBit, radio timing, sustained throughput or flashed firmware acceptance has been validated.

Remaining: verified live metadata discovery/custom firmware binding; additional structured composite/time/marker/log payload adapters; durable recording storage and confirmed physical SD acceptance; counter loss/reset policy; sustained device/platform/firmware acceptance. Sidecar declarations and OSC compatibility do not prove a physical firmware/radio session. Existing BrainFlow preset metadata and SDK synthetic playback do not replace those checks.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### emotibit · BrainFlow board session · Node · brainFlowProfileDevice

`health-codec-node/profiles` · [Type declarations](../../../../health-codec-node/src/profiles.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainFlowProfileDevice('emotibit')` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `BrainFlowProfileSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getPpg()` | `result.data.ppg` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getMagnetometer()` | `result.data.magnetometer` |
| `await device.getEda()` | `result.data.eda` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('ppg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ppg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('ppg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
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
type Definition = ReturnType<typeof brainFlowProfileDevice<'emotibit'>>;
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

type ReadArgs = Parameters<Device['getPpg']>;
type Reply = Awaited<ReturnType<Device['getPpg']>>;
type PpgData = typeof result.data.ppg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'ppg'
  | 'accelerometer'
  | 'gyroscope'
  | 'magnetometer'
  | 'eda'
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
<summary>Your selected channels · Host session · Core · emotiBitDevice</summary>

`health-codec/local/emotibit` · [Type declarations](../../../dist/local/emotibit.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `emotiBitDevice(metrics, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  metrics: Parameters<typeof emotiBitDevice>[0];
  input: Parameters<typeof emotiBitDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ metrics, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof emotiBitDevice>;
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
<summary>Your selected channels · Network feed · Node · emotiBitWifiDevice</summary>

`health-codec-node/emotibit` · [Type declarations](../../../../health-codec-node/src/emotibit.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `emotiBitWifiDevice(metrics, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('setPower', input)` | Check `status` before using the command’s `data`. |
| `await device.command('startRecording', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stopRecording')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats`, `wifi` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  metrics: Parameters<typeof emotiBitWifiDevice>[0];
  options: Parameters<typeof emotiBitWifiDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ metrics, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof emotiBitWifiDevice>;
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
<summary>Your selected channels · Network feed · Core · emotiBitOscDevice</summary>

`health-codec/local/emotibit` · [Type declarations](../../../dist/local/emotibit.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `emotiBitOscDevice(metrics, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  metrics: Parameters<typeof emotiBitOscDevice>[0];
  input: Parameters<typeof emotiBitOscDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ metrics, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof emotiBitOscDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-5"></a>

<details>
<summary>Your selected channels · Network feed · Node · emotiBitOscUdpDevice</summary>

`health-codec-node/emotibit` · [Type declarations](../../../../health-codec-node/src/emotibit.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `emotiBitOscUdpDevice(metrics, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats`, `udp` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  metrics: Parameters<typeof emotiBitOscUdpDevice>[0];
  input: Parameters<typeof emotiBitOscUdpDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ metrics, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof emotiBitOscUdpDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>
