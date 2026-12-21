# Wearable Sensing DSI / LSL and optional direct C SDK

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/DSI.md) · [API reference and types](#api-reference-and-types)

**Read electrical signals from a DSI system.** Use an LSL publisher or a compatible DSI SDK on the host. Select the channels for this session.

**External resources** · [Wearable Sensing downloads](https://support.wearablesensing.com/help/downloads/index.html)

<details>
<summary>Supported formats and testing limits</summary>

Selected DSI LSL and optional public C1.13.1 native SDK

Actual liblsl and selected synthetic native acquisition/control proof. Real runtime, model and platform acceptance pending.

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

### Brain activity (EEG) · LSL feed · `dsiLslDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/DSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `uid`, `eeg`. |
| `options` | Settings for this driver. `DsiDeviceOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dsiLslDevice } from 'health-codec/local/dsi';

export async function runSensor({ input, options, setup }) {
  const sensor = dsiLslDevice(input, options);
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
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `streamId`, `sequence` |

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

[API reference and types for `dsiLslDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Brain activity (EEG) · LSL feed · Node · dsiDevice</summary>

### Brain activity (EEG) · LSL feed · `dsiDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

[Find the connection settings and examples](../../../docs/eeg/DSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `uid`, `eeg`. |
| `options` | Settings for this driver. Include `source`, `libraryPath`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ config, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dsiDevice } from 'health-codec-node/dsi';

export async function runSensor({ config, options }) {
  const sensor = dsiDevice(config, options);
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
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `streamId`, `sequence` |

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

[API reference and types for `dsiDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Heart electrical signal (ECG) · App-supplied data · Core · dsiSdkSourceDevice</summary>

### Heart electrical signal (ECG) · App-supplied data · `dsiSdkSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/DSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `DsiSdkSelection`. |
| `input` | The data or connection your app gives the driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selection, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dsiSdkSourceDevice } from 'health-codec/local/dsi/sdk';

export async function runSensor({ selection, input }) {
  const sensor = dsiSdkSourceDevice(selection, input);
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
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `channels`, `sampleRateHz`, `profile`, `serialNumber`, `apiVersion` |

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

[API reference and types for `dsiSdkSourceDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Heart electrical signal (ECG) · Host session · Node · dsiSdkDevice</summary>

### Heart electrical signal (ECG) · Host session · `dsiSdkDevice`

#### Setup

**Node host** · `health-codec-node` requires the approved DSI SDK and its native library.

[Find the connection settings and examples](../../../docs/eeg/DSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `DsiSdkSelection`. |
| `options` | Settings for this driver. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ selection, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dsiSdkDevice } from 'health-codec-node/dsi/sdk';

export async function runSensor({ selection, options }) {
  const sensor = dsiSdkDevice(selection, options);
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
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `metric` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `channels`, `sampleRateHz`, `profile`, `serialNumber`, `apiVersion` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `runtime`, `getStatus`, `stats`, `close` |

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

[API reference and types for `dsiSdkDevice`](#api-4)

</details>

<!-- end overview -->

Protocols,source ownership and public pointers: [integration.json](integration.json).

- LSL publisher profile: `types.ts`,`metadata.ts`,`device.ts`;bounded exact-UID/XML
  float32 acquisition at `health-codec/local/dsi`,optional isolated host at
  `health-codec-node/dsi`. [LSL guide](../../../docs/eeg/DSI.md).
- Direct C1.13.1 source: `sdk/types.ts`,`sdk/snapshot.ts`,`sdk/device.ts` at
  `health-codec/local/dsi/sdk`;owned raw Float64/native metadata plus typed
  selected common EEG/EMG/ECG/EOG getters. [Acquisition](../../../docs/eeg/DSI-NATIVE.md).
- Optional C host: `health-codec-node/dsi/sdk`,with `inspectDsiSdkRuntime`,
  `createDsiSdk`,`dsiSdkDevice` and explicit idle `openDsiSdk`.
  [Runtime inspection](../../../docs/eeg/DSI-SDK.md),[management/final audit](../../../docs/eeg/DSI-MANAGEMENT.md).

Selected C baseline3/3 complete:90effective bindings,all115declarations audited,
25individual exclusions. One canonical wire,no SDK or backend on import. Host
serial port feeds the C SDK;this is not an independent raw Bluetooth/serial
decoder. Current SDK,exact export schemas and physical acceptance remain gates.

<!-- generated driver guide -->

## Wearable Sensing DSI via LSL

The separate [direct SDK audit and runtime probe](../../../docs/eeg/DSI-SDK.md) is now implemented
alongside [direct C acquisition](../../../docs/eeg/DSI-NATIVE.md) and
[idle management/final audit](../../../docs/eeg/DSI-MANAGEMENT.md), completing3/3 selected steps.
The probe opens no headset; direct acquisition is explicit and separate from
this read-only LSL publisher route.

This integration reads the **vendor-linked dsi2lsl publisher profile**: float32 EEG/montage rows, advertised microvolt units, reference/channel XML and optional explicitly mapped TRG rows. It uses the existing isolated LSL inlet; it does not include the proprietary DSI SDK, access-gated TCP client or a direct Bluetooth/USB driver. The protocol profile is pinned to the public publisher source, not inferred from a marketing model name.

```js
import { createHealthApi } from 'health-codec/api';
import { dsiDevice } from 'health-codec-node/dsi';

const definition = dsiDevice(
  {
    uid: observedOutletUid,
    eeg: ['C3', 'C4'].map((label, i) => ({ key: `channel:${i}`, label })),
    // Include only if this configured source actually exports the TRG row.
    triggers: [{ key: 'channel:2', label: 'TRG', bits: 8 }],
  },
  {
    libraryPath: absolutePathToInstalledLiblsl,
    source: {
      targetUserId: 'participant-1',
      connectionId: 'dsi-inlet',
      deviceId: 'selected-source',
      transport: 'lsl',
    },
  },
);
const board = await createHealthApi({ headset: definition }).start(
  'headset',
  {},
);
try {
  const result = await board.getEeg();
  if (result.status === 'ok') {
    consume(result.data.eeg.channels, result.data.eeg.timestamps);
    inspect(result.raw.batch, result.raw.dsi); // all native rows + checked descriptor/XML
  }
} finally {
  await board.disconnect();
}
```

The source acquisition application must already be running. Discover candidates with `resolveLslStreams` from `health-codec-node`, inspect the correct outlet and explicitly choose its observed UID; no first-match selection or recovery by name/source_id runs. Configure channel labels/roles from the actual publisher montage. Removing `triggers` removes the registered event getter from its exact type and capabilities. No physical model, amplifier serial number or consent identity is established by the source metadata.

Only the native LSL route needs a host-installed, platform-matched `liblsl` and optional `koffi@3.3.3`. Neither is downloaded or loaded when importing the core profile or constructing a definition. The existing native host starts on setup; all ABI calls run in its isolated process. The linked dsi2lsl acquisition program has its own DSI SDK/runtime requirements, managed separately by the operator. No vendor executable is started, installed, stopped or reconfigured by this package.

## Browser and server workflows

Register the definition above in `createDevices()` in an acquisition module, returning `{ headset: { device: definition, setup: {} } }`, and launch it with `startHealthDemoWorker` from `health-codec-node/server`. A signed-in/authorized app can then use `connectHealthServer(url, { token })`, `client.start('headset')` and the same `getEeg`, `getEvents` and `.stream('eeg')` handles. Trusted native registration pins the source, exact UID and library path; remote setup cannot select another address/user/UID or add receiver processing. [Server hosting and app-owned permissions](../../../docs/api/SERVER.md) remain unchanged.

The browser does not open native LSL itself. The `health-codec/local/dsi` entry is browser/worker-compatible and accepts an existing structural host or gateway connection:

```js
import { dsiLslDevice } from 'health-codec/local/dsi';

const definition = dsiLslDevice(config, {
  connect: (input, signal) => openYourOwnedInlet(input, signal),
});
```

That connection supplies `source`, `ready: Promise<{ descriptors }>`, `read(): Promise<BridgeBatch|null>`, `closed` and `close()`. `ready` must contain exactly one complete LSL descriptor with XML, normally obtained using `includeXml: true`. The host owns authorization, acquisition deadlines and native cleanup; the common lifecycle closes its owned connection on validation failure, active-read abort and disconnect. Each connection object is single-use and cannot be borrowed by another definition. Do not mix direct native reads/clock calls with an active common stream; they share the inlet's serialized native request slot.

## Expected I/O and hints

| Handle | Exact output |
| --- | --- |
| `getEeg()` / `.stream('eeg')` | `data.eeg: DsiEeg`: selected channels with owned `Float32Array` values, original `Float64Array` timestamps, source/rate/clock/sequence and `DsiMetadata`. |
| `getEvents()` / `.stream('events')` | Registered only when explicit trigger rows exist. `data.events: readonly HealthEvent[]`; original complete reading stays in `raw`. |
| Each common result's `raw` | `DsiReading`: `batch` is an owned snapshot of every original native row, original units/timestamps and queue diagnostics; `dsi` retains the checked descriptor and exact original XML. |
| `.api.connection()` | The concrete host connection type. Node returns `LslInletSession`, including native `read`, `readFrame`, `clockCorrection` and `close` hints. |
| `.api.stats()` / `.api.lastCloseResult` | Existing demand-driven pull/skip/delivery counters and original native close report. `forced` remains visible. |
| `readDsiMetadata(descriptor, config)` | One bounded XML/profile check; returns immutable `DsiMetadata`. No external entities, network access or source acquisition. |
| `validateDsiConfig(config)` | Immutable snapshot of the concrete UID, electrode selections and optional trigger rows. Duplicate/overlapping row keys are rejected. |
| `dsiTriggerEvents(reading, config, { maxEvents? })` | Derive canonical events from the included raw batch without consuming another native reading. Source UID/row/unit/type and trigger width remain explicit. |

Getters share **one exclusive cursor**. If an app needs EEG and triggers from the same interval, consume EEG once and call `dsiTriggerEvents(result.raw, config)`; sequential getters read subsequent native batches. Unselected rows stay in `raw.batch`, including auxiliary/montage/TRG rows. Native empty pulls back off through the existing common reader; there is no continuous background drain, new fan-out queue or per-sample worker/timer.

Waveform values are already the publisher/DSI SDK's montage signals cast to float32, with advertised `microvolts` units. They are not raw ADC codes, independently calibrated voltages or unfiltered electrode potentials. The publisher cuts negative-reference suffixes from advertised labels; its single reference XML field cannot reconstruct every original channel expression. This adapter retains the advertised reference and labels without rereferencing, rescaling or inventing lost montage details. NaN and infinity in waveform rows remain native values. Additional receiver-side `processing` is rejected for this profile; a downstream DSP pipeline can process the returned owned arrays explicitly.

## Triggers and clocks

Select a verified `TRG` row and its four/eight-bit width explicitly. Vendor documentation lists eight-bit triggers for DSI-24 and DSI-EEG+fNIRS, and four-bit triggers for DSI-VR300, DSI-7 and DSI-Flex. This is not used to infer a physical model or silently create a channel mapping. The pinned publisher advertises every row as EEG/microvolts, even when a TRG row is selected; original advertised metadata stays unmodified in raw.

Each nonzero trigger sample yields one canonical event, including repeated held levels. Zero yields no event; no edge detection, debouncing, hardware latency compensation or output trigger command is implied. Codes are validated as integers within the selected bit width; an invalid configured trigger row fails visibly before either EEG or events are published. Events use `{ kind: 'device', value: nativeLslTimestamp, unit: 's', clockId }`, code system `wearable-sensing-dsi-trigger` and the native channel key.

The audited `OnSample` callback ignores its hardware `packetOffsetTime` argument and calls `lsl_push_sample_f` without an explicit timestamp. Therefore `dsi.clock` states **`publisher-push-time-no-utc`**. Original LSL timestamps are never replaced by receipt times or labeled UTC/hardware capture times. `clockCorrection()` provides the native LSL correction evidence on demand and does not rewrite data or remove acquisition/transport latency. A publisher UID/source_id is not an authenticated wearer identity; the pinned source_id is generated randomly by the publisher, not taken from an amplifier serial number.

Source batch sequence numbers must increase; gaps remain gaps and no samples are synthesized. Timestamp regressions remain native evidence rather than being sorted, clamped or silently corrected. Queue `bufferedSamples`, capacity, `atCapacity` and `droppedSamples: null` stay native; the capacity flag can describe the occupancy before a pull, while the returned occupancy is measured after it. Exact overwritten counts cannot be inferred from these diagnostics.

## Bounds and lifecycle

| Limit | Default | Maximum |
| --- | --- | --- |
| Source channels | Profile cap256 | 256 |
| Selected trigger channels | Explicit mapping | 16 |
| Native XML | 32768 characters, 65536 UTF-8 bytes | Fixed; depth 16/events8192 |
| `maxSamples` | 4096 per pull | 65536 |
| `maxValues` | 262144 aggregate source values | 1048576 |
| `maxRetainedBytes` | 8 MiB | 64 MiB, each retained-input and owned-output budget checked separately |
| `maxEvents` | 4096 | 65536 canonical events per pull |

Native UID, source identity, rate, clock, row order/keys/labels/units, float32 shape and queue diagnostics are checked before publication. XML is parsed once at setup and retained immutably. Typed buffers are copied once per native reading so borrowed host subarrays cannot mutate published history; projected EEG shares those owned arrays with raw. Complete underlying retained buffer sizes are charged, not just subarray lengths. SharedArrayBuffer source arrays, changed types/metadata, implicit receiver processing and over-budget results are rejected. A caller's own stored history and external publisher/native/kernel buffers are outside these per-pull bounds.

The native wrapper uses the existing isolated inlet's batch/capacity/timeout/idle-lease options. Native calls are serialized and deadline-bound; normal getter/iterator return releases only the reader and leaves the owned inlet open until disconnect or native idle expiry. Abort during an active read closes the owned inlet. Import, construction, `getEeg()` and disconnect do not send commands to a headset or stop the global publisher/recording. A forced/unconfirmed native cleanup remains visible in `.api.lastCloseResult`.

## Sources, validation and remaining scope

The vendor's [downloads page](https://support.wearablesensing.com/help/downloads/index.html) links [App-WearableSensing](https://github.com/labstreaminglayer/App-WearableSensing) for LSL integration. The profile audit pins `CLI/dsi2lsl.c` at commit `827d17700642eef814282046dfba10895af43a66`; hashes and scope are in [coverage](../../../evidence/coverage/dsi-coverage.json). The upstream README reports testing DSI-7/DSI-VR300; this implementation does not turn that into local physical acceptance or coverage of every model. [Vendor trigger documentation](https://support.wearablesensing.com/faq/triggers/questions/trigger-types.html) supplies the explicit bit-width context. No upstream SDK, binaries or code are redistributed in the production package.

Validation includes 19 focused checks:16 core profile/ownership/limits tests, 2 Node/worker HTTP tests and 1 actual liblsl 1.17.7 C-ABI outlet/inlet check. A synthetic original publisher reproduces the verified descriptor contract; native floats, complete XML/reference metadata and original source times survive the isolated native inlet. A separate original source runs through the actual acquisition module worker and authenticated HTTP without any optional backend. Strict public consumers verify available getters and concrete native methods. The browser proof runs the core profile and owned-array/canonical-event path in a real Edge module worker; it does not claim browser-native LSL.

Physical headset/model/firmware, actual vendor app versions, sustained load, OS-specific native runtime and study/clinical acceptance remain unverified. Direct C acquisition and explicit idle controls/impedance/status/logs are implemented for the selected C1.13.1 baseline; 90bindings and 25 explicit exclusions account for all 115header declarations. Recording/export schemas and current SDK differences remain explicit. Access-gated TCP framing, optical/fNIRS interpretation and newer publisher schema variants require their own verified contract. The package's current scope is acquisition of the specified read-only LSL profile; it does not control stimulation or fabricate unavailable sensor/log fields.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · LSL feed · Core · dsiLslDevice

`health-codec/local/dsi` · [Type declarations](../../../dist/local/dsi.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `dsiLslDevice(input, options)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof dsiLslDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof dsiLslDevice>[0];
  options: Parameters<typeof dsiLslDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof dsiLslDevice>;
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
<summary>Brain activity (EEG) · LSL feed · Node · dsiDevice</summary>

`health-codec-node/dsi` · [Type declarations](../../../../health-codec-node/src/dsi.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `dsiDevice(config, options)` | The driver to register as `sensor`. |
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
  config: Parameters<typeof dsiDevice>[0];
  options: Parameters<typeof dsiDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ config, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof dsiDevice>;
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
<summary>Heart electrical signal (ECG) · App-supplied data · Core · dsiSdkSourceDevice</summary>

`health-codec/local/dsi/sdk` · [Type declarations](../../../dist/local/dsi-sdk.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `dsiSdkSourceDevice(selection, input)` | The driver to register as `sensor`. |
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
  selection: Parameters<typeof dsiSdkSourceDevice>[0];
  input: Parameters<typeof dsiSdkSourceDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof dsiSdkSourceDevice>;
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
<summary>Heart electrical signal (ECG) · Host session · Node · dsiSdkDevice</summary>

`health-codec-node/dsi/sdk` · [Type declarations](../../../../health-codec-node/src/dsi-sdk.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `dsiSdkDevice(selection, options)` | The driver to register as `sensor`. |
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
| `device.api.connection()` | Connection members · `read`, `metadata`, `runtime`, `getStatus`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selection: Parameters<typeof dsiSdkDevice>[0];
  options: Parameters<typeof dsiSdkDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof dsiSdkDevice>;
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
