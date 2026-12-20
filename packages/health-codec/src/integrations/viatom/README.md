# Wellue / Viatom health devices

<!-- generated overview -->

[Driver directory](../README.md#home-health-and-sleep) · [Guide](../../../docs/home-health/viatom/VIATOM.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected Wellue BLE, host links, plaintext sessions and saved recordings**

126 human source labels plus38 extra SDK selections mapped. Extensive source/fixture/worker checks. Physical/firmware and encrypted-session gates remain.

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

**Choose a route** · Device session · Recording or file · Stored device records. Expand the other options below for their setup and examples.

### Device session · `viatomDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ source, family, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomDevice } from 'health-codec/local/viatom';

const sensor = viatomDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.sampleIndices);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 5 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**oxygenSaturation** · Each live packet has a host receipt time. Values from the same packet share it. Keep the invalid flags in the original reading for review.

~~~js
const recording = device.record('oxygenSaturation', {
  capacity: 4096,
  batchSize: 5,
  maxWaitMs: 1000,

  select(data, reading) {
    const values = data.values.filter((_, i) => !data.invalid[i]);
    if (!values.length) return;

    return {
      clockId: 'host-receipt',
      timestampsMs: new Float64Array(values.length).fill(reading.receivedTimeMs),
      channels: [{ key: 'oxygenSaturation', unit: data.unit, values }],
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
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>viatomRecordingDevice · Recording or file · health-codec/local/viatom</summary>

### Recording or file · `viatomRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomRecordingOptions { source, family }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomRecordingDevice } from 'health-codec/local/viatom';

const sensor = viatomRecordingDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomRecordingDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `activity`, `oxygenSaturation`, `events`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `bytes`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.sampleIndices);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 10 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**heartRate** · Use the stored sample indices and nominal interval from the file header. Keep the gaps when excluding invalid samples.

~~~js
const { timing } = device.api.connection().metadata();
const step = timing.kind === 'device-wall-word'
  ? timing.intervalSeconds
  : timing.nominalInterval
    ? timing.nominalInterval.numerator / timing.nominalInterval.denominator
    : null;
if (!step) throw new Error('Missing sample interval');

const recording = device.record('heartRate', {
  capacity: 4096,
  batchSize: 10,
  maxWaitMs: 1000,

  select(data) {
    const indices = data.sampleIndices?.filter((_, i) => !data.invalid[i]);
    if (!indices?.length) return;
    const values = data.values.filter((_, i) => !data.invalid[i]);

    return {
      clockId: 'file-elapsed',
      timestampsMs: Float64Array.from(indices, i => i * step * 1000),
      channels: [{ key: 'heartRate', unit: data.unit, values }],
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
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomEcgDevice · Device session · health-codec/local/viatom</summary>

### Device session · `viatomEcgDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ source, family, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgDevice } from 'health-codec/local/viatom';

const sensor = viatomEcgDevice({ ecg: true }, input);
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

| While connected | `viatomEcgDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `activity`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getConfig`, `readFile`, `stats`, `close` |

The ECG result can carry a monitor wave or an ECG wave. Check the packet variant before choosing samples or applying a scale. Keep the raw bytes.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomEcgRecordingDevice · Recording or file · health-codec/local/viatom</summary>

### Recording or file · `viatomEcgRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomEcgRecordingOptions { source, family, profile, expectedVersion, expectedMagic, checksum }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgRecordingDevice } from 'health-codec/local/viatom';

const sensor = viatomEcgRecordingDevice({ ecg: true }, input);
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

| While connected | `viatomEcgRecordingDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `sampleRateHz`, `invalid`, `unit`, `millivolts` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**ecg** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

~~~js
let elapsedMs = 0;

const recording = device.record('ecg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const { values, unit, sampleRateHz: rate } = data;
    if (!values?.length || !rate) return;

    const startTimeMs = elapsedMs;
    elapsedMs += values.length * 1000 / rate;

    return {
      clockId: 'nominal-elapsed',
      startTimeMs,
      sampleRateHz: rate,
      channels: [{ key: 'ecg', unit, values }],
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>viatomEcgLogDevice · Stored device records · health-codec/local/viatom</summary>

### Stored device records · `viatomEcgLogDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, family, expectedVersion, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgLogDevice } from 'health-codec/local/viatom';

const sensor = viatomEcgLogDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomEcgLogDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `events`, `profile`, `activity` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `validity`, `unit`, `clockBasis`, `recordIndices` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomPc80Device · Device session · health-codec/local/viatom</summary>

### Device session · `viatomPc80Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPc80DeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc80Device } from 'health-codec/local/viatom';

const sensor = viatomPc80Device({ ecg: true }, input);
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

| While connected | `viatomPc80Device` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `unit`, `rawWords`, `documentedNominalRateHz`, `calibration` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomPc80RecordingDevice · Recording or file · health-codec/local/viatom</summary>

### Recording or file · `viatomPc80RecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPc80RecordingOptions { source, profile, waveCodec }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc80RecordingDevice } from 'health-codec/local/viatom';

const sensor = viatomPc80RecordingDevice({ ecg: true }, input);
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

| While connected | `viatomPc80RecordingDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `bytes`, `section`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `unit`, `clockBasis`, `rawWords`, `millivolts` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomCheckmeLeLogDevice · Stored device records · health-codec/local/viatom</summary>

### Stored device records · `viatomCheckmeLeLogDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomCheckmeLeLogDeviceOptions { profile, kind, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeLeLogDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmeLeLogDevice({ events: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomCheckmeLeLogDevice` |
| --- | --- |
| Metric choices by model | `events`, `profile` |
| Read once | `getEvents()` |
| Stream names | `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `data`, `done`, `standard` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.data, data?.done);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<details>
<summary>viatomCheckmeLeRecordingDevice · Recording or file · health-codec/local/viatom</summary>

### Recording or file · `viatomCheckmeLeRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomCheckmeLeRecordingDeviceOptions { profile, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeLeRecordingDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmeLeRecordingDevice({ ecg: true }, input);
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

| While connected | `viatomCheckmeLeRecordingDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `sampleRateHz`, `unit`, `clockBasis`, `millivolts` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**ecg** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

~~~js
let elapsedMs = 0;

const recording = device.record('ecg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const { values, unit, sampleRateHz: rate } = data;
    if (!values?.length || !rate) return;

    const startTimeMs = elapsedMs;
    elapsedMs += values.length * 1000 / rate;

    return {
      clockId: 'nominal-elapsed',
      startTimeMs,
      sampleRateHz: rate,
      channels: [{ key: 'ecg', unit, values }],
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>viatomCheckmePodDevice · Device session · health-codec/local/viatom</summary>

### Device session · `viatomCheckmePodDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedInfo, expectedDeviceId, responseCounter, sizeReplyBytes }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmePodDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmePodDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomCheckmePodDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `oxygenSaturation`, `temperature`, `ppg`, `events`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getInfo`, `metadata`, `read`, `readLog`, `close`, `stats`, `readFile`, `syncTime` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `invalid`, `unit`, `clockBasis`, `probeState` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomCheckmePodLogDevice · Stored device records · health-codec/local/viatom</summary>

### Stored device records · `viatomCheckmePodLogDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomCheckmePodLogDeviceOptions { profile, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmePodLogDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmePodLogDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomCheckmePodLogDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `temperature`, `oxygenSaturation`, `events`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `invalid`, `unit`, `clockBasis`, `recordIndices` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomCheckmeMonitorDevice · Device session · health-codec/local/viatom</summary>

### Device session · `viatomCheckmeMonitorDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedDeviceId, startup, headerByte3 }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeMonitorDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmeMonitorDevice({ ecg: true }, input);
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

| While connected | `viatomCheckmeMonitorDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `ppg`, `heartRate`, `oxygenSaturation`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `requestStream`, `metadata`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `sampleRateHz`, `unit`, `clockBasis`, `millivolts` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**ecg** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

~~~js
let elapsedMs = 0;

const recording = device.record('ecg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const { values, unit, sampleRateHz: rate } = data;
    if (!values?.length || !rate) return;

    const startTimeMs = elapsedMs;
    elapsedMs += values.length * 1000 / rate;

    return {
      clockId: 'nominal-elapsed',
      startTimeMs,
      sampleRateHz: rate,
      channels: [{ key: 'ecg', unit, values }],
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<details>
<summary>viatomCheckmeProLogDevice · Stored device records · health-codec/local/viatom</summary>

### Stored device records · `viatomCheckmeProLogDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomCheckmeProLogDeviceOptions { profile, selection, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProLogDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmeProLogDevice({ sleep: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getSleep();

  if (result.status === 'ok') {
    console.log(result.data.sleep);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomCheckmeProLogDevice` |
| --- | --- |
| Metric choices by model | `sleep`, `heartRate`, `steps`, `activity`, `glucose`, `temperature`, `oxygenSaturation`, `bloodPressure`, `events`, `profile` |
| Read once | `getSleep()` |
| Stream names | `sleep` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `sleep` | `validity`, `clockBasis`, `records`, `metric`, `recordIndices` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('sleep', (data) => {
  console.log(data?.validity, data?.clockBasis);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('sleep')) {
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
const live = device.subscribe('sleep', {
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
<summary>viatomCheckmeProLiveDevice · Device session · health-codec/local/viatom</summary>

### Device session · `viatomCheckmeProLiveDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedDeviceId, startup, headerByte3 }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProLiveDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmeProLiveDevice({ ecg: true }, input);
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

| While connected | `viatomCheckmeProLiveDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `ppg`, `heartRate`, `oxygenSaturation`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `sampleRateHz`, `unit`, `clockBasis`, `millivolts` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**ecg** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

~~~js
let elapsedMs = 0;

const recording = device.record('ecg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const { values, unit, sampleRateHz: rate } = data;
    if (!values?.length || !rate) return;

    const startTimeMs = elapsedMs;
    elapsedMs += values.length * 1000 / rate;

    return {
      clockId: 'nominal-elapsed',
      startTimeMs,
      sampleRateHz: rate,
      channels: [{ key: 'ecg', unit, values }],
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<details>
<summary>viatomCheckmeProRecordingDevice · Recording or file · health-codec/local/viatom</summary>

### Recording or file · `viatomCheckmeProRecordingDevice`

#### Setup

Supply `selected`, `input` when creating the driver. See the [driver guide](../../../docs/home-health/viatom/VIATOM.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `ViatomCheckmeProRecordingDeviceOptions { profile, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProRecordingDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmeProRecordingDevice(selected, input);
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

| While connected | `viatomCheckmeProRecordingDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

Choose the recording type first. Use the file metadata to distinguish measurement samples from summaries and sleep records. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>viatomCheckmeProSleepDevice · Recording or file · health-codec/local/viatom</summary>

### Recording or file · `viatomCheckmeProSleepDevice`

#### Setup

Supply `selected`, `input` when creating the driver. See the [driver guide](../../../docs/home-health/viatom/VIATOM.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `ViatomCheckmeProSleepDeviceOptions { profile, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProSleepDevice } from 'health-codec/local/viatom';

const sensor = viatomCheckmeProSleepDevice(selected, input);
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

| While connected | `viatomCheckmeProSleepDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |

Choose the recording type first. Use the file metadata to distinguish measurement samples from summaries and sleep records. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>viatomBp2Device · Device session · health-codec/local/viatom</summary>

### Device session · `viatomBp2Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedInfo, expectedDeviceId, responseCounter, responseStatus }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2Device } from 'health-codec/local/viatom';

const sensor = viatomBp2Device({ ecg: true }, input);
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

| While connected | `viatomBp2Device` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `bloodPressure`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getStatus`, `getInfo`, `getConfig`, `listFiles`, `readFile`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `unit`, `sampleCount`, `sdkZeroMarker`, `documentedSampleRateHz` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomBp2RecordingDevice · Recording or file · health-codec/local/viatom</summary>

### Recording or file · `viatomBp2RecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomBp2RecordingDeviceOptions { profile, kind, expectedVersion, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2RecordingDevice } from 'health-codec/local/viatom';

const sensor = viatomBp2RecordingDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBp2RecordingDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `sampleRateHz`, `validity`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomBp2wDevice · Device session · health-codec/local/viatom/bp2w</summary>

### Device session · `viatomBp2wDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedInfo, expectedDeviceId, responseCounter, responseStatus }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2wDevice } from 'health-codec/local/viatom/bp2w';

const sensor = viatomBp2wDevice({ ecg: true }, input);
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

| While connected | `viatomBp2wDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `bloodPressure`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `readFile`, `close`, `stats`, `listFiles` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `unit`, `sampleCount`, `sdkZeroMarker`, `documentedSampleRateHz` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomBp2wRecordingDevice · Recording or file · health-codec/local/viatom/bp2w</summary>

### Recording or file · `viatomBp2wRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomBp2wRecordingDeviceOptions { profile, kind, expectedVersion, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2wRecordingDevice } from 'health-codec/local/viatom/bp2w';

const sensor = viatomBp2wRecordingDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBp2wRecordingDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `close`, `bytes`, `readBlock`, `readHeartRateBlock` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `sampleRateHz`, `validity`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomLpBp2wDevice · Device session · health-codec/local/viatom/lpbp2w</summary>

### Device session · `viatomLpBp2wDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedInfo, expectedDeviceId, responseCounter, responseStatus }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomLpBp2wDevice } from 'health-codec/local/viatom/lpbp2w';

const sensor = viatomLpBp2wDevice({ ecg: true }, input);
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

| While connected | `viatomLpBp2wDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `bloodPressure`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `readIndex`, `readFile`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `unit`, `sampleCount`, `sdkZeroMarker`, `documentedSampleRateHz` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomLpBp2wIndexDevice · Stored device records · health-codec/local/viatom/lpbp2w</summary>

### Stored device records · `viatomLpBp2wIndexDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `Input { kind, profile, expectedVersion, expectedType, source, expectedUid }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomLpBp2wIndexDevice } from 'health-codec/local/viatom/lpbp2w';

const sensor = viatomLpBp2wIndexDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomLpBp2wIndexDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `profile`, `readBlock`, `index`, `acquisition`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `validity`, `unit`, `clockBasis`, `origin` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomLpBp2wRecordingDevice · Recording or file · health-codec/local/viatom/lpbp2w</summary>

### Recording or file · `viatomLpBp2wRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomLpBp2wRecordingDeviceOptions { expectedUid, profile, expectedVersion, expectedType, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomLpBp2wRecordingDevice,
} from 'health-codec/local/viatom/lpbp2w';

const sensor = viatomLpBp2wRecordingDevice({ ecg: true }, input);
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

| While connected | `viatomLpBp2wRecordingDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `sampleRateHz`, `validity`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**ecg** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

~~~js
let elapsedMs = 0;

const recording = device.record('ecg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const { values, unit, sampleRateHz: rate } = data;
    if (!values?.length || !rate) return;

    const startTimeMs = elapsedMs;
    elapsedMs += values.length * 1000 / rate;

    return {
      clockId: 'nominal-elapsed',
      startTimeMs,
      sampleRateHz: rate,
      channels: [{ key: 'ecg', unit, values }],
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>viatomAirBpDevice · Device session · health-codec/local/viatom/airbp</summary>

### Device session · `viatomAirBpDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedInfo, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomAirBpDevice } from 'health-codec/local/viatom/airbp';

const sensor = viatomAirBpDevice({ pressure: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getPressure();

  if (result.status === 'ok') {
    console.log(result.data.pressure);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomAirBpDevice` |
| --- | --- |
| Metric choices by model | `pressure`, `bloodPressure`, `heartRate`, `events`, `profile` |
| Read once | `getPressure()` |
| Stream names | `pressure` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBattery`, `getConfig`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `pressure` | `unit`, `kind`, `pressureRaw`, `valueMmHg`, `sdkPressureMmHg` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('pressure', (data) => {
  console.log(data?.unit, data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('pressure')) {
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
const live = device.subscribe('pressure', {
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
<summary>viatomBp3Device · Device session · health-codec/local/viatom/bp3</summary>

### Device session · `viatomBp3Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedInfo, expectedDeviceId, responseCounter, responseStatus }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp3Device } from 'health-codec/local/viatom/bp3';

const sensor = viatomBp3Device({ pressure: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getPressure();

  if (result.status === 'ok') {
    console.log(result.data.pressure);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBp3Device` |
| --- | --- |
| Metric choices by model | `pressure`, `ecg`, `heartRate`, `bloodPressure`, `events`, `profile` |
| Read once | `getPressure()` |
| Stream names | `pressure` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `getBattery`, `readIndex`, `readFile`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `pressure` | `pressureRaw`, `sdkPressure`, `pressureUnit`, `phase` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('pressure', (data) => {
  console.log(data?.pressureRaw, data?.sdkPressure);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('pressure')) {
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
const live = device.subscribe('pressure', {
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
<summary>viatomBp3IndexDevice · Stored device records · health-codec/local/viatom/bp3</summary>

### Stored device records · `viatomBp3IndexDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `Input { kind, profile, expectedVersion, expectedType, source, expectedUid }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp3IndexDevice } from 'health-codec/local/viatom/bp3';

const sensor = viatomBp3IndexDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBp3IndexDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `profile`, `readBlock`, `index`, `acquisition`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `validity`, `unit`, `clockBasis`, `origin` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomBp3RecordingDevice · Recording or file · health-codec/local/viatom/bp3</summary>

### Recording or file · `viatomBp3RecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomBp3RecordingDeviceOptions { kind, context, profile, expectedVersion, expectedType, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp3RecordingDevice } from 'health-codec/local/viatom/bp3';

const sensor = viatomBp3RecordingDevice({ profile: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBp3RecordingDevice` |
| --- | --- |
| Metric choices by model | `profile` |
| Read once | `getProfile()` |
| Stream names | `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `profile` | `sampleRateHz`, `clockBasis`, `samples`, `header`, `kind` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.sampleRateHz, data?.clockBasis);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('profile')) {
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
const live = device.subscribe('profile', {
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
<summary>viatomBpm188Device · Device session · health-codec/local/viatom/bpm188</summary>

### Device session · `viatomBpm188Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedDeviceId, expectedVersion, deviceUserId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBpm188Device } from 'health-codec/local/viatom/bpm188';

const sensor = viatomBpm188Device({ pressure: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getPressure();

  if (result.status === 'ok') {
    console.log(result.data.pressure);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBpm188Device` |
| --- | --- |
| Metric choices by model | `pressure`, `bloodPressure`, `heartRate`, `events`, `profile` |
| Read once | `getPressure()` |
| Stream names | `pressure` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getState`, `readHistory`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `pressure` | `unit`, `kind`, `pressureRaw` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('pressure', (data) => {
  console.log(data?.unit, data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('pressure')) {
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
const live = device.subscribe('pressure', {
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
<summary>viatomBpm188HistoryDevice · Recording or file · health-codec/local/viatom/bpm188</summary>

### Recording or file · `viatomBpm188HistoryDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomBpm188HistoryDeviceOptions { profile, source, expectedDeviceId, expectedVersion, deviceUserId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomBpm188HistoryDevice,
} from 'health-codec/local/viatom/bpm188';

const sensor = viatomBpm188HistoryDevice({ bloodPressure: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getBloodPressure();

  if (result.status === 'ok') {
    console.log(result.data.bloodPressure);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBpm188HistoryDevice` |
| --- | --- |
| Metric choices by model | `bloodPressure`, `heartRate`, `profile` |
| Read once | `getBloodPressure()` |
| Stream names | `bloodPressure` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `profile`, `readBlock`, `history`, `acquisition`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `bloodPressure` | `records` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('bloodPressure', (data) => {
  console.log(data?.records);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('bloodPressure')) {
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
const live = device.subscribe('bloodPressure', {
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
<summary>viatomPc60Device · Device session · health-codec/local/viatom/pc60</summary>

### Device session · `viatomPc60Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPc60DeviceOptions { profile, source, model, expectedDeviceId, expectedInfoPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc60Device } from 'health-codec/local/viatom/pc60';

const sensor = viatomPc60Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPc60Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomPc66Device · Device session · health-codec/local/viatom/pc66</summary>

### Device session · `viatomPc66Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload, expectedSerialPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc66Device } from 'health-codec/local/viatom/pc66';

const sensor = viatomPc66Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPc66Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomPc68Device · Device session · health-codec/local/viatom/pc68</summary>

### Device session · `viatomPc68Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPc68DeviceOptions { profile, source, model, expectedDeviceId, expectedInfoPayload, expectedSerialPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc68Device } from 'health-codec/local/viatom/pc68';

const sensor = viatomPc68Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPc68Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getSerial`, `getConfig`, `getTime`, `setStreaming`, `heartbeat`, `listFiles`, `readFile`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomPc68RecordingDevice · Recording or file · health-codec/local/viatom/pc68</summary>

### Recording or file · `viatomPc68RecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPc68RecordingDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc68RecordingDevice } from 'health-codec/local/viatom/pc68';

const sensor = viatomPc68RecordingDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPc68RecordingDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `profile`, `readBlock`, `bytes`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `startIndex` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomPfPodDevice · Device session · health-codec/local/viatom/pf-pod</summary>

### Device session · `viatomPfPodDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload, expectedSerialPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPfPodDevice } from 'health-codec/local/viatom/pf-pod';

const sensor = viatomPfPodDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPfPodDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomPf10Aw1Device · Device session · health-codec/local/viatom/pf10aw1</summary>

### Device session · `viatomPf10Aw1Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPf10Aw1DeviceOptions { profile, source, model, expectedDeviceId, expectedInfoPayload, responseCounter }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPf10Aw1Device } from 'health-codec/local/viatom/pf10aw1';

const sensor = viatomPf10Aw1Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPf10Aw1Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBattery`, `getConfig`, `listFiles`, `readFile`, `setStreaming`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `sampleRateHz`, `validity`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomPf10Aw1RecordingDevice · Recording or file · health-codec/local/viatom/pf10aw1</summary>

### Recording or file · `viatomPf10Aw1RecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPf10Aw1RecordingDeviceOptions { profile, expectedVersion, expectedFileType, expectedDeviceModel, expectedMagic, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomPf10Aw1RecordingDevice,
} from 'health-codec/local/viatom/pf10aw1';

const sensor = viatomPf10Aw1RecordingDevice(
  { oxygenSaturation: true },
  input,
);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPf10Aw1RecordingDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `profile`, `readBlock`, `bytes`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `startIndex` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomOxySmartDevice · Device session · health-codec/local/viatom/oxysmart</summary>

### Device session · `viatomOxySmartDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload, expectedSerialPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomOxySmartDevice } from 'health-codec/local/viatom/oxysmart';

const sensor = viatomOxySmartDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomOxySmartDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomSp20Device · Device session · health-codec/local/viatom/sp20</summary>

### Device session · `viatomSp20Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomSp20DeviceOptions { profile, source, model, expectedDeviceId, expectedInfoPayload, expectedSerialPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomSp20Device } from 'health-codec/local/viatom/sp20';

const sensor = viatomSp20Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomSp20Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `temperature`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getSerial`, `getBattery`, `getConfig`, `setStreaming`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomOxyModelDevice · Device session · health-codec/local/viatom/oxy-models</summary>

### Device session · `viatomOxyModelDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomOxyModelDeviceOptions { profile, source, model, expectedInfo, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomOxyModelDevice } from 'health-codec/local/viatom/oxy-models';

const sensor = viatomOxyModelDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomOxyModelDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.sampleIndices);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomS3Device · Device session · health-codec/local/viatom/oxy-s3</summary>

### Device session · `viatomS3Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload, responseCounter }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomS3Device } from 'health-codec/local/viatom/oxy-s3';

const sensor = viatomS3Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomS3Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomS2Device · Device session · health-codec/local/viatom/oxy-s2</summary>

### Device session · `viatomS2Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload, responseCounter }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomS2Device } from 'health-codec/local/viatom/oxy-s2';

const sensor = viatomS2Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomS2Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomSiDevice · Device session · health-codec/local/viatom/oxy-si</summary>

### Device session · `viatomSiDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload, responseCounter }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomSiDevice } from 'health-codec/local/viatom/oxy-si';

const sensor = viatomSiDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomSiDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomFe60Device · Device session · health-codec/local/viatom/oxy-fe60</summary>

### Device session · `viatomFe60Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomFe60DeviceOptions { profile, source, model, expectedInfo, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomFe60Device } from 'health-codec/local/viatom/oxy-fe60';

const sensor = viatomFe60Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomFe60Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.sampleIndices);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomOxy2ModelDevice · Device session · health-codec/local/viatom/oxy2-models</summary>

### Device session · `viatomOxy2ModelDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomOxy2ModelDeviceOptions { profile, source, model, expectedDeviceId, expectedInfoPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomOxy2ModelDevice,
} from 'health-codec/local/viatom/oxy2-models';

const sensor = viatomOxy2ModelDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomOxy2ModelDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg`, `getConfig` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.sampleIndices);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomOxy2AutomaticDevice · Device session · health-codec/local/viatom/oxy2-models</summary>

### Device session · `viatomOxy2AutomaticDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload, responseCounter }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomOxy2AutomaticDevice,
} from 'health-codec/local/viatom/oxy2-models';

const sensor = viatomOxy2AutomaticDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomOxy2AutomaticDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomOxy2EncryptedAutomaticDevice · Device session · health-codec/local/viatom/oxy2-models</summary>

### Device session · `viatomOxy2EncryptedAutomaticDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload, responseCounter, authentication }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomOxy2EncryptedAutomaticDevice,
} from 'health-codec/local/viatom/oxy2-models';

const sensor = viatomOxy2EncryptedAutomaticDevice(
  { oxygenSaturation: true },
  input,
);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomOxy2EncryptedAutomaticDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `stats`, `close`, `read`, `getInfo`, `setStreaming` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomOxy2PpgRecordingDevice · Recording or file · health-codec/local/viatom/oxy2-models</summary>

### Recording or file · `viatomOxy2PpgRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomOxy2PpgRecordingDeviceOptions { source, profile, expectedVersion, expectedType }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomOxy2PpgRecordingDevice,
} from 'health-codec/local/viatom/oxy2-models';

const sensor = viatomOxy2PpgRecordingDevice({ ppg: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getPpg();

  if (result.status === 'ok') {
    console.log(result.data.ppg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomOxy2PpgRecordingDevice` |
| --- | --- |
| Metric choices by model | `ppg`, `profile` |
| Read once | `getPpg()` |
| Stream names | `ppg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ppg` | `values`, `validity`, `unit`, `clockBasis`, `sdkSignedValues` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ppg', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>viatomOxyA5Device · Device session · health-codec/local/viatom/oxy-models</summary>

### Device session · `viatomOxyA5Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedDeviceId, expectedInfoPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomOxyA5Device } from 'health-codec/local/viatom/oxy-models';

const sensor = viatomOxyA5Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomOxyA5Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getConfig`, `getParameters`, `close`, `read`, `stats`, `getBattery`, `listFiles`, `getInfo`, `readFile`, `getRawPpg` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.sampleIndices);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomS3RecordingDevice · Recording or file · health-codec/local/viatom/oxy-s3</summary>

### Recording or file · `viatomS3RecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomS3RecordingDeviceOptions { profile, expectedVersion, expectedType, layout, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomS3RecordingDevice } from 'health-codec/local/viatom/oxy-s3';

const sensor = viatomS3RecordingDevice({ sleep: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getSleep();

  if (result.status === 'ok') {
    console.log(result.data.sleep);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomS3RecordingDevice` |
| --- | --- |
| Metric choices by model | `sleep`, `oxygenSaturation`, `heartRate`, `activity`, `profile` |
| Read once | `getSleep()` |
| Stream names | `sleep` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `sleep` | `samples`, `summary`, `interpretation` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('sleep', (data) => {
  console.log(data?.samples, data?.summary);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('sleep')) {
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
const live = device.subscribe('sleep', {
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
<summary>viatomS2RecordingDevice · Recording or file · health-codec/local/viatom/oxy-s2</summary>

### Recording or file · `viatomS2RecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomS2RecordingDeviceOptions { profile, expectedVersion, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomS2RecordingDevice } from 'health-codec/local/viatom/oxy-s2';

const sensor = viatomS2RecordingDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomS2RecordingDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `activity`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `bytes`, `readBlock`, `acquisition`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.sampleIndices);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomS2SleepRecordingDevice · Recording or file · health-codec/local/viatom/oxy-s2</summary>

### Recording or file · `viatomS2SleepRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomS2SleepRecordingDeviceOptions { profile, expectedVersion, expectedType, layout, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomS2SleepRecordingDevice,
} from 'health-codec/local/viatom/oxy-s2';

const sensor = viatomS2SleepRecordingDevice({ sleep: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getSleep();

  if (result.status === 'ok') {
    console.log(result.data.sleep);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomS2SleepRecordingDevice` |
| --- | --- |
| Metric choices by model | `sleep`, `oxygenSaturation`, `heartRate`, `activity`, `profile` |
| Read once | `getSleep()` |
| Stream names | `sleep` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `sleep` | `samples`, `summary`, `interpretation` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('sleep', (data) => {
  console.log(data?.samples, data?.summary);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('sleep')) {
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
const live = device.subscribe('sleep', {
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
<summary>viatomSiRecordingDevice · Recording or file · health-codec/local/viatom/oxy-si</summary>

### Recording or file · `viatomSiRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomSiRecordingDeviceOptions { profile, expectedVersion, source, model }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomSiRecordingDevice } from 'health-codec/local/viatom/oxy-si';

const sensor = viatomSiRecordingDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomSiRecordingDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `activity`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `bytes`, `readBlock`, `acquisition`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.sampleIndices);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomEcgModelDevice · Device session · health-codec/local/viatom/ecg-models</summary>

### Device session · `viatomEcgModelDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, model, expectedSerial, expectedDeviceId, expectedBranch, expectedFirmware }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgModelDevice } from 'health-codec/local/viatom/ecg-models';

const sensor = viatomEcgModelDevice({ ecg: true }, input);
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

| While connected | `viatomEcgModelDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `activity`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getConfig`, `readFile`, `stats`, `close` |

The ECG result can carry a monitor wave or an ECG wave. Check the packet variant before choosing samples or applying a scale. Keep the raw bytes.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomPulsebitRecordingDevice · Recording or file · health-codec/local/viatom/pulsebit</summary>

### Recording or file · `viatomPulsebitRecordingDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPulsebitRecordingDeviceOptions { profile, model, checksum, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomPulsebitRecordingDevice,
} from 'health-codec/local/viatom/pulsebit';

const sensor = viatomPulsebitRecordingDevice({ ecg: true }, input);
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

| While connected | `viatomPulsebitRecordingDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `heartRate`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `validity`, `unit`, `clockBasis`, `millivolts` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.validity);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomEcnDevice · Device session · health-codec/local/viatom/ecn</summary>

### Device session · `viatomEcnDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedDeviceId, responseCounter }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcnDevice } from 'health-codec/local/viatom/ecn';

const sensor = viatomEcnDevice({ ecg: true }, input);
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

| While connected | `viatomEcnDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `activity`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getCollectData`, `getState`, `getDiagnosisResult`, `listFiles`, `readFile`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `channels`, `sampleRateHz`, `unit`, `pointsPerChannel` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.channels);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomEcnStreamDevice · Device session · health-codec/local/viatom/ecn</summary>

### Device session · `viatomEcnStreamDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedDeviceId, responseCounter }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcnStreamDevice } from 'health-codec/local/viatom/ecn';

const sensor = viatomEcnStreamDevice({ ecg: true }, input);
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

| While connected | `viatomEcnStreamDevice` |
| --- | --- |
| Metric choices by model | `ecg`, `activity`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `startRtData`, `stopRtData`, `startCollect`, `stopCollect`, `stats`, `close`, `listFiles`, `readFile`, `getState`, `getDiagnosisResult` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `channels`, `sampleRateHz`, `unit`, `pointsPerChannel` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.channels);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomAoj20aDevice · Device session · health-codec/local/viatom/aoj20a</summary>

### Device session · `viatomAoj20aDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `{ profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomAoj20aDevice } from 'health-codec/local/viatom/aoj20a';

const sensor = viatomAoj20aDevice({ temperature: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getTemperature();

  if (result.status === 'ok') {
    console.log(result.data.temperature);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomAoj20aDevice` |
| --- | --- |
| Metric choices by model | `temperature`, `events`, `profile` |
| Read once | `getTemperature()` |
| Stream names | `temperature` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `read`, `requestTemperature`, `readHistory`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `temperature` | `kind` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('temperature', (data) => {
  console.log(data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('temperature')) {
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
const live = device.subscribe('temperature', {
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
<summary>viatomAp20Device · Device session · health-codec/local/viatom/ap20</summary>

### Device session · `viatomAp20Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomAp20DeviceOptions { profile, source, model, expectedDeviceId, expectedInfoPayload, expectedSerialPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomAp20Device } from 'health-codec/local/viatom/ap20';

const sensor = viatomAp20Device({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomAp20Device` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `respiration`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getSerial`, `getBattery`, `getConfig`, `setStreaming`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomBiolandDevice · Device session · health-codec/local/viatom/bioland</summary>

### Device session · `viatomBiolandDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomBiolandDeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBiolandDevice } from 'health-codec/local/viatom/bioland';

const sensor = viatomBiolandDevice({ glucose: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getGlucose();

  if (result.status === 'ok') {
    console.log(result.data.glucose);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBiolandDevice` |
| --- | --- |
| Metric choices by model | `glucose`, `events`, `profile` |
| Read once | `getGlucose()` |
| Stream names | `glucose` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getGlucose`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `glucose` | `kind` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('glucose', (data) => {
  console.log(data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('glucose')) {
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
const live = device.subscribe('glucose', {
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
<summary>viatomPc100Device · Device session · health-codec/local/viatom/pc100</summary>

### Device session · `viatomPc100Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPc100DeviceOptions { profile, source, expectedDeviceId, expectedInfoPayload, expectedIdentityPayload, expectedNativeIdPayload }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc100Device } from 'health-codec/local/viatom/pc100';

const sensor = viatomPc100Device({ bloodPressure: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getBloodPressure();

  if (result.status === 'ok') {
    console.log(result.data.bloodPressure);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPc100Device` |
| --- | --- |
| Metric choices by model | `bloodPressure`, `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getBloodPressure()` |
| Stream names | `bloodPressure` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBpUnit`, `startBloodPressure`, `stopBloodPressure`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `bloodPressure` | `kind`, `flagsRaw`, `extensions` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('bloodPressure', (data) => {
  console.log(data?.kind, data?.flagsRaw);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('bloodPressure')) {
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
const live = device.subscribe('bloodPressure', {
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
<summary>viatomPc300Device · Device session · health-codec/local/viatom/pc300</summary>

### Device session · `viatomPc300Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPc300DeviceOptions { profile, source, model, expectedDeviceId, expectedInfoPayload, expectedIdentityPayload, expectedNativeIdPayload, infoEdition }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc300Device } from 'health-codec/local/viatom/pc300';

const sensor = viatomPc300Device({ ecg: true }, input);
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

| While connected | `viatomPc300Device` |
| --- | --- |
| Metric choices by model | `ecg`, `glucose`, `temperature`, `bloodPressure`, `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getEcg()` |
| Stream names | `ecg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBpMode`, `setBpMode`, `getTempMode`, `setTempMode`, `getGlucometerType`, `getEcgStatus`, `startEcg`, `stopEcg`, `startBloodPressure`, `stopBloodPressure`, `setEcgDigit`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg` | `values`, `unit`, `clockBasis`, `kind`, `startIndex` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.values, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
<summary>viatomPoctorDevice · Device session · health-codec/local/viatom/poctor</summary>

### Device session · `viatomPoctorDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomPoctorDeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPoctorDevice } from 'health-codec/local/viatom/poctor';

const sensor = viatomPoctorDevice({ glucose: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getGlucose();

  if (result.status === 'ok') {
    console.log(result.data.glucose);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomPoctorDevice` |
| --- | --- |
| Metric choices by model | `glucose`, `events`, `profile` |
| Read once | `getGlucose()` |
| Stream names | `glucose` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `glucose` | `unit`, `kind`, `text`, `fields`, `layout` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('glucose', (data) => {
  console.log(data?.unit, data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('glucose')) {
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
const live = device.subscribe('glucose', {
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
<summary>viatomAd5Device · Device session · health-codec/local/viatom/ad5</summary>

### Device session · `viatomAd5Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomAd5DeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomAd5Device } from 'health-codec/local/viatom/ad5';

const sensor = viatomAd5Device({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomAd5Device` |
| --- | --- |
| Metric choices by model | `heartRate`, `events`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `startRealtime`, `stopRealtime`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `channels`, `unit`, `clockBasis`, `parameters` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.channels);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomMd1000Device · Device session · health-codec/local/viatom/md1000</summary>

### Device session · `viatomMd1000Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomMd1000DeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomMd1000Device } from 'health-codec/local/viatom/md1000';

const sensor = viatomMd1000Device({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomMd1000Device` |
| --- | --- |
| Metric choices by model | `heartRate`, `events`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `startRealtime`, `stopRealtime`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `channels`, `unit`, `clockBasis`, `parameters` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.channels);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomFhr666Device · Device session · health-codec/local/viatom/fhr666</summary>

### Device session · `viatomFhr666Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomFhr666DeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomFhr666Device } from 'health-codec/local/viatom/fhr666';

const sensor = viatomFhr666Device({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomFhr666Device` |
| --- | --- |
| Metric choices by model | `heartRate`, `audio`, `events`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `unit`, `clockBasis`, `parameters`, `documentedNominalRateHz` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomVcominDevice · Device session · health-codec/local/viatom/vcomin</summary>

### Device session · `viatomVcominDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomVcominDeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomVcominDevice } from 'health-codec/local/viatom/vcomin';

const sensor = viatomVcominDevice({ heartRate: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getHeartRate();

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomVcominDevice` |
| --- | --- |
| Metric choices by model | `heartRate`, `events`, `profile` |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `values`, `unit`, `clockBasis`, `sourceField`, `parameters` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.values, data?.unit);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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
<summary>viatomVtm20fDevice · Device session · health-codec/local/viatom/vtm20f</summary>

### Device session · `viatomVtm20fDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomVtm20fDeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomVtm20fDevice } from 'health-codec/local/viatom/vtm20f';

const sensor = viatomVtm20fDevice({ oxygenSaturation: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getOxygenSaturation();

  if (result.status === 'ok') {
    console.log(result.data.oxygenSaturation);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomVtm20fDevice` |
| --- | --- |
| Metric choices by model | `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile` |
| Read once | `getOxygenSaturation()` |
| Stream names | `oxygenSaturation` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `readBatch`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('oxygenSaturation', (data) => {
  console.log(data?.values, data?.invalid);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('oxygenSaturation')) {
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
const live = device.subscribe('oxygenSaturation', {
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
<summary>viatomLemDevice · Device session · health-codec/local/viatom/lem</summary>

### Device session · `viatomLemDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomLemDeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomLemDevice } from 'health-codec/local/viatom/lem';

const sensor = viatomLemDevice({ events: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomLemDevice` |
| --- | --- |
| Metric choices by model | `events`, `profile` |
| Read once | `getEvents()` |
| Stream names | `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getInfo`, `getBattery`, `read`, `readBatch`, `metadata`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `data`, `done`, `standard` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.data, data?.done);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<details>
<summary>viatomLpm311Device · Device session · health-codec/local/viatom/lpm311</summary>

### Device session · `viatomLpm311Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomLpm311DeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomLpm311Device } from 'health-codec/local/viatom/lpm311';

const sensor = viatomLpm311Device({ lipids: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getLipids();

  if (result.status === 'ok') {
    console.log(result.data.lipids);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomLpm311Device` |
| --- | --- |
| Metric choices by model | `lipids`, `events`, `profile` |
| Read once | `getLipids()` |
| Stream names | `lipids` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `requestData`, `read`, `readBatch`, `metadata`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `lipids` | `unit`, `kind`, `dateText`, `calendar`, `reservedRaw` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('lipids', (data) => {
  console.log(data?.unit, data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('lipids')) {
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
const live = device.subscribe('lipids', {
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
<summary>viatomVentilatorDevice · Device session · health-codec/local/viatom/ventilator</summary>

### Device session · `viatomVentilatorDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomVentilatorDeviceOptions { profile, source, model, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomVentilatorDevice,
} from 'health-codec/local/viatom/ventilator';

const sensor = viatomVentilatorDevice({ respiration: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getRespiration();

  if (result.status === 'ok') {
    console.log(result.data.respiration);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomVentilatorDevice` |
| --- | --- |
| Metric choices by model | `respiration`, `heartRate`, `oxygenSaturation`, `events`, `profile` |
| Read once | `getRespiration()` |
| Stream names | `respiration` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getFileList`, `readFile`, `readStatisticsFile`, `getInfo`, `getVersionInfo`, `getSystemSetting`, `getMeasureSetting`, `getVentilationSetting`, `getWarningSetting`, `getRtParam`, `getRtState`, `read`, `readBatch`, `metadata`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `respiration` | `values`, `kind`, `words`, `sdkValues`, `pressureUnit` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('respiration', (data) => {
  console.log(data?.values, data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('respiration')) {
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
const live = device.subscribe('respiration', {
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
<summary>viatomVentilatorStatisticsDevice · Device session · health-codec/local/viatom/ventilator</summary>

### Device session · `viatomVentilatorStatisticsDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomVentilatorStatisticsDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomVentilatorStatisticsDevice,
} from 'health-codec/local/viatom/ventilator';

const sensor = viatomVentilatorStatisticsDevice({ respiration: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getRespiration();

  if (result.status === 'ok') {
    console.log(result.data.respiration);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomVentilatorStatisticsDevice` |
| --- | --- |
| Metric choices by model | `respiration`, `heartRate`, `oxygenSaturation`, `profile` |
| Read once | `getRespiration()` |
| Stream names | `respiration` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `respiration` | `kind`, `layout`, `fileVersionRaw`, `fileTypeRaw`, `summary` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('respiration', (data) => {
  console.log(data?.kind, data?.layout);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('respiration')) {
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
const live = device.subscribe('respiration', {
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
<summary>viatomBs1Device · Device session · health-codec/local/viatom/bbsm-bs1</summary>

### Device session · `viatomBs1Device`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomBs1DeviceOptions { profile, source, expectedDeviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBs1Device } from 'health-codec/local/viatom/bbsm-bs1';

const sensor = viatomBs1Device({ respiration: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getRespiration();

  if (result.status === 'ok') {
    console.log(result.data.respiration);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBs1Device` |
| --- | --- |
| Metric choices by model | `respiration`, `temperature`, `events`, `profile` |
| Read once | `getRespiration()` |
| Stream names | `respiration` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getFileList`, `readFile`, `readFileContent`, `getInfo`, `getBattery`, `getConfig`, `getRtData`, `read`, `readBatch`, `metadata`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `respiration` | `validity`, `kind`, `durationSecondsRaw`, `sdkDuration`, `deviceStatusRaw` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('respiration', (data) => {
  console.log(data?.validity, data?.kind);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('respiration')) {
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
const live = device.subscribe('respiration', {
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
<summary>viatomBs1FileDevice · Recording or file · health-codec/local/viatom/bbsm-bs1</summary>

### Recording or file · `viatomBs1FileDevice`

#### Setup

This example selects one metric. Add other supported keys to the first argument for your model. Use the [connection guide](../../../docs/home-health/viatom/VIATOM.md) to choose the transport and fill in the options.

`input` uses `ViatomBs1FileDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBs1FileDevice } from 'health-codec/local/viatom/bbsm-bs1';

const sensor = viatomBs1FileDevice({ events: true }, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `viatomBs1FileDevice` |
| --- | --- |
| Metric choices by model | `events`, `profile` |
| Read once | `getEvents()` |
| Stream names | `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `data`, `done`, `standard` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.data, data?.done);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<!-- end overview -->

[Original127-label inventory](../../../docs/home-health/viatom/VIATOM-MODEL-INVENTORY.md) is reconciled:126 selected human bindings,1 separate veterinary label,38 additional SDK selections. All15 selected Wellue groups complete. BS1 [live/stored/access](../../../docs/home-health/viatom/VIATOM-BBSM-BS1.md) is explicit plaintext only;native BS1/ventilator encryption and unknown stored sensor schemas remain gated/unspecified. Active queue advances to priority3 ResMed;physical acceptance priority1,last.
[Ventilator data](../../../docs/home-health/viatom/VIATOM-VENTILATOR.md) has a reconciled selected plaintext telemetry/metadata/stored-data baseline (5/5 resolved);native encryption remains a separate gated follow-up;[LPM311](../../../docs/home-health/viatom/VIATOM-LPM311.md) provides native lipid panels and getLipids;[LEM1](../../../docs/home-health/viatom/VIATOM-LEM.md) provides readonly status/battery and observed settings;[VTM 20F](../../../docs/home-health/viatom/VIATOM-VTM20F.md) adds passive oxygen/pulse/PI/PPG with full native records and bounded batches;[VCOMIN](../../../docs/home-health/viatom/VIATOM-VCOMIN.md) adds native HR with full source tuples;[FHR-666(BLE)](../../../docs/home-health/viatom/VIATOM-FHR666.md) provides native status/unedited audio,and [MD1000AF4](../../../docs/home-health/viatom/VIATOM-MD1000.md) has its own duplex transport over the shared AD5 engine. See the [support audit](../../../docs/home-health/viatom/VIATOM-SUPPORT.md) for the current ordered queue.

Current additional home-vitals routes include [VTM AD5](../../../docs/home-health/viatom/VIATOM-AD5.md) and [PoctorM3102](../../../docs/home-health/viatom/VIATOM-POCTOR.md),each in its own protocol folder/isolated entry with full native I/O and explicit source limits. Current ordered progress is reported in the support audit linked above.

Independent Oxy/OxyII live/transfer/file API,including selected O2Ring-S HID64/report0 with a USB-specific native preparation profile. No SDK/backend;explicit [key-reply/cipher contracts](../../../docs/home-health/viatom/VIATOM-CIPHER.md) are implemented. [ER1/ER2 ECG](../../../docs/home-health/viatom/ecg/VIATOM-ECG.md) adds distinct signed live data and opaque native downloads. Other ECG/file profiles and physical/platform acceptance remain.

See [../../../VIATOM.md](../../../docs/home-health/viatom/VIATOM.md) for exact formats,typed common/native handles,compact setup,units/clocks,bounds,owned lifecycle,thread/server integration and remaining work. [integration.json](integration.json) records source and shared-protocol pointers.

- `types.ts`: complete native responses,record blocks,live/recording profile and family-specific native tools.
- `codec.ts`: bounded Oxy/OxyII CRC/envelopes and native INFO/live/config/battery decoding.
- `client.ts`: selected-link demand queries,typed native downloads,identity,deadlines,abort and acknowledged remote-file cleanup.
- `files.ts`: strict native file-list and filename encoding;no lossy names or inferred sizes/dates.
- `auth.ts`: original bounded SDK-bit-shift/desktop-u32 XOR token encoder;public protocol salt,no account credential or runtime crypto package.
- `recording.ts`: exact finalized profiles,checksum policy and bounded raw blocks.
- `device.ts`: canonical `viatomDevice` / `viatomRecordingDevice` common handles.

See [USB HID guide](../../../docs/home-health/viatom/VIATOM-HID.md). `hid.ts` owns strict report/descriptor decoding,shared native ownership,passive event input,optional awaited trace and host receipt clocks.

`auth.ts` also decodes bounded XOR key replies. `client.ts` owns exact branch/firmware pins,encrypted command policy,separate raw/decoded payloads and exclusive cipher lifecycle. Optional Node provider: `health-codec-node/viatom`,owned in `packages/health-codec-node/src/integrations/viatom`. No browser cipher dependency is bundled.

`ecg/` owns the canonical four-family ECG/monitor session factory,modern bounded wave codecs and explicit ER1/ER2 recording reader/factory plus ER1/VBeat HR and ER2 analysis log profiles. Shared internal policy and gain helpers avoid duplicate decoding rules. See [ECG sources](ecg/README.md),[direct monitor guide](../../../docs/home-health/viatom/monitors/VIATOM-MONITOR.md) and [recording guide](../../../docs/home-health/viatom/ecg/VIATOM-ECG-RECORDINGS.md). `ownership.ts` is shared by ECG and oximetry;framing/CRC/GATT/filenames/pull/RPC stay canonical. Transport pointers remain in the parent manifest.

`pc80/` owns the distinct PC80 CRC/framing/payload and typed host-feed factory. See [PC80 sources](pc80/README.md) and [guide](../../../docs/home-health/viatom/ecg/VIATOM-PC80.md);PC80 native continuous mode is implemented in its own client and reused by the canonical common factory;fixed SCP files/transfers are explicit in the same client;other SCP/handshakes remain open and are not merged into the ER client.

`checkme-le/` owns explicit fixed list and21-byte ECG file profiles. See [owned sources](checkme-le/README.md) and [guide](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-LE.md). Pure file/codec transport uses existing pull/wire/workers;[Explicit native transfers](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-LE-NATIVE.md) now use the same common factories with pinned INFO,counter/size policy and acknowledged download/close receipts;other Checkme families remain distinct follow-up work.

`checkme-pod/` owns selected native live pulse-ox/temperature/wave and oxi_T list profiles with exact branch pins. [Pod sources](checkme-pod/README.md),[guide](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-POD.md). `checkme/` owns the canonical classic session/acquisition/calendar reused by LE and Pod;Pro/Monitor remain explicit follow-up work.

`checkme-monitor/` owns selected A55A43 framing/raw ECG-pulse/status decoding and bounded passive/explicit-request native/common handles. [Monitor sources](checkme-monitor/README.md),[guide](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-MONITOR.md). No checksum/serial/continuity is inferred;Pro/other Monitor variants remain follow-up work.

`checkme-pro/` owns nine selected fixed-record list-file codecs,explicit device-local user selection and finite common/native-reader handles. [Pro route and sources](checkme-pro/README.md),[list contract](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO.md),[selected native files](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NATIVE.md). Native files,passive live and selected ECG/sleep recording bodies are implemented;other control/name/firmware contracts remain open.

[Pro native files](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NATIVE.md) now use the same classic engine/acquisition composition as LE/Pod,with separate six-field pins. Existing list factory supports compact native setup and acquisition evidence;Pro live controls/alternate recording editions remain separate work.

[Pro passive live](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-LIVE.md) provides ECG125Hz/raw pulse/native vitals with zero writes. Monitor and Pro now share `checkme/stream-*.ts`;rates/calibration/control policy remain explicit per family. Selected full ECG/sleep recording bodies are now implemented;unestablished Pro controls and alternate recording editions remain open.

[Pro stored ECG/sleep](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-RECORDINGS.md) now has strict pure readers/typed finite getters and compact native known-filename acquisition. Pro and LE share21-byte ECG machinery while metadata/HR policies remain separate. Remaining Pro editions/name/control contracts and BP2/vendor audit stay open.

`bp2/` owns the selected pure BP2 realtime/status profile;shared A5 framing lives in `codec.ts`. [BP2 scope and I/O](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2.md). [Selected native/common access](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md) is now implemented;[Selected BP2 stored files](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) are now implemented;other editions/integrity remain.

`request-session.ts` is the single internal A5 demand transport/lifecycle for BP2 and ER clients;family modules own payloads,INFO/file policies. [BP2 native/common guide](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md). Pinned selected BLE/Capacitor/host access,no automatic polling or write controls;[Selected stored BP/ECG](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) is now implemented.

`file-transfer.ts` is the single bounded F2/F3/F4 engine for reviewed BP2/ER profiles;family size/counter/body policies stay separate. [BP2 stored guide](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md).

[Pro names](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NAMES.md) connect selected ECG/daily-check/sleep list rows to recording bodies. [Support audit](../../../docs/home-health/viatom/VIATOM-SUPPORT.md) inventories127 SDK labels without treating them as implemented model claims;BP2W and LP-BP2W selected baselines are implemented;BPM188 selected live/history is implemented;PC60 selected live data is implemented;PC66 selected live data is implemented;PC68 selected live/query/stored data is implemented;PF/POD selected data-access baseline is implemented;OxySmart and other relevant model audits remain.

[BP2W selected plaintext native/stored](bp2w/README.md) has an isolated import and canonical shared native ownership. The remaining relevant human-model expansion is active;see [support queue](../../../docs/home-health/viatom/VIATOM-SUPPORT.md).

[LP-BP2W selected plaintext data](lpbp2w/README.md) owns separate multi-user indexes and LP56 ECG records,sharing reviewed protocol primitives. Common UID-selected results preserve native raw data;AirBP selected sensors are implemented;BP3 selected data is implemented;BPM188 selected live/history is implemented;PC60 selected live data is implemented;PC66 selected live data is implemented;PC68 selected live/query/stored data is implemented;PF/POD selected data-access baseline is implemented;OxySmart selected live data is implemented;SP20 selected sensor/query data is implemented;ring/overnight variants are next.

[AirBP selected public sensors](airbp/README.md) owns its distinct frame/payload and bounded push policy. `command-session.ts` now owns one command/push lifecycle shared by AirBP and strict BP2/ER request facades;native controls/history remain explicit limits.

[BP3 selected grouped-model data](bp3/README.md) owns125Hz combined BP/ECG,BP38/ECG46/user indexes and ECG10/pressure138 files. `cuff-records.ts` and `file-acquisition.ts` provide canonical shared row/acquisition primitives with LP-BP2W;family policy/context stays explicit.

[BPM-188 selected live/history](bpm188/README.md) owns distinct GATT/XOR framing and bounded two-bank history,with selected-user common/raw tools. `command-session.ts` shares protocol-parameterized ownership,send-only writes and abort-safe cleanup;payloads and completion policies stay local.

[PC60 selected live data](pc60/README.md) owns explicit model/GATT/INFO policies and AA55 payloads,sharing the reviewed PC80 CRC primitive and canonical command lifecycle. Native O(1) ring and opt-in owned heartbeat keep resources bounded;other SDK group labels remain separate queue items.

[PC66 selected live data](pc66/README.md) owns PC-66B/PC66B-VE model42/162 FFF0/F0 identity policies. [pc-oximetry](pc-oximetry/README.md) is the canonical PC60/PC66 frame/data/type/native/common engine;public family/model hints remain explicit.

[PC68 selected live/query/stored data](pc68/README.md) owns duplex FFB2,hex INFO,probe/voltage/config/civil time and bounded complete native directory/indexed recordings. Canonical AA55 framing and parent bounded-queue/owned-heartbeat primitives are shared;stored unsigned byte pairs use one finite reader.

[Classic PF/POD](pf-pod/README.md) adds17 explicit NUS/F0 serial+INFO model policies over the canonical PC oximetry engine;the distinct five-model PF10AW1 A5 branch is now implemented separately.11 focused+1 worker/authenticated HTTP check,34 shared-engine regressions+2 worker HTTP regressions and strict hints pass;no extra backend.

[PF10AW1 A5 live/query/file/stored data](pf10aw1/README.md) completes the selected PF/POD group across17 classic+5 A5 policies. Canonical INFO38/five-byte-wave/finite byte-pair primitives remain shared;OxySmart selected live data is implemented;SP20 selected sensor/query data is implemented;ring/overnight variants are next.

[OxySmart model14](oxysmart/README.md) selected live data is implemented with concrete typed common/native tools via the canonical PC engine;SP20 selected sensor/query data is implemented;ring/overnight variants are next.

[SP20 selected three-model sensor/query data](sp20/README.md) adds complete BE16 temperature,check-probe/status and exact echoed threshold queries with typed common/native tools. Canonical AA55/hex INFO/scalar/wave/queue/lifecycle remain shared;ring/overnight variants are next.

`oxy-models/` owns35 explicit classic ring/overnight model policies and concrete public hints;[sources](oxy-models/README.md),[complete guide](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-MODELS.md). Parent `identity.ts` owns stable native scalar pins,rechecked by the canonical client at setup/INFO/list. Native/common/file engines remain shared. Raw optical1C demand is now implemented through explicit ppg:raw-optical/native getRawPpg with full raw fields and one linear parser/zero-copy signed views. Selected automatic S3/XYZ is now implemented separately;group12 additional model/transport/file editions remain unfinished.

`oxy-s3/` owns the selected model199 A5/E8FB plaintext automatic parameter/sleep/wave/optical/XYZ route;[sources](oxy-s3/README.md),[complete guide](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-S3.md). Stable INFO pins,explicit full feed mask and bounded FIFO/allocation budgets compose canonical parent command/framing/INFO/lease/pull/wire and optical-row helpers. Other Si/S2/model/transport/encrypted/file editions remain explicit group12 work.

`oxy-s2/` owns the selected model65 E8FB/A5 automatic baseline;[sources](oxy-s2/README.md),[guide and Si audit](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-S2.md). `oxy-auto/` now owns the one native/common engine shared by independent S2/S3 policies. Selected Si dual-service classic29 INFO/A5 automatic routing is now implemented separately,with explicit provenance and no single-service alias.

`oxy-si/` owns the selected SDK120/130/174 dual-service hybrid workflow;[sources](oxy-si/README.md),[guide](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-SI.md). Classic INFO29 and A5 feeds retain separate characteristic provenance/decoders under one shared GATT lease. The canonical automatic engine supplies controls/identity/queues/getters,with audited Si hooks;other radio/model/encrypted/file editions remain group12 work.

`oxy-fe60/` owns the explicit classic FE60/61/62 transport binding and literal model/radio hints;[sources](oxy-fe60/README.md),[guide](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-FE60.md). `classic-binding.ts` snapshots options/source/stable pins for both classic facades;one shared35-model table,client/common/file/ownership/GATT engine remains authoritative. Seven newer classic-dispatcher labels are included. Separate A5 models219/220/221/226 and other FE60/A5/encrypted/file editions remain group12 work.

`oxy2-models/` owns exact SF/MP/SP/SC registry219/220/221/226 demand selections and typed metadata;[sources](oxy2-models/README.md),[guide](../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md). Parent `binary-identity.ts` pins stable native INFO across setup/readback/refresh/list. Canonical client/common/file/auth/cipher/ownership engines now expose family-specific raw optical demand through one getRawPpg;shared optical-row parsing preserves unsigned/signed views and raw bytes. Their selected plaintext automatic feeds are now implemented in `oxy2-models/automatic/`;declared key-reply encrypted automatic is implemented separately.

`oxy2-models/automatic/` owns the nine-model plaintext push selection and expected native/common hints;[sources](oxy2-models/automatic/README.md),[guide](../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-AUTOMATIC.md). One shared model table and automatic FIFO/INFO/mask/decoder/projection/ownership engine remain authoritative. The pinned35/9 model tables are complete;encrypted automatic and independently established edition contracts stay separate.

The pinned model-policy expansion is complete:35 shared classic/FE60 selections and9 OxyII demand/plaintext automatic selections. Exact source labels have one canonical spelling. Encrypted automatic access and the bounded alternate radio/file audit remain in group12;physical acceptance stays priority1.

The selected key-reply encrypted automatic workflow is implemented in `oxy2-models/encrypted/` under the parent Viatom folder. `cipher-owner.ts` supplies one cross-bundle provider lease,serialized methods,key erasure and late-result/disposal cleanup for demand and streaming;`command-session.ts` supplies optional bounded asynchronous transformation and sensitive scratch cleanup. Plaintext admission remains synchronous.

Selected [OxyII PpgFile138 stored access](../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-PPG-FILES.md) adds typed finite common/native tools. `native-word-file.ts` owns canonical native138 config/scalar conversion for both BP3 pressure and OxyII PPG. Common-Oxy A5 demand and S3 stored sleep remain group12 work;no automatic route is inferred from shared radio UUIDs.

Selected [common Oxy A5 demand](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-A5.md) uses the35-selector table,explicit E8FB/binary INFO/config12/02 parameters and common Oxy stored bodies. Parent `a5-binding.ts` deduplicates demand identity/options;`client.ts` keeps one canonical owned session with internal source-specific readonly codecs. Public generic methods remain unchanged. S3 stored sleep is next in group12.

[Selected S3 stored sleep/oximetry](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-S3-RECORDINGS.md) is implemented in `oxy-s3/recording*.ts` and `oxy-s3/file-client.ts`:one explicit two-layout/four-byte-row reader and native/common finite workflows over shared owned file acquisition/calendar primitives. No backend or alternate public alias is added. S2/Si own known-format file bindings remain next in group12.

[Selected S2/Si file bindings](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-S2-SI-FILES.md) complete group12 ring/overnight baseline. `oxy-file.ts` owns S3/S2/Si readonly native file policy/session composition;`oxy-classic-device.ts` and `oxy-sleep-device.ts` own shared finite projections with native data/model identity intact. Device folders retain their exact model/identity/wire/body choices.12/15 vendor groups complete;group13 ECG/monitor variants next.

[Concrete ECG model bindings](../../../docs/home-health/viatom/ecg/VIATOM-ECG-MODELS.md) supply17 exact product policies and12 additional named variants using the same session/file engines and `ecg/device-core.ts` common projection. Pulsebit/HHM4 and the remaining group13 audit stay open.

[Pulsebit/HHM4 stored files](../../../docs/home-health/viatom/ecg/VIATOM-PULSEBIT-FILES.md) use their own17-byte index/44-byte recording codecs and explicit source-vs-SDK-display policy. Shared low11 result flags/civil filename formatting remain canonical;native acquisition is next.

[Pulsebit/HHM4 native files](../../../docs/home-health/viatom/ecg/VIATOM-PULSEBIT-NATIVE.md) now implement selected INFO/list/download/manual-clock and compact acquisition on the shared classic session/file/END/close primitives. Remaining group13 ECG/monitor audit is next.

[ER1 axis/extra-model increment](../../../docs/home-health/viatom/ecg/VIATOM-ECG-AXIS.md) expands the selected ECG table to23 and adds canonical `axis.ts` signed flat-word parser/native/common demand handles. Source rate/header/count/unknown XYZ order and shared request/data-index/close behavior remain explicit;ECN110 is next.

ECN110 selected read-only demand state/live/collect-buffer/diagnosis/UTF-8 files and common handles: [VIATOM-ECN.md](../../../docs/home-health/viatom/VIATOM-ECN.md), [owned ECN folder](ecn/README.md). Selected explicit realtime/collection controls and bounded native push now share the same ECN engine/projection;selected ER/monitor config/data audit is complete.

[Typed ER/monitor configuration and finite audit](../../../docs/home-health/viatom/ecg/VIATOM-ECG-CONFIG.md): original native frame plus concrete decoded settings;group13 complete,13/15 groups,next AOJ-20A/home vitals.

[AOJ-20A selected temperature/history](../../../docs/home-health/viatom/VIATOM-AOJ20A.md):owned [AOJ folder](aoj20a/README.md),own AA01/XOR protocol and shared command/queue/calendar/common/RPC primitives. Group14 active,next AP-20/AP-20-WPS.

<!-- generated driver guide -->

## Wellue / Viatom oximetry

[Original127-label inventory](../../../docs/home-health/viatom/VIATOM-MODEL-INVENTORY.md) is reconciled:126 selected human bindings,1 separate veterinary label,38 additional SDK selections. All15 selected Wellue groups complete. BS1 [live/stored/access](../../../docs/home-health/viatom/VIATOM-BBSM-BS1.md) is explicit plaintext only;native BS1/ventilator encryption and unknown stored sensor schemas remain gated/unspecified. Active queue advances to priority3 ResMed;physical acceptance priority1,last.
[Ventilator data](../../../docs/home-health/viatom/VIATOM-VENTILATOR.md) has a reconciled selected plaintext telemetry/metadata/stored-data baseline (5/5 resolved);native encryption remains a separate gated follow-up;[LPM311](../../../docs/home-health/viatom/VIATOM-LPM311.md) provides native lipid panels and getLipids;[LEM1](../../../docs/home-health/viatom/VIATOM-LEM.md) provides readonly status/battery and observed settings;[VTM 20F](../../../docs/home-health/viatom/VIATOM-VTM20F.md) adds passive oxygen/pulse/PI/PPG with full native records and bounded batches;[VCOMIN](../../../docs/home-health/viatom/VIATOM-VCOMIN.md) adds native HR with full source tuples;[FHR-666(BLE)](../../../docs/home-health/viatom/VIATOM-FHR666.md) provides native status/unedited audio,and [MD1000AF4](../../../docs/home-health/viatom/VIATOM-MD1000.md) has its own duplex transport over the shared AD5 engine. See the [support audit](../../../docs/home-health/viatom/VIATOM-SUPPORT.md) for the current ordered queue.

Current additional home-vitals routes include [VTM AD5](../../../docs/home-health/viatom/VIATOM-AD5.md) and [PoctorM3102](../../../docs/home-health/viatom/VIATOM-POCTOR.md),each in its own protocol folder/isolated entry with full native I/O and explicit source limits. Current ordered progress is reported in the support audit linked above.

`health-codec/local/viatom` implements independent Oxy/OxyII live reads,transfers and finalized readers with selected Bluetooth/host links and [O2Ring-S USB HID](../../../docs/home-health/viatom/VIATOM-HID.md). BLE and USB have distinct opt-in preparation profiles and typed transport receipts. Explicit [key-reply/cipher sessions](../../../docs/home-health/viatom/VIATOM-CIPHER.md) use caller-pinned firmware and an injected provider. [ER1/ER2 ECG](../../../docs/home-health/viatom/ecg/VIATOM-ECG.md) and [ER3/Lepod monitors](../../../docs/home-health/viatom/monitors/VIATOM-MONITOR.md) use the canonical ECG factories with family-specific readonly live/opaque-download profiles on the shared envelope/transport. Other ECG/file profiles and physical/platform acceptance remain;the selected Wellue/Viatom priority2 scope is reconciled and its remaining access/firmware limits are tracked separately.

No runtime dependencies,SDKs,background polls or implicit downloads. Choose one granted Bluetooth device,USB HID selection or explicit host provider. See [VIATOM-HID.md](../../../docs/home-health/viatom/VIATOM-HID.md) for report/descriptor/identity limits,USB-specific setup,raw tracing and Node/worker use.

[Explicit classic ring/overnight model selections](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-MODELS.md) add required stable native INFO pins and literal model/SDK-ID hints over this same engine. Classic generic clients may also supply optional `expectedInfo` pins;dynamic battery/time/file-list fields are not identity pins.

## Compact live use

```js
import { createHealthApi } from 'health-codec/api';
import { viatomDevice, viatomGatt } from 'health-codec/local/viatom';

// Run the chooser from a browser user gesture. Match the actual device's name.
const family = 'oxy2';
const device = await navigator.bluetooth.requestDevice({
  filters: [{ namePrefix: 'O2' }],
  optionalServices: [viatomGatt[family].service],
});
const ring = createHealthApi({
  ring: viatomDevice(
    { oxygenSaturation: true, heartRate: true, ppg: true, profile: true },
    {
      family,
      device,
      expectedDeviceId: device.id,
      // expectedSerial: 'your independently known native serial',
      source: {
        targetUserId: 'user-123',
        connectionId: 'ring-1',
        transport: 'web-bluetooth',
      },
    },
  ),
}).device('ring');

await ring.start({});

try {
  const oxygen = await ring.getOxygenSaturation();
  if (oxygen.status === 'ok') {
    console.log(oxygen.data.oxygenSaturation); // {values:Uint8Array,invalid:Uint8Array,unit:'%',clockBasis}
    console.log(oxygen.raw); // complete native replies,fields and host receipt clocks
  }
  const config = await ring.api.connection().getConfig(); // OxyII only,read-only
} finally {
  await ring.disconnect();
}
```

The chooser is illustrative, not model discovery. Some devices advertise no service UUID; a service-only filter can hide them. Name prefixes vary by firmware/model. Grant a device deliberately, confirm the family against its specification, and optionally pin INFO serial. An O2Ring-S can expose both GATT services without responding to classic Oxy commands. No automatic probing, name-first selection or fallback is performed. `source.deviceId` is set to `expectedDeviceId`; user/connection routing comes from the host.

For classic Oxy, pass `family:'oxy', waveform:true` when selecting `ppg`. Literal family types expose only that family's native tools. Construction of `viatomDevice` is inert; `start({})` claims the link and reads identity. Direct `createViatom(options)` starts immediately; await `.ready` and close in `finally`.

Classic `ppg:'raw-optical'` explicitly selects command1C paired raw IR/red32-bit words plus motion instead. Native `.api.connection().getRawPpg()` exposes the same typed demand response,including short acknowledgements,full raw frame and receipt/delivered-row clocks. See the [raw optical contract](../../../docs/home-health/viatom/oximetry/VIATOM-OXY-MODELS.md#raw-optical-ppg-demand-path). This selection does not require `waveform:true`,does not enable automatic feeds. OxyII now has its own [typed05/0701 raw optical contract](../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md);finite recording handles do not expose raw optical acquisition.

## Common and native handles

| Selected metric    | Common handle           | Exact data                                                                             |
| ------------------ | ----------------------- | -------------------------------------------------------------------------------------- |
| `oxygenSaturation` | `getOxygenSaturation()` | `%`, `Uint8Array` source values and independent invalid mask                           |
| `heartRate`        | `getHeartRate()`        | `bpm`, `Uint16Array` source values and independent invalid mask                        |
| `ppg`              | `getPpg()`              | Original waveform chunks for `true`,or explicit classic raw optical data/acknowledgement for `'raw-optical'`;live only |
| `activity`         | `getActivity()`         | Native live or recording reading with motion,steps,status and raw fields where present |
| `events`           | `getEvents()`           | Canonical event batch plus native live sensor-state/recording reminder-flag codes      |
| `profile`          | `getProfile()`          | Cached native INFO for live handles or exact recording header/trailer/summary          |

Choose only the metrics the application wants to expose. Unsupported selections fail before transport setup; recording handles reject PPG at both type and runtime boundaries. Getters and `stream(metric)` consume **one shared exclusive cursor**; they do not independently sample/cache the same measurement. A second concurrent read reports busy. To obtain several common fields from the same observation, acquire one native `.api.connection().read()` batch and use its typed fields, or keep the full returned `raw`. Calling several getters acquires several observations. Cached `getProfile()` does not advance acquisition.

Native `.api.connection()` methods are `ready`, `closed`, `metadata()`, `read()`, `getInfo()`, `getBattery()`, `listFiles()`, `readFile(name,options)`, `stats()` and `close()`. Both families expose `getRawPpg()` with distinct typed protocols:classic1C/00 and OxyII05/0701. OxyII additionally exposes `getConfig()`,which is absent on classic handles. `getInfo()` rereads and rechecks configured serial/stable INFO pins. `getBattery()` returns OxyII's `{state,percent,millivolts,raw}` or classic Oxy's parameter snapshot. Native methods obey the same serialization/deadlines and remain inside their owned session. There is one native-tools property, `.api`.

`ViatomError.code` is a bounded classification: `input`, `format`, `unsupported`, `capacity`, `busy`, `closed`, `aborted`, `deadline`, `transport`, `ownership`, `device`, or `access-required`; device failures retain numeric `nativeStatus` without copying payloads into exception text. Native F2 error status means access required here; it is not permission to guess authentication or decrypt bytes as plaintext.

## Live protocol boundaries

All integers below are little endian. Response parsing is original JS based on the pinned sources below; it is not the vendor SDK.

| Family | Requests / replies                                                                                        | Read commands implemented                            |
| ------ | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `oxy`  | AA command/complement,u16 packet,length,payload,CRC8 /55 status/complement,u16 packet,length,payload,CRC8 | 14 INFO,17 parameters,1B waveform and1C raw optical(both payload00) |
| `oxy2` | A5 command/complement,status,u8 sequence,length,payload,CRC8;reply echoes command/sequence                | E1 INFO,00 configuration,E4 battery,04 live          |

CRC8 polynomial07,init0,no reflection/xorout covers the complete frame except its trailing CRC;`123456789` produces F4. Classic Oxy non-file commands use packet0 because their responses lack an echoed command; only one exchange is outstanding. OxyII sequences wrap modulo256 and responses must match both command and sequence. Native success is0 for Oxy and1 for OxyII. The fixed-capacity incremental parser fails closed on bad prefix/complement/CRC/size instead of guessing resynchronization.

GATT UUIDs are exported in `viatomGatt`:

| Family | Service                              | Write                                | Notify                               |
| ------ | ------------------------------------ | ------------------------------------ | ------------------------------------ |
| Oxy    | 14839ac4-7d7e-415c-9a42-167340cf2339 | 8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3 | 0734594a-a8e7-4b1a-a6b1-cd5243059a57 |
| OxyII  | e8fb0001-a14b-98f9-831b-4e2941d01248 | e8fb0002-a14b-98f9-831b-4e2941d01248 | e8fb0003-a14b-98f9-831b-4e2941d01248 |

Native live layouts retained:

| Reply   | Expected fields / offsets                                                                                                                                                               |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Oxy17   | minimum12 bytes:SpO2@0,pulse u16@1,steps u32@3,battery%/state@7/8,motion@9,PI@10,flags/lead-bit@11                                                                                      |
| Oxy1B   | minimum12:SpO2@0,pulse u16@1,battery%/state@3/4,PI@5,runStatus@6,wave count u16@10,exactly count bytes@12                                                                               |
| OxyII04 | minimum20:reported duration u32@0,runStatus@4,sensor@5,SpO2@6,PI@7,pulse u16@8,flags@10,motion@11,battery state/%@12/13;optional wave offset u32@20,count u16@24,exactly count bytes@26 |

SpO2 invalid sentinels are0/127/255;pulse invalid sentinels are0/255/511/65535. The original values stay in their arrays; the channels' validity is independent. No valid-range clipping is applied. `piRaw` and `piScale:10` retain the native perfusion-index encoding without conflating it with waveform counts. Unknown tail/reserved bytes remain in `raw`.

PPG `values` are raw unsigned native counts. Values156/246 stay unchanged and set a corresponding1 in `marker`;regular samples have marker0. `sampleRateHz:null` states that this profile does not establish a reliable waveform rate. OxyII `sourceOffset` stays an exact u32 native word; no unwrap, UTC conversion or continuity promise is made. No interpolation/smoothing/filtering is applied.

Classic Oxy with waveform performs **two distinct polls** (17 then1B). Both replies and their different measurement snapshots stay in `readings`/`frames`;common SpO2/pulse arrays include both. No silent deduplication or merging occurs. Frame `receivedTimeMs` is GATT callback-completion or final HID report receipt time. The batch's UTC clock is the final reply's receipt time, **not a sensor acquisition timestamp**. Native reported durations are separate and are not used to manufacture UTC.

INFO typing follows the SDK-oriented field layout. Classic Oxy JSON exposes expected string-or-number keys and retains all additions in `.json` plus complete UTF8 bytes. It rejects malformed JSON/control framing rather than deleting internal characters. OxyII retains hardware/firmware/bootloader words,branch bytes,fileVersion,projectId,deviceType,protocol bytes,local calendar,maxPacketLength,serial bytes and raw payload. Some empirical references name these offsets differently;the original bytes remain authoritative. Serial is bounded printable ASCII,not lossy replacement text. OxyII configuration retains switches,thresholds,motor,buzzer,display,brightness,storageInterval,raw UTC-offset byte and all remaining bytes. No settings are written.

## Native recording downloads

On an active classic Oxy handle, the complete workflow is:

```js
const native = ring.api.connection();
const list = await native.listFiles();
if (list.files.length) {
  const file = await native.readFile(list.files[0].name, {
    signal: controller.signal,
    onChunk: (chunk) => persistOrForward(chunk.raw, chunk.offset),
  });
  // file.bytes is the complete original file,not a transformed measurement table.
  const reader = openViatomRecording(file.bytes, { family: file.family });
}
```

`openViatomRecording` is imported from the same public entry. The optional chunk callback is awaited before another request is sent. It can retain the complete unedited response envelope/payload,offset,total,block,index completion and pinned source identity. The full output buffer is copied before invoking it,so callback mutation cannot corrupt the returned file. No chunk history is retained internally;there is one bounded full-file allocation plus transient responses. `done` on a chunk marks final byte coverage;only the returned `complete:true` confirms the final END acknowledgement.

| Native operation       | Classic Oxy                                              | OxyII                                                |
| ---------------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| `listFiles()`          | 14 INFO,serial recheck,strict string `FileList` parsing  | F1 count followed by exactly count16-byte name slots |
| `readFile(name)` start | 03,exact ASCII name plus NUL                             | F2,16-byte padded name plus u32 file type0           |
| Content                | 04 with increasing u16 block number starting0,no payload | F3 with current u32 byte offset                      |
| Completion             | 05,empty request,ack required                            | F4,empty request,ack required                        |

Both lists return `{source,family,files,raw}`. Entries retain native name,order,index and `size:null`;OxyII also retains each original16-byte slot. Duplicate names remain separate. Classic lists accept unquoted comma-separated names,optionally enclosed in brackets;empty string/`[]` means no files. A missing/non-string `FileList` is unsupported rather than an invented empty list. OxyII rejects short/extra slots,empty names,embedded NUL/nonzero trailing padding and malformed ASCII. Names are never interpreted as dates or reformatted.

The selected filename profile allows ASCII letters,digits,underscore,hyphen and period;names`.`/`..` and all path separators/control characters are rejected. Classic names are limited to64 bytes;OxyII to16. No lossy encoding,truncation,extension insertion or local filesystem write occurs. Only oximetry file type0 is requested;the SDK's PPG/reserved file-type constants do not establish stored PPG support.

START must return at least four bytes containing a nonzero u32 file size;extra native metadata stays in `start`. Every chunk must be nonempty and fit entirely within that advertised size. Oversized final replies are rejected rather than silently truncated. Classic block numbers must echo exactly and never wrap. No speculative retries,offset skipping or duplicate-block suppression occurs. A completed result contains `{source,family,name,bytes,declaredBytes,chunks,start,end,complete:true}`. It does not implicitly parse the recording,calculate scores or save a file.

Default download limits are4MiB,8192 chunks and120 seconds for the complete transfer after setup,including callbacks and END. Explicit maxima are64MiB,65536 chunks and3600 seconds. Per-command deadlines still apply. A consumer callback is also bounded by the session's per-operation deadline. Cancellation works while initial setup is pending as well as during transfer. Other reads share the exclusive owner and report busy during a download.

Malformed size/chunk data or callback failure triggers END while the link remains usable,then session cleanup. A protocol fault,timeout,abort or failed END can leave remote file state uncertain;the connection is closed and success bytes are withheld. `close().fileReadClosed` is `null` when no open/reset was attempted,`true` after acknowledged closure,or`false` when remote closure was not acknowledged. BLE disconnection alone is not treated as evidence that the remote file handle closed. `nativeAcquisitionStopped` remains false.

### OxyII preparation boundary

OxyII file operations require an explicit setup contract. With no `fileAccess`,ordinary setup remains read-only;list/download calls fail with `access-required` before writing file commands and leave the live connection usable.

The native setup mode runs once during normal `start({})` / `.ready`:

```js
const ring = createHealthApi({
  ring: viatomDevice(
    { heartRate: true, oxygenSaturation: true, profile: true },
    {
      family: 'oxy2',
      source,
      expectedDeviceId,
      expectedSerial,
      openLink: openOwnedTransport,
      fileAccess: {
        mode: 't8520-no-reply',
        expectedBranch: '2D010002',
        transport: {
          deviceId: expectedDeviceId,
          attMtu: 517,
          notificationMode: 'notification',
        },
        autoRtSwitch: 0,
        clearFileReadState: true,
      },
    },
  ),
}).device('ring');
await ring.start({});

try {
  const receipt = ring.api.connection().metadata().preparation;
  const list = await ring.api.connection().listFiles();
} finally {
  await ring.disconnect();
}
```

The imports are `createHealthApi` from `health-codec/api` and `viatomDevice` from `health-codec/local/viatom`. Supply a granted `device` instead of `openLink` if its transport conditions are already established. This mode is an explicit request for the following native operations:

1. Read INFO and check selected id,optional serial and the **exact** expected branch. Only `2D010001` and `2D010002` are accepted by this profile. A branch pin is not automatic model detection or physical acceptance.
2. Send FF with a16-byte XOR token using the pinned SDK's bit shifts0/1/2/3,not desktop-style byte extraction0/8/16/24. Default prefix is exactly`0000`;an explicit prefix must be four printable ASCII characters. `unixSeconds` optionally fixes token time;the default is current Unix seconds. No device clock is written.
3. Observe a bounded no-reply window,default1000ms,configurable100..5000ms. Any FF reply is `access-required`,including a possible encryption-key reply. Other complete frames or a partial frame also fail closed. Late FF replies remain fatal later in the session. No partial bytes are discarded and a timeout is never treated as permission to assume plaintext.
4. Send native AUTO_RT_SWITCH10 with byte00 and require an empty acknowledgement;then read/validate the configuration. `autoRtSwitch:0` makes this state-changing native command explicit. Its prior value is unknown and is not restored. The public receipt says `zero-acknowledged`,not that a sensor measurement stopped.
5. Only with `clearFileReadState:true`,send F4 and require an empty acknowledgement to clear the reported stale-handle condition before listing. This is an explicit reset of remote read state and can affect a pre-existing file handle. Default is false.

`transport` is a **host-confirmed receipt**,not a request to negotiate MTU. It must identify the exact selected device,use notification mode,and declare a negotiated ATT MTU247..517 for this conservative profile. Establish that condition before discovery/handshake in the host provider. Browser Web Bluetooth does not generally expose a negotiated-MTU getter;do not substitute a desired MTU for an observed one. A compatible native adapter can report its negotiated value. Firmware with lower-MTU behavior or a different setup sequence needs a separate declared route.

`transport` may instead be an async readback callback,called once after selected-link/INFO identity checks and before any auth command:

```js
transport: async ({ deviceId, signal }) => ({
  deviceId,
  attMtu: await nativeBluetooth.getMtu(deviceId),
  notificationMode: 'notification',
});
```

This lets an explicitly installed native adapter supply its actual connected value during the normal setup workflow. The callback receives the owned cancellation signal,has the session deadline,and must observe cancellation for its own native work. Its returned receipt is checked identically to a static receipt;no function is exposed in metadata. The callback reads an already established condition;it cannot retroactively perform a before-discovery MTU negotiation.

The quiet window is added to the session's write deadline for the FF stage. There are no idle polling loops or background token refreshes. The16-byte token is generated once per setup using a fixed public protocol salt;no MD5 library,account key or crypto backend is loaded. Owned token/frame buffers are cleared after transmission;no token,key or raw FF response is retained in metadata or exceptions. `encodeViatomOxy2Auth(unixSeconds,prefix,encoding)` is available for independent host/protocol tests and returns fresh bytes;encoding defaults to `sdk-bit-shifts`,with `desktop-u32le` selected explicitly for the USB profile.

`metadata().mode` is `file-sync-plaintext` when file setup is selected,and `read-only-plaintext` for ordinary live setup. Native preparation adds an independent snapshot in `metadata().preparation`:profile,branch,host transport receipt,`auth:'no-reply-observed'`,quiet duration,`autoRtSwitch:'zero-acknowledged'`,typed configuration and its full raw response,optional F4 raw receipt,and host completion time. The auth field describes the observed protocol condition,not a cloud login or a cryptographic proof of device identity.

`close().autoRtSwitch` records `not-written`,`possibly-zero` or `zero-acknowledged`. It preserves uncertainty if10/00 was sent without acknowledgement. `nativeAcquisitionStopped` stays false,and no unverified restoration command is issued. Configuration/reset failures withhold readiness and close the owned session. Cancellation during setup clears the quiet timer and fences later stages. Common factory construction is inert and snapshots nested branch/transport configuration before setup.

For other already-prepared plaintext host providers,the alternate transport contract remains:

```js
const connection = createViatom({
  family: 'oxy2',
  source,
  expectedDeviceId,
  expectedSerial,
  openLink: openOwnedPreparedPlaintextLink,
  fileAccess: { mode: 'host-prepared-plaintext', maxChunkBytes: 512 },
});
await connection.ready;
```

`createViatom` is imported from `health-codec/local/viatom`. The provider must own the selected connection and establish the exact firmware's handshake,plaintext mode and transport/MTU conditions before returning a ready link. The flag is a host assertion,not an authentication implementation or an MTU negotiation. `maxChunkBytes` is a payload cap1..512;it does not describe an ATT packet size. Native ownership and serial checks still apply. Do not pass a link owned by another app or keep a second writer active.

This host-prepared mode does not send FF/10/config/F4 automatically. It remains appropriate when the host implements a separately specified plaintext workflow. Neither mode negotiates AES or accepts encryption-key replies by silently falling back. Encrypted sessions,other branch profiles and actual transport negotiation remain explicit follow-up work.

For common getters after a download,use the existing `viatomRecordingDevice` provider;there is no parallel downloaded-recording API:

```js
const imported = viatomRecordingDevice(
  { oxygenSaturation: true, heartRate: true },
  {
    family,
    source,
    open: async (signal) => {
      const c = createViatom({ ...pinnedDeviceOptions, signal });
      try {
        await c.ready;
        return (await c.readFile(selectedNativeName, { signal })).bytes;
      } finally {
        await c.close();
      }
    },
  },
);
```

Keep the provider and selected name pinned on the server when exposing this pipeline remotely. The browser-worker and authenticated acquisition-worker HTTP proofs exercise both families through native transfer,END acknowledgement,record parsing and common getters using synthetic prepared-session fixtures.

## Finalized recording imports

```js
import { createHealthApi } from 'health-codec/api';
import { viatomRecordingDevice } from 'health-codec/local/viatom';

const recording = createHealthApi({
  recording: viatomRecordingDevice(
    {
      oxygenSaturation: true,
      heartRate: true,
      events: true,
      profile: true,
    },
    {
      family: 'oxy2',
      batchSamples: 256,
      source: {
        targetUserId: 'user-123',
        connectionId: 'import-1',
        transport: 'file',
      },
      open: async (signal) =>
        new Uint8Array(await selectedFile.arrayBuffer()),
    },
  ),
}).device('recording');
await recording.start({});

try {
  for await (const r of recording.stream('oxygenSaturation')) {
    if (r.status === 'ok')
      console.log(r.data.oxygenSaturation, r.raw.block, r.raw.metadata);
  } // exact EOF;no fabricated empty sample or background read
} finally {
  await recording.disconnect();
}
```

`open` supplies complete **already downloaded,finalized,decrypted** native file bytes. It is not a device download method. The supplied `signal` allows a host provider to cancel its own I/O. `openViatomRecording(bytes,{family})` provides direct `metadata()`, `readBlock(start,count)` and `bytes()` tools without a common handle. All outputs are copies;mutating them cannot alter subsequent reads. `recording.api.connection().bytes()` returns the original file copy.

| File profile             | Accepted structure                                                                                                            | Preserved timing and integrity                                                                                                                                        |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Oxy v3/v5                | 40-byte header,mode0;whole5-byte records:SpO2 u8,pulse u16,motion u8,flags u8                                                 | Validated local Gregorian fields;duration/count retained as a rational nominal interval;declared byte count retained even if different from actual;no source checksum |
| OxyII finalized v1/type3 | 10-byte header with reserved2..7 zero;2-byte SpO2/pulse or3-byte SpO2/pulse/flags records;48-byte trailer with magic DA5A1248 | Native trailer word8 preserved as ambiguous wall-clock word;interval byte,count,width checked;sum32(header+body) required by default                                  |

OxyII channelType0 requires2-byte records;channelType1 requires3. Trailer declared count must equal the actual whole-record count;interval must be nonzero. `{checksum:'preserve'}` permits an explicit mismatch while labeling `integrity:'sum32-mismatch'`;default is rejection. Unknown dialects and incomplete/unfinalized files fail explicitly. Header word8 is `headerTag`;references conflict over its interpretation,so it is not automatically a model id or interval.

Sample indices are exact native record indices. Duplicate pairs remain present. No nearest1/2/4-second rounding,missing-time default,timezone conversion,UTC inference or score/ODI recomputation is performed. Oxy local calendars must be valid1970..9999;an invalid calendar is a format error. OxyII time words remain source-profile-specific even when they resemble Unix time. Full raw headers/trailers and original summary values are returned with every recording batch;they are not interchangeable with independently derived sleep stages or clinical results.

Blocks expose SpO2 `Uint8Array`,pulse `Uint16Array`,independent invalid masks,`Uint32Array` sampleIndices,flags,motion,raw bytes and `done`. Three-byte OxyII samples use the lower6 flag bits for native motion;higher2 bits remain native reminder flags. Oxy uses its separate motion byte and high3 reminder bits. Two-byte OxyII files have `motion:null` and a zero placeholder flags array because no flag byte exists. Native events keep original flag words rather than interpreting them as diagnoses. The source summary retains asleepSeconds,average/minimum SpO2,drops3/drops4,below90 fields,raw oxygen score,steps and OxyII averagePulse exactly as encoded.

## Ownership,threads and efficiency

- Setup claims exactly one Bluetooth `device`,USB `hid`,or host `openLink` result,verifies id,subscribes,reads INFO and optionally pins serial. A borrowed/already-connected link is rejected without closing its owner's session. A newly opened wrong-id link is closed. Shared GATT ownership is reused with other command-based device integrations.
- No idle timer pulls data. The consumer determines acquisition demand. Stop consuming to stop issuing queries;`disconnect()` releases the owned link. A passive read session does not claim the independently operating oximeter has stopped measuring:`nativeAcquisitionStopped:false`.
- Bluetooth writes are bounded to20 bytes or the smaller host limit;selected USB HID writes use63 stream bytes per64-byte report;default inter-chunk pause is20ms for Oxy and0 for OxyII. Default payload capacity8192 bytes,maximum65535;notification maximum65536;at most64 complete frames per decoder push. More than64 unsolicited frames closes the session.
- Per-stage/command deadline defaults5s,max300s. Close defaults2s,max30s. Aborting releases the caller promptly even if a native write is blocked;late/pending work stays tracked for owned cleanup. A forced/unconfirmed close does not advertise successful release.
- File input defaults4MiB/1million samples;explicit maxima64MiB/8million samples. Each read block is at most4096 samples;common batches default256. Only the requested block is decoded into typed arrays. Native file bytes are held once;returned raw bytes and metadata are snapshots. SharedArrayBuffer input is rejected to prevent concurrent mutation.
- Reuse the existing acquisition-worker HTTP/socket server. Register `viatomDevice` or `viatomRecordingDevice` with pinned server-side options. Remote setup must not select a different user/device or supply executable providers. See [SERVER.md](../../../docs/api/SERVER.md). The worker HTTP proof exercises both native families and file routes with exact typed-array transport and authentication.
- Browser Web Bluetooth is generally a window-owned permission surface. A worker can run the codec/file reader or a host-provided bridge;do not assume `navigator.bluetooth` exists inside every worker. A previously granted structural Capacitor BLE facade can use `device`;the native Capacitor plugin/platform still needs explicit installation and physical acceptance. No new Node BLE library is selected or downloaded for the host.

## Evidence and remaining work

Primary manufacturer API/model guide:[LepuDemo pinned commit](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c). Additional empirical wire research:[MIT O2Ring-S protocol](https://github.com/nglessner/o2ring-s-protocol/tree/8a1d60367f79f97af68177242657954b0462963a),[MIT classic O2Ring transfer notes](https://github.com/farolone/wellue-o2ring-protocol/tree/b2694237a63f0ae620f11126202d8cfba5c32b45),[independent browser implementation/protocol notes](https://github.com/khromov/wellue-o2ring-web-ui/tree/90f238f56239b2432ae2426417b922be0f657aa2). The latter has no license in the audited tree;only protocol facts informed this original implementation. No third-party source,SDK,AAR,recording or secret is redistributed. Different sources/firmwares disagree on parts of INFO and finalized-file metadata;this guide states the chosen profile and preserves raw bytes rather than claiming universal Viatom compatibility.

Current focused checks:10 new Pro names +24 Pro lists +35 Pro native +20 Pro recordings +21 LE lists/files +25 Pod =135 core,+1 authenticated acquisition-worker HTTP =136. Strict core/Node types,browser-worker/list-derived native lookup/HTTP and239976 independent Gregorian rows/119988 names;current188 isolated imports/46 HTTP proof hosts/3 installed packages,zero optional backends/downloads. No full integration suite rerun. See [Pro names](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NAMES.md) and [support audit](../../../docs/home-health/viatom/VIATOM-SUPPORT.md). Next BP2W→LP-BP2W;Wellue remains in progress.

Before this target is complete:

- Additional native file-list/download dialects,including non-echoing classic counters,other filename encodings or padded replies,only against exact specifications.
- Exact encrypted product/firmware acceptance,alternative key/auth/ack policies,additional branch/handshake profiles and actual transport/MTU negotiation. [Key-reply/cipher contracts](../../../docs/home-health/viatom/VIATOM-CIPHER.md) are implemented without claiming verified encrypted product models.
- Other HID VID/PID/report/firmware profiles and actual browser/native USB driver/permission/throughput acceptance;no implicit native HID backend.
- Other ECG families/variants,additional INFO/config layouts and other stored ECG dialects. Explicit ER1/ER2 recording decoding is described in the [recording guide](../../../docs/home-health/viatom/ecg/VIATOM-ECG-RECORDINGS.md). [ER1/ER2 live/opaque downloads](../../../docs/home-health/viatom/ecg/VIATOM-ECG.md) are implemented with distinct protocol/data contracts.
- Further finalized/unfinalized firmware dialects only against pinned usable specifications or authorized sample files.
- Physical device,firmware,current mobile/native/BLE/HID providers and sustained-rate/recovery acceptance,tracked under deferred priority1.

No whole priority or vendor target is marked complete for these oximetry increments.

[Modern ER3/Lepod sessions](../../../docs/home-health/viatom/monitors/VIATOM-MONITOR.md) use the existing canonical ECG factories with mandatory branch/firmware pins,typed common vitals,mode/config and known-name opaque downloads. The [pure codecs](../../../docs/home-health/viatom/monitors/VIATOM-MONITOR-CODECS.md) remain independently usable;raw waveform preservation is default.

[ER1/VBeat heart-rate and ER2 analysis logs](../../../docs/home-health/viatom/ecg/VIATOM-ECG-LOGS.md) now provide exact fixed-row readers and finite HR/activity/canonical-event handles. Native result flags and record-index clocks survive without inferred cadence,validity or UTC.

[PC80 packet codecs and common host feeds](../../../docs/home-health/viatom/ecg/VIATOM-PC80.md) use a separate CRC/header/payload branch under `pc80/`. Host-feed mode keeps provider-owned ACKs. The same factory now supports [explicit native continuous sessions](../../../docs/home-health/viatom/ecg/VIATOM-PC80-NATIVE.md);explicit [fixed SCP recording transfer/reading](../../../docs/home-health/viatom/ecg/VIATOM-PC80-RECORDINGS.md) is available;other SCP dialects remain open.

[BP2 realtime/status codec](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2.md) adds selected typed native payloads and shared A5 framing. It preserves unsigned pressure,all32-bit fields and original32767 waveform markers. Explicit modern pulse semantics;selected [native/common access](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md) is now implemented. Selected [stored BP/ECG recordings](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) are now implemented too;BP2W/LeBP2W and other editions/integrity remain open.

[BP2 native/common API](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md) now adds pinned INFO,demand08/status06/raw-config00 and typed ECG/HR/BP/events/profile getters. BP2 and ER1/ER2/ER3/Lepod share canonical `request-session.ts`;family data/file policies remain separate. [Stored BP/ECG](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) is now implemented;[Pro names](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NAMES.md) are now implemented;remaining family audits start BP2W→LP-BP2W.

[BP2 stored API](../../../docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md):BP19 prefix/ECG48 header125Hz,raw local seconds and diagnostic flags,finite ECG/BP/summary-HR getters,loader or compact native END/close. Canonical `file-transfer.ts` is shared by BP2/ER clients.

[Support audit](../../../docs/home-health/viatom/VIATOM-SUPPORT.md) separates implemented selected routes from127 manufacturer SDK labels and records remaining mainstay/research families. [Pro recording names](../../../docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NAMES.md) now connect ECG/daily-check/sleep lists to body downloads;shared civil validation performs no per-row Date/Intl work.

[Selected newer OxyII model bindings](../../../docs/home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md) now cover exact SDK219/220/221/226 policies over the same canonical client. Optional generic `expectedInfoPayload` pins stable binary hardware/version/branch/file/device/protocol/serial fields,excluding changing calendar,packet/reserved/extension fields. The model facade requires this independently known payload;setup,prepared readback,INFO and pinned file-list refresh share the check.
