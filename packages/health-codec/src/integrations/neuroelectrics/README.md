# Neuroelectrics Enobio / Starstim EASY,NEDF,NIC TCP and LSL

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Enobio/Starstim EASY/NEDF, selected NIC TCP and LSL**

Vendor recording references, actual C-outlet/inlet and browser/HTTP proofs. Physical/current NIC and vendor runtime acceptance pending.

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

**Choose a route** · Recording or file · Network feed · LSL feed. Expand the other options below for their setup and examples.

### Recording or file · `neuroelectricsDevice`

#### Setup

Supply `layout`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) as `setup`.

`layout` uses `NeuroelectricsLayout { eeg }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { neuroelectricsDevice } from 'health-codec/local/neuroelectrics';

const sensor = neuroelectricsDevice(layout, options);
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

| While connected | `neuroelectricsDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEvents()` |
| Stream names | `eeg`, `events` |
| `device.api` | `readEasy`, `readInfo`, `eeg`, `motion`, `events` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `timestampsMs`, `sampleRateHz`, `unit` |
| `events` | `length` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · Keep the file timestamps and use the column numbers as channel keys.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>neuroelectricsTcpSourceDevice · Network feed · health-codec/local/neuroelectrics/tcp</summary>

### Network feed · `neuroelectricsTcpSourceDevice`

#### Setup

Supply `input`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) as `setup`.

`input` uses `NeuroelectricsTcpLayout { eeg, markers, sampleRateHz }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsTcpSourceDevice,
} from 'health-codec/local/neuroelectrics/tcp';

const sensor = neuroelectricsTcpSourceDevice(input, options);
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

| While connected | `neuroelectricsTcpSourceDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `firstSample` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.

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

</details>

<details>
<summary>neuroelectricsTcpDevice · Network feed · health-codec-node/neuroelectrics/tcp</summary>

### Network feed · `neuroelectricsTcpDevice`

#### Setup

**Node host** · `health-codec-node`.

Supply `layout`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) for the accepted values.

`layout` uses `NeuroelectricsTcpLayout { eeg, markers, sampleRateHz }`. `options` uses `NeuroelectricsTcpNativeOptions { host, port, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsTcpDevice,
} from 'health-codec-node/neuroelectrics/tcp';

const sensor = neuroelectricsTcpDevice(layout, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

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

| While connected | `neuroelectricsTcpDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `firstSample` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.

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

</details>

<details>
<summary>neuroelectricsLslSourceDevice · LSL feed · health-codec/local/neuroelectrics/lsl</summary>

### LSL feed · `neuroelectricsLslSourceDevice`

#### Setup

Supply `input`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `NeuroelectricsLslConfig { uid, sourceId, channels, kind, unit }`. `options` uses `NeuroelectricsLslOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsLslSourceDevice,
} from 'health-codec/local/neuroelectrics/lsl';

const sensor = neuroelectricsLslSourceDevice(input, options);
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

| While connected | `neuroelectricsLslSourceDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

Choose one NIC outlet by UID and declare its channel order and units. Keep the LSL timestamps with the samples. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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
<summary>neuroelectricsLslDevice · LSL feed · health-codec-node/neuroelectrics/lsl</summary>

### LSL feed · `neuroelectricsLslDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`config` uses `NeuroelectricsLslConfig { uid, sourceId, channels, kind, unit }`. `options` uses `NeuroelectricsLslNativeOptions { source, libraryPath }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsLslDevice,
} from 'health-codec-node/neuroelectrics/lsl';

const sensor = neuroelectricsLslDevice(config, options);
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

| While connected | `neuroelectricsLslDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

Choose one NIC outlet by UID and declare its channel order and units. Keep the LSL timestamps with the samples. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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
<summary>neuroelectricsNedfDevice · Recording or file · health-codec/files/neuroelectrics-nedf</summary>

### Recording or file · `neuroelectricsNedfDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `settings` when creating the driver. See the [driver guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) as `setup`.

`settings` uses `{ source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsNedfDevice,
} from 'health-codec/files/neuroelectrics-nedf';

const sensor = neuroelectricsNedfDevice(settings);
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

| While connected | `neuroelectricsNedfDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEvents()` |
| Stream names | `eeg`, `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `headerBytes`, `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `firstSample` |
| `events` | `length` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.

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

</details>

<details>
<summary>neuroelectricsNedfFileDevice · Recording or file · health-codec-node/neuroelectrics/nedf</summary>

### Recording or file · `neuroelectricsNedfFileDevice`

#### Setup

**Node host** · `health-codec-node`.

Supply `options` when creating the driver. See the [driver guide](../../../docs/eeg/NEUROELECTRICS-AUDIT.md) for the accepted values.

`options` uses `NeuroelectricsNedfFileOptions { source, path }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  neuroelectricsNedfFileDevice,
} from 'health-codec-node/neuroelectrics/nedf';

const sensor = neuroelectricsNedfFileDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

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

| While connected | `neuroelectricsNedfFileDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEvents()` |
| Stream names | `eeg`, `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `headerBytes`, `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `sampleRateHz`, `unit`, `sampleCount`, `firstSample` |
| `events` | `length` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · The first sample index and rate give elapsed milliseconds on this recording’s clock. Use channel indices as stable keys. Preserve original packets for calibration or loss information.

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
description includes a 0.1Hz high-pass filter on EEG and possible clipping;
accelerometer channels are treated separately. Preserve those source header
claims. No inverse filtering, regained bit depth or raw-data equivalence is claimed.

| Format/mode | Disposition |
| --- | --- |
| EASY/INFO | Implemented finite import; explicit supplied layout, all original fields retained. |
| NEDF 1.2 flat EEG / 1.4 EEG at 500Hz | Implemented, including 1.4 motion and combined EEG/stimulation logs. Raw ADC counts are separate from optional caller-supplied calibration. |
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
