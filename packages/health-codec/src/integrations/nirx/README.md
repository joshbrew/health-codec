# NIRx NIRStar / Aurora LSL

<!-- generated overview -->

[All drivers](../README.md) / [Optical sensors and NIRS](../README.md#optical-sensors-and-nirs) · [Detailed guide](../../../docs/optical/NIRX-AUDIT.md) · [API reference and types](#api-reference-and-types)

**Read near-infrared samples from NIRStar or Aurora.** Choose the published LSL stream or a compatible SNIRF file.

**External resources** · [NIRx file formats](https://nirx.net/file-formats)

<details>
<summary>Supported formats and testing limits</summary>

Observed NIRStar/Aurora LSL and scoped standard SNIRF

Actual native/browser proofs and selected baseline checked. Proprietary folders/.nirs, controls and current hardware remain limited/gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Near-infrared measurements (NIRS)](#setup) | LSL feed · Core | Read, subscribe, collect samples |
| [Near-infrared measurements (NIRS)](#option-1) | LSL feed · Core | Read, subscribe, collect samples |
| [Near-infrared measurements (NIRS)](#option-2) | LSL feed · Node | Read, subscribe, collect samples |
| [Near-infrared measurements (NIRS)](#option-3) | Recording or file · Core | Read, subscribe, collect samples |
| [Near-infrared measurements (NIRS)](#option-4) | Recording or file · Node | Read, subscribe, collect samples |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read near-infrared measurements (NIRS) once](#connect-and-read-once). Check the console for the result.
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

### Near-infrared measurements (NIRS) · LSL feed · `nirxDevice`

#### Setup

[Find the connection settings and examples](../../../docs/optical/NIRX-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `channels`, `uid`. |
| `options` | Settings for this driver. `NirsDeviceOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ config, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxDevice } from 'health-codec/local/nirx';

export async function runSensor({ config, options, setup }) {
  const sensor = nirxDevice(config, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getNirs();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `nirs`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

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
const live = device.subscribe('nirs', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Near-infrared measurements (NIRS)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('nirs', {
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
const recording = device.record('nirs', {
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
  for await (const reading of device.stream('nirs')) {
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
const live = device.subscribe('nirs', {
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

[API reference and types for `nirxDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Near-infrared measurements (NIRS) · LSL feed · Core · nirxGatewayDevice</summary>

### Near-infrared measurements (NIRS) · LSL feed · `nirxGatewayDevice`

#### Setup

[Find the connection settings and examples](../../../docs/optical/NIRX-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `channels`, `uid`. |
| `input` | The data or connection your app gives the driver. Include `gateway`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ config, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxGatewayDevice } from 'health-codec/local/nirx';

export async function runSensor({ config, input }) {
  const sensor = nirxGatewayDevice(config, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getNirs();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `nirs`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close`, `read`, `clockCorrection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Near-infrared measurements (NIRS)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('nirs', {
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
const recording = device.record('nirs', {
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
  for await (const reading of device.stream('nirs')) {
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
const live = device.subscribe('nirs', {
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

[API reference and types for `nirxGatewayDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Near-infrared measurements (NIRS) · LSL feed · Node · nirxDevice</summary>

### Near-infrared measurements (NIRS) · LSL feed · `nirxDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

[Find the connection settings and examples](../../../docs/optical/NIRX-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `channels`, `uid`. |
| `options` | Settings for this driver. Include `native`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ config, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxDevice } from 'health-codec-node/nirx';

export async function runSensor({ config, options }) {
  const sensor = nirxDevice(config, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getNirs();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `nirs`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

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
const live = device.subscribe('nirs', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Near-infrared measurements (NIRS)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('nirs', {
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
const recording = device.record('nirs', {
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
  for await (const reading of device.stream('nirs')) {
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
const live = device.subscribe('nirs', {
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

[API reference and types for `nirxDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Near-infrared measurements (NIRS) · Recording or file · Core · nirxSnirfDevice</summary>

### Near-infrared measurements (NIRS) · Recording or file · `nirxSnirfDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/optical/NIRX-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `expected`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxSnirfDevice } from 'health-codec/files/nirx';

export async function runSensor({ options, setup }) {
  const sensor = nirxSnirfDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getNirs();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `nirs`. Look for `time`, `samples`, `measurements`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `time`, `samples`, `measurements`, `format`, `formatVersion` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data?.time, data?.samples);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Near-infrared measurements (NIRS)** · Choose one file and data block. Check the first measurement’s source, detector and wavelength. Extract column zero from each row and keep its file-relative times. This example accepts seconds or milliseconds.

~~~js
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const [rows, columns] = data.samples.shape;
    if (!rows || !columns) return;
    const scale = data.time.unit === 's' ? 1000 : 1;
    if (!['s', 'ms'].includes(data.time.unit)) {
      throw new Error('Check the SNIRF time unit');
    }

    const values = new Float64Array(rows);
    for (let i = 0; i < rows; i++) {
      values[i] = data.samples.values[i * columns];
    }

    return {
      clockId: 'snirf-file',
      timestampsMs: Float64Array.from(data.time.values, t => t * scale),
      channels: [{ key: 'measurement-1', values }],
    };
  },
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
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const [rows, columns] = data.samples.shape;
    if (!rows || !columns) return;
    const scale = data.time.unit === 's' ? 1000 : 1;
    if (!['s', 'ms'].includes(data.time.unit)) {
      throw new Error('Check the SNIRF time unit');
    }

    const values = new Float64Array(rows);
    for (let i = 0; i < rows; i++) {
      values[i] = data.samples.values[i * columns];
    }

    return {
      clockId: 'snirf-file',
      timestampsMs: Float64Array.from(data.time.values, t => t * scale),
      channels: [{ key: 'measurement-1', values }],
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
  for await (const reading of device.stream('nirs')) {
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
const live = device.subscribe('nirs', {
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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `nirxSnirfDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Near-infrared measurements (NIRS) · Recording or file · Node · nirxSnirfDevice</summary>

### Near-infrared measurements (NIRS) · Recording or file · `nirxSnirfDevice`

#### Setup

**Node host** · `health-codec-node` requires h5wasm@0.10.3 and the selected SNIRF file.

[Find the connection settings and examples](../../../docs/optical/NIRX-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `path`, `expected`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxSnirfDevice } from 'health-codec-node/nirx/snirf';

export async function runSensor({ options }) {
  const sensor = nirxSnirfDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getNirs();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `nirs`. Look for `time`, `samples`, `measurements`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `time`, `samples`, `measurements`, `format`, `formatVersion` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data?.time, data?.samples);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Near-infrared measurements (NIRS)** · Choose one file and data block. Check the first measurement’s source, detector and wavelength. Extract column zero from each row and keep its file-relative times. This example accepts seconds or milliseconds.

~~~js
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const [rows, columns] = data.samples.shape;
    if (!rows || !columns) return;
    const scale = data.time.unit === 's' ? 1000 : 1;
    if (!['s', 'ms'].includes(data.time.unit)) {
      throw new Error('Check the SNIRF time unit');
    }

    const values = new Float64Array(rows);
    for (let i = 0; i < rows; i++) {
      values[i] = data.samples.values[i * columns];
    }

    return {
      clockId: 'snirf-file',
      timestampsMs: Float64Array.from(data.time.values, t => t * scale),
      channels: [{ key: 'measurement-1', values }],
    };
  },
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
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const [rows, columns] = data.samples.shape;
    if (!rows || !columns) return;
    const scale = data.time.unit === 's' ? 1000 : 1;
    if (!['s', 'ms'].includes(data.time.unit)) {
      throw new Error('Check the SNIRF time unit');
    }

    const values = new Float64Array(rows);
    for (let i = 0; i < rows; i++) {
      values[i] = data.samples.values[i * columns];
    }

    return {
      clockId: 'snirf-file',
      timestampsMs: Float64Array.from(data.time.values, t => t * scale),
      channels: [{ key: 'measurement-1', values }],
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
  for await (const reading of device.stream('nirs')) {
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
const live = device.subscribe('nirs', {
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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `nirxSnirfDevice`](#api-5)

</details>

<!-- end overview -->

[integration.json](integration.json) records the native observed-LSL/gateway and
standard SNIRF routes. [device.ts](device.ts), [gateway.ts](gateway.ts) and
[snirf.ts](snirf.ts) are thin family facades over the shared owners listed there.

[../../../NIRX-AUDIT.md](../../../docs/optical/NIRX-AUDIT.md) closes selected baseline3/3;
[../../../NIRX.md](../../../docs/optical/NIRX.md) documents compact typed workflows. Full raw
accessory/status/clock data stays intact; optional backends remain lazy. Overall
scope is partial/contract-gated. Public older-file implementation is separately
queued; no native folder/.nirs parser,direct controls or physical acceptance is
claimed. Priority8 starts with Tekscan.

<!-- generated driver guide -->

## NIRx: selected baseline 3/3

The selected observed-LSL, host-pinned native/browser gateway and subject-scoped standard recording baseline is complete. **Overall NIRx remains partial/contract-gated**, with additional native-file implementation work explicitly tracked. [NIRX.md](../../../docs/optical/NIRX.md) contains the canonical workflows and expected I/O; [nirx-final-audit.json](../../../evidence/audits/nirx-final-audit.json) records this audit. Current vendor recordings and physical/device/account acceptance remain priority 1, last.

| Route or model context | Implemented boundary and remaining scope |
| --- | --- |
| NIRStar / Aurora observed LSL | Explicit UID/channel/unit mapping and optional exact observed publisher snapshot. Complete raw native channels, source timestamps, format, XML and status survive. Software/version are host declarations, not a device handshake. |
| NIRSport2 / Aurora | Manufacturer context for live LSL and standard recordings. No universal order, wavelength, rate, saturation correction, direct Wi-Fi/USB commands or current-firmware attestation is inferred. |
| NIRScout / NIRScoutX and NIRSport1 / NIRStar | Separate acquisition/version contexts. The observed route can consume an independently authorized matching publisher; the family name supplies no default schema. |
| NIRScoutX+ and high-density/current configurations | Product context only. Re-observe the actual software, publisher, channel metadata and geometry; no physical model profile or new firmware support is added by this audit. |
| WINGS1 / WINGS2 / BioLink | Full native accessory rows remain in raw data. Explicit auxiliary mappings are possible; no PPG/ExG/EDA/temperature/respiration getter, resampling, unit conversion or separate-clock merge is guessed from labels. |
| Native liblsl | One existing isolated inlet, host-fixed path/source/UID/bounds and empty startup. Concrete native read/frame/correction/close hints remain on `.api`. Correction is separate evidence, never a timestamp overwrite. |
| Browser gateway | One existing owned browser module worker and host-fixed endpoint/token/stream/worker URL. Origin and operation grants are enforced by the server. Client worker termination and acknowledged native host cleanup are separate outcomes. No browser UDP or direct sensor-radio claim. |
| Standard SNIRF 1.0/1.1 | Canonical typed core reader, optional readonly HDF5 worker and authenticated worker HTTP. Exact native SubjectID/tags and scoped paths preserve optical/processed matrices, probe/measurements, auxiliary offsets, stimuli and extensions. EOF is finite. |
| Native NIRx folders / MATLAB `.nirs` | Separate formats without a parser here. Public older-version material exists; it must not be described as unavailable merely because the current support portal requires sign-in. Current layouts, saturation provenance, accessory/event clocks and ownership need their own supported-version contracts. |
| Vendor TCP / Aurora acquisition API | Separate acquisition/control interfaces, not interchangeable with LSL or our gateway. No endpoint, command, compression or acknowledgment is invented. |
| Vendor processing / saturation | Optical-amplifier saturation and physiological tissue saturation remain distinct. No zero/NaN replacement, calibration, geometry or processing is inferred. Metadata checks cannot detect an unannounced processing change with unchanged metadata. |

Sources: manufacturer [file formats](https://nirx.net/file-formats), [software](https://nirx.net/software), [NIRSport2](https://nirx.net/nirsport), [NIRScout](https://nirx.net/nirscout), [current product context](https://nirx.net/), [WINGS1](https://nirx.net/nirxwings1) and [WINGS2](https://nirx.net/wings). These establish route contexts, not a universal model schema or physical acceptance. The pinned SNIRF standard and original MNE reader retain their distinct provenance in the earlier audits. No vendor app, SDK, account, firmware or vendor recording was run or redistributed.

The public [NIRStar 14.1 manual, revision 15 (2015)](https://nirx.de/downloads/NIRStar14-1_Manual_R15_2015-06-23.pdf), sections 5.6 and 13, describes a separate TCP/SDK route and versioned native-file layouts. It is evidence for future bounded version-specific work, not current Aurora compatibility or a packaged reader. The original publisher's [E-Prime integration manual, revision 3.0.1.108](https://pstnet.com/wp-content/uploads/2023/10/E-Prime-Extensions-for-NIRx-3.0-User-Manual.pdf) describes Aurora API mode and integration workflows, without supplying a complete independent wire contract. Public older-file reader work is tracked as **queued implementation**, distinct from current protocol/access gates. No blanket vendor approval requirement is asserted.

Final hardening rejects control characters before URL normalization and in stream IDs. Native family openers read UID from an own data property, rejecting accessors before evaluating them or loading a library. Existing data-only option snapshots, URL/credential bounds, copied worker URLs, cancellation and late-readiness fences remain shared with Artinis. This adds no backend, authentication format, alias or signal-processing pipeline.

Resource scope: observed publisher snapshots cap 4096 channels and 131072 aggregate text code units. The common route enforces sample/point/retained-buffer bounds. Neither selected nor raw numeric arrays are converted/copied by the projection; unselected accessory/status rows remain available. No per-frame workers, prefetch, repeated XML parsing or facade sample history is added. Native ring overwrite and unknown loss remain native evidence; facade idle silence does not mean the hardware stopped acquiring. Returning an iterator releases its reader, while disconnect closes the session. These are owned-buffer/control-flow bounds, not a total-process RAM, physical latency or throughput guarantee.

Validation covers 33 route/regression checks plus 7 final checks: 40 focused tests. Both native families pass the new pin checks. A real browser processes 16384 original structural frames with unchanged native arrays/clocks/accessory/status data and zero setup/idle reads. The actual browser-to-native liblsl gateway preserves double64 values, NaN/Infinity, XML and timestamps, followed by separately acknowledged native close. Strict core/Node hints, the registry, package archives and an isolated offline core+Node installation cover public boundaries without optional backend installation or workspace links. All data fixtures are synthetic; this does not accept a current vendor recording or device.

Priority 7 closes as partial/gated. The remaining contracts and older-file implementation are retained in the authoritative queue; priority 8 starts with Tekscan's source/SDK/export audit. There is one canonical `.api` and one standard recording representation throughout.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Near-infrared measurements (NIRS) · LSL feed · Core · nirxDevice

`health-codec/local/nirx` · [Type declarations](../../../dist/local/nirx.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `nirxDevice(config, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getNirs()` | `result.data.nirs` |
| `device.subscribe('nirs', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('nirs')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('nirs', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof nirxDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  config: Parameters<typeof nirxDevice>[0];
  options: Parameters<typeof nirxDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ config, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof nirxDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getNirs']>;
type Reply = Awaited<ReturnType<Device['getNirs']>>;
type NirsData = typeof result.data.nirs;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

<a name="api-2"></a>

<details>
<summary>Near-infrared measurements (NIRS) · LSL feed · Core · nirxGatewayDevice</summary>

`health-codec/local/nirx` · [Type declarations](../../../dist/local/nirx.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `nirxGatewayDevice(config, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getNirs()` | `result.data.nirs` |
| `device.subscribe('nirs', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('nirs')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('nirs', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `close`, `read`, `clockCorrection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  config: Parameters<typeof nirxGatewayDevice>[0];
  input: Parameters<typeof nirxGatewayDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ config, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof nirxGatewayDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getNirs']>;
type Reply = Awaited<ReturnType<Device['getNirs']>>;
type NirsData = typeof result.data.nirs;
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
<summary>Near-infrared measurements (NIRS) · LSL feed · Node · nirxDevice</summary>

`health-codec-node/nirx` · [Type declarations](../../../../health-codec-node/src/nirx.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `nirxDevice(config, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getNirs()` | `result.data.nirs` |
| `device.subscribe('nirs', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('nirs')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('nirs', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  config: Parameters<typeof nirxDevice>[0];
  options: Parameters<typeof nirxDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ config, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof nirxDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getNirs']>;
type Reply = Awaited<ReturnType<Device['getNirs']>>;
type NirsData = typeof result.data.nirs;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Near-infrared measurements (NIRS) · Recording or file · Core · nirxSnirfDevice</summary>

`health-codec/files/nirx` · [Type declarations](../../../dist/files/nirx.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `nirxSnirfDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getNirs()` | `result.data.nirs` |
| `device.subscribe('nirs', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('nirs')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('nirs', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof nirxSnirfDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof nirxSnirfDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof nirxSnirfDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getNirs']>;
type Reply = Awaited<ReturnType<Device['getNirs']>>;
type NirsData = typeof result.data.nirs;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-5"></a>

<details>
<summary>Near-infrared measurements (NIRS) · Recording or file · Node · nirxSnirfDevice</summary>

`health-codec-node/nirx/snirf` · [Type declarations](../../../../health-codec-node/src/nirx-snirf.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `nirxSnirfDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getNirs()` | `result.data.nirs` |
| `device.subscribe('nirs', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('nirs')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('nirs', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof nirxSnirfDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof nirxSnirfDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getNirs']>;
type Reply = Awaited<ReturnType<Device['getNirs']>>;
type NirsData = typeof result.data.nirs;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

[Back to Optical sensors and NIRS](../README.md#optical-sensors-and-nirs) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
