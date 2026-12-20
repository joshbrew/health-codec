# NIRx NIRStar / Aurora LSL

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../docs/optical/NIRX-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Observed NIRStar/Aurora LSL and scoped standard SNIRF**

Actual native/browser proofs and selected baseline checked. Proprietary folders/.nirs, controls and current hardware remain limited/gated.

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

**Choose a route** · LSL feed · Recording or file. Expand the other options below for their setup and examples.

### LSL feed · `nirxDevice`

#### Setup

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/optical/NIRX-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/optical/NIRX-AUDIT.md) as `setup`.

`config` uses `NirxConfig { channels, uid }`. `options` uses `NirsDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxDevice } from 'health-codec/local/nirx';

const sensor = nirxDevice(config, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data.nirs);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `nirxDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `nirs` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**nirs** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>nirxGatewayDevice · LSL feed · health-codec/local/nirx</summary>

### LSL feed · `nirxGatewayDevice`

#### Setup

Supply `config`, `input` when creating the driver. See the [driver guide](../../../docs/optical/NIRX-AUDIT.md) for the accepted values.

`config` uses `NirxConfig { channels, uid }`. `input` uses `PinnedNirsGatewayOptions { gateway }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxGatewayDevice } from 'health-codec/local/nirx';

const sensor = nirxGatewayDevice(config, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data.nirs);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `nirxGatewayDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close`, `read`, `clockCorrection` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `nirs` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**nirs** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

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

</details>

<details>
<summary>nirxDevice · LSL feed · health-codec-node/nirx</summary>

### LSL feed · `nirxDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/optical/NIRX-AUDIT.md) for the accepted values.

`config` uses `NirxConfig { channels, uid }`. `options` uses `PinnedNirsDeviceOptions { native }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxDevice } from 'health-codec-node/nirx';

const sensor = nirxDevice(config, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data.nirs);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `nirxDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `nirs` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**nirs** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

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

</details>

<details>
<summary>nirxSnirfDevice · Recording or file · health-codec/files/nirx</summary>

### Recording or file · `nirxSnirfDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `options` when creating the driver. See the [driver guide](../../../docs/optical/NIRX-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/optical/NIRX-AUDIT.md) as `setup`.

`options` uses `NirxSnirfOptions { expected }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxSnirfDevice } from 'health-codec/files/nirx';

const sensor = nirxSnirfDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data.nirs);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `nirxSnirfDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `nirs` | `time`, `samples`, `measurements`, `format`, `formatVersion` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**nirs** · Choose one file and data block. Check the first measurement’s source, detector and wavelength. Extract column zero from each row and keep its file-relative times. This example accepts seconds or milliseconds.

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

</details>

<details>
<summary>nirxSnirfDevice · Recording or file · health-codec-node/nirx/snirf</summary>

### Recording or file · `nirxSnirfDevice`

#### Setup

**Node host** · `health-codec-node` requires h5wasm@0.10.3 and the selected SNIRF file.

Supply `options` when creating the driver. See the [driver guide](../../../docs/optical/NIRX-AUDIT.md) for the accepted values.

`options` uses `NirxSnirfFileOptions { path, expected }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirxSnirfDevice } from 'health-codec-node/nirx/snirf';

const sensor = nirxSnirfDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data.nirs);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `nirxSnirfDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `nirs` | `time`, `samples`, `measurements`, `format`, `formatVersion` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**nirs** · Choose one file and data block. Check the first measurement’s source, detector and wavelength. Extract column zero from each row and keep its file-relative times. This example accepts seconds or milliseconds.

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
