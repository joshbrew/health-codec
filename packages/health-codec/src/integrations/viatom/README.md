# Wellue / Viatom health devices

<!-- generated overview -->

[Driver directory](../README.md#home-health-and-sleep) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/home-health/viatom/VIATOM.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Read a Wellue ring live or open a supported monitor recording.** Choose your exact model and connection. The first example uses an O2Ring with the oxy2 protocol.

<details>
<summary>Supported formats and testing limits</summary>

Selected Wellue BLE, host links, plaintext sessions and saved recordings

126 human source labels plus38 extra SDK selections mapped. Extensive source/fixture/worker checks. Physical/firmware and encrypted-session gates remain.

</details>

## Quick start

<details>
<summary>Choose from 73 examples by model or task</summary>

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [O2Ring](#setup) | Device session · Core | Read, subscribe, collect samples |
| [Recording](#option-1) | Recording or file · Core | Read, subscribe, collect samples |
| [Ecg](#option-2) | Device session · Core | Read, subscribe, save messages |
| [Ecg Recording](#option-3) | Recording or file · Core | Read, subscribe, collect samples |
| [Ecg Log](#option-4) | Stored device records · Core | Read, subscribe, save messages |
| [Pc80](#option-5) | Device session · Core | Read, subscribe, save messages |
| [Pc80Recording](#option-6) | Recording or file · Core | Read, subscribe, save messages |
| [Checkme Le Log](#option-7) | Stored device records · Core | Read, subscribe, save messages |
| [Checkme Le Recording](#option-8) | Recording or file · Core | Read, subscribe, collect samples |
| [Checkme Pod](#option-9) | Device session · Core | Read, subscribe, save messages |
| [Checkme Pod Log](#option-10) | Stored device records · Core | Read, subscribe, save messages |
| [Checkme Monitor](#option-11) | Device session · Core | Read, subscribe, collect samples |
| [Checkme Pro Log](#option-12) | Stored device records · Core | Read, subscribe, save messages |
| [Checkme Pro Live](#option-13) | Device session · Core | Read, subscribe, collect samples |
| [Checkme Pro Recording](#option-14) | Recording or file · Core | Read, subscribe, save messages |
| [Checkme Pro Sleep](#option-15) | Recording or file · Core | Read, subscribe, save messages |
| [Bp2](#option-16) | Device session · Core | Read, subscribe, save messages |
| [Bp2Recording](#option-17) | Recording or file · Core | Read, subscribe, save messages |
| [Bp2w](#option-18) | Device session · Core | Read, subscribe, save messages |
| [Bp2w Recording](#option-19) | Recording or file · Core | Read, subscribe, save messages |
| [Lp Bp2w](#option-20) | Device session · Core | Read, subscribe, save messages |
| [Lp Bp2w Index](#option-21) | Stored device records · Core | Read, subscribe, save messages |
| [Lp Bp2w Recording](#option-22) | Recording or file · Core | Read, subscribe, collect samples |
| [Air Bp](#option-23) | Device session · Core | Read, subscribe, save messages |
| [Bp3](#option-24) | Device session · Core | Read, subscribe, save messages |
| [Bp3Index](#option-25) | Stored device records · Core | Read, subscribe, save messages |
| [Bp3Recording](#option-26) | Recording or file · Core | Read, subscribe, save messages |
| [Bpm188](#option-27) | Device session · Core | Read, subscribe, save messages |
| [Bpm188History](#option-28) | Recording or file · Core | Read, subscribe, save messages |
| [Pc60](#option-29) | Device session · Core | Read, subscribe, save messages |
| [Pc66](#option-30) | Device session · Core | Read, subscribe, save messages |
| [Pc68](#option-31) | Device session · Core | Read, subscribe, save messages |
| [Pc68Recording](#option-32) | Recording or file · Core | Read, subscribe, save messages |
| [Pf Pod](#option-33) | Device session · Core | Read, subscribe, save messages |
| [Pf10Aw1](#option-34) | Device session · Core | Read, subscribe, save messages |
| [Pf10Aw1Recording](#option-35) | Recording or file · Core | Read, subscribe, save messages |
| [Oxy Smart](#option-36) | Device session · Core | Read, subscribe, save messages |
| [Sp20](#option-37) | Device session · Core | Read, subscribe, save messages |
| [Oxy Model](#option-38) | Device session · Core | Read, subscribe, save messages |
| [S3](#option-39) | Device session · Core | Read, subscribe, save messages |
| [S2](#option-40) | Device session · Core | Read, subscribe, save messages |
| [Si](#option-41) | Device session · Core | Read, subscribe, save messages |
| [Fe60](#option-42) | Device session · Core | Read, subscribe, save messages |
| [Oxy2Model](#option-43) | Device session · Core | Read, subscribe, save messages |
| [Oxy2Automatic](#option-44) | Device session · Core | Read, subscribe, save messages |
| [Oxy2Encrypted Automatic](#option-45) | Device session · Core | Read, subscribe, save messages |
| [Oxy2Ppg Recording](#option-46) | Recording or file · Core | Read, subscribe, save messages |
| [Oxy A5](#option-47) | Device session · Core | Read, subscribe, save messages |
| [S3Recording](#option-48) | Recording or file · Core | Read, subscribe, save messages |
| [S2Recording](#option-49) | Recording or file · Core | Read, subscribe, save messages |
| [S2Sleep Recording](#option-50) | Recording or file · Core | Read, subscribe, save messages |
| [Si Recording](#option-51) | Recording or file · Core | Read, subscribe, save messages |
| [Ecg Model](#option-52) | Device session · Core | Read, subscribe, save messages |
| [Pulsebit Recording](#option-53) | Recording or file · Core | Read, subscribe, save messages |
| [Ecn](#option-54) | Device session · Core | Read, subscribe, save messages |
| [Ecn Stream](#option-55) | Device session · Core | Read, subscribe, save messages |
| [Aoj20a](#option-56) | Device session · Core | Read, subscribe, save messages |
| [Ap20](#option-57) | Device session · Core | Read, subscribe, save messages |
| [Bioland](#option-58) | Device session · Core | Read, subscribe, save messages |
| [Pc100](#option-59) | Device session · Core | Read, subscribe, save messages |
| [Pc300](#option-60) | Device session · Core | Read, subscribe, save messages |
| [Poctor](#option-61) | Device session · Core | Read, subscribe, save messages |
| [Ad5](#option-62) | Device session · Core | Read, subscribe, save messages |
| [Md1000](#option-63) | Device session · Core | Read, subscribe, save messages |
| [Fhr666](#option-64) | Device session · Core | Read, subscribe, save messages |
| [Vcomin](#option-65) | Device session · Core | Read, subscribe, save messages |
| [Vtm20f](#option-66) | Device session · Core | Read, subscribe, save messages |
| [Lem](#option-67) | Device session · Core | Read, subscribe, save messages |
| [Lpm311](#option-68) | Device session · Core | Read, subscribe, save messages |
| [Ventilator](#option-69) | Device session · Core | Read, subscribe, save messages |
| [Ventilator Statistics](#option-70) | Device session · Core | Read, subscribe, save messages |
| [Bs1](#option-71) | Device session · Core | Read, subscribe, save messages |
| [Bs1File](#option-72) | Recording or file · Core | Read, subscribe, save messages |

</details>

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read oxygen saturation once](#connect-and-read-once). Check the console for the result.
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

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Oxygen saturation · Device session · `viatomDevice`

#### Setup

For an O2Ring using the oxy2 protocol, turn on the ring and select it from the Bluetooth picker. Match the name prefix to the ring. For a different model, check the [model list](../../../docs/home-health/viatom/VIATOM.md) before connecting.

| Pass in | Where it comes from |
| --- | --- |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomDevice } from 'health-codec/local/viatom';
import { viatomGatt } from 'health-codec/local/viatom';

export async function runSensor({ targetUserId }) {
  const family = 'oxy2';
  const ring = await navigator.bluetooth.requestDevice({
    filters: [{ namePrefix: 'O2' }],
    optionalServices: [viatomGatt[family].service],
  });
  const input = {
    family,
    device: ring,
    expectedDeviceId: ring.id,
    source: {
      targetUserId,
      deviceId: ring.id,
      connectionId: crypto.randomUUID(),
      transport: 'web-bluetooth',
    },
  };
  const sensor = viatomDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `sampleIndices`, `invalid`. The connection closes after the read.

Add `<button id="connect">Connect</button>` to your page. Put this below the function in the same module. Use your own user ID in place of `demo`, click Connect and choose the device. Open the browser console to see the result.

~~~javascript
document.querySelector('#connect').addEventListener('click', async () => {
  await runSensor({ targetUserId: 'demo' });
});
~~~

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Oxygen saturation** · Each live packet has a host receipt time. Values from the same packet share it. Keep the invalid flags in the original reading for review.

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

[API reference and types for `viatomDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Recording · Recording or file · Core · viatomRecordingDevice</summary>

### Heart rate · Recording or file · `viatomRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `family`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomRecordingDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomRecordingDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `sampleIndices`, `invalid`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Your model may also support `heartRate`, `activity`, `oxygenSaturation`, `events`, `profile`. Enable the ones you need in the first argument to `viatomRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `bytes`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart rate** · Use the stored sample indices and nominal interval from the file header. Keep the gaps when excluding invalid samples.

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

[API reference and types for `viatomRecordingDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Ecg · Device session · Core · viatomEcgDevice</summary>

### Heart electrical signal (ECG) · Device session · `viatomEcgDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `family`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomEcgDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | See format below |

The ECG result can carry a monitor wave or an ECG wave. Check the packet variant before choosing samples or applying a scale. Keep the raw bytes.

Your model may also support `ecg`, `heartRate`, `activity`, `profile`. Enable the ones you need in the first argument to `viatomEcgDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getConfig`, `readFile`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomEcgDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Ecg Recording · Recording or file · Core · viatomEcgRecordingDevice</summary>

### Heart electrical signal (ECG) · Recording or file · `viatomEcgRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `family`, `profile`, `expectedVersion`, `expectedMagic`, `checksum`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgRecordingDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomEcgRecordingDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `sampleRateHz`, `invalid`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `sampleRateHz`, `invalid`, `unit`, `millivolts` |

Your model may also support `ecg`, `profile`. Enable the ones you need in the first argument to `viatomEcgRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart electrical signal (ECG)** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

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

[API reference and types for `viatomEcgRecordingDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Ecg Log · Stored device records · Core · viatomEcgLogDevice</summary>

### Heart rate · Stored device records · `viatomEcgLogDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `family`, `expectedVersion`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgLogDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomEcgLogDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `validity`, `unit`, `clockBasis`, `recordIndices` |

Your model may also support `heartRate`, `events`, `profile`, `activity`. Enable the ones you need in the first argument to `viatomEcgLogDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomEcgLogDevice`](#api-5)

</details>

<a name="option-5"></a>

<details>
<summary>Pc80 · Device session · Core · viatomPc80Device</summary>

### Heart electrical signal (ECG) · Device session · `viatomPc80Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc80Device } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomPc80Device({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `unit`, `rawWords`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `unit`, `rawWords`, `documentedNominalRateHz`, `calibration` |

Your model may also support `ecg`, `heartRate`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPc80Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPc80Device`](#api-6)

</details>

<a name="option-6"></a>

<details>
<summary>Pc80Recording · Recording or file · Core · viatomPc80RecordingDevice</summary>

### Heart electrical signal (ECG) · Recording or file · `viatomPc80RecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `profile`, `waveCodec`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc80RecordingDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomPc80RecordingDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `unit`, `clockBasis`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `unit`, `clockBasis`, `rawWords`, `millivolts` |

Your model may also support `ecg`, `profile`. Enable the ones you need in the first argument to `viatomPc80RecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `bytes`, `section`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPc80RecordingDevice`](#api-7)

</details>

<a name="option-7"></a>

<details>
<summary>Checkme Le Log · Stored device records · Core · viatomCheckmeLeLogDevice</summary>

### Events · Stored device records · `viatomCheckmeLeLogDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `kind`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeLeLogDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomCheckmeLeLogDevice({ events: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `data`, `done`, `standard`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `data`, `done`, `standard` |

Your model may also support `events`, `profile`. Enable the ones you need in the first argument to `viatomCheckmeLeLogDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomCheckmeLeLogDevice`](#api-8)

</details>

<a name="option-8"></a>

<details>
<summary>Checkme Le Recording · Recording or file · Core · viatomCheckmeLeRecordingDevice</summary>

### Heart electrical signal (ECG) · Recording or file · `viatomCheckmeLeRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeLeRecordingDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomCheckmeLeRecordingDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `sampleRateHz`, `unit`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `sampleRateHz`, `unit`, `clockBasis`, `millivolts` |

Your model may also support `ecg`, `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomCheckmeLeRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart electrical signal (ECG)** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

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

[API reference and types for `viatomCheckmeLeRecordingDevice`](#api-9)

</details>

<a name="option-9"></a>

<details>
<summary>Checkme Pod · Device session · Core · viatomCheckmePodDevice</summary>

### Heart rate · Device session · `viatomCheckmePodDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedInfo`, `expectedDeviceId`, `responseCounter`, `sizeReplyBytes`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmePodDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomCheckmePodDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `invalid`, `unit`, `clockBasis`, `probeState` |

Your model may also support `heartRate`, `oxygenSaturation`, `temperature`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomCheckmePodDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getInfo`, `metadata`, `read`, `readLog`, `close`, `stats`, `readFile`, `syncTime` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomCheckmePodDevice`](#api-10)

</details>

<a name="option-10"></a>

<details>
<summary>Checkme Pod Log · Stored device records · Core · viatomCheckmePodLogDevice</summary>

### Heart rate · Stored device records · `viatomCheckmePodLogDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmePodLogDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomCheckmePodLogDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `invalid`, `unit`, `clockBasis`, `recordIndices` |

Your model may also support `heartRate`, `temperature`, `oxygenSaturation`, `events`, `profile`. Enable the ones you need in the first argument to `viatomCheckmePodLogDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomCheckmePodLogDevice`](#api-11)

</details>

<a name="option-11"></a>

<details>
<summary>Checkme Monitor · Device session · Core · viatomCheckmeMonitorDevice</summary>

### Heart electrical signal (ECG) · Device session · `viatomCheckmeMonitorDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`, `startup`, `headerByte3`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeMonitorDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomCheckmeMonitorDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `sampleRateHz`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `sampleRateHz`, `unit`, `clockBasis`, `millivolts` |

Your model may also support `ecg`, `ppg`, `heartRate`, `oxygenSaturation`, `events`, `profile`. Enable the ones you need in the first argument to `viatomCheckmeMonitorDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `requestStream`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart electrical signal (ECG)** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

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

[API reference and types for `viatomCheckmeMonitorDevice`](#api-12)

</details>

<a name="option-12"></a>

<details>
<summary>Checkme Pro Log · Stored device records · Core · viatomCheckmeProLogDevice</summary>

### Sleep · Stored device records · `viatomCheckmeProLogDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `selection`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProLogDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomCheckmeProLogDevice({ sleep: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getSleep();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `validity`, `clockBasis`, `records`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `'sleep'` | `result.data.sleep` | `validity`, `clockBasis`, `records`, `metric`, `recordIndices` |

Your model may also support `sleep`, `heartRate`, `steps`, `activity`, `glucose`, `temperature`, `oxygenSaturation`, `bloodPressure`, `events`, `profile`. Enable the ones you need in the first argument to `viatomCheckmeProLogDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomCheckmeProLogDevice`](#api-13)

</details>

<a name="option-13"></a>

<details>
<summary>Checkme Pro Live · Device session · Core · viatomCheckmeProLiveDevice</summary>

### Heart electrical signal (ECG) · Device session · `viatomCheckmeProLiveDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`, `startup`, `headerByte3`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProLiveDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomCheckmeProLiveDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `sampleRateHz`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `sampleRateHz`, `unit`, `clockBasis`, `millivolts` |

Your model may also support `ecg`, `ppg`, `heartRate`, `oxygenSaturation`, `events`, `profile`. Enable the ones you need in the first argument to `viatomCheckmeProLiveDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart electrical signal (ECG)** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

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

[API reference and types for `viatomCheckmeProLiveDevice`](#api-14)

</details>

<a name="option-14"></a>

<details>
<summary>Checkme Pro Recording · Recording or file · Core · viatomCheckmeProRecordingDevice</summary>

### Choose a reading · Recording or file · `viatomCheckmeProRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `selected` | Choose the signals to read from the selected Checkme recording. |
| `input` | The data or connection your app gives the driver. Include `profile`, `checksum`, `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selected, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProRecordingDevice } from 'health-codec/local/viatom';

export async function runSensor({ selected, input, metric, request }) {
  const sensor = viatomCheckmeProRecordingDevice(selected, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ selected, input, metric, request })`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the recording type first. Use the file metadata to distinguish measurement samples from summaries and sleep records.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `viatomCheckmeProRecordingDevice`](#api-15)

</details>

<a name="option-15"></a>

<details>
<summary>Checkme Pro Sleep · Recording or file · Core · viatomCheckmeProSleepDevice</summary>

### Choose a reading · Recording or file · `viatomCheckmeProSleepDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `selected` | Choose the signals to read from the selected Checkme recording. |
| `input` | The data or connection your app gives the driver. Include `profile`, `checksum`, `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ selected, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProSleepDevice } from 'health-codec/local/viatom';

export async function runSensor({ selected, input, metric, request }) {
  const sensor = viatomCheckmeProSleepDevice(selected, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ selected, input, metric, request })`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the recording type first. Use the file metadata to distinguish measurement samples from summaries and sleep records.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |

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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `viatomCheckmeProSleepDevice`](#api-16)

</details>

<a name="option-16"></a>

<details>
<summary>Bp2 · Device session · Core · viatomBp2Device</summary>

### Heart electrical signal (ECG) · Device session · `viatomBp2Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedInfo`, `expectedDeviceId`, `responseCounter`, `responseStatus`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2Device } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomBp2Device({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `unit`, `sampleCount`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `unit`, `sampleCount`, `sdkZeroMarker`, `documentedSampleRateHz` |

Your model may also support `ecg`, `heartRate`, `bloodPressure`, `events`, `profile`. Enable the ones you need in the first argument to `viatomBp2Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getStatus`, `getInfo`, `getConfig`, `listFiles`, `readFile`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBp2Device`](#api-17)

</details>

<a name="option-17"></a>

<details>
<summary>Bp2Recording · Recording or file · Core · viatomBp2RecordingDevice</summary>

### Heart rate · Recording or file · `viatomBp2RecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `kind`, `expectedVersion`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2RecordingDevice } from 'health-codec/local/viatom';

export async function runSensor({ input }) {
  const sensor = viatomBp2RecordingDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `sampleRateHz`, `validity`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `sampleRateHz`, `validity`, `unit`, `clockBasis` |

Your model may also support `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomBp2RecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBp2RecordingDevice`](#api-18)

</details>

<a name="option-18"></a>

<details>
<summary>Bp2w · Device session · Core · viatomBp2wDevice</summary>

### Heart electrical signal (ECG) · Device session · `viatomBp2wDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedInfo`, `expectedDeviceId`, `responseCounter`, `responseStatus`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2wDevice } from 'health-codec/local/viatom/bp2w';

export async function runSensor({ input }) {
  const sensor = viatomBp2wDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `unit`, `sampleCount`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `unit`, `sampleCount`, `sdkZeroMarker`, `documentedSampleRateHz` |

Your model may also support `ecg`, `heartRate`, `bloodPressure`, `events`, `profile`. Enable the ones you need in the first argument to `viatomBp2wDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `readFile`, `close`, `stats`, `listFiles` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBp2wDevice`](#api-19)

</details>

<a name="option-19"></a>

<details>
<summary>Bp2w Recording · Recording or file · Core · viatomBp2wRecordingDevice</summary>

### Heart rate · Recording or file · `viatomBp2wRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `kind`, `expectedVersion`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp2wRecordingDevice } from 'health-codec/local/viatom/bp2w';

export async function runSensor({ input }) {
  const sensor = viatomBp2wRecordingDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `sampleRateHz`, `validity`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `sampleRateHz`, `validity`, `unit`, `clockBasis` |

Your model may also support `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomBp2wRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `close`, `bytes`, `readBlock`, `readHeartRateBlock` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBp2wRecordingDevice`](#api-20)

</details>

<a name="option-20"></a>

<details>
<summary>Lp Bp2w · Device session · Core · viatomLpBp2wDevice</summary>

### Heart electrical signal (ECG) · Device session · `viatomLpBp2wDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedInfo`, `expectedDeviceId`, `responseCounter`, `responseStatus`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomLpBp2wDevice } from 'health-codec/local/viatom/lpbp2w';

export async function runSensor({ input }) {
  const sensor = viatomLpBp2wDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `unit`, `sampleCount`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `unit`, `sampleCount`, `sdkZeroMarker`, `documentedSampleRateHz` |

Your model may also support `ecg`, `heartRate`, `bloodPressure`, `events`, `profile`. Enable the ones you need in the first argument to `viatomLpBp2wDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `readIndex`, `readFile`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomLpBp2wDevice`](#api-21)

</details>

<a name="option-21"></a>

<details>
<summary>Lp Bp2w Index · Stored device records · Core · viatomLpBp2wIndexDevice</summary>

### Heart rate · Stored device records · `viatomLpBp2wIndexDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `kind`, `profile`, `expectedVersion`, `expectedType`, `source`, `expectedUid`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomLpBp2wIndexDevice } from 'health-codec/local/viatom/lpbp2w';

export async function runSensor({ input }) {
  const sensor = viatomLpBp2wIndexDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `validity`, `unit`, `clockBasis`, `origin` |

Your model may also support `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomLpBp2wIndexDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `profile`, `readBlock`, `index`, `acquisition`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomLpBp2wIndexDevice`](#api-22)

</details>

<a name="option-22"></a>

<details>
<summary>Lp Bp2w Recording · Recording or file · Core · viatomLpBp2wRecordingDevice</summary>

### Heart electrical signal (ECG) · Recording or file · `viatomLpBp2wRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `expectedUid`, `profile`, `expectedVersion`, `expectedType`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomLpBp2wRecordingDevice,
} from 'health-codec/local/viatom/lpbp2w';

export async function runSensor({ input }) {
  const sensor = viatomLpBp2wRecordingDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `sampleRateHz`, `validity`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `sampleRateHz`, `validity`, `unit`, `clockBasis` |

Your model may also support `ecg`, `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomLpBp2wRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart electrical signal (ECG)** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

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

[API reference and types for `viatomLpBp2wRecordingDevice`](#api-23)

</details>

<a name="option-23"></a>

<details>
<summary>Air Bp · Device session · Core · viatomAirBpDevice</summary>

### Pressure · Device session · `viatomAirBpDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedInfo`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomAirBpDevice } from 'health-codec/local/viatom/airbp';

export async function runSensor({ input }) {
  const sensor = viatomAirBpDevice({ pressure: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getPressure();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `pressure`. Look for `unit`, `kind`, `pressureRaw`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Pressure | `device.getPressure()` | `'pressure'` | `result.data.pressure` | `unit`, `kind`, `pressureRaw`, `valueMmHg`, `sdkPressureMmHg` |

Your model may also support `pressure`, `bloodPressure`, `heartRate`, `events`, `profile`. Enable the ones you need in the first argument to `viatomAirBpDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBattery`, `getConfig`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomAirBpDevice`](#api-24)

</details>

<a name="option-24"></a>

<details>
<summary>Bp3 · Device session · Core · viatomBp3Device</summary>

### Pressure · Device session · `viatomBp3Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedInfo`, `expectedDeviceId`, `responseCounter`, `responseStatus`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp3Device } from 'health-codec/local/viatom/bp3';

export async function runSensor({ input }) {
  const sensor = viatomBp3Device({ pressure: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getPressure();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `pressure`. Look for `pressureRaw`, `sdkPressure`, `pressureUnit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Pressure | `device.getPressure()` | `'pressure'` | `result.data.pressure` | `pressureRaw`, `sdkPressure`, `pressureUnit`, `phase` |

Your model may also support `pressure`, `ecg`, `heartRate`, `bloodPressure`, `events`, `profile`. Enable the ones you need in the first argument to `viatomBp3Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `getBattery`, `readIndex`, `readFile`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBp3Device`](#api-25)

</details>

<a name="option-25"></a>

<details>
<summary>Bp3Index · Stored device records · Core · viatomBp3IndexDevice</summary>

### Heart rate · Stored device records · `viatomBp3IndexDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `kind`, `profile`, `expectedVersion`, `expectedType`, `source`, `expectedUid`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp3IndexDevice } from 'health-codec/local/viatom/bp3';

export async function runSensor({ input }) {
  const sensor = viatomBp3IndexDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `validity`, `unit`, `clockBasis`, `origin` |

Your model may also support `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomBp3IndexDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `profile`, `readBlock`, `index`, `acquisition`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBp3IndexDevice`](#api-26)

</details>

<a name="option-26"></a>

<details>
<summary>Bp3Recording · Recording or file · Core · viatomBp3RecordingDevice</summary>

### Profile or device status · Recording or file · `viatomBp3RecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `kind`, `context`, `profile`, `expectedVersion`, `expectedType`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBp3RecordingDevice } from 'health-codec/local/viatom/bp3';

export async function runSensor({ input }) {
  const sensor = viatomBp3RecordingDevice({ profile: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `sampleRateHz`, `clockBasis`, `samples`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `sampleRateHz`, `clockBasis`, `samples`, `header`, `kind` |

Your model may also support `profile`. Enable the ones you need in the first argument to `viatomBp3RecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBp3RecordingDevice`](#api-27)

</details>

<a name="option-27"></a>

<details>
<summary>Bpm188 · Device session · Core · viatomBpm188Device</summary>

### Pressure · Device session · `viatomBpm188Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`, `expectedVersion`, `deviceUserId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBpm188Device } from 'health-codec/local/viatom/bpm188';

export async function runSensor({ input }) {
  const sensor = viatomBpm188Device({ pressure: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getPressure();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `pressure`. Look for `unit`, `kind`, `pressureRaw`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Pressure | `device.getPressure()` | `'pressure'` | `result.data.pressure` | `unit`, `kind`, `pressureRaw` |

Your model may also support `pressure`, `bloodPressure`, `heartRate`, `events`, `profile`. Enable the ones you need in the first argument to `viatomBpm188Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getState`, `readHistory`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBpm188Device`](#api-28)

</details>

<a name="option-28"></a>

<details>
<summary>Bpm188History · Recording or file · Core · viatomBpm188HistoryDevice</summary>

### Blood pressure · Recording or file · `viatomBpm188HistoryDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`, `expectedVersion`, `deviceUserId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomBpm188HistoryDevice,
} from 'health-codec/local/viatom/bpm188';

export async function runSensor({ input }) {
  const sensor = viatomBpm188HistoryDevice({ bloodPressure: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getBloodPressure();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `bloodPressure`. Look for `records`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Blood pressure | `device.getBloodPressure()` | `'bloodPressure'` | `result.data.bloodPressure` | `records` |

Your model may also support `bloodPressure`, `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomBpm188HistoryDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `profile`, `readBlock`, `history`, `acquisition`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBpm188HistoryDevice`](#api-29)

</details>

<a name="option-29"></a>

<details>
<summary>Pc60 · Device session · Core · viatomPc60Device</summary>

### Oxygen saturation · Device session · `viatomPc60Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc60Device } from 'health-codec/local/viatom/pc60';

export async function runSensor({ input }) {
  const sensor = viatomPc60Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPc60Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPc60Device`](#api-30)

</details>

<a name="option-30"></a>

<details>
<summary>Pc66 · Device session · Core · viatomPc66Device</summary>

### Oxygen saturation · Device session · `viatomPc66Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `expectedSerialPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc66Device } from 'health-codec/local/viatom/pc66';

export async function runSensor({ input }) {
  const sensor = viatomPc66Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPc66Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPc66Device`](#api-31)

</details>

<a name="option-31"></a>

<details>
<summary>Pc68 · Device session · Core · viatomPc68Device</summary>

### Oxygen saturation · Device session · `viatomPc68Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `expectedSerialPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc68Device } from 'health-codec/local/viatom/pc68';

export async function runSensor({ input }) {
  const sensor = viatomPc68Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPc68Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getSerial`, `getConfig`, `getTime`, `setStreaming`, `heartbeat`, `listFiles`, `readFile`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPc68Device`](#api-32)

</details>

<a name="option-32"></a>

<details>
<summary>Pc68Recording · Recording or file · Core · viatomPc68RecordingDevice</summary>

### Oxygen saturation · Recording or file · `viatomPc68RecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. `ViatomPc68RecordingDeviceOptions`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc68RecordingDevice } from 'health-codec/local/viatom/pc68';

export async function runSensor({ input }) {
  const sensor = viatomPc68RecordingDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `startIndex` |

Your model may also support `oxygenSaturation`, `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomPc68RecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `profile`, `readBlock`, `bytes`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPc68RecordingDevice`](#api-33)

</details>

<a name="option-33"></a>

<details>
<summary>Pf Pod · Device session · Core · viatomPfPodDevice</summary>

### Oxygen saturation · Device session · `viatomPfPodDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `expectedSerialPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPfPodDevice } from 'health-codec/local/viatom/pf-pod';

export async function runSensor({ input }) {
  const sensor = viatomPfPodDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPfPodDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPfPodDevice`](#api-34)

</details>

<a name="option-34"></a>

<details>
<summary>Pf10Aw1 · Device session · Core · viatomPf10Aw1Device</summary>

### Oxygen saturation · Device session · `viatomPf10Aw1Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `responseCounter`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPf10Aw1Device } from 'health-codec/local/viatom/pf10aw1';

export async function runSensor({ input }) {
  const sensor = viatomPf10Aw1Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `sampleRateHz`, `validity`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `sampleRateHz`, `validity`, `unit`, `clockBasis` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPf10Aw1Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBattery`, `getConfig`, `listFiles`, `readFile`, `setStreaming`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPf10Aw1Device`](#api-35)

</details>

<a name="option-35"></a>

<details>
<summary>Pf10Aw1Recording · Recording or file · Core · viatomPf10Aw1RecordingDevice</summary>

### Oxygen saturation · Recording or file · `viatomPf10Aw1RecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `expectedVersion`, `expectedFileType`, `expectedDeviceModel`, `expectedMagic`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomPf10Aw1RecordingDevice,
} from 'health-codec/local/viatom/pf10aw1';

export async function runSensor({ input }) {
  const sensor = viatomPf10Aw1RecordingDevice(
    { oxygenSaturation: true },
    input,
  );
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `startIndex` |

Your model may also support `oxygenSaturation`, `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomPf10Aw1RecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `profile`, `readBlock`, `bytes`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPf10Aw1RecordingDevice`](#api-36)

</details>

<a name="option-36"></a>

<details>
<summary>Oxy Smart · Device session · Core · viatomOxySmartDevice</summary>

### Oxygen saturation · Device session · `viatomOxySmartDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `expectedSerialPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomOxySmartDevice } from 'health-codec/local/viatom/oxysmart';

export async function runSensor({ input }) {
  const sensor = viatomOxySmartDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomOxySmartDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomOxySmartDevice`](#api-37)

</details>

<a name="option-37"></a>

<details>
<summary>Sp20 · Device session · Core · viatomSp20Device</summary>

### Oxygen saturation · Device session · `viatomSp20Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `expectedSerialPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomSp20Device } from 'health-codec/local/viatom/sp20';

export async function runSensor({ input }) {
  const sensor = viatomSp20Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `temperature`, `events`, `profile`. Enable the ones you need in the first argument to `viatomSp20Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getSerial`, `getBattery`, `getConfig`, `setStreaming`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomSp20Device`](#api-38)

</details>

<a name="option-38"></a>

<details>
<summary>Oxy Model · Device session · Core · viatomOxyModelDevice</summary>

### Oxygen saturation · Device session · `viatomOxyModelDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedInfo`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomOxyModelDevice } from 'health-codec/local/viatom/oxy-models';

export async function runSensor({ input }) {
  const sensor = viatomOxyModelDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `sampleIndices`, `invalid`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomOxyModelDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomOxyModelDevice`](#api-39)

</details>

<a name="option-39"></a>

<details>
<summary>S3 · Device session · Core · viatomS3Device</summary>

### Oxygen saturation · Device session · `viatomS3Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `responseCounter`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomS3Device } from 'health-codec/local/viatom/oxy-s3';

export async function runSensor({ input }) {
  const sensor = viatomS3Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomS3Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomS3Device`](#api-40)

</details>

<a name="option-40"></a>

<details>
<summary>S2 · Device session · Core · viatomS2Device</summary>

### Oxygen saturation · Device session · `viatomS2Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `responseCounter`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomS2Device } from 'health-codec/local/viatom/oxy-s2';

export async function runSensor({ input }) {
  const sensor = viatomS2Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomS2Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomS2Device`](#api-41)

</details>

<a name="option-41"></a>

<details>
<summary>Si · Device session · Core · viatomSiDevice</summary>

### Oxygen saturation · Device session · `viatomSiDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `responseCounter`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomSiDevice } from 'health-codec/local/viatom/oxy-si';

export async function runSensor({ input }) {
  const sensor = viatomSiDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomSiDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomSiDevice`](#api-42)

</details>

<a name="option-42"></a>

<details>
<summary>Fe60 · Device session · Core · viatomFe60Device</summary>

### Oxygen saturation · Device session · `viatomFe60Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedInfo`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomFe60Device } from 'health-codec/local/viatom/oxy-fe60';

export async function runSensor({ input }) {
  const sensor = viatomFe60Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `sampleIndices`, `invalid`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomFe60Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomFe60Device`](#api-43)

</details>

<a name="option-43"></a>

<details>
<summary>Oxy2Model · Device session · Core · viatomOxy2ModelDevice</summary>

### Oxygen saturation · Device session · `viatomOxy2ModelDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomOxy2ModelDevice,
} from 'health-codec/local/viatom/oxy2-models';

export async function runSensor({ input }) {
  const sensor = viatomOxy2ModelDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `sampleIndices`, `invalid`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomOxy2ModelDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg`, `getConfig` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomOxy2ModelDevice`](#api-44)

</details>

<a name="option-44"></a>

<details>
<summary>Oxy2Automatic · Device session · Core · viatomOxy2AutomaticDevice</summary>

### Oxygen saturation · Device session · `viatomOxy2AutomaticDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `responseCounter`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomOxy2AutomaticDevice,
} from 'health-codec/local/viatom/oxy2-models';

export async function runSensor({ input }) {
  const sensor = viatomOxy2AutomaticDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomOxy2AutomaticDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomOxy2AutomaticDevice`](#api-45)

</details>

<a name="option-45"></a>

<details>
<summary>Oxy2Encrypted Automatic · Device session · Core · viatomOxy2EncryptedAutomaticDevice</summary>

### Oxygen saturation · Device session · `viatomOxy2EncryptedAutomaticDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `responseCounter`, `authentication`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomOxy2EncryptedAutomaticDevice,
} from 'health-codec/local/viatom/oxy2-models';

export async function runSensor({ input }) {
  const sensor = viatomOxy2EncryptedAutomaticDevice(
    { oxygenSaturation: true },
    input,
  );
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `validity`, `unit`, `clockBasis`, `parameters` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `accelerometer`, `sleep`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomOxy2EncryptedAutomaticDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `stats`, `close`, `read`, `getInfo`, `setStreaming` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomOxy2EncryptedAutomaticDevice`](#api-46)

</details>

<a name="option-46"></a>

<details>
<summary>Oxy2Ppg Recording · Recording or file · Core · viatomOxy2PpgRecordingDevice</summary>

### Optical pulse (PPG) · Recording or file · `viatomOxy2PpgRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `profile`, `expectedVersion`, `expectedType`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomOxy2PpgRecordingDevice,
} from 'health-codec/local/viatom/oxy2-models';

export async function runSensor({ input }) {
  const sensor = viatomOxy2PpgRecordingDevice({ ppg: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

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

**What you should see** · The console shows the reading under `ppg`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Optical pulse (PPG) | `device.getPpg()` | `'ppg'` | `result.data.ppg` | `values`, `validity`, `unit`, `clockBasis`, `sdkSignedValues` |

Your model may also support `ppg`, `profile`. Enable the ones you need in the first argument to `viatomOxy2PpgRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomOxy2PpgRecordingDevice`](#api-47)

</details>

<a name="option-47"></a>

<details>
<summary>Oxy A5 · Device session · Core · viatomOxyA5Device</summary>

### Oxygen saturation · Device session · `viatomOxyA5Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomOxyA5Device } from 'health-codec/local/viatom/oxy-models';

export async function runSensor({ input }) {
  const sensor = viatomOxyA5Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `sampleIndices`, `invalid`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomOxyA5Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getConfig`, `getParameters`, `close`, `read`, `stats`, `getBattery`, `listFiles`, `getInfo`, `readFile`, `getRawPpg` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomOxyA5Device`](#api-48)

</details>

<a name="option-48"></a>

<details>
<summary>S3Recording · Recording or file · Core · viatomS3RecordingDevice</summary>

### Sleep · Recording or file · `viatomS3RecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `expectedVersion`, `expectedType`, `layout`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomS3RecordingDevice } from 'health-codec/local/viatom/oxy-s3';

export async function runSensor({ input }) {
  const sensor = viatomS3RecordingDevice({ sleep: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getSleep();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `samples`, `summary`, `interpretation`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `'sleep'` | `result.data.sleep` | `samples`, `summary`, `interpretation` |

Your model may also support `sleep`, `oxygenSaturation`, `heartRate`, `activity`, `profile`. Enable the ones you need in the first argument to `viatomS3RecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomS3RecordingDevice`](#api-49)

</details>

<a name="option-49"></a>

<details>
<summary>S2Recording · Recording or file · Core · viatomS2RecordingDevice</summary>

### Oxygen saturation · Recording or file · `viatomS2RecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `expectedVersion`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomS2RecordingDevice } from 'health-codec/local/viatom/oxy-s2';

export async function runSensor({ input }) {
  const sensor = viatomS2RecordingDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `sampleIndices`, `invalid`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Your model may also support `oxygenSaturation`, `heartRate`, `activity`, `profile`. Enable the ones you need in the first argument to `viatomS2RecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `bytes`, `readBlock`, `acquisition`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomS2RecordingDevice`](#api-50)

</details>

<a name="option-50"></a>

<details>
<summary>S2Sleep Recording · Recording or file · Core · viatomS2SleepRecordingDevice</summary>

### Sleep · Recording or file · `viatomS2SleepRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `expectedVersion`, `expectedType`, `layout`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomS2SleepRecordingDevice,
} from 'health-codec/local/viatom/oxy-s2';

export async function runSensor({ input }) {
  const sensor = viatomS2SleepRecordingDevice({ sleep: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getSleep();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `samples`, `summary`, `interpretation`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `'sleep'` | `result.data.sleep` | `samples`, `summary`, `interpretation` |

Your model may also support `sleep`, `oxygenSaturation`, `heartRate`, `activity`, `profile`. Enable the ones you need in the first argument to `viatomS2SleepRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomS2SleepRecordingDevice`](#api-51)

</details>

<a name="option-51"></a>

<details>
<summary>Si Recording · Recording or file · Core · viatomSiRecordingDevice</summary>

### Oxygen saturation · Recording or file · `viatomSiRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `expectedVersion`, `source`, `model`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomSiRecordingDevice } from 'health-codec/local/viatom/oxy-si';

export async function runSensor({ input }) {
  const sensor = viatomSiRecordingDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `sampleIndices`, `invalid`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `sampleIndices`, `invalid`, `unit`, `clockBasis` |

Your model may also support `oxygenSaturation`, `heartRate`, `activity`, `profile`. Enable the ones you need in the first argument to `viatomSiRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `bytes`, `readBlock`, `acquisition`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomSiRecordingDevice`](#api-52)

</details>

<a name="option-52"></a>

<details>
<summary>Ecg Model · Device session · Core · viatomEcgModelDevice</summary>

### Heart electrical signal (ECG) · Device session · `viatomEcgModelDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedSerial`, `expectedDeviceId`, `expectedBranch`, `expectedFirmware`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcgModelDevice } from 'health-codec/local/viatom/ecg-models';

export async function runSensor({ input }) {
  const sensor = viatomEcgModelDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | See format below |

The ECG result can carry a monitor wave or an ECG wave. Check the packet variant before choosing samples or applying a scale. Keep the raw bytes.

Your model may also support `ecg`, `heartRate`, `activity`, `profile`. Enable the ones you need in the first argument to `viatomEcgModelDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getInfo`, `getConfig`, `readFile`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomEcgModelDevice`](#api-53)

</details>

<a name="option-53"></a>

<details>
<summary>Pulsebit Recording · Recording or file · Core · viatomPulsebitRecordingDevice</summary>

### Heart electrical signal (ECG) · Recording or file · `viatomPulsebitRecordingDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `model`, `checksum`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomPulsebitRecordingDevice,
} from 'health-codec/local/viatom/pulsebit';

export async function runSensor({ input }) {
  const sensor = viatomPulsebitRecordingDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `validity`, `unit`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `validity`, `unit`, `clockBasis`, `millivolts` |

Your model may also support `ecg`, `heartRate`, `profile`. Enable the ones you need in the first argument to `viatomPulsebitRecordingDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPulsebitRecordingDevice`](#api-54)

</details>

<a name="option-54"></a>

<details>
<summary>Ecn · Device session · Core · viatomEcnDevice</summary>

### Heart electrical signal (ECG) · Device session · `viatomEcnDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`, `responseCounter`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcnDevice } from 'health-codec/local/viatom/ecn';

export async function runSensor({ input }) {
  const sensor = viatomEcnDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `channels`, `sampleRateHz`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `channels`, `sampleRateHz`, `unit`, `pointsPerChannel` |

Your model may also support `ecg`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomEcnDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `getCollectData`, `getState`, `getDiagnosisResult`, `listFiles`, `readFile`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomEcnDevice`](#api-55)

</details>

<a name="option-55"></a>

<details>
<summary>Ecn Stream · Device session · Core · viatomEcnStreamDevice</summary>

### Heart electrical signal (ECG) · Device session · `viatomEcnStreamDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`, `responseCounter`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomEcnStreamDevice } from 'health-codec/local/viatom/ecn';

export async function runSensor({ input }) {
  const sensor = viatomEcnStreamDevice({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `channels`, `sampleRateHz`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `channels`, `sampleRateHz`, `unit`, `pointsPerChannel` |

Your model may also support `ecg`, `activity`, `events`, `profile`. Enable the ones you need in the first argument to `viatomEcnStreamDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `startRtData`, `stopRtData`, `startCollect`, `stopCollect`, `stats`, `close`, `listFiles`, `readFile`, `getState`, `getDiagnosisResult` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomEcnStreamDevice`](#api-56)

</details>

<a name="option-56"></a>

<details>
<summary>Aoj20a · Device session · Core · viatomAoj20aDevice</summary>

### Temperature · Device session · `viatomAoj20aDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomAoj20aDevice } from 'health-codec/local/viatom/aoj20a';

export async function runSensor({ input }) {
  const sensor = viatomAoj20aDevice({ temperature: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getTemperature();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `temperature`. Look for `kind`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Temperature | `device.getTemperature()` | `'temperature'` | `result.data.temperature` | `kind` |

Your model may also support `temperature`, `events`, `profile`. Enable the ones you need in the first argument to `viatomAoj20aDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `read`, `requestTemperature`, `readHistory`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomAoj20aDevice`](#api-57)

</details>

<a name="option-57"></a>

<details>
<summary>Ap20 · Device session · Core · viatomAp20Device</summary>

### Oxygen saturation · Device session · `viatomAp20Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `expectedSerialPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomAp20Device } from 'health-codec/local/viatom/ap20';

export async function runSensor({ input }) {
  const sensor = viatomAp20Device({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `respiration`, `events`, `profile`. Enable the ones you need in the first argument to `viatomAp20Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getSerial`, `getBattery`, `getConfig`, `setStreaming`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomAp20Device`](#api-58)

</details>

<a name="option-58"></a>

<details>
<summary>Bioland · Device session · Core · viatomBiolandDevice</summary>

### Glucose · Device session · `viatomBiolandDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBiolandDevice } from 'health-codec/local/viatom/bioland';

export async function runSensor({ input }) {
  const sensor = viatomBiolandDevice({ glucose: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getGlucose();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `glucose`. Look for `kind`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Glucose | `device.getGlucose()` | `'glucose'` | `result.data.glucose` | `kind` |

Your model may also support `glucose`, `events`, `profile`. Enable the ones you need in the first argument to `viatomBiolandDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getGlucose`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBiolandDevice`](#api-59)

</details>

<a name="option-59"></a>

<details>
<summary>Pc100 · Device session · Core · viatomPc100Device</summary>

### Blood pressure · Device session · `viatomPc100Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`, `expectedInfoPayload`, `expectedIdentityPayload`, `expectedNativeIdPayload`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc100Device } from 'health-codec/local/viatom/pc100';

export async function runSensor({ input }) {
  const sensor = viatomPc100Device({ bloodPressure: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getBloodPressure();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `bloodPressure`. Look for `kind`, `flagsRaw`, `extensions`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Blood pressure | `device.getBloodPressure()` | `'bloodPressure'` | `result.data.bloodPressure` | `kind`, `flagsRaw`, `extensions` |

Your model may also support `bloodPressure`, `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPc100Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBpUnit`, `startBloodPressure`, `stopBloodPressure`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPc100Device`](#api-60)

</details>

<a name="option-60"></a>

<details>
<summary>Pc300 · Device session · Core · viatomPc300Device</summary>

### Heart electrical signal (ECG) · Device session · `viatomPc300Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`, `expectedInfoPayload`, `expectedIdentityPayload`, `expectedNativeIdPayload`, `infoEdition`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPc300Device } from 'health-codec/local/viatom/pc300';

export async function runSensor({ input }) {
  const sensor = viatomPc300Device({ ecg: true }, input);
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

**What you should see** · The console shows the reading under `ecg`. Look for `values`, `unit`, `clockBasis`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `unit`, `clockBasis`, `kind`, `startIndex` |

Your model may also support `ecg`, `glucose`, `temperature`, `bloodPressure`, `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPc300Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `getInfo`, `getBpMode`, `setBpMode`, `getTempMode`, `setTempMode`, `getGlucometerType`, `getEcgStatus`, `startEcg`, `stopEcg`, `startBloodPressure`, `stopBloodPressure`, `setEcgDigit`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPc300Device`](#api-61)

</details>

<a name="option-61"></a>

<details>
<summary>Poctor · Device session · Core · viatomPoctorDevice</summary>

### Glucose · Device session · `viatomPoctorDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomPoctorDevice } from 'health-codec/local/viatom/poctor';

export async function runSensor({ input }) {
  const sensor = viatomPoctorDevice({ glucose: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getGlucose();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `glucose`. Look for `unit`, `kind`, `text`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Glucose | `device.getGlucose()` | `'glucose'` | `result.data.glucose` | `unit`, `kind`, `text`, `fields`, `layout` |

Your model may also support `glucose`, `events`, `profile`. Enable the ones you need in the first argument to `viatomPoctorDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomPoctorDevice`](#api-62)

</details>

<a name="option-62"></a>

<details>
<summary>Ad5 · Device session · Core · viatomAd5Device</summary>

### Heart rate · Device session · `viatomAd5Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomAd5Device } from 'health-codec/local/viatom/ad5';

export async function runSensor({ input }) {
  const sensor = viatomAd5Device({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `channels`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `channels`, `unit`, `clockBasis`, `parameters` |

Your model may also support `heartRate`, `events`, `profile`. Enable the ones you need in the first argument to `viatomAd5Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `startRealtime`, `stopRealtime`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomAd5Device`](#api-63)

</details>

<a name="option-63"></a>

<details>
<summary>Md1000 · Device session · Core · viatomMd1000Device</summary>

### Heart rate · Device session · `viatomMd1000Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomMd1000Device } from 'health-codec/local/viatom/md1000';

export async function runSensor({ input }) {
  const sensor = viatomMd1000Device({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `channels`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `channels`, `unit`, `clockBasis`, `parameters` |

Your model may also support `heartRate`, `events`, `profile`. Enable the ones you need in the first argument to `viatomMd1000Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `startRealtime`, `stopRealtime`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomMd1000Device`](#api-64)

</details>

<a name="option-64"></a>

<details>
<summary>Fhr666 · Device session · Core · viatomFhr666Device</summary>

### Heart rate · Device session · `viatomFhr666Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomFhr666Device } from 'health-codec/local/viatom/fhr666';

export async function runSensor({ input }) {
  const sensor = viatomFhr666Device({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `unit`, `clockBasis`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `unit`, `clockBasis`, `parameters`, `documentedNominalRateHz` |

Your model may also support `heartRate`, `audio`, `events`, `profile`. Enable the ones you need in the first argument to `viatomFhr666Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomFhr666Device`](#api-65)

</details>

<a name="option-65"></a>

<details>
<summary>Vcomin · Device session · Core · viatomVcominDevice</summary>

### Heart rate · Device session · `viatomVcominDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomVcominDevice } from 'health-codec/local/viatom/vcomin';

export async function runSensor({ input }) {
  const sensor = viatomVcominDevice({ heartRate: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `values`, `unit`, `clockBasis`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `values`, `unit`, `clockBasis`, `sourceField`, `parameters` |

Your model may also support `heartRate`, `events`, `profile`. Enable the ones you need in the first argument to `viatomVcominDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomVcominDevice`](#api-66)

</details>

<a name="option-66"></a>

<details>
<summary>Vtm20f · Device session · Core · viatomVtm20fDevice</summary>

### Oxygen saturation · Device session · `viatomVtm20fDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomVtm20fDevice } from 'health-codec/local/viatom/vtm20f';

export async function runSensor({ input }) {
  const sensor = viatomVtm20fDevice({ oxygenSaturation: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getOxygenSaturation();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `oxygenSaturation`. Look for `values`, `invalid`, `unit`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `values`, `invalid`, `unit`, `clockBasis`, `outsideDocumentedRange` |

Your model may also support `oxygenSaturation`, `heartRate`, `ppg`, `events`, `profile`. Enable the ones you need in the first argument to `viatomVtm20fDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `readBatch`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomVtm20fDevice`](#api-67)

</details>

<a name="option-67"></a>

<details>
<summary>Lem · Device session · Core · viatomLemDevice</summary>

### Events · Device session · `viatomLemDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomLemDevice } from 'health-codec/local/viatom/lem';

export async function runSensor({ input }) {
  const sensor = viatomLemDevice({ events: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `data`, `done`, `standard`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `data`, `done`, `standard` |

Your model may also support `events`, `profile`. Enable the ones you need in the first argument to `viatomLemDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getInfo`, `getBattery`, `read`, `readBatch`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomLemDevice`](#api-68)

</details>

<a name="option-68"></a>

<details>
<summary>Lpm311 · Device session · Core · viatomLpm311Device</summary>

### Lipids · Device session · `viatomLpm311Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomLpm311Device } from 'health-codec/local/viatom/lpm311';

export async function runSensor({ input }) {
  const sensor = viatomLpm311Device({ lipids: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getLipids();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `lipids`. Look for `unit`, `kind`, `dateText`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Lipids | `device.getLipids()` | `'lipids'` | `result.data.lipids` | `unit`, `kind`, `dateText`, `calendar`, `reservedRaw` |

Your model may also support `lipids`, `events`, `profile`. Enable the ones you need in the first argument to `viatomLpm311Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `requestData`, `read`, `readBatch`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomLpm311Device`](#api-69)

</details>

<a name="option-69"></a>

<details>
<summary>Ventilator · Device session · Core · viatomVentilatorDevice</summary>

### Respiration · Device session · `viatomVentilatorDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `model`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomVentilatorDevice,
} from 'health-codec/local/viatom/ventilator';

export async function runSensor({ input }) {
  const sensor = viatomVentilatorDevice({ respiration: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getRespiration();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `respiration`. Look for `values`, `kind`, `words`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Respiration | `device.getRespiration()` | `'respiration'` | `result.data.respiration` | `values`, `kind`, `words`, `sdkValues`, `pressureUnit` |

Your model may also support `respiration`, `heartRate`, `oxygenSaturation`, `events`, `profile`. Enable the ones you need in the first argument to `viatomVentilatorDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getFileList`, `readFile`, `readStatisticsFile`, `getInfo`, `getVersionInfo`, `getSystemSetting`, `getMeasureSetting`, `getVentilationSetting`, `getWarningSetting`, `getRtParam`, `getRtState`, `read`, `readBatch`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomVentilatorDevice`](#api-70)

</details>

<a name="option-70"></a>

<details>
<summary>Ventilator Statistics · Device session · Core · viatomVentilatorStatisticsDevice</summary>

### Respiration · Device session · `viatomVentilatorStatisticsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. `ViatomVentilatorStatisticsDeviceOptions`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  viatomVentilatorStatisticsDevice,
} from 'health-codec/local/viatom/ventilator';

export async function runSensor({ input }) {
  const sensor = viatomVentilatorStatisticsDevice({ respiration: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getRespiration();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `respiration`. Look for `kind`, `layout`, `fileVersionRaw`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Respiration | `device.getRespiration()` | `'respiration'` | `result.data.respiration` | `kind`, `layout`, `fileVersionRaw`, `fileTypeRaw`, `summary` |

Your model may also support `respiration`, `heartRate`, `oxygenSaturation`, `profile`. Enable the ones you need in the first argument to `viatomVentilatorStatisticsDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomVentilatorStatisticsDevice`](#api-71)

</details>

<a name="option-71"></a>

<details>
<summary>Bs1 · Device session · Core · viatomBs1Device</summary>

### Respiration · Device session · `viatomBs1Device`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBs1Device } from 'health-codec/local/viatom/bbsm-bs1';

export async function runSensor({ input }) {
  const sensor = viatomBs1Device({ respiration: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getRespiration();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `respiration`. Look for `validity`, `kind`, `durationSecondsRaw`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Respiration | `device.getRespiration()` | `'respiration'` | `result.data.respiration` | `validity`, `kind`, `durationSecondsRaw`, `sdkDuration`, `deviceStatusRaw` |

Your model may also support `respiration`, `temperature`, `events`, `profile`. Enable the ones you need in the first argument to `viatomBs1Device`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `getFileList`, `readFile`, `readFileContent`, `getInfo`, `getBattery`, `getConfig`, `getRtData`, `read`, `readBatch`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBs1Device`](#api-72)

</details>

<a name="option-72"></a>

<details>
<summary>Bs1File · Recording or file · Core · viatomBs1FileDevice</summary>

### Events · Recording or file · `viatomBs1FileDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/viatom/VIATOM.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. `ViatomBs1FileDeviceOptions`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viatomBs1FileDevice } from 'health-codec/local/viatom/bbsm-bs1';

export async function runSensor({ input }) {
  const sensor = viatomBs1FileDevice({ events: true }, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `data`, `done`, `standard`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `data`, `done`, `standard` |

Your model may also support `events`, `profile`. Enable the ones you need in the first argument to `viatomBs1FileDevice`.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `viatomBs1FileDevice`](#api-73)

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
        deviceId: device.id,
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

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### O2Ring · Device session · Core · viatomDevice

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `viatomDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('oxygenSaturation', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  targetUserId: string;
};
~~~

The typed function starts with `export async function runSensor({ targetUserId }: SensorInputs) {`.

Include the Web Bluetooth types for your browser and end the `input` object with `} as const;`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

<a name="api-2"></a>

<details>
<summary>Recording · Recording or file · Core · viatomRecordingDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `viatomRecordingDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('heartRate', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `bytes`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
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
<summary>Ecg · Device session · Core · viatomEcgDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `viatomEcgDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `getInfo`, `getConfig`, `readFile`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomEcgDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomEcgDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Ecg Recording · Recording or file · Core · viatomEcgRecordingDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `viatomEcgRecordingDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('ecg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomEcgRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomEcgRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-5"></a>

<details>
<summary>Ecg Log · Stored device records · Core · viatomEcgLogDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `viatomEcgLogDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomEcgLogDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomEcgLogDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-6"></a>

<details>
<summary>Pc80 · Device session · Core · viatomPc80Device</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-5)

| Call | What you get |
| --- | --- |
| `viatomPc80Device({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPc80Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPc80Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-7"></a>

<details>
<summary>Pc80Recording · Recording or file · Core · viatomPc80RecordingDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-6)

| Call | What you get |
| --- | --- |
| `viatomPc80RecordingDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `bytes`, `section`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPc80RecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPc80RecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-8"></a>

<details>
<summary>Checkme Le Log · Stored device records · Core · viatomCheckmeLeLogDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-7)

| Call | What you get |
| --- | --- |
| `viatomCheckmeLeLogDevice({ events: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomCheckmeLeLogDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmeLeLogDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-9"></a>

<details>
<summary>Checkme Le Recording · Recording or file · Core · viatomCheckmeLeRecordingDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-8)

| Call | What you get |
| --- | --- |
| `viatomCheckmeLeRecordingDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('ecg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomCheckmeLeRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmeLeRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-10"></a>

<details>
<summary>Checkme Pod · Device session · Core · viatomCheckmePodDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-9)

| Call | What you get |
| --- | --- |
| `viatomCheckmePodDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `getInfo`, `metadata`, `read`, `readLog`, `close`, `stats`, `readFile`, `syncTime` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomCheckmePodDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmePodDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-11"></a>

<details>
<summary>Checkme Pod Log · Stored device records · Core · viatomCheckmePodLogDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-10)

| Call | What you get |
| --- | --- |
| `viatomCheckmePodLogDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomCheckmePodLogDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmePodLogDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-12"></a>

<details>
<summary>Checkme Monitor · Device session · Core · viatomCheckmeMonitorDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-11)

| Call | What you get |
| --- | --- |
| `viatomCheckmeMonitorDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('ecg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `requestStream`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomCheckmeMonitorDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmeMonitorDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-13"></a>

<details>
<summary>Checkme Pro Log · Stored device records · Core · viatomCheckmeProLogDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-12)

| Call | What you get |
| --- | --- |
| `viatomCheckmeProLogDevice({ sleep: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep()` | `result.data.sleep` |
| `device.subscribe('sleep', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('sleep')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomCheckmeProLogDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmeProLogDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getSleep']>;
type Reply = Awaited<ReturnType<Device['getSleep']>>;
type SleepData = typeof result.data.sleep;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-14"></a>

<details>
<summary>Checkme Pro Live · Device session · Core · viatomCheckmeProLiveDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-13)

| Call | What you get |
| --- | --- |
| `viatomCheckmeProLiveDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('ecg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomCheckmeProLiveDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmeProLiveDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-15"></a>

<details>
<summary>Checkme Pro Recording · Recording or file · Core · viatomCheckmeProRecordingDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-14)

| Call | What you get |
| --- | --- |
| `viatomCheckmeProRecordingDevice(selected, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selected: Parameters<typeof viatomCheckmeProRecordingDevice>[0];
  input: Parameters<typeof viatomCheckmeProRecordingDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ selected, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmeProRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-16"></a>

<details>
<summary>Checkme Pro Sleep · Recording or file · Core · viatomCheckmeProSleepDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-15)

| Call | What you get |
| --- | --- |
| `viatomCheckmeProSleepDevice(selected, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  selected: Parameters<typeof viatomCheckmeProSleepDevice>[0];
  input: Parameters<typeof viatomCheckmeProSleepDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ selected, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof viatomCheckmeProSleepDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-17"></a>

<details>
<summary>Bp2 · Device session · Core · viatomBp2Device</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-16)

| Call | What you get |
| --- | --- |
| `viatomBp2Device({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `getStatus`, `getInfo`, `getConfig`, `listFiles`, `readFile`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBp2Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBp2Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-18"></a>

<details>
<summary>Bp2Recording · Recording or file · Core · viatomBp2RecordingDevice</summary>

`health-codec/local/viatom` · [Type declarations](../../../dist/local/viatom.d.ts) · [Setup example](#option-17)

| Call | What you get |
| --- | --- |
| `viatomBp2RecordingDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBp2RecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBp2RecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-19"></a>

<details>
<summary>Bp2w · Device session · Core · viatomBp2wDevice</summary>

`health-codec/local/viatom/bp2w` · [Type declarations](../../../dist/local/viatom/bp2w.d.ts) · [Setup example](#option-18)

| Call | What you get |
| --- | --- |
| `viatomBp2wDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `readFile`, `close`, `stats`, `listFiles` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBp2wDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBp2wDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-20"></a>

<details>
<summary>Bp2w Recording · Recording or file · Core · viatomBp2wRecordingDevice</summary>

`health-codec/local/viatom/bp2w` · [Type declarations](../../../dist/local/viatom/bp2w.d.ts) · [Setup example](#option-19)

| Call | What you get |
| --- | --- |
| `viatomBp2wRecordingDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `metadata`, `close`, `bytes`, `readBlock`, `readHeartRateBlock` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBp2wRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBp2wRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-21"></a>

<details>
<summary>Lp Bp2w · Device session · Core · viatomLpBp2wDevice</summary>

`health-codec/local/viatom/lpbp2w` · [Type declarations](../../../dist/local/viatom/lpbp2w.d.ts) · [Setup example](#option-20)

| Call | What you get |
| --- | --- |
| `viatomLpBp2wDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `readIndex`, `readFile`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomLpBp2wDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomLpBp2wDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-22"></a>

<details>
<summary>Lp Bp2w Index · Stored device records · Core · viatomLpBp2wIndexDevice</summary>

`health-codec/local/viatom/lpbp2w` · [Type declarations](../../../dist/local/viatom/lpbp2w.d.ts) · [Setup example](#option-21)

| Call | What you get |
| --- | --- |
| `viatomLpBp2wIndexDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `profile`, `readBlock`, `index`, `acquisition`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomLpBp2wIndexDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomLpBp2wIndexDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-23"></a>

<details>
<summary>Lp Bp2w Recording · Recording or file · Core · viatomLpBp2wRecordingDevice</summary>

`health-codec/local/viatom/lpbp2w` · [Type declarations](../../../dist/local/viatom/lpbp2w.d.ts) · [Setup example](#option-22)

| Call | What you get |
| --- | --- |
| `viatomLpBp2wRecordingDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('ecg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomLpBp2wRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomLpBp2wRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

<a name="api-24"></a>

<details>
<summary>Air Bp · Device session · Core · viatomAirBpDevice</summary>

`health-codec/local/viatom/airbp` · [Type declarations](../../../dist/local/viatom/airbp.d.ts) · [Setup example](#option-23)

| Call | What you get |
| --- | --- |
| `viatomAirBpDevice({ pressure: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getPressure()` | `result.data.pressure` |
| `device.subscribe('pressure', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('pressure')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getBattery`, `getConfig`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomAirBpDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomAirBpDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getPressure']>;
type Reply = Awaited<ReturnType<Device['getPressure']>>;
type PressureData = typeof result.data.pressure;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-25"></a>

<details>
<summary>Bp3 · Device session · Core · viatomBp3Device</summary>

`health-codec/local/viatom/bp3` · [Type declarations](../../../dist/local/viatom/bp3.d.ts) · [Setup example](#option-24)

| Call | What you get |
| --- | --- |
| `viatomBp3Device({ pressure: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getPressure()` | `result.data.pressure` |
| `device.subscribe('pressure', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('pressure')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `read`, `getStatus`, `getConfig`, `getBattery`, `readIndex`, `readFile`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBp3Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBp3Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getPressure']>;
type Reply = Awaited<ReturnType<Device['getPressure']>>;
type PressureData = typeof result.data.pressure;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-26"></a>

<details>
<summary>Bp3Index · Stored device records · Core · viatomBp3IndexDevice</summary>

`health-codec/local/viatom/bp3` · [Type declarations](../../../dist/local/viatom/bp3.d.ts) · [Setup example](#option-25)

| Call | What you get |
| --- | --- |
| `viatomBp3IndexDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `profile`, `readBlock`, `index`, `acquisition`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBp3IndexDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBp3IndexDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-27"></a>

<details>
<summary>Bp3Recording · Recording or file · Core · viatomBp3RecordingDevice</summary>

`health-codec/local/viatom/bp3` · [Type declarations](../../../dist/local/viatom/bp3.d.ts) · [Setup example](#option-26)

| Call | What you get |
| --- | --- |
| `viatomBp3RecordingDevice({ profile: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBp3RecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBp3RecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-28"></a>

<details>
<summary>Bpm188 · Device session · Core · viatomBpm188Device</summary>

`health-codec/local/viatom/bpm188` · [Type declarations](../../../dist/local/viatom/bpm188.d.ts) · [Setup example](#option-27)

| Call | What you get |
| --- | --- |
| `viatomBpm188Device({ pressure: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getPressure()` | `result.data.pressure` |
| `device.subscribe('pressure', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('pressure')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getState`, `readHistory`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBpm188Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBpm188Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getPressure']>;
type Reply = Awaited<ReturnType<Device['getPressure']>>;
type PressureData = typeof result.data.pressure;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-29"></a>

<details>
<summary>Bpm188History · Recording or file · Core · viatomBpm188HistoryDevice</summary>

`health-codec/local/viatom/bpm188` · [Type declarations](../../../dist/local/viatom/bpm188.d.ts) · [Setup example](#option-28)

| Call | What you get |
| --- | --- |
| `viatomBpm188HistoryDevice({ bloodPressure: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getBloodPressure()` | `result.data.bloodPressure` |
| `device.subscribe('bloodPressure', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('bloodPressure')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `profile`, `readBlock`, `history`, `acquisition`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBpm188HistoryDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBpm188HistoryDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getBloodPressure']>;
type Reply = Awaited<ReturnType<Device['getBloodPressure']>>;
type BloodPressureData = typeof result.data.bloodPressure;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-30"></a>

<details>
<summary>Pc60 · Device session · Core · viatomPc60Device</summary>

`health-codec/local/viatom/pc60` · [Type declarations](../../../dist/local/viatom/pc60.d.ts) · [Setup example](#option-29)

| Call | What you get |
| --- | --- |
| `viatomPc60Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPc60Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPc60Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-31"></a>

<details>
<summary>Pc66 · Device session · Core · viatomPc66Device</summary>

`health-codec/local/viatom/pc66` · [Type declarations](../../../dist/local/viatom/pc66.d.ts) · [Setup example](#option-30)

| Call | What you get |
| --- | --- |
| `viatomPc66Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPc66Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPc66Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-32"></a>

<details>
<summary>Pc68 · Device session · Core · viatomPc68Device</summary>

`health-codec/local/viatom/pc68` · [Type declarations](../../../dist/local/viatom/pc68.d.ts) · [Setup example](#option-31)

| Call | What you get |
| --- | --- |
| `viatomPc68Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getSerial`, `getConfig`, `getTime`, `setStreaming`, `heartbeat`, `listFiles`, `readFile`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPc68Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPc68Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-33"></a>

<details>
<summary>Pc68Recording · Recording or file · Core · viatomPc68RecordingDevice</summary>

`health-codec/local/viatom/pc68` · [Type declarations](../../../dist/local/viatom/pc68.d.ts) · [Setup example](#option-32)

| Call | What you get |
| --- | --- |
| `viatomPc68RecordingDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `profile`, `readBlock`, `bytes`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPc68RecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPc68RecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-34"></a>

<details>
<summary>Pf Pod · Device session · Core · viatomPfPodDevice</summary>

`health-codec/local/viatom/pf-pod` · [Type declarations](../../../dist/local/viatom/pf-pod.d.ts) · [Setup example](#option-33)

| Call | What you get |
| --- | --- |
| `viatomPfPodDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPfPodDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPfPodDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-35"></a>

<details>
<summary>Pf10Aw1 · Device session · Core · viatomPf10Aw1Device</summary>

`health-codec/local/viatom/pf10aw1` · [Type declarations](../../../dist/local/viatom/pf10aw1.d.ts) · [Setup example](#option-34)

| Call | What you get |
| --- | --- |
| `viatomPf10Aw1Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getBattery`, `getConfig`, `listFiles`, `readFile`, `setStreaming`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPf10Aw1Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPf10Aw1Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-36"></a>

<details>
<summary>Pf10Aw1Recording · Recording or file · Core · viatomPf10Aw1RecordingDevice</summary>

`health-codec/local/viatom/pf10aw1` · [Type declarations](../../../dist/local/viatom/pf10aw1.d.ts) · [Setup example](#option-35)

| Call | What you get |
| --- | --- |
| `viatomPf10Aw1RecordingDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `profile`, `readBlock`, `bytes`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPf10Aw1RecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPf10Aw1RecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-37"></a>

<details>
<summary>Oxy Smart · Device session · Core · viatomOxySmartDevice</summary>

`health-codec/local/viatom/oxysmart` · [Type declarations](../../../dist/local/viatom/oxysmart.d.ts) · [Setup example](#option-36)

| Call | What you get |
| --- | --- |
| `viatomOxySmartDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getBranch`, `getSerial`, `setStreaming`, `heartbeat`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomOxySmartDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomOxySmartDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-38"></a>

<details>
<summary>Sp20 · Device session · Core · viatomSp20Device</summary>

`health-codec/local/viatom/sp20` · [Type declarations](../../../dist/local/viatom/sp20.d.ts) · [Setup example](#option-37)

| Call | What you get |
| --- | --- |
| `viatomSp20Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getSerial`, `getBattery`, `getConfig`, `setStreaming`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomSp20Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomSp20Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-39"></a>

<details>
<summary>Oxy Model · Device session · Core · viatomOxyModelDevice</summary>

`health-codec/local/viatom/oxy-models` · [Type declarations](../../../dist/local/viatom/oxy-models.d.ts) · [Setup example](#option-38)

| Call | What you get |
| --- | --- |
| `viatomOxyModelDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomOxyModelDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomOxyModelDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-40"></a>

<details>
<summary>S3 · Device session · Core · viatomS3Device</summary>

`health-codec/local/viatom/oxy-s3` · [Type declarations](../../../dist/local/viatom/oxy-s3.d.ts) · [Setup example](#option-39)

| Call | What you get |
| --- | --- |
| `viatomS3Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomS3Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomS3Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-41"></a>

<details>
<summary>S2 · Device session · Core · viatomS2Device</summary>

`health-codec/local/viatom/oxy-s2` · [Type declarations](../../../dist/local/viatom/oxy-s2.d.ts) · [Setup example](#option-40)

| Call | What you get |
| --- | --- |
| `viatomS2Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomS2Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomS2Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-42"></a>

<details>
<summary>Si · Device session · Core · viatomSiDevice</summary>

`health-codec/local/viatom/oxy-si` · [Type declarations](../../../dist/local/viatom/oxy-si.d.ts) · [Setup example](#option-41)

| Call | What you get |
| --- | --- |
| `viatomSiDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomSiDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomSiDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-43"></a>

<details>
<summary>Fe60 · Device session · Core · viatomFe60Device</summary>

`health-codec/local/viatom/oxy-fe60` · [Type declarations](../../../dist/local/viatom/oxy-fe60.d.ts) · [Setup example](#option-42)

| Call | What you get |
| --- | --- |
| `viatomFe60Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomFe60Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomFe60Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-44"></a>

<details>
<summary>Oxy2Model · Device session · Core · viatomOxy2ModelDevice</summary>

`health-codec/local/viatom/oxy2-models` · [Type declarations](../../../dist/local/viatom/oxy2-models.d.ts) · [Setup example](#option-43)

| Call | What you get |
| --- | --- |
| `viatomOxy2ModelDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `getInfo`, `getBattery`, `listFiles`, `readFile`, `stats`, `close`, `getRawPpg`, `getConfig` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomOxy2ModelDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomOxy2ModelDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-45"></a>

<details>
<summary>Oxy2Automatic · Device session · Core · viatomOxy2AutomaticDevice</summary>

`health-codec/local/viatom/oxy2-models` · [Type declarations](../../../dist/local/viatom/oxy2-models.d.ts) · [Setup example](#option-44)

| Call | What you get |
| --- | --- |
| `viatomOxy2AutomaticDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `setStreaming`, `read`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomOxy2AutomaticDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomOxy2AutomaticDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-46"></a>

<details>
<summary>Oxy2Encrypted Automatic · Device session · Core · viatomOxy2EncryptedAutomaticDevice</summary>

`health-codec/local/viatom/oxy2-models` · [Type declarations](../../../dist/local/viatom/oxy2-models.d.ts) · [Setup example](#option-45)

| Call | What you get |
| --- | --- |
| `viatomOxy2EncryptedAutomaticDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `stats`, `close`, `read`, `getInfo`, `setStreaming` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomOxy2EncryptedAutomaticDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomOxy2EncryptedAutomaticDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-47"></a>

<details>
<summary>Oxy2Ppg Recording · Recording or file · Core · viatomOxy2PpgRecordingDevice</summary>

`health-codec/local/viatom/oxy2-models` · [Type declarations](../../../dist/local/viatom/oxy2-models.d.ts) · [Setup example](#option-46)

| Call | What you get |
| --- | --- |
| `viatomOxy2PpgRecordingDevice({ ppg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getPpg()` | `result.data.ppg` |
| `device.subscribe('ppg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ppg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomOxy2PpgRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomOxy2PpgRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getPpg']>;
type Reply = Awaited<ReturnType<Device['getPpg']>>;
type PpgData = typeof result.data.ppg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-48"></a>

<details>
<summary>Oxy A5 · Device session · Core · viatomOxyA5Device</summary>

`health-codec/local/viatom/oxy-models` · [Type declarations](../../../dist/local/viatom/oxy-models.d.ts) · [Setup example](#option-47)

| Call | What you get |
| --- | --- |
| `viatomOxyA5Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getConfig`, `getParameters`, `close`, `read`, `stats`, `getBattery`, `listFiles`, `getInfo`, `readFile`, `getRawPpg` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomOxyA5Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomOxyA5Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-49"></a>

<details>
<summary>S3Recording · Recording or file · Core · viatomS3RecordingDevice</summary>

`health-codec/local/viatom/oxy-s3` · [Type declarations](../../../dist/local/viatom/oxy-s3.d.ts) · [Setup example](#option-48)

| Call | What you get |
| --- | --- |
| `viatomS3RecordingDevice({ sleep: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep()` | `result.data.sleep` |
| `device.subscribe('sleep', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('sleep')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomS3RecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomS3RecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getSleep']>;
type Reply = Awaited<ReturnType<Device['getSleep']>>;
type SleepData = typeof result.data.sleep;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-50"></a>

<details>
<summary>S2Recording · Recording or file · Core · viatomS2RecordingDevice</summary>

`health-codec/local/viatom/oxy-s2` · [Type declarations](../../../dist/local/viatom/oxy-s2.d.ts) · [Setup example](#option-49)

| Call | What you get |
| --- | --- |
| `viatomS2RecordingDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `bytes`, `readBlock`, `acquisition`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomS2RecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomS2RecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-51"></a>

<details>
<summary>S2Sleep Recording · Recording or file · Core · viatomS2SleepRecordingDevice</summary>

`health-codec/local/viatom/oxy-s2` · [Type declarations](../../../dist/local/viatom/oxy-s2.d.ts) · [Setup example](#option-50)

| Call | What you get |
| --- | --- |
| `viatomS2SleepRecordingDevice({ sleep: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep()` | `result.data.sleep` |
| `device.subscribe('sleep', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('sleep')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `metadata`, `bytes`, `readBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomS2SleepRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomS2SleepRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getSleep']>;
type Reply = Awaited<ReturnType<Device['getSleep']>>;
type SleepData = typeof result.data.sleep;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-52"></a>

<details>
<summary>Si Recording · Recording or file · Core · viatomSiRecordingDevice</summary>

`health-codec/local/viatom/oxy-si` · [Type declarations](../../../dist/local/viatom/oxy-si.d.ts) · [Setup example](#option-51)

| Call | What you get |
| --- | --- |
| `viatomSiRecordingDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `bytes`, `readBlock`, `acquisition`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomSiRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomSiRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-53"></a>

<details>
<summary>Ecg Model · Device session · Core · viatomEcgModelDevice</summary>

`health-codec/local/viatom/ecg-models` · [Type declarations](../../../dist/local/viatom/ecg-models.d.ts) · [Setup example](#option-52)

| Call | What you get |
| --- | --- |
| `viatomEcgModelDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `getInfo`, `getConfig`, `readFile`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomEcgModelDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomEcgModelDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-54"></a>

<details>
<summary>Pulsebit Recording · Recording or file · Core · viatomPulsebitRecordingDevice</summary>

`health-codec/local/viatom/pulsebit` · [Type declarations](../../../dist/local/viatom/pulsebit.d.ts) · [Setup example](#option-53)

| Call | What you get |
| --- | --- |
| `viatomPulsebitRecordingDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `acquisition`, `read`, `metadata`, `bytes`, `readBlock`, `readHeartRateBlock`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPulsebitRecordingDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPulsebitRecordingDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-55"></a>

<details>
<summary>Ecn · Device session · Core · viatomEcnDevice</summary>

`health-codec/local/viatom/ecn` · [Type declarations](../../../dist/local/viatom/ecn.d.ts) · [Setup example](#option-54)

| Call | What you get |
| --- | --- |
| `viatomEcnDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `getCollectData`, `getState`, `getDiagnosisResult`, `listFiles`, `readFile`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomEcnDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomEcnDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-56"></a>

<details>
<summary>Ecn Stream · Device session · Core · viatomEcnStreamDevice</summary>

`health-codec/local/viatom/ecn` · [Type declarations](../../../dist/local/viatom/ecn.d.ts) · [Setup example](#option-55)

| Call | What you get |
| --- | --- |
| `viatomEcnStreamDevice({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `startRtData`, `stopRtData`, `startCollect`, `stopCollect`, `stats`, `close`, `listFiles`, `readFile`, `getState`, `getDiagnosisResult` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomEcnStreamDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomEcnStreamDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-57"></a>

<details>
<summary>Aoj20a · Device session · Core · viatomAoj20aDevice</summary>

`health-codec/local/viatom/aoj20a` · [Type declarations](../../../dist/local/viatom/aoj20a.d.ts) · [Setup example](#option-56)

| Call | What you get |
| --- | --- |
| `viatomAoj20aDevice({ temperature: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getTemperature()` | `result.data.temperature` |
| `device.subscribe('temperature', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('temperature')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `read`, `requestTemperature`, `readHistory`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomAoj20aDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomAoj20aDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getTemperature']>;
type Reply = Awaited<ReturnType<Device['getTemperature']>>;
type TemperatureData = typeof result.data.temperature;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-58"></a>

<details>
<summary>Ap20 · Device session · Core · viatomAp20Device</summary>

`health-codec/local/viatom/ap20` · [Type declarations](../../../dist/local/viatom/ap20.d.ts) · [Setup example](#option-57)

| Call | What you get |
| --- | --- |
| `viatomAp20Device({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getSerial`, `getBattery`, `getConfig`, `setStreaming`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomAp20Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomAp20Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-59"></a>

<details>
<summary>Bioland · Device session · Core · viatomBiolandDevice</summary>

`health-codec/local/viatom/bioland` · [Type declarations](../../../dist/local/viatom/bioland.d.ts) · [Setup example](#option-58)

| Call | What you get |
| --- | --- |
| `viatomBiolandDevice({ glucose: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getGlucose()` | `result.data.glucose` |
| `device.subscribe('glucose', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('glucose')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getGlucose`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBiolandDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBiolandDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getGlucose']>;
type Reply = Awaited<ReturnType<Device['getGlucose']>>;
type GlucoseData = typeof result.data.glucose;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-60"></a>

<details>
<summary>Pc100 · Device session · Core · viatomPc100Device</summary>

`health-codec/local/viatom/pc100` · [Type declarations](../../../dist/local/viatom/pc100.d.ts) · [Setup example](#option-59)

| Call | What you get |
| --- | --- |
| `viatomPc100Device({ bloodPressure: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getBloodPressure()` | `result.data.bloodPressure` |
| `device.subscribe('bloodPressure', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('bloodPressure')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getBpUnit`, `startBloodPressure`, `stopBloodPressure`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPc100Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPc100Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getBloodPressure']>;
type Reply = Awaited<ReturnType<Device['getBloodPressure']>>;
type BloodPressureData = typeof result.data.bloodPressure;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-61"></a>

<details>
<summary>Pc300 · Device session · Core · viatomPc300Device</summary>

`health-codec/local/viatom/pc300` · [Type declarations](../../../dist/local/viatom/pc300.d.ts) · [Setup example](#option-60)

| Call | What you get |
| --- | --- |
| `viatomPc300Device({ ecg: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `getInfo`, `getBpMode`, `setBpMode`, `getTempMode`, `setTempMode`, `getGlucometerType`, `getEcgStatus`, `startEcg`, `stopEcg`, `startBloodPressure`, `stopBloodPressure`, `setEcgDigit`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPc300Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPc300Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-62"></a>

<details>
<summary>Poctor · Device session · Core · viatomPoctorDevice</summary>

`health-codec/local/viatom/poctor` · [Type declarations](../../../dist/local/viatom/poctor.d.ts) · [Setup example](#option-61)

| Call | What you get |
| --- | --- |
| `viatomPoctorDevice({ glucose: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getGlucose()` | `result.data.glucose` |
| `device.subscribe('glucose', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('glucose')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomPoctorDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomPoctorDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getGlucose']>;
type Reply = Awaited<ReturnType<Device['getGlucose']>>;
type GlucoseData = typeof result.data.glucose;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-63"></a>

<details>
<summary>Ad5 · Device session · Core · viatomAd5Device</summary>

`health-codec/local/viatom/ad5` · [Type declarations](../../../dist/local/viatom/ad5.d.ts) · [Setup example](#option-62)

| Call | What you get |
| --- | --- |
| `viatomAd5Device({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `startRealtime`, `stopRealtime`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomAd5Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomAd5Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-64"></a>

<details>
<summary>Md1000 · Device session · Core · viatomMd1000Device</summary>

`health-codec/local/viatom/md1000` · [Type declarations](../../../dist/local/viatom/md1000.d.ts) · [Setup example](#option-63)

| Call | What you get |
| --- | --- |
| `viatomMd1000Device({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `startRealtime`, `stopRealtime`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomMd1000Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomMd1000Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-65"></a>

<details>
<summary>Fhr666 · Device session · Core · viatomFhr666Device</summary>

`health-codec/local/viatom/fhr666` · [Type declarations](../../../dist/local/viatom/fhr666.d.ts) · [Setup example](#option-64)

| Call | What you get |
| --- | --- |
| `viatomFhr666Device({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomFhr666Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomFhr666Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-66"></a>

<details>
<summary>Vcomin · Device session · Core · viatomVcominDevice</summary>

`health-codec/local/viatom/vcomin` · [Type declarations](../../../dist/local/viatom/vcomin.d.ts) · [Setup example](#option-65)

| Call | What you get |
| --- | --- |
| `viatomVcominDevice({ heartRate: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomVcominDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomVcominDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-67"></a>

<details>
<summary>Vtm20f · Device session · Core · viatomVtm20fDevice</summary>

`health-codec/local/viatom/vtm20f` · [Type declarations](../../../dist/local/viatom/vtm20f.d.ts) · [Setup example](#option-66)

| Call | What you get |
| --- | --- |
| `viatomVtm20fDevice({ oxygenSaturation: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `device.subscribe('oxygenSaturation', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('oxygenSaturation')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `readBatch`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomVtm20fDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomVtm20fDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getOxygenSaturation']>;
type Reply = Awaited<ReturnType<Device['getOxygenSaturation']>>;
type OxygenSaturationData = typeof result.data.oxygenSaturation;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-68"></a>

<details>
<summary>Lem · Device session · Core · viatomLemDevice</summary>

`health-codec/local/viatom/lem` · [Type declarations](../../../dist/local/viatom/lem.d.ts) · [Setup example](#option-67)

| Call | What you get |
| --- | --- |
| `viatomLemDevice({ events: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `getInfo`, `getBattery`, `read`, `readBatch`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomLemDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomLemDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-69"></a>

<details>
<summary>Lpm311 · Device session · Core · viatomLpm311Device</summary>

`health-codec/local/viatom/lpm311` · [Type declarations](../../../dist/local/viatom/lpm311.d.ts) · [Setup example](#option-68)

| Call | What you get |
| --- | --- |
| `viatomLpm311Device({ lipids: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getLipids()` | `result.data.lipids` |
| `device.subscribe('lipids', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('lipids')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `requestData`, `read`, `readBatch`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomLpm311Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomLpm311Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getLipids']>;
type Reply = Awaited<ReturnType<Device['getLipids']>>;
type LipidsData = typeof result.data.lipids;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-70"></a>

<details>
<summary>Ventilator · Device session · Core · viatomVentilatorDevice</summary>

`health-codec/local/viatom/ventilator` · [Type declarations](../../../dist/local/viatom/ventilator.d.ts) · [Setup example](#option-69)

| Call | What you get |
| --- | --- |
| `viatomVentilatorDevice({ respiration: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getRespiration()` | `result.data.respiration` |
| `device.subscribe('respiration', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('respiration')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `getFileList`, `readFile`, `readStatisticsFile`, `getInfo`, `getVersionInfo`, `getSystemSetting`, `getMeasureSetting`, `getVentilationSetting`, `getWarningSetting`, `getRtParam`, `getRtState`, `read`, `readBatch`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomVentilatorDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomVentilatorDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getRespiration']>;
type Reply = Awaited<ReturnType<Device['getRespiration']>>;
type RespirationData = typeof result.data.respiration;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-71"></a>

<details>
<summary>Ventilator Statistics · Device session · Core · viatomVentilatorStatisticsDevice</summary>

`health-codec/local/viatom/ventilator` · [Type declarations](../../../dist/local/viatom/ventilator.d.ts) · [Setup example](#option-70)

| Call | What you get |
| --- | --- |
| `viatomVentilatorStatisticsDevice({ respiration: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getRespiration()` | `result.data.respiration` |
| `device.subscribe('respiration', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('respiration')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomVentilatorStatisticsDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomVentilatorStatisticsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getRespiration']>;
type Reply = Awaited<ReturnType<Device['getRespiration']>>;
type RespirationData = typeof result.data.respiration;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-72"></a>

<details>
<summary>Bs1 · Device session · Core · viatomBs1Device</summary>

`health-codec/local/viatom/bbsm-bs1` · [Type declarations](../../../dist/local/viatom/bbsm-bs1.d.ts) · [Setup example](#option-71)

| Call | What you get |
| --- | --- |
| `viatomBs1Device({ respiration: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getRespiration()` | `result.data.respiration` |
| `device.subscribe('respiration', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('respiration')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `getFileList`, `readFile`, `readFileContent`, `getInfo`, `getBattery`, `getConfig`, `getRtData`, `read`, `readBatch`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBs1Device>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBs1Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getRespiration']>;
type Reply = Awaited<ReturnType<Device['getRespiration']>>;
type RespirationData = typeof result.data.respiration;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-73"></a>

<details>
<summary>Bs1File · Recording or file · Core · viatomBs1FileDevice</summary>

`health-codec/local/viatom/bbsm-bs1` · [Type declarations](../../../dist/local/viatom/bbsm-bs1.d.ts) · [Setup example](#option-72)

| Call | What you get |
| --- | --- |
| `viatomBs1FileDevice({ events: true }, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof viatomBs1FileDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof viatomBs1FileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>
