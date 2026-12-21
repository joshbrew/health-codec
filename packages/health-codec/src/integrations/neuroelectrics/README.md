# Neuroelectrics Enobio / Starstim EASY, NEDF, NIC TCP and LSL

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) · [API reference and types](#api-reference-and-types)

**Inspect EEG and markers from Enobio or Starstim.** Open an EASY or NEDF recording, or enable a supported network or LSL feed in the recording software.

**External resources** · [Neuroelectrics products](https://www.neuroelectrics.com/product-page-1/sdk)

<details>
<summary>Supported formats and testing limits</summary>

Enobio/Starstim EASY/NEDF, selected NIC TCP and LSL

Vendor recording references, actual C-outlet/inlet and browser/HTTP proofs. Physical/current NIC and vendor runtime acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Brain activity (EEG)](#setup) | Recording or file · Core | Read, subscribe, collect samples |
| [Brain activity (EEG)](#option-1) | Network feed · Core | Read, subscribe, collect samples |
| [Brain activity (EEG)](#option-2) | Network feed · Node | Read, subscribe, collect samples |
| [Your selected channels](#option-3) | LSL feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-4) | LSL feed · Node | Read, subscribe, save messages |
| [Brain activity (EEG)](#option-5) | Recording or file · Core | Read, subscribe, collect samples |
| [Brain activity (EEG)](#option-6) | Recording or file · Node | Read, subscribe, collect samples |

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

### Brain activity (EEG) · Recording or file · `neuroelectricsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/NEUROELECTRICS-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `layout` | Column order and channel definitions for the incoming data. Include `eeg`. |
| `options` | Settings for this driver. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ layout, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { neuroelectricsDevice } from 'health-codec/local/neuroelectrics';

export async function runSensor({ layout, options, setup }) {
  const sensor = neuroelectricsDevice(layout, options);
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

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `timestampsMs`, `sampleRateHz`. The connection closes after the read.

To try events, change `device.getEeg()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestampsMs`, `sampleRateHz`, `unit` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `length` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `readEasy`, `readInfo`, `eeg`, `motion`, `events` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.timestampsMs);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · Keep the file timestamps and use the column numbers as channel keys.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.timestampsMs.length) return;

    return {
      clockId: 'easy-file',
      timestampsMs: data.timestampsMs,
      channels: data.channels.map(channel => ({
        key: String(channel.column),
        unit: channel.unit,
        values: channel.values,
      })),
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
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.timestampsMs.length) return;

    return {
      clockId: 'easy-file',
      timestampsMs: data.timestampsMs,
      channels: data.channels.map(channel => ({
        key: String(channel.column),
        unit: channel.unit,
        values: channel.values,
      })),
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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

[API reference and types for `neuroelectricsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Brain activity (EEG) · Network feed · Core · neuroelectricsTcpSourceDevice</summary>

### Brain activity (EEG) · Network feed · `neuroelectricsTcpSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/NEUROELECTRICS-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `eeg`, `markers`, `sampleRateHz`. |
| `options` | Settings for this driver. |
| `setup` | The connection settings your network reader needs to reach the sender. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsTcpSourceDevice,
} from 'health-codec/local/neuroelectrics/tcp';

export async function runSensor({ input, options, setup }) {
  const sensor = neuroelectricsTcpSourceDevice(input, options);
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

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `sampleRateHz`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `firstSample` |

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

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.sampleCount) return;

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: data.channels.map(channel => ({
        key: String(channel.channelIndex),
        unit: data.unit,
        values: channel.values,
      })),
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
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.sampleCount) return;

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: data.channels.map(channel => ({
        key: String(channel.channelIndex),
        unit: data.unit,
        values: channel.values,
      })),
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `neuroelectricsTcpSourceDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Brain activity (EEG) · Network feed · Node · neuroelectricsTcpDevice</summary>

### Brain activity (EEG) · Network feed · `neuroelectricsTcpDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/eeg/NEUROELECTRICS-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `layout` | Column order and channel definitions for the incoming data. Include `eeg`, `markers`, `sampleRateHz`. |
| `options` | Settings for this driver. Include `host`, `port`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ layout, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsTcpDevice,
} from 'health-codec-node/neuroelectrics/tcp';

export async function runSensor({ layout, options }) {
  const sensor = neuroelectricsTcpDevice(layout, options);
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

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `sampleRateHz`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `firstSample` |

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

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.sampleCount) return;

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: data.channels.map(channel => ({
        key: String(channel.channelIndex),
        unit: data.unit,
        values: channel.values,
      })),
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
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.sampleCount) return;

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: data.channels.map(channel => ({
        key: String(channel.channelIndex),
        unit: data.unit,
        values: channel.values,
      })),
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `neuroelectricsTcpDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Your selected channels · LSL feed · Core · neuroelectricsLslSourceDevice</summary>

### Choose a reading · LSL feed · `neuroelectricsLslSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/NEUROELECTRICS-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `uid`, `sourceId`, `channels`, `kind`, `unit`. |
| `options` | Settings for this driver. `NeuroelectricsLslOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsLslSourceDevice,
} from 'health-codec/local/neuroelectrics/lsl';

export async function runSensor({ input, options, setup, metric, request }) {
  const sensor = neuroelectricsLslSourceDevice(input, options);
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

Choose one NIC outlet by UID and declare its channel order and units. Keep the LSL timestamps with the samples.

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

[API reference and types for `neuroelectricsLslSourceDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Your selected channels · LSL feed · Node · neuroelectricsLslDevice</summary>

### Choose a reading · LSL feed · `neuroelectricsLslDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

[Find the connection settings and examples](../../../docs/eeg/NEUROELECTRICS-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `uid`, `sourceId`, `channels`, `kind`, `unit`. |
| `options` | Settings for this driver. Include `source`, `libraryPath`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ config, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsLslDevice,
} from 'health-codec-node/neuroelectrics/lsl';

export async function runSensor({ config, options, metric, request }) {
  const sensor = neuroelectricsLslDevice(config, options);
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

Choose one NIC outlet by UID and declare its channel order and units. Keep the LSL timestamps with the samples.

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

[API reference and types for `neuroelectricsLslDevice`](#api-5)

</details>

<a name="option-5"></a>

<details>
<summary>Brain activity (EEG) · Recording or file · Core · neuroelectricsNedfDevice</summary>

### Brain activity (EEG) · Recording or file · `neuroelectricsNedfDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/eeg/NEUROELECTRICS-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `settings` | Settings for this device. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ settings, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsNedfDevice,
} from 'health-codec/files/neuroelectrics-nedf';

export async function runSensor({ settings, setup }) {
  const sensor = neuroelectricsNedfDevice(settings);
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

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `sampleRateHz`, `unit`. The connection closes after the read.

To try events, change `device.getEeg()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `firstSample` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `length` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `headerBytes`, `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.sampleCount) return;

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: data.channels.map(channel => ({
        key: String(channel.channelIndex),
        unit: data.unit,
        values: channel.values,
      })),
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
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.sampleCount) return;

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: data.channels.map(channel => ({
        key: String(channel.channelIndex),
        unit: data.unit,
        values: channel.values,
      })),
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `neuroelectricsNedfDevice`](#api-6)

</details>

<a name="option-6"></a>

<details>
<summary>Brain activity (EEG) · Recording or file · Node · neuroelectricsNedfFileDevice</summary>

### Brain activity (EEG) · Recording or file · `neuroelectricsNedfFileDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/eeg/NEUROELECTRICS-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`, `path`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsNedfFileDevice,
} from 'health-codec-node/neuroelectrics/nedf';

export async function runSensor({ options }) {
  const sensor = neuroelectricsNedfFileDevice(options);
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

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `sampleRateHz`, `unit`. The connection closes after the read.

To try events, change `device.getEeg()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `firstSample` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `length` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `headerBytes`, `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.sampleCount) return;

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: data.channels.map(channel => ({
        key: String(channel.channelIndex),
        unit: data.unit,
        values: channel.values,
      })),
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
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.sampleCount) return;

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSample * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: data.channels.map(channel => ({
        key: String(channel.channelIndex),
        unit: data.unit,
        values: channel.values,
      })),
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `neuroelectricsNedfFileDevice`](#api-7)

</details>

<!-- end overview -->

Owned ASCII EASY/INFO file route. [integration.json](integration.json) lists protocol/source/shared pointers. [../../../NEUROELECTRICS.md](../../../docs/eeg/NEUROELECTRICS.md) documents the exact typed workflow, source pins and remaining gates.

- `types.ts`: native batches, metadata, layout, common projected I/O and private diagnostics.
- `info.ts`: bounded companion metadata parser.
- `easy.ts`: explicit EEG/[motion]/[additional]/marker/Unix-ms recording reader and canonical projections.
- `device.ts`: finite replayable common handle and canonical `.api` tools.
- Shared incremental TSV/UTF-8 and common lifecycle/wire remain in their existing folders.

No BLE/serial/TCP/LSL publisher, stimulation controls, SDK or platform backend is loaded by this file reader.

Live NIC TCP is a separate `tcp` folder with exact protocol/types,incremental
codec,shared byte-session owner and common continuous EEG/optional events.
Public core:`health-codec/local/neuroelectrics/tcp`;optional native socket:
`health-codec-node/neuroelectrics/tcp`.
[../../../NEUROELECTRICS-TCP.md](../../../docs/eeg/NEUROELECTRICS-TCP.md) documents all I/O,
granted marker writes,sample-count clock and bounds. Selected direct baseline3/3 complete;
LSL,selected NEDF and final SDK/control/resource audit are implemented.

The `lsl` folder owns exact historical NIC EEG/accelerometer/int32-event/quality
profiles,metadata/types and common handles. Core:`health-codec/local/neuroelectrics/lsl`;
optional host:`health-codec-node/neuroelectrics/lsl`.
[../../../NEUROELECTRICS-LSL.md](../../../docs/eeg/NEUROELECTRICS-LSL.md) documents expected
I/O,independent clocks/units,ownership and bounds. Step2 LSL branch implemented;
selected NEDF reader and final scope audit implemented.

Native NEDF recording contracts live in `nedf`:header/types,bounded reader and
finite common device. Core:`health-codec/files/neuroelectrics-nedf`;Node:
`health-codec-node/neuroelectrics/nedf`.
[../../../NEUROELECTRICS-NEDF.md](../../../docs/eeg/NEUROELECTRICS-NEDF.md) documents native
word/header/clock/calibration and ownership bounds. Selected direct baseline3/3 complete.

[Final selected baseline audit](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) records exact route/model/resource scope,
SDK/MatNIC/SDEEG requirements and explicit native-mode exclusions. SMARTING next.

<!-- generated driver guide -->

## Neuroelectrics selected direct baseline

The selected direct baseline is complete, **3/3 steps**: NIC TCP acquisition and
granted marker writes; exact historical NIC LSL offerings and selected NEDF
recordings; and this final source, control, export, model and resource audit.
This covers the implemented routes below. It does not mean every Neuroelectrics
product, SDK method or file variant is implemented or physically accepted.

## Choose a route

| Data source | Core entry / Node entry | Common access and native data |
| --- | --- | --- |
| EASY/INFO recording | `health-codec/local/neuroelectrics` | `neuroelectricsDevice`: EEG, events and explicit optional motion. All original columns, numeric lexemes, INFO fields and source Unix-ms clocks. `.api.readEasy`, `.api.readInfo` and batch projections are pure native tools. Each getter reopens the first batch; streams replay to EOF. |
| Running NIC TCP data server | `health-codec/local/neuroelectrics/tcp` / `health-codec-node/neuroelectrics/tcp` | `neuroelectricsTcpSourceDevice` / `neuroelectricsTcpDevice`: shared continuous EEG/events cursor, exact signed Int32 nV rows and frame bytes. `.api.connection()` exposes native reads, diagnostics, close and `writeMarker` only when explicitly granted. No NIC control connection is opened. |
| Exact NIC LSL outlet | `health-codec/local/neuroelectrics/lsl` / `health-codec-node/neuroelectrics/lsl` | `neuroelectricsLslSourceDevice` / `neuroelectricsLslDevice`: one getter matching the selected kind, EEG/accelerometer/events/profile. `.api.connection()` keeps the native inlet accessible. Original Float32/Int32 values, Float64 timestamps, descriptor and bounded original XML. |
| Selected NEDF recording | `health-codec/files/neuroelectrics-nedf` / `health-codec-node/neuroelectrics/nedf` | `neuroelectricsNedfDevice` / `neuroelectricsNedfFileDevice`: shared finite EEG/events/explicit optional motion cursor; `.api.connection()` also gives native header and raw recorded stimulation tracks. Original Int32/Int16/Uint32 words, padded header and counted positions. |
| NIC EDF export | Existing `health-codec/files/edf` | Use the separate generic reader with the file's own calibration, prefilter and clock declarations. This is not a lossless NEDF-to-EDF conversion. |

All definitions plug into the existing `createHealthApi` object tree. Select only
the entries and devices the application needs. No combined backend or new RPC
format is introduced. The existing acquisition worker can host the Node routes
through authenticated HTTP/socket handles using canonical health wire v1.
Host-selected endpoints, paths, source identities, layout and calibration remain
host configuration. Remote setup does not choose arbitrary targets or load an SDK.

See the complete expected I/O, examples and limits in
[EASY/INFO](../../../docs/eeg/NEUROELECTRICS.md), [TCP](../../../docs/eeg/NEUROELECTRICS-TCP.md),
[LSL](../../../docs/eeg/NEUROELECTRICS-LSL.md) and [NEDF](../../../docs/eeg/NEUROELECTRICS-NEDF.md).

## Control and SDK scope

The [current SDK page](https://www.neuroelectrics.com/product-page-1/sdk) offers
the Enobio WiFi C libraries, CLI, documentation and examples by request. It is
not an ABI specification. The same page has conflicting platform descriptions:
its prose mentions Windows/Linux and 32-bit support, while its compatibility
list names Windows 11 and recent macOS. No platform ABI is inferred from either.
Direct SDK loading requires the exact authorized headers, library/runtime version,
architecture, callback ownership and error/cleanup contracts. No guessed FFI
bindings, SDK downloads, install hooks or placeholder successful calls are shipped.

[MatNIC2](https://www.neuroelectrics.com/matnic2) describes Free/Pro MATLAB control
of NIC2. The current vendor
[OCS guide](https://supportne.freshdesk.com/support/solutions/articles/35000319273-online-change-of-stimulation-ocs-for-tacs-using-matnic-pro)
provides MATLAB-level connect/setup, protocol load/start, status, online parameter
changes, abort and disconnect calls. It does not supply their TCP opcodes,
message framing, response payload schemas, handshake or full `deviceSettings`
shape. A MATLAB return value is not evidence of applied hardware state; the
guide describes requests that NIC can ignore without a returned error.

The search-indexed 2021 MatNIC manual URL returned **HTTP 404** during this review.
Search excerpts describe MATLAB functions and some earlier statuses; they do not
provide a reviewed, complete wire contract. These are specification-required
follow-ups, not implemented controls. A current authorized toolkit or a versioned
public wire specification and fixtures would allow independent implementation.
No control-port status parser, protocol/template loader, recording start/stop,
stimulation command or command retry is exposed by the current data adapters.
TCP marker writes use the separately documented data-port contract only.

No direct SDK logs, battery, impedance or command getter is claimed. LSL quality
is a native quality stream, not a translated impedance measurement. Existing
generic HTTP/socket infrastructure can carry a future reviewed adapter without
adding another backend or application wire format.

## Export and file scope

The vendor's [format guide](https://supportne.freshdesk.com/support/solutions/articles/35000294937-nic2-data-formats)
distinguishes native EASY/NEDF from postprocessed 16-bit EDF export. Its EDF
description includes a 0.1 Hz high-pass filter on EEG and possible clipping;
accelerometer channels are treated separately. Preserve those source header
claims. No inverse filtering, regained bit depth or raw-data equivalence is claimed.

| Format/mode | Disposition |
| --- | --- |
| EASY/INFO | Implemented finite import; explicit supplied layout, all original fields retained. |
| NEDF 1.2 flat EEG / 1.4 EEG at 500 Hz | Implemented, including 1.4 motion and combined EEG/stimulation logs. Raw ADC counts are separate from optional caller-supplied calibration. |
| NEDF stimulation-only 1.4 | Present in pinned public NEPy source, but not implemented in this selected EEG baseline. This is a deliberate mode exclusion, not an access gate. It needs a separate non-EEG capability/clock contract and fixtures before admission. |
| NEDF 1.3, additional sensors, other rates/encodings | Not implemented. Exact variant framing and fixtures need review; a header declaration alone cannot determine a new byte layout. |
| Compressed input | Existing explicit bounded container decoding may be supplied by the host. The NEDF reader does not guess compression from an extension or decompress implicitly. |
| SDEEG/Holter SD recording | Specification-required. Public overview identifies the format but supplies no exact byte decoder. Do not route it through NEDF based on an extension. |
| NIC EDF output | Separate generic EDF reader; preserve preprocessing/calibration/precision metadata. |
| Vendor protocol/template/log/export automation | Specification-required for control schemas. No vendor-native writer or automatic NIC conversion is claimed. Applications can persist existing canonical raw/common responses through the existing wire. |

The [pinned format audit](../../../evidence/audits/neuroelectrics-format-audit.json) and
[NEDF audit](../../../evidence/audits/neuroelectrics-nedf-audit.json) retain source hashes and byte facts.
No vendor code, recording or manual is redistributed in the package.

## Models, clocks and resources

Vendor product listings identify Enobio 8/20/32 and Starstim 8/20/32. These names
are not discovery results or a promise that every NIC/firmware generation emits
the selected historical profiles. Select the actual channel layout or observed
LSL descriptor. Starstim tES is not assumed to supply EEG; clinical Dx/Eos,
discontinued Home products and EEG/fNIRS combinations are not automatically
covered by a research EEG route. Their exact route/model acceptance remains explicit.

Raw clocks remain different: EASY source Unix claims, TCP local counted samples,
LSL uncorrected source timestamps and NEDF counted file positions/header start.
No shared clock or cross-route synchronization is inferred. TCP clock IDs now
include the full user/connection/device tuple, encoded without separator ambiguity.
Choose a fresh `connectionId` when restarting a counted acquisition. A data socket
or local transport write does not prove source acquisition, device stop or marker
recording. Existing close receipts preserve that distinction.

The final review reuses existing bounds: EASY incremental row/chunk/batch budgets;
TCP one bounded byte owner and bulk decoder; one optional existing liblsl process
per explicitly started outlet; NEDF lazy ranges and one finite owned cursor. No
idle polling, per-sample worker message, global backend, SDK service or second
decoded history queue is added. Async Node I/O and bulk decoding can run in the
existing acquisition worker. Caller-retained history and OS/native buffers are
outside JavaScript output budgets; no total-heap guarantee is claimed.

## Evidence and follow-ups

The final focused pass covers **66 core + 13 Node checks**, including the new
TCP clock-isolation regression and actual authenticated worker/server routes.
An actual offline two-package install exercises the changed TCP path. The source,
route and package audit is reproducible with `check-neuroelectrics-audit.mjs`.
Strict core/Node type consumers and catalog/package/credential checks also pass.
Earlier browser module-worker, liblsl C outlet/inlet, independent Python word
oracle and ownership/deadline proofs remain recorded in their route audits;
they are historical evidence, not new physical-device tests.

The selected baseline is complete. Remaining work is explicit: authorized direct
SDK and MatNIC wire contracts; SDEEG schema; excluded NEDF mode/variant extensions;
and actual NIC/model/firmware/OS, calibration, clocks, sustained throughput and
device/account acceptance. Physical/live-account acceptance remains priority 1,
last. The next priority-6 target is SMARTING, then ProComp and HeartMath.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · Recording or file · Core · neuroelectricsDevice

`health-codec/local/neuroelectrics` · [Type declarations](../../../dist/local/neuroelectrics.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `neuroelectricsDevice(layout, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `readEasy`, `readInfo`, `eeg`, `motion`, `events` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof neuroelectricsDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  layout: Parameters<typeof neuroelectricsDevice>[0];
  options: Parameters<typeof neuroelectricsDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ layout, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof neuroelectricsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'events'
>['data'];

type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

<a name="api-2"></a>

<details>
<summary>Brain activity (EEG) · Network feed · Core · neuroelectricsTcpSourceDevice</summary>

`health-codec/local/neuroelectrics/tcp` · [Type declarations](../../../dist/local/neuroelectrics-tcp.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `neuroelectricsTcpSourceDevice(input, options)` | The driver to register as `sensor`. |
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
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof neuroelectricsTcpSourceDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof neuroelectricsTcpSourceDevice>[0];
  options: Parameters<typeof neuroelectricsTcpSourceDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof neuroelectricsTcpSourceDevice>;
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
<summary>Brain activity (EEG) · Network feed · Node · neuroelectricsTcpDevice</summary>

`health-codec-node/neuroelectrics/tcp` · [Type declarations](../../../../health-codec-node/src/neuroelectrics-tcp.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `neuroelectricsTcpDevice(layout, options)` | The driver to register as `sensor`. |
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
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  layout: Parameters<typeof neuroelectricsTcpDevice>[0];
  options: Parameters<typeof neuroelectricsTcpDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ layout, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof neuroelectricsTcpDevice>;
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

<a name="api-4"></a>

<details>
<summary>Your selected channels · LSL feed · Core · neuroelectricsLslSourceDevice</summary>

`health-codec/local/neuroelectrics/lsl` · [Type declarations](../../../dist/local/neuroelectrics-lsl.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `neuroelectricsLslSourceDevice(input, options)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof neuroelectricsLslSourceDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof neuroelectricsLslSourceDevice>[0];
  options: Parameters<typeof neuroelectricsLslSourceDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof neuroelectricsLslSourceDevice>;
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
<summary>Your selected channels · LSL feed · Node · neuroelectricsLslDevice</summary>

`health-codec-node/neuroelectrics/lsl` · [Type declarations](../../../../health-codec-node/src/neuroelectrics-lsl.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `neuroelectricsLslDevice(config, options)` | The driver to register as `sensor`. |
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
  config: Parameters<typeof neuroelectricsLslDevice>[0];
  options: Parameters<typeof neuroelectricsLslDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ config, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof neuroelectricsLslDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-6"></a>

<details>
<summary>Brain activity (EEG) · Recording or file · Core · neuroelectricsNedfDevice</summary>

`health-codec/files/neuroelectrics-nedf` · [Type declarations](../../../dist/files/neuroelectrics-nedf.d.ts) · [Setup example](#option-5)

| Call | What you get |
| --- | --- |
| `neuroelectricsNedfDevice(settings)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `headerBytes`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof neuroelectricsNedfDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  settings: Parameters<typeof neuroelectricsNedfDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ settings, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof neuroelectricsNedfDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-7"></a>

<details>
<summary>Brain activity (EEG) · Recording or file · Node · neuroelectricsNedfFileDevice</summary>

`health-codec-node/neuroelectrics/nedf` · [Type declarations](../../../../health-codec-node/src/neuroelectrics-nedf.d.ts) · [Setup example](#option-6)

| Call | What you get |
| --- | --- |
| `neuroelectricsNedfFileDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `headerBytes`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof neuroelectricsNedfFileDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof neuroelectricsNedfFileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
