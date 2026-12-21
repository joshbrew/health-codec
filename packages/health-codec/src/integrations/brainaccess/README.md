# BrainAccess SDK callback data and Mobile / Kotlin LSL profile

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/BRAINACCESS.md) · [API reference and types](#api-reference-and-types)

**Read EEG and movement from a BrainAccess session.** Use a running LSL publisher or supply the compatible BrainAccess SDK on the host.

**External resources** · [BrainAccess docs](https://www.brainaccess.ai/documentation/mobile-app-docs/1.0.0/lsl.html)

<details>
<summary>Supported formats and testing limits</summary>

Mobile/Kotlin LSL plus selected C3.6.1 SDK host

Actual liblsl and synthetic native acquisition/control/worker proofs. Vendor runtime and physical/current models pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Brain activity (EEG)](#setup) | LSL feed · Core | Read, subscribe, collect samples |
| [Brain activity (EEG)](#option-1) | LSL feed · Node | Read, subscribe, collect samples |
| [Heart electrical signal (ECG)](#option-2) | App-supplied data · Core | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-3) | Host session · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read brain activity (EEG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Brain activity (EEG) · LSL feed · `brainAccessLslDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/BRAINACCESS.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `uid`, `sourceId`, `eeg`. |
| `options` | Settings for this driver. `BrainAccessDeviceOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainAccessLslDevice } from 'health-codec/local/brainaccess';

export async function runSensor({ input, options, setup }) {
  const sensor = brainAccessLslDevice(input, options);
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

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `outputMode`, `streamId` |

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

[API reference and types for `brainAccessLslDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Brain activity (EEG) · LSL feed · Node · brainAccessDevice</summary>

### Brain activity (EEG) · LSL feed · `brainAccessDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

[Find the connection settings and examples](../../../docs/eeg/BRAINACCESS.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `uid`, `sourceId`, `eeg`. |
| `options` | Settings for this driver. Include `source`, `libraryPath`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ config, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainAccessDevice } from 'health-codec-node/brainaccess';

export async function runSensor({ config, options }) {
  const sensor = brainAccessDevice(config, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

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

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `outputMode`, `streamId` |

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

[API reference and types for `brainAccessDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Heart electrical signal (ECG) · App-supplied data · Core · brainAccessSdkSourceDevice</summary>

### Heart electrical signal (ECG) · App-supplied data · `brainAccessSdkSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/BRAINACCESS.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `BrainAccessSdkSelection`. |
| `input` | The data or connection your app gives the driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selection, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  brainAccessSdkSourceDevice,
} from 'health-codec/local/brainaccess/sdk';

export async function runSensor({ selection, input }) {
  const sensor = brainAccessSdkSourceDevice(selection, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `channels`, `sampleRateHz`, `unit`. The connection closes after the read.

To try brain activity (eeg), change `device.getEcg()` to `device.getEeg()` in the task. Look under `result.data.eeg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `sequence` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `sequence` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `sequence` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `sequence` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `channels`, `sampleRateHz`, `profile`, `deviceName`, `sdkVersion` |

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

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.channels, data?.sampleRateHz);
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

[API reference and types for `brainAccessSdkSourceDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Heart electrical signal (ECG) · Host session · Node · brainAccessSdkDevice</summary>

### Heart electrical signal (ECG) · Host session · `brainAccessSdkDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the matching BrainAccess SDK library.

[Find the connection settings and examples](../../../docs/eeg/BRAINACCESS.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `BrainAccessSdkSelection`. |
| `options` | Settings for this driver. Include `source`, `expectedSerial`, `channels`, `libraryPath`, `pythonExecutable`, `deviceName`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ selection, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainAccessSdkDevice } from 'health-codec-node/brainaccess/sdk';

export async function runSensor({ selection, options }) {
  const sensor = brainAccessSdkDevice(selection, options);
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

**What you should see** · The console shows the reading under `ecg`. Look for `channels`, `sampleRateHz`, `unit`. The connection closes after the read.

To try brain activity (eeg), change `device.getEcg()` to `device.getEeg()` in the task. Look under `result.data.eeg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `sequence` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `sequence` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `sequence` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `sequence` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `channels`, `sampleRateHz`, `profile`, `deviceName`, `sdkVersion` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `runtime`, `getCapturePlan`, `getChargingSettings`, `getStatus`, `getBattery`, `getCoreConfig`, `getAnnotations`, `readLog`, `stats`, `close`, `annotate`, `clearAnnotations`, `setChargingSettings`, `pause`, `resume` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.channels, data?.sampleRateHz);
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

[API reference and types for `brainAccessSdkDevice`](#api-4)

</details>

<!-- end overview -->

Owned Mobile1.0/Kotlin2.2 LSL profile. [integration.json](integration.json) records source/protocol pointers. [../../../BRAINACCESS.md](../../../docs/eeg/BRAINACCESS.md) documents typed EEG/contact/motion I/O, mode checks, source hashes and remaining direct BLE/SDK/physical gates.

- `types.ts`: concrete float32 raw/projected shapes and precise normal/test-signal mode types.
- `metadata.ts`: immutable explicit layout and published row/type/unit/mode/rate semantics.
- `device.ts`: common source cursor and contact validation on every metric.
- Shared envelope/XML/batch/claim implementation: `src/bridges/lsl-profile.ts`, also used by DSI/TMSi.
- Native entry: `health-codec-node/src/integrations/brainaccess/device.mjs`, using the existing isolated inlet.

No vendor SDK, native library, driver, Android dependency or device-control transport is bundled or installed.

[SDK callback/source guide](../../../docs/eeg/BRAINACCESS-SDK.md): independent3.6.1 [types](sdk/types.ts),[checked metadata/owned callback snapshots](sdk/snapshot.ts),and [common factory](sdk/device.ts) at `health-codec/local/brainaccess/sdk`. All four original callback dtypes,exact size_t words and contact/digital/streaming/unknown rows survive. Selected direct baseline3/3 complete;the isolated C acquisition/control route is linked below,with header reconciliation and bounded-lifetime proofs. The public SDK source contract is now available;direct BLE still needs its byte-level contract. No vendor source bodies/runtime/assets are bundled.

[Native C guide](../../../docs/eeg/BRAINACCESS-NATIVE.md): `health-codec-node/brainaccess/sdk` owns [Node client](../../../../health-codec-node/src/integrations/brainaccess/sdk-client.mjs),[C ABI](../../../../health-codec-node/src/integrations/brainaccess/abi.py),[runtime](../../../../health-codec-node/src/integrations/brainaccess/runtime.py) and [canonical process boundary](../../../../health-codec-node/src/integrations/brainaccess/bridge.py). Native binaries/Python are explicit host dependencies;no SDK import/download on registration.

<!-- generated driver guide -->

## BrainAccess EEG, contact and motion through LSL

**Active priority 6 / BrainAccess direct baseline 3/3:** the separate
[SDK callback/source API](../../../docs/eeg/BRAINACCESS-SDK.md) now preserves all four public3.6.1
callback types, exact size_t counters, native contact/digital/streaming rows and
typed common getters. Public Python/C SDK contracts are available; the old blanket
SDK-access gate has been superseded by that source audit. [Isolated native acquisition and read-only SDK tools](../../../docs/eeg/BRAINACCESS-NATIVE.md) are
implemented with explicit controls/configuration and final C/Python ABI/resource audit (selected baseline 3/3). This guide describes the LSL route.

`health-codec/local/brainaccess` implements the documented **Mobile1.0 / Kotlin2.2 outlet layout**. `health-codec-node/brainaccess` registers it on the existing isolated native inlet. The core profile and HTTP/browser consumers have zero third-party runtime dependencies. Native acquisition selects the host's existing liblsl/Koffi installation only on setup. No BrainAccess SDK, Android runtime, driver or publisher is installed or started.

The published mobile workflow covers HALO, MINI, MIDI, MAXI and EXG8 with different motion capabilities. This adapter validates an explicitly selected outlet layout; it does not infer a model from a stream name or establish physical model/firmware acceptance. Other desktop/SDK outlet layouts need their own schema audit.

## Minimal workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { brainAccessDevice } from 'health-codec-node/brainaccess';

const board = createHealthApi({
  board: brainAccessDevice(
    {
      uid: observedUid,
      sourceId: observedSourceId,
      eeg: ['C3', 'C4'], // all active EEG rows, in actual native order
      accelerometer: true,
      gyroscope: true, // select only when this outlet actually has it
    },
    {
      libraryPath: explicitLiblslPath,
      source: {
        targetUserId: authorizedUserId,
        connectionId: 'session-1',
        deviceId: 'selected-headset',
        transport: 'lsl',
      },
      batchSamples: 128,
    },
  ),
}).device('board');
await board.start({});
const r = await board.getEeg();
if (r.status === 'ok') consume(r.data.eeg, r.raw);
await board.disconnect();
```

These labels/layout are an original two-channel example, not a default montage. Use the observed exact UID/source ID and actual active labels. Mobile's source ID is random and lasts until the app closes; it is not a serial number, MAC or authenticated wearer identity. Use the existing explicit `resolveLslStreams` workflow in [BRIDGES.md](../../../docs/api/BRIDGES.md). The native wrapper pins UID/full XML/source ownership; setup bodies cannot choose a different runtime, patient/source or output mode.

For a host-owned inlet/gateway, including an existing browser module worker:

```ts
import { brainAccessLslDevice } from 'health-codec/local/brainaccess';

const definition = brainAccessLslDevice(
  {
    uid: observedUid,
    sourceId: observedSourceId,
    eeg: ['Fp1', 'Fp2'],
  },
  { connect: (input, signal) => openSelectedHostInlet(input, signal) },
);
```

Only explicitly enabled motion branches appear in the concrete handle's getters/types. `.api.connection()` retains the exact native/host connection type and its clock-correction/diagnostic methods. Native tools have one canonical `.api` location.

## Native layout and typed outputs

The complete ordered layout is `[EEG…][Accel_x/y/z]?[Gyro_x/y/z]?[contact_<EEG label>…]`. Config includes all active EEG labels so contact pairs cannot shift silently. Repeated labels remain positional. The parser requires the documented type/unit pairs: EEG/`microvolt`, Accel/`m/s^2`, Gyroscope/`deg/s`, contact/`value`; manufacturer is `Neurotechnology`. No `uV` alias, unit conversion or guessed channel classification is applied.

| Surface | Output |
| --- | --- |
| `getEeg()` / `stream('eeg')` | `BrainAccessEeg`: output mode, source/stream/sequence/rate/clock, original `Float64Array` timestamps, EEG `Float32Array` values and paired native float32 contact arrays |
| `getAccelerometer()` / stream | Typed X/Y/Z float32 arrays, literal unit `m/s^2`, same source clocks and nominal rate |
| `getGyroscope()` / stream | Typed X/Y/Z float32 arrays, literal unit `deg/s`, same source clocks and nominal rate |
| `raw:BrainAccessReading` | Complete owned float32 `BridgeBatch`, including all native contact/motion rows, plus checked `brainaccess` metadata |
| `readBrainAccessMetadata(descriptor, config)` | Immutable full descriptor/XML, channel metadata/order, exact mode/rate, row offsets and explicit clock/contact/gap-fill limitations |
| `.api.connection()` / `.api.stats()` / `.api.lastCloseResult` | Existing concrete native session, pull counters and original close report |

Getters share one exclusive demand-driven source cursor. Consecutive getters read successive batches. Use all native rows from a single `raw.batch` when EEG, motion and contact must cover the same interval. There are no duplicate per-metric rings, background drains or per-row worker messages. Projected arrays share the owned raw arrays; later source-buffer reuse cannot change an emitted batch.

Contact values are checked as 0/1 on **every pull**, including motion reads. They are native states, not impedance readings or a derived quality score. The SDK repeats one contact state per EEG channel across each publisher chunk. A common inlet batch may span several chunks, so values may change inside it. No edge detection, contact masking, event fabrication or zeroing of disconnected EEG is added; there is no inferred `getEvents()`.

Waveform NaN/infinity, clock repeats/regressions and source units remain unchanged. Motion rows stay aligned to the outlet's EEG-rate samples; no physical IMU acquisition rate, interpolation or deduplication is inferred. Existing queue occupancy is retained; exact overwritten-sample counts remain unknown (`droppedSamples:null`). A pre-pull capacity flag need not match post-pull buffered rows.

## Normal, diagnostic and unavailable provenance

`outputMode` defaults to `normal`. A source advertising `test_signal` fails setup unless config explicitly selects `outputMode:'test_signal'`. Diagnostic output remains tagged in `data.eeg.outputMode` and `raw.brainaccess.outputMode`; literal configurations preserve the literal mode in editor hints, while dynamic mode selections have a union type. Test-signal samples are not asserted to be physiological EEG. Mode/schema changes require a new explicit source setup.

Only the published 250/500 Hz profile is accepted; optional `sampleRateHz` pins one exact rate. A rate outside that profile is rejected, rather than guessed from a hardware name. Ohm/impedance layouts and other units are rejected. Reported metadata cannot attest a publisher's true hardware state or calibration, and no separate unadvertised SDK impedance flag is inferred.

The Kotlin outlet pushes whole chunks with implicit LSL push time. These are source-host LSL seconds, not UTC or independently verified hardware capture times. Native `.api.connection().clockCorrection()` remains separate evidence and is never applied implicitly. The richer SDK `EegChunk` device/host timestamps, sample indexes, battery and missing-sample/gap-fill flags do not appear in the documented LSL columns. They are not reconstructed from zeros, counter guesses or receipt times. Metadata explicitly reports `gapFill:'not-advertised'`; upstream synthetic gap-filled values cannot be identified reliably through this route. A richer SDK/native route is needed for that provenance.

## Bounds and integration boundaries

Config accepts 1–64 active EEG labels and explicit independent motion flags; this is a parser ceiling, not a physical channel-count claim. Default limits: 4,096 samples/pull (max 65,536), 262,144 aggregate native values (max 1,048,576), 8 MiB input backing buffers and 8 MiB owned output (each max 64 MiB). The shared envelope allows 256 total rows, 32,768 XML characters/65,536 UTF-8 bytes; the existing native inlet is stricter at 32 KiB UTF-8 and 65,536 values per pull. `batchSamples:128` fits this profile's maximum layout.

One shared XML/envelope/float32/ownership implementation serves BrainAccess, DSI and TMSi. Metadata is copied before asynchronous parsing. Known scalar/container duplicates, shifted/missing row fields, namespaces, nested scalar tricks, DTD/entities, unsupported modes/units/rates and UID/source mismatches fail visibly. Unknown extensions remain in the original XML. There is no XML network/schema execution. Data pulls check source ownership, all rows/dtypes/clock/rate, increasing host sequence, byte budgets and native contact flags before delivery.

The existing common pull lifecycle owns exclusive reads, empty-read backoff, cancellation, failed readiness and close. A connection cannot be borrowed/reopened across checked profiles. Disconnect closes only the owned inlet, not the external headset/app. Host I/O must honor its AbortSignal; arbitrary host promises cannot be forcibly cancelled. Native blocking calls stay inside the existing isolated process; use the existing acquisition worker to keep decoding/request work off the UI/server thread.

Put `brainAccessDevice(...)` in a host-owned `createDevices()` module and use the authenticated HTTP/socket server from [SERVER.md](../../../docs/api/SERVER.md). Device lists, source identity, UID, mode and runtime belong to that trusted module. The existing wire v1 carries float32 arrays/raw metadata without another application data format. Browser module workers can validate/project selected gateway batches; this does not implement browser-native liblsl or direct BrainAccess BLE.

## Sources, checks and work left

Primary references: [Mobile1.0 LSL contract](https://www.brainaccess.ai/documentation/mobile-app-docs/1.0.0/lsl.html), [Kotlin2.2 outlet API](https://www.brainaccess.ai/documentation/kotlin-sdk/2.2.0/_static/dokka/lsl/com.neurotec.brainaccess.lsl/-brain-access-lsl-outlet/), [SDK installation](https://www.brainaccess.ai/documentation/kotlin-sdk/2.2.0/installation.html) and [vendor download/access page](https://www.brainaccess.ai/download/). Snapshot hashes and coverage boundaries are in [brainaccess-coverage.json](../../../evidence/coverage/brainaccess-coverage.json); no vendor SDK/code/assets are redistributed.

Validation: 18 new BrainAccess checks plus 36 DSI/TMSi regressions, strict core/native type consumers, original synthetic sources, actual liblsl implicit chunk-push timing, acquisition-worker/authenticated HTTP and real browser module workers. These do not validate physical headsets or an actual current vendor app. Physical model/firmware/mobile/platform, sustained throughput and timing acceptance remain pending.

Direct BLE packet/config/state/OTA behavior is **not implemented**. The public packet API refers to PROTOCOL.md and golden vectors in the customer SDK; the byte-level contract/artifacts remain unavailable. The public Python 3.6.1 source and shipped C headers are audited; the [typed callback data/source adapter](../../../docs/eeg/BRAINACCESS-SDK.md) accepts an explicit host provider, and the [isolated C route](../../../docs/eeg/BRAINACCESS-NATIVE.md) supplies one with native acquisition, read-only tools, grant-scoped controls and fixed configuration. Selected baseline 3/3 is complete with explicit model/ABI/resource limits. No SDK/native runtime is bundled or imported implicitly. Other desktop outlet schemas, computed impedance, OTA policy and recording contracts remain separate.

Focused checks: build the core, then `npm run test:brainaccess`. Node checks: `node --test packages/health-codec-node/tests/brainaccess.test.mjs packages/health-codec-node/tests/brainaccess.native.integration.mjs`; native acceptance requires the explicitly installed liblsl/Koffi runtime. The full test suite is not needed for this increment.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · LSL feed · Core · brainAccessLslDevice

`health-codec/local/brainaccess` · [Type declarations](../../../dist/local/brainaccess.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainAccessLslDevice(input, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof brainAccessLslDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof brainAccessLslDevice>[0];
  options: Parameters<typeof brainAccessLslDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof brainAccessLslDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

<a name="api-2"></a>

<details>
<summary>Brain activity (EEG) · LSL feed · Node · brainAccessDevice</summary>

`health-codec-node/brainaccess` · [Type declarations](../../../../health-codec-node/src/brainaccess.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `brainAccessDevice(config, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  config: Parameters<typeof brainAccessDevice>[0];
  options: Parameters<typeof brainAccessDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ config, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof brainAccessDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-3"></a>

<details>
<summary>Heart electrical signal (ECG) · App-supplied data · Core · brainAccessSdkSourceDevice</summary>

`health-codec/local/brainaccess/sdk` · [Type declarations](../../../dist/local/brainaccess-sdk.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `brainAccessSdkSourceDevice(selection, input)` | The driver to register as `sensor`. |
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
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selection: Parameters<typeof brainAccessSdkSourceDevice>[0];
  input: Parameters<typeof brainAccessSdkSourceDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof brainAccessSdkSourceDevice>;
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

<a name="api-4"></a>

<details>
<summary>Heart electrical signal (ECG) · Host session · Node · brainAccessSdkDevice</summary>

`health-codec-node/brainaccess/sdk` · [Type declarations](../../../../health-codec-node/src/brainaccess-sdk.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `brainAccessSdkDevice(selection, options)` | The driver to register as `sensor`. |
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
| `device.api.connection()` | Connection members · `read`, `metadata`, `runtime`, `getCapturePlan`, `getChargingSettings`, `getStatus`, `getBattery`, `getCoreConfig`, `getAnnotations`, `readLog`, `stats`, `close`, `annotate`, `clearAnnotations`, `setChargingSettings`, `pause`, `resume` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selection: Parameters<typeof brainAccessSdkDevice>[0];
  options: Parameters<typeof brainAccessSdkDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof brainAccessSdkDevice>;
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
