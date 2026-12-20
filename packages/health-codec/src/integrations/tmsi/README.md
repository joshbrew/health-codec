# TMSi SAGA / APEX

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/TMSI.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**SAGA/APEX LSL, supplied SampleData, raw C acquisition/controls/cards**

Actual liblsl, synthetic C descriptors and worker proofs. SDK/platform, physical models, stored layouts and device acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · LSL feed · App-supplied data · Host session. Expand the other options below for their setup and examples.

### LSL feed · `tmsiLslDevice`

#### Setup

Supply `input`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/TMSI.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/TMSI.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `TmsiConfig { uid, sourceId }`. `options` uses `TmsiDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiLslDevice } from 'health-codec/local/tmsi';

const sensor = tmsiLslDevice(input, options);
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

| While connected | `tmsiLslDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

Match the outlet descriptor to the selected SAGA or APEX channels. Preserve trigger and counter fields alongside the signal. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>tmsiDevice · LSL feed · health-codec-node/tmsi</summary>

### LSL feed · `tmsiDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/TMSI.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`config` uses `TmsiConfig { uid, sourceId }`. `options` uses `TmsiNativeOptions { source, libraryPath }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiDevice } from 'health-codec-node/tmsi';

const sensor = tmsiDevice(config, options);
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

| While connected | `tmsiDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

Match the outlet descriptor to the selected SAGA or APEX channels. Preserve trigger and counter fields alongside the signal. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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
<summary>tmsiSdkSourceDevice · App-supplied data · health-codec/local/tmsi/sdk</summary>

### App-supplied data · `tmsiSdkSourceDevice`

#### Setup

Supply `selection`, `input` when creating the driver. See the [driver guide](../../../docs/eeg/TMSI.md) for the accepted values.

`selection` uses `TmsiSdkSelection`. `input` uses `TmsiSdkSourceOptions { source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiSdkSourceDevice } from 'health-codec/local/tmsi/sdk';

const sensor = tmsiSdkSourceDevice(selection, input);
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

| While connected | `tmsiSdkSourceDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `sampleCount`, `metric`, `sequence`, `sampleSetRateHz` |
| `profile` | `channels`, `profile`, `serialNumber`, `acquisition`, `sampleSetRateHz` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

</details>

<details>
<summary>tmsiSagaSourceDevice · App-supplied data · health-codec/local/tmsi/saga</summary>

### App-supplied data · `tmsiSagaSourceDevice`

#### Setup

Supply `selection`, `input` when creating the driver. See the [driver guide](../../../docs/eeg/TMSI.md) for the accepted values.

`selection` uses `TmsiSdkSelection`. `input` uses `TmsiSagaSourceOptions { source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiSagaSourceDevice } from 'health-codec/local/tmsi/saga';

const sensor = tmsiSagaSourceDevice(selection, input);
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

| While connected | `tmsiSagaSourceDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| `profile` | `profile`, `mode`, `descriptor`, `activeChannelIndices` |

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
<summary>tmsiSagaDevice · Host session · health-codec-node/tmsi/saga</summary>

### Host session · `tmsiSagaDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the matching TMSi SAGA SDK.

Supply `selection`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/TMSI.md) for the accepted values.

`selection` uses `TmsiSdkSelection`. `options` uses `{ source, expectedSerial, libraryPath, deviceId, pythonExecutable, librarySha256, expectedDockSerial }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiSagaDevice } from 'health-codec-node/tmsi/saga';

const sensor = tmsiSagaDevice(selection, options);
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

| While connected | `tmsiSagaDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `runtime`, `getConfiguration`, `getStatus`, `getFullStatus`, `getSensors`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| `profile` | `profile`, `mode`, `descriptor`, `activeChannelIndices` |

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
<summary>tmsiApexSourceDevice · App-supplied data · health-codec/local/tmsi/apex</summary>

### App-supplied data · `tmsiApexSourceDevice`

#### Setup

Supply `selection`, `input` when creating the driver. See the [driver guide](../../../docs/eeg/TMSI.md) for the accepted values.

`selection` uses `TmsiSdkSelection`. `input` uses `TmsiApexSourceOptions { source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiApexSourceDevice } from 'health-codec/local/tmsi/apex';

const sensor = tmsiApexSourceDevice(selection, input);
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

| While connected | `tmsiApexSourceDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| `profile` | `profile`, `mode`, `descriptor` |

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
<summary>tmsiApexDevice · Host session · health-codec-node/tmsi/apex</summary>

### Host session · `tmsiApexDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the matching TMSi APEX SDK.

Supply `selection`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/TMSI.md) for the accepted values.

`selection` uses `TmsiSdkSelection`. `options` uses `{ source, expectedSerial, libraryPath, deviceId, pythonExecutable, librarySha256 }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tmsiApexDevice } from 'health-codec-node/tmsi/apex';

const sensor = tmsiApexDevice(selection, options);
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

| While connected | `tmsiApexDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEcg()`, `getEog()`, `getProfile()` |
| Stream names | `eeg`, `emg`, `ecg`, `eog`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `getImpedance`, `metadata`, `runtime`, `getConfiguration`, `getStatus`, `getPowerStatus`, `getInterfaceStatus`, `getClock`, `getCardStatus`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `ecg`, `eog` | `channels`, `unit`, `sampleCount`, `metric`, `sequence` |
| `profile` | `profile`, `mode`, `descriptor` |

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
publisher profile. The selected public SDK baseline is complete,3/3 steps;
see the [final audit](../../../docs/eeg/TMSI-AUDIT.md) for exact coverage and physical gates.

The separate [SDK SampleData route](../../../docs/eeg/TMSI-SDK.md) adds owned Float64 data,
complete channel-rate metadata and scalar/complex impedance from an explicit
host provider. Direct C acquisition,explicit controls and native card access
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

Core profile: maximum 256 total source rows, default 4,096/max 65,536 samples per pull, default 262,144/max 1,048,576 aggregate values, and default 8MiB/max 64MiB retained-input/owned-output byte ceilings checked separately. Full XML is at most 32,768 characters/65,536 UTF-8 bytes at the core boundary; the existing native inlet has a stricter 32KiB UTF-8 ceiling. It also limits `batchSamples × totalChannels` to 65,536 values. Keep the native batch size within both constraints; `batchSamples:128` fits the 256-row ceiling.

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

TMSi is complete,3/3 selected implementation steps. The SampleData source,
SAGA/APEX raw acquisition,explicit management/card access and
[final cross-model audit](../../../docs/eeg/TMSI-AUDIT.md) are implemented.

- [SAGA acquisition](../../../docs/eeg/TMSI-SAGA.md) and [APEX acquisition](../../../docs/eeg/TMSI-APEX.md) preserve raw C data separately from converted Python SampleData.
- [SAGA management](../../../docs/eeg/TMSI-SAGA-MANAGEMENT.md) exposes explicit idle controls and stored downloads requiring a trusted saved layout.
- [APEX management](../../../docs/eeg/TMSI-APEX-MANAGEMENT.md) exposes explicit pairing/idle controls,driver-global events and downloads using native stored metadata.

Native hosts require Python3.11+ and an explicitly supplied trusted library.
Browser/source codecs require no Python or native backend. Actual installed
binary/driver/firmware/device/transport acceptance stays priority1,last.
