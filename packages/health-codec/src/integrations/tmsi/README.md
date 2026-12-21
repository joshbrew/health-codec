# TMSi SAGA / APEX

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/TMSI.md) · [API reference and types](#api-reference-and-types)

**Read selected SAGA or APEX signal channels.** Choose a published LSL stream, samples from your app or a host with the TMSi SDK.

**External resources** · [TMSi Python interface](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627)

<details>
<summary>Supported formats and testing limits</summary>

SAGA/APEX LSL, supplied SampleData, raw C acquisition/controls/cards

Actual liblsl, synthetic C descriptors and worker proofs. SDK/platform, physical models, stored layouts and device acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | LSL feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | LSL feed · Node | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-2) | App-supplied data · Core | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-3) | App-supplied data · Core | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-4) | Host session · Node | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-5) | App-supplied data · Core | Read, subscribe, save messages |
| [Heart electrical signal (ECG)](#option-6) | Host session · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Choose a reading · LSL feed · `tmsiLslDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/TMSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `uid`, `sourceId`. |
| `options` | Settings for this driver. `TmsiDeviceOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiLslDevice } from 'health-codec/local/tmsi';

export async function runSensor({ input, options, setup, metric, request }) {
  const sensor = tmsiLslDevice(input, options);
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

Match the outlet descriptor to the selected SAGA or APEX channels. Preserve trigger and counter fields alongside the signal.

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

[API reference and types for `tmsiLslDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · LSL feed · Node · tmsiDevice</summary>

### Choose a reading · LSL feed · `tmsiDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

[Find the connection settings and examples](../../../docs/eeg/TMSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `uid`, `sourceId`. |
| `options` | Settings for this driver. Include `source`, `libraryPath`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ config, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiDevice } from 'health-codec-node/tmsi';

export async function runSensor({ config, options, metric, request }) {
  const sensor = tmsiDevice(config, options);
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

Match the outlet descriptor to the selected SAGA or APEX channels. Preserve trigger and counter fields alongside the signal.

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

[API reference and types for `tmsiDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Heart electrical signal (ECG) · App-supplied data · Core · tmsiSdkSourceDevice</summary>

### Heart electrical signal (ECG) · App-supplied data · `tmsiSdkSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/TMSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `TmsiSdkSelection`. |
| `input` | The data or connection your app gives the driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selection, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiSdkSourceDevice } from 'health-codec/local/tmsi/sdk';

export async function runSensor({ selection, input }) {
  const sensor = tmsiSdkSourceDevice(selection, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `channels`, `sampleCount`, `metric`. The connection closes after the read.

To try brain activity (eeg), change `device.getEcg()` to `device.getEeg()` in the task. Look under `result.data.eeg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleCount`, `metric`, `sequence`, `sampleSetRateHz` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `sampleCount`, `metric`, `sequence`, `sampleSetRateHz` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `sampleCount`, `metric`, `sequence`, `sampleSetRateHz` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `sampleCount`, `metric`, `sequence`, `sampleSetRateHz` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `channels`, `profile`, `serialNumber`, `acquisition`, `sampleSetRateHz` |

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
  console.log(data?.channels, data?.sampleCount);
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

[API reference and types for `tmsiSdkSourceDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Heart electrical signal (ECG) · App-supplied data · Core · tmsiSagaSourceDevice</summary>

### Heart electrical signal (ECG) · App-supplied data · `tmsiSagaSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/TMSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `TmsiSdkSelection`. |
| `input` | The data or connection your app gives the driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selection, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiSagaSourceDevice } from 'health-codec/local/tmsi/saga';

export async function runSensor({ selection, input }) {
  const sensor = tmsiSagaSourceDevice(selection, input);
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
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `profile`, `mode`, `descriptor`, `activeChannelIndices` |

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

[API reference and types for `tmsiSagaSourceDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Heart electrical signal (ECG) · Host session · Node · tmsiSagaDevice</summary>

### Heart electrical signal (ECG) · Host session · `tmsiSagaDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the matching TMSi SAGA SDK.

[Find the connection settings and examples](../../../docs/eeg/TMSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `TmsiSdkSelection`. |
| `options` | Settings for this driver. Include `source`, `expectedSerial`, `libraryPath`, `deviceId`, `pythonExecutable`, `librarySha256`, `expectedDockSerial`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ selection, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiSagaDevice } from 'health-codec-node/tmsi/saga';

export async function runSensor({ selection, options }) {
  const sensor = tmsiSagaDevice(selection, options);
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
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `profile`, `mode`, `descriptor`, `activeChannelIndices` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `runtime`, `getConfiguration`, `getStatus`, `getFullStatus`, `getSensors`, `stats`, `close` |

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

[API reference and types for `tmsiSagaDevice`](#api-5)

</details>

<a name="option-5"></a>

<details>
<summary>Heart electrical signal (ECG) · App-supplied data · Core · tmsiApexSourceDevice</summary>

### Heart electrical signal (ECG) · App-supplied data · `tmsiApexSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/TMSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `TmsiSdkSelection`. |
| `input` | The data or connection your app gives the driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selection, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiApexSourceDevice } from 'health-codec/local/tmsi/apex';

export async function runSensor({ selection, input }) {
  const sensor = tmsiApexSourceDevice(selection, input);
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
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `profile`, `mode`, `descriptor` |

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

[API reference and types for `tmsiApexSourceDevice`](#api-6)

</details>

<a name="option-6"></a>

<details>
<summary>Heart electrical signal (ECG) · Host session · Node · tmsiApexDevice</summary>

### Heart electrical signal (ECG) · Host session · `tmsiApexDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the matching TMSi APEX SDK.

[Find the connection settings and examples](../../../docs/eeg/TMSI.md).

| Pass in | Where it comes from |
| --- | --- |
| `selection` | Choose the channels or sensors to use. `TmsiSdkSelection`. |
| `options` | Settings for this driver. Include `source`, `expectedSerial`, `libraryPath`, `deviceId`, `pythonExecutable`, `librarySha256`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ selection, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiApexDevice } from 'health-codec-node/tmsi/apex';

export async function runSensor({ selection, options }) {
  const sensor = tmsiApexDevice(selection, options);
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
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `profile`, `mode`, `descriptor` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `getImpedance`, `metadata`, `runtime`, `getConfiguration`, `getStatus`, `getPowerStatus`, `getInterfaceStatus`, `getClock`, `getCardStatus`, `stats`, `close` |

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

[API reference and types for `tmsiApexDevice`](#api-7)

</details>

<!-- end overview -->

Owned TMSi Python5.3 LSL publisher profile. [integration.json](integration.json) records protocol/source pointers; [../../../TMSI.md](../../../docs/eeg/TMSI.md) documents source pins, exact typed I/O and remaining direct-device/physical gates.

- `metadata.ts`: immutable explicit physiology mapping and bounded native XML/profile validation.
- `types.ts`: full native channel/status/counter/synchronization metadata and concrete signal outputs.
- `device.ts`: common typed pull getters/streams and canonical `.api.connection()`.
- Native registration: `health-codec-node/src/integrations/tmsi/device.mjs`, using the existing isolated LSL backend.
- Shared float32 source/ownership/buffer checks: `src/bridges/lsl-profile.ts`; one implementation also serves DSI.

This folder does not contain or install the vendor SDK, publisher, driver or liblsl. Direct amplifier controls, impedance/status interpretation and file formats remain separate contracts.

[SAGA direct C guide](../../../docs/eeg/TMSI-SAGA.md): [raw types](saga/types.ts),[packed declaration types](saga/abi-types.ts),[declaration table](saga/abi-schema.ts),[word-exact snapshots](saga/snapshot.ts) and [common source factory](saga/device.ts) at `health-codec/local/tmsi/saga`. Optional `health-codec-node/tmsi/saga` owns its independent stdlib-Python child and explicit hash-pinned C library. SAGA/APEX acquisition and explicit management/card access are implemented;the [final audit](../../../docs/eeg/TMSI-AUDIT.md) completes3/3 selected steps. Physical acceptance remains priority1,last.

[SDK SampleData guide](../../../docs/eeg/TMSI-SDK.md): independent [types](sdk/types.ts),[checked snapshots](sdk/snapshot.ts) and [common source factory](sdk/device.ts) at `health-codec/local/tmsi/sdk`. This separate source contract preserves converted Float64 precision,all emitted rows and channel rates,plus SAGA scalar/APEX complex impedance. This is the host-provided SampleData stage;the separate raw C acquisition/controls/card routes and [final audit](../../../docs/eeg/TMSI-AUDIT.md) complete3/3 selected steps without altering the LSL profile.

APEX raw C acquisition is now implemented alongside SAGA. See [TMSI-APEX.md](../../../docs/eeg/TMSI-APEX.md) for full raw/typed API,USB/Bluetooth selection and acceptance limits.

<!-- generated driver guide -->

## TMSi SAGA / APEX through LSL

The [SAGA](../../../docs/eeg/TMSI-SAGA.md) and [APEX](../../../docs/eeg/TMSI-APEX.md) direct C routes supply
isolated native acquisition and read-only diagnostics separately from this LSL
publisher profile. The selected public SDK baseline is complete, 3/3 steps;
see the [final audit](../../../docs/eeg/TMSI-AUDIT.md) for exact coverage and physical gates.

The separate [SDK SampleData route](../../../docs/eeg/TMSI-SDK.md) adds owned Float64 data,
complete channel-rate metadata and scalar/complex impedance from an explicit
host provider. Direct C acquisition, explicit controls and native card access
are also implemented. This guide describes the LSL route.

The independent `health-codec/local/tmsi` profile reads the published TMSi Python Interface **5.3.0.0 LSL writer schema**. `health-codec-node/tmsi` adds a small registration for the existing isolated liblsl inlet. It installs or starts neither the TMSi SDK nor its acquisition application. The core adapter, browser worker and HTTP client need no optional backend; selecting the native inlet requires the host's existing liblsl and optional Koffi installation.

This is a checked publisher route, not a direct amplifier driver or blanket model acceptance. The publisher does not advertise its SDK version or distinguish live acquisition from APEX stored-file replay; matching the schema cannot establish either fact.

## Minimal native workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { tmsiDevice } from 'health-codec-node/tmsi';

const board = createHealthApi({
  board: tmsiDevice(
    {
      uid: observedUid,
      sourceId: 'tmsi-123456',
      eeg: [{ key: 'channel:0', label: 'C3', unit: 'uV' }],
      emg: [{ key: 'channel:1', label: 'BIP1', unit: 'uV' }],
    },
    {
      libraryPath: explicitLiblslPath,
      source: {
        targetUserId: authorizedUserId,
        connectionId: 'session-1',
        deviceId: 'selected-amplifier',
        transport: 'lsl',
      },
      batchSamples: 128,
    },
  ),
}).device('board');
await board.start({});
const eeg = await board.getEeg();
if (eeg.status === 'ok') consume(eeg.data.eeg, eeg.raw);
await board.disconnect();
```

Use the **observed** exact UID, source ID, row keys, labels and units for the publisher you selected. The values above illustrate the original synthetic test profile, not a default SAGA/APEX montage. Source ID is `tmsi-` plus the advertised serial-number string; it is a publisher claim, not an authenticated device or wearer identity. Application ownership comes from the trusted host registration and server authorization.

Find observed descriptors with the existing explicit `resolveLslStreams` workflow in [BRIDGES.md](../../../docs/api/BRIDGES.md). Metadata is fully fetched and verified at setup. The native wrapper pins the exact UID, enables full XML and rejects receiver DSP; setup/request bodies do not override these choices or the host's source/runtime. SDK/vendor applications and platform drivers stay externally managed. Disconnect closes the owned inlet only; it does not stop the amplifier or publisher.

## Familiar getters and precise hints

`eeg`, `emg`, `ecg` and `eog` are optional ordered row assignments; supply at least one. Only supplied mappings appear in the concrete handle's getters and streams. `.api.connection()` preserves the exact host/native connection type, including its native clock-correction and diagnostic methods. There is no `.specific` alias.

```ts
// For a host-owned inlet or gateway, including browser workers:
import { tmsiLslDevice } from 'health-codec/local/tmsi';

const definition = tmsiLslDevice(
  {
    uid: observedUid,
    sourceId: observedSourceId,
    emg: [{ key: 'channel:0', label: 'UNI1', unit: observedUnit }],
  },
  { connect: (input, signal) => openSelectedHostInlet(input, signal) },
);
```

The publisher labels UNI rows other than CREF as `EEG`, even for EMG workflows. Bipolar/auxiliary/reference rows get `-`; native STATUS and COUNTER rows get their respective types. Therefore the adapter does not infer physiology from advertised type or electrode name. A host explicitly assigns the intended electrical rows to the appropriate common metric. Rows cannot be assigned to competing metrics; STATUS/COUNTER cannot become physiological signals. CREF stays an ordinary native row unless explicitly selected; no subtraction or rereferencing is applied.

All getters use the same demand-driven, exclusive inlet cursor. `getEeg()` followed by `getEmg()` consumes successive batches. Use `result.raw.batch` and `result.raw.tmsi.channels` when several signals must cover the exact same interval. No extra per-metric queue, background drain, polling service, implicit reconnection or sample duplication is added. Native empty reads use the existing bounded idle backoff; processing pauses while the consumer holds a yielded frame.

## Expected I/O

| Surface | Concrete output |
| --- | --- |
| `readTmsiMetadata(descriptor, config)` | Immutable `TmsiMetadata`: checked full LSL descriptor/XML, ordered indexed channel types/labels/units, synchronization declarations and source-clock/acquisition limitations |
| `validateTmsiConfig(config)` | Immutable copied source and physiological row map; no arbitrary host object retention |
| `getEeg()` / `getEmg()` / `getEcg()` / `getEog()` | Common `data.<metric>:TmsiSignal<'metric'>` with exact metric tag, source, sequence, stream/rate/clock, original `Float64Array` timestamps and selected `Float32Array` channel values plus native metadata |
| `raw:TmsiReading` | Complete owned `BridgeBatch` plus `tmsi:TmsiMetadata`; all unmapped rows and queue evidence remain accessible |
| `.api.connection()` | Exact active host/native session, not an untyped generic SDK object |
| `.api.stats()` / `.api.lastCloseResult` | Existing common pull counters and original native close result |

Channel units and values are preserved exactly as published, including mixed units. Waveform NaN/infinity values are not removed or repaired. No ADC scaling, filtering, referencing or conversion to volts is performed. The stream's nominal rate applies to its aligned rows; the LSL writer does not advertise independent channel dividers/rates. Repeated or upsampled native rows are not deduplicated or resampled here.

STATUS and COUNTER are **float32**, just like signal rows. Counters above the exact-integer range can already have lost precision upstream. The adapter preserves that representation and does not reconstruct missing counter bits, infer packet loss, decode status flags or invent `getEvents()`. Native row/firmware-specific trigger semantics remain separate work. Source `droppedSamples:null` means unknown, not zero loss; a pre-pull `atCapacity` flag need not equal the post-pull buffered count.

## Clock contract

The pinned writer calls `push_chunk(signals, local_clock())`. Its supplied time is for the last sample in a chunk; liblsl reconstructs preceding sample timestamps at the stream's nominal rate. These are publisher-host LSL seconds, not UTC or verified amplifier capture times. Existing source clocks, including repeats/regressions, remain unchanged.

The publisher also writes `synchronization/offset_mean` from its `lsl_offset` setting (default 0.0335 seconds) and `offset_std=0.0008`. The adapter retains those claims and verifies the pinned jitter field; it does **not** subtract the mean, apply pyxdf jitter correction or treat it as a measured uncertainty for this recording. Native `.api.connection().clockCorrection()` is separate inlet clock evidence and is not applied automatically. A new source UID must be explicitly selected after a publisher restart.

## Bounds and shared lifecycle

Core profile: maximum 256 total source rows, default 4,096/max 65,536 samples per pull, default 262,144/max 1,048,576 aggregate values, and default 8 MiB/max 64 MiB retained-input/owned-output byte ceilings checked separately. Full XML is at most 32,768 characters/65,536 UTF-8 bytes at the core boundary; the existing native inlet has a stricter 32 KiB UTF-8 ceiling. It also limits `batchSamples × totalChannels` to 65,536 values. Keep the native batch size within both constraints; `batchSamples:128` fits the 256-row ceiling.

The metadata parser rejects duplicate known scalars, shifted/duplicate/missing indexed channel fields, namespaces, DTD/entities, nested scalar tricks and mismatched UID/source/rate/unit/count declarations. Unknown XML extensions remain in the original XML without executing or interpreting them. Bounds fail visibly; no rows are dropped to fit. Each data pull checks host ownership, full row layout, float32 dtype, source rate/clock, finite timestamps, increasing host sequence and queue evidence before one owned copy. Signal projections share the owned arrays rather than copying a second time.

TMSi and DSI use one internal [LSL profile batch/ownership implementation](../../bridges/lsl-profile.ts), with a single connection-claim registry across the compiled public entries. Borrowing or reopening a previously used inlet fails before it can close another handle's source. The existing common pull lifecycle handles exclusive reads, abort, failed readiness, late startup and bounded native cleanup. There is no new FFI binding or native thread pool. Host-supplied pending I/O must honor its AbortSignal; arbitrary host promises cannot be forcibly cancelled.

## Workers and servers

Place `tmsiDevice(...)` in a host-owned `createDevices()` module and use the existing `startHealthDemoWorker` HTTP/socket server described in [SERVER.md](../../../docs/api/SERVER.md). Supply trusted UID/source/runtime options in that module; clients receive only the authorized common methods. The existing acquisition worker and isolated native process keep blocking SDK/FFI work outside the request/UI thread. Raw arrays, metadata and clocks travel through the existing wire v1 without a new transport schema.

The browser core can validate/project batches from a selected host gateway in its existing module worker. That does not provide browser-native liblsl or direct browser USB/Bluetooth support for a TMSi amplifier. Only the selected native Node route loads optional Koffi/liblsl. No Python, driver, TMSi SDK, publisher executable or native library is downloaded or bundled.

## Sources, checks and remaining work

Primary source: TMSi Python Interface release 5.3.0.0, commit[`a681b36e4ba7eb8c64a78453f740fad654dc1627`](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627), specifically `TMSiFileFormats/file_formats/lsl_stream_writer.py` and `TMSiSDK/device/tmsi_channel.py`. Vendor context: [Python interface](https://www.tmsi.artinis.com/tmsi-python-library), [SAGA examples](https://artinis-medical-systems-b-v.github.io/TMSi-Documentation-Python-Interface/getting_started/examples_saga.html), [APEX examples](https://artinis-medical-systems-b-v.github.io/TMSi-Documentation-Python-Interface/getting_started/examples_apex.html). Source hashes and exact implementation boundaries are recorded in [tmsi-coverage.json](../../../evidence/coverage/tmsi-coverage.json). Vendor code/assets are not redistributed.

Validation includes 17 TMSi-focused checks plus 19 DSI regressions, strict core/native consumers, original synthetic source data, actual liblsl chunk-end timestamp reconstruction, real browser module workers and acquisition-worker/authenticated HTTP. Physical SAGA/APEX and actual current vendor publisher/firmware/platform acceptance remain pending. Direct SDK controls, impedance, channel-divider/filter/configuration logs, SD workflows, precise native status/trigger interpretation and Poly5/XDF export readers are separate routes; the LSL profile does not claim them. Sustained throughput and end-to-end timing also need physical acceptance.

Run the focused core tests with `npm run test:tmsi` after building the core package. Native/server checks: `node --test packages/health-codec-node/tests/tmsi.test.mjs packages/health-codec-node/tests/tmsi.native.integration.mjs`; the native test requires an explicitly installed liblsl and optional Koffi backend.

## Current direct implementation progress

TMSi is complete, 3/3 selected implementation steps. The SampleData source,
SAGA/APEX raw acquisition, explicit management/card access and
[final cross-model audit](../../../docs/eeg/TMSI-AUDIT.md) are implemented.

- [SAGA acquisition](../../../docs/eeg/TMSI-SAGA.md) and [APEX acquisition](../../../docs/eeg/TMSI-APEX.md) preserve raw C data separately from converted Python SampleData.
- [SAGA management](../../../docs/eeg/TMSI-SAGA-MANAGEMENT.md) exposes explicit idle controls and stored downloads requiring a trusted saved layout.
- [APEX management](../../../docs/eeg/TMSI-APEX-MANAGEMENT.md) exposes explicit pairing/idle controls, driver-global events and downloads using native stored metadata.

Native hosts require Python 3.11+ and an explicitly supplied trusted library.
Browser/source codecs require no Python or native backend. Actual installed
binary/driver/firmware/device/transport acceptance stays priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · LSL feed · Core · tmsiLslDevice

`health-codec/local/tmsi` · [Type declarations](../../../dist/local/tmsi.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `tmsiLslDevice(input, options)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof tmsiLslDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof tmsiLslDevice>[0];
  options: Parameters<typeof tmsiLslDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof tmsiLslDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · LSL feed · Node · tmsiDevice</summary>

`health-codec-node/tmsi` · [Type declarations](../../../../health-codec-node/src/tmsi.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `tmsiDevice(config, options)` | The driver to register as `sensor`. |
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
  config: Parameters<typeof tmsiDevice>[0];
  options: Parameters<typeof tmsiDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ config, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof tmsiDevice>;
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
<summary>Heart electrical signal (ECG) · App-supplied data · Core · tmsiSdkSourceDevice</summary>

`health-codec/local/tmsi/sdk` · [Type declarations](../../../dist/local/tmsi-sdk.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `tmsiSdkSourceDevice(selection, input)` | The driver to register as `sensor`. |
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
  selection: Parameters<typeof tmsiSdkSourceDevice>[0];
  input: Parameters<typeof tmsiSdkSourceDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof tmsiSdkSourceDevice>;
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
<summary>Heart electrical signal (ECG) · App-supplied data · Core · tmsiSagaSourceDevice</summary>

`health-codec/local/tmsi/saga` · [Type declarations](../../../dist/local/tmsi-saga.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `tmsiSagaSourceDevice(selection, input)` | The driver to register as `sensor`. |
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
  selection: Parameters<typeof tmsiSagaSourceDevice>[0];
  input: Parameters<typeof tmsiSagaSourceDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof tmsiSagaSourceDevice>;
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
<summary>Heart electrical signal (ECG) · Host session · Node · tmsiSagaDevice</summary>

`health-codec-node/tmsi/saga` · [Type declarations](../../../../health-codec-node/src/tmsi-saga.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `tmsiSagaDevice(selection, options)` | The driver to register as `sensor`. |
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
| `device.api.connection()` | Connection members · `read`, `metadata`, `runtime`, `getConfiguration`, `getStatus`, `getFullStatus`, `getSensors`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selection: Parameters<typeof tmsiSagaDevice>[0];
  options: Parameters<typeof tmsiSagaDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof tmsiSagaDevice>;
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
<summary>Heart electrical signal (ECG) · App-supplied data · Core · tmsiApexSourceDevice</summary>

`health-codec/local/tmsi/apex` · [Type declarations](../../../dist/local/tmsi-apex.d.ts) · [Setup example](#option-5)

| Call | What you get |
| --- | --- |
| `tmsiApexSourceDevice(selection, input)` | The driver to register as `sensor`. |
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
  selection: Parameters<typeof tmsiApexSourceDevice>[0];
  input: Parameters<typeof tmsiApexSourceDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof tmsiApexSourceDevice>;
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

<a name="api-7"></a>

<details>
<summary>Heart electrical signal (ECG) · Host session · Node · tmsiApexDevice</summary>

`health-codec-node/tmsi/apex` · [Type declarations](../../../../health-codec-node/src/tmsi-apex.d.ts) · [Setup example](#option-6)

| Call | What you get |
| --- | --- |
| `tmsiApexDevice(selection, options)` | The driver to register as `sensor`. |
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
| `device.api.connection()` | Connection members · `read`, `getImpedance`, `metadata`, `runtime`, `getConfiguration`, `getStatus`, `getPowerStatus`, `getInterfaceStatus`, `getClock`, `getCardStatus`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selection: Parameters<typeof tmsiApexDevice>[0];
  options: Parameters<typeof tmsiApexDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ selection, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof tmsiApexDevice>;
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
