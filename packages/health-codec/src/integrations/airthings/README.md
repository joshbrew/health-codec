# Airthings environmental sensors

<!-- generated overview -->

[All drivers](../README.md) / [Environment and home automation](../README.md#environment-and-home-automation) · [Detailed guide](../../../docs/environment/AIRTHINGS.md) · [API reference and types](#api-reference-and-types)

**Check room conditions locally or follow account updates.** Choose a compatible Bluetooth sensor, a consumer or business account, or an existing message feed.

**External resources** · [Airthings BLE](https://github.com/Airthings/airthings-ble/tree/ab83bb2f7360d42343a22d3580ec04e3c75ae858)

<details>
<summary>Supported formats and testing limits</summary>

Wave/Atom BLE, Consumer/Business REST, MQTT/HTTPS push

Selected software review complete with broker, worker and HTTP proofs. Local-history, contract and physical/account limits remain.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | Bluetooth session · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Bluetooth session · Core | Read, subscribe, save messages |
| [Devices](#option-2) | Cloud request · Core | Request records |
| [Devices](#option-3) | Cloud request · Core | Request records |
| [Your selected channels](#option-4) | Cloud push · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Choose a reading · Bluetooth session · `airthingsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/AIRTHINGS.md).

| Pass in | Where it comes from |
| --- | --- |
| `model` | The exact model you are using. `AirthingsWaveModel`. |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`. |
| `setup` | The value passed to the connection function when the driver starts. `AirthingsSetup`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ model, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { airthingsDevice } from 'health-codec/local/airthings';

export async function runSensor({ model, input, setup, metric, request }) {
  const sensor = airthingsDevice(model, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ model, input, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the model and transport. A profile describes the device. Sensor values depend on that model. Publisher messages may contain metadata instead of a measurement.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `current`, `information`, `close` |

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

[API reference and types for `airthingsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Bluetooth session · Core · airthingsAtomDevice</summary>

### Choose a reading · Bluetooth session · `airthingsAtomDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/AIRTHINGS.md).

| Pass in | Where it comes from |
| --- | --- |
| `model` | The exact model you are using. `AirthingsAtomModel`. |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `service`. |
| `setup` | The value passed to the connection function when the driver starts. `AirthingsSetup`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ model, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { airthingsAtomDevice } from 'health-codec/local/airthings/atom';

export async function runSensor({ model, input, setup, metric, request }) {
  const sensor = airthingsAtomDevice(model, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ model, input, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the model and transport. A profile describes the device. Sensor values depend on that model. Publisher messages may contain metadata instead of a measurement.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `current`, `connectivity`, `information`, `close` |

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

[API reference and types for `airthingsAtomDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Devices · Cloud request · Core · airthingsConsumerDevice</summary>

### Devices · Cloud request · `airthingsConsumerDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/AIRTHINGS.md).

| Pass in | Where it comes from |
| --- | --- |
| `client` | The connected client for this device or account. |
| `serialNumber` | The serial number of the selected device. |
| `bindings` | Match your actual sensor IDs to the readings you want. Include `temperature`, `pressure`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ client, serialNumber, bindings })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  airthingsConsumerDevice,
} from 'health-codec/cloud/airthings-consumer';

export async function runSensor({ client, serialNumber, bindings }) {
  const sensor = airthingsConsumerDevice(client, serialNumber, bindings);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getDevices();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `devices`. Look for `devices`. The connection closes after the read.

To try profile or device status, change `device.getDevices()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Devices | `device.getDevices()` | `result.data.devices` | `devices` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `devices` |
| Temperature | `device.getTemperature()` | `result.data.temperature` | `serialNumber`, `sensorType`, `present`, `sensors` |
| Pressure | `device.getPressure()` | `result.data.pressure` | `serialNumber`, `sensorType`, `present`, `sensors` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `accounts`, `devices`, `sensors`, `remoteControlState` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getDevices();
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  devices: undefined,
  profile: undefined,
});

console.log(batch.results.devices);
console.log(batch.results.profile);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `airthingsConsumerDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Devices · Cloud request · Core · airthingsBusinessDevice</summary>

### Devices · Cloud request · `airthingsBusinessDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/AIRTHINGS.md).

| Pass in | Where it comes from |
| --- | --- |
| `client` | The connected client for this device or account. |
| `serialNumber` | The serial number of the selected device. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ client, serialNumber })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  airthingsBusinessDevice,
} from 'health-codec/cloud/airthings-business';

export async function runSensor({ client, serialNumber }) {
  const sensor = airthingsBusinessDevice(client, serialNumber);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getDevices();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `devices`. Look for `devices`, `limit`, `offset`. The connection closes after the read.

To try profile or device status, change `device.getDevices()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Devices | `device.getDevices()` | `result.data.devices` | `devices`, `limit`, `offset`, `total` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `deviceType`, `id`, `location`, `productName` |
| Temperature | `device.getTemperature()` | `result.data.temperature` | `present`, `value`, `unit` |
| Pressure | `device.getPressure()` | `result.data.pressure` | `present`, `value`, `unit` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `accounts`, `devices`, `device`, `battery`, `latestBattery`, `latestSamples`, `samples`, `hourlyRadon`, `mold`, `virusRisk`, `occupancy`, `ventilation`, `thresholdBreaches`, `segments`, `segment`, `segmentSamples`, `segmentMold`, `segmentVirusRisk`, `segmentOccupancy`, `segmentVentilation`, `segmentHourlyRadon`, `locations`, `location`, `locationLatestSamples`, `webhooks`, `organizations` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getDevices();
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  devices: undefined,
  profile: undefined,
});

console.log(batch.results.devices);
console.log(batch.results.profile);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `airthingsBusinessDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Your selected channels · Cloud push · Core · airthingsPublisherDevice</summary>

### Choose a reading · Cloud push · `airthingsPublisherDevice`

#### Setup

[Find the connection settings and examples](../../../docs/environment/AIRTHINGS.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `kind`, `client`, `accountId`, `locationId`, `serialNumber`, `targetUserId`, `connectionId`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  airthingsPublisherDevice,
} from 'health-codec/cloud/airthings-push';

export async function runSensor({ input, metric, request }) {
  const sensor = airthingsPublisherDevice(input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the model and transport. A profile describes the device. Sensor values depend on that model. Publisher messages may contain metadata instead of a measurement.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `stats`, `close` |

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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `airthingsPublisherDevice`](#api-5)

</details>

<!-- end overview -->

Owned [manifest](integration.json),[local sources](source.json),[cloud sources](cloud/source.json),[push sources](cloud/push-source.json),[final route/model matrix](final-source.json),[attribution](NOTICE),and [local guide](../../../docs/environment/AIRTHINGS.md).

Selected software review3/3 complete,overall partial/gated for explicit contract defects/unavailable routes;hardware/accounts remain priority1,last. Local Wave/Atom,Consumer REST,Business REST and current Publisher/webhook entries are separate imports. [Cloud guide](../../../docs/environment/AIRTHINGS-CLOUD.md) and [push guide](../../../docs/environment/AIRTHINGS-PUSH.md) explain setup,ownership,typed native tools and optional backends. No MQTT runtime,server,Python or radio backend is forced. The retired hosted broker is not reimplemented.

<!-- generated driver guide -->

## Airthings

Priority 10 / Airthings selected software review **3/3 complete**, overall partial/gated for explicit source-contract gaps. [Cloud REST/auth/history](../../../docs/environment/AIRTHINGS-CLOUD.md) and [current Publisher/webhooks](../../../docs/environment/AIRTHINGS-PUSH.md) now accompany the local Wave/Atom entries. [Final route/model matrix](final-source.json) records limits. Next:Home Assistant; physical/live accounts remain priority 1, last.

## Atom:Wave Enhance and Corentium Home2

```ts
import { createHealthApi } from 'health-codec/api';
import { airthingsAtomDevice } from 'health-codec/local/airthings/atom';

const room = createHealthApi({
  room: airthingsAtomDevice('wave-enhance-eu', {
    targetUserId,
    connectionId,
    service: observedAtomServiceUuid,
  }),
}).device('room');
await room.start({});
const temperature = await room.getTemperature();
const full = await room.api.connection().current();
const mode = await room.api.connection().connectivity(); // separate read,never a mode change
await room.disconnect();
```

Select `wave-enhance-eu` /3210, `wave-enhance-us` /3220, or `corentium-home2` /3250. The manufacturer enumerates services to find Atom command/notify characteristics; the reviewed sources establish no universal service placement. Supply the full service UUID from the actual firmware's GATT inventory. Chooser filtering uses that service; when it is not advertised, use an explicitly selected host `device` with service access already granted. The service is a fixed factory setting, not remotely retargetable. Native model/optional serial fences run before request writes. `connectAirthingsAtom` exposes the same native lifecycle without the common coordinator.

| Model | Full native fields | Common getters |
| --- | --- | --- |
| Wave Enhance EU/US | Temperature, humidity, CO2, VOC, pressure, illuminance, noise scalar, battery voltage, native time | `getProfile`, `getTemperature`, `getPressure` |
| Corentium Home2 | Temperature, humidity, 1-day/7-day/30-day/1-year radon averages, battery voltage, native time | `getProfile`, `getTemperature` |

`AirthingsAtomCurrent<M>` and `AirthingsAtomReading<M>` preserve the selected literal model. Enhance does not inherit radon; Corentium does not inherit pressure, CO2, VOC or noise. These are environmental measurements. The full API remains available at `.api.connection()`, including `information('firmware')`, read-only `connectivity()`, and `current()`.

Each quantity distinguishes `{present:false,value:undefined,unit}` from `{present:true,raw:null,value:null,valid:false,reason:'device-null',unit}`. Zero remains a numeric reading. Out-of-range temperature/humidity has `reason:'range'` alongside native raw. Scaling is `(TMP-27315)/100` °C, `HUM/100` %, `PRS/6400` hPa, and `BAT/1000` V. CO2 is ppm, VOC ppb, illuminance lux and radon Bq/m³. `NOI` remains unit `native`; no acoustic weighting, dBA or audio waveform is inferred. Battery voltage is not an estimated percentage. `TIM` remains opaque `nativeTime` with no inferred epoch/unit. `receivedTimeMs` is the host clock, including zero.

`current.raw.values` is a native `ReadonlyMap<AirthingsAtomValue,AirthingsAtomValue>` retaining unknown fields, arrays, byte strings and large integer `bigint`s. `current.raw.wire` retains the assembled message and original notification frames. The common HTTP/socket wire preserves Maps, typed bytes, bigints and undefined; plain JSON.stringify does not, so use the canonical wire or deliberately project selected fields in your own app. There is no parallel generic sensor schema to keep synchronized.

Atom sends only the reviewed `29999/0/31012` latest-values and `17/0/31100` connectivity requests. Correlation tokens are two random bytes, not authentication or a checksum. Connectivity retains its native code and `not-configured`, `smartlink`, `bluetooth` or `unknown` mode. A `current()` request does not also query connectivity. SmartLink does not establish BLE sensor access and this integration never changes connectivity mode.

The latest request is 21 bytes. Hosts must support that write-with-response through their negotiated MTU/long-write implementation; this is a physical acceptance requirement. No arbitrary20-byte split is invented. Notifications allow continuations before the first fragment, out-of-order delivery and identical duplicates. Conflicting duplicates, wrong token/path/version and malformed CBOR fail closed. Limits are 128 fragments, 8192 aggregate payload bytes, 256 notifications, 16 nested CBOR levels and 2048 decoded nodes. Only definite CBOR is accepted; tags, indefinite containers, duplicate keys, nonfinite floats, truncated/trailing bytes and unsupported map keys reject. Unknown fields remain preserved within these bounds. Fragment payloads are copied once and joined once; low-rate scalar decoding needs no dedicated worker or native dependency.

Default cadence, exclusive ownership, abort/deadline/late-completion fences and close receipts match Wave. Reference firmware baselines from the manufacturer are `T-SUB-2.6.1-master+0` for Enhance and `R-SUB-1.3.4-master+0` for Corentium. These appear as `profile.referenceMinimumFirmware`; actual firmware is available through `information('firmware')`. A reference minimum does not prove compatibility of every later build, and the library performs no automatic firmware update.

## Optional Wave diagnostics and passive metadata

```ts
const definition = airthingsDevice('wave-plus', {
  targetUserId,
  connectionId,
  diagnostics: true,
});
const device = createHealthApi({ room: definition }).device('room');
await device.start({});
const check = await device.api.connection().diagnostics();
const sub = await device.api.connection().subChipVersion(); // Plus/Radon only
await device.disconnect();
```

`diagnostics:true` enables discovery of the selected packed Wave command characteristic. No command is sent until explicitly called. Without that option, `diagnostics()`/`subChipVersion()` reject `unsupported` without closing a usable current-only session. Gen1 has neither method; Mini has diagnostics but no invented Plus/Radon SUB command. `6D` responses retain raw/status, battery millivolts/volts, and native MSP or BLE/SUB version fields. Historical date-coded MSP versions remain dates. `72` responses retain raw/status and distinguish `reported`, `unreported` and `device-error`; unsupported shape/version sentinels do not become fabricated versions. Each transaction subscribes, writes with response, assembles bounded notifications and unsubscribes before returning. There are no remote arbitrary commands.

`decodeAirthingsDiagnostics(model,bytes)`, `decodeAirthingsSubVersion(bytes)` and `decodeAirthingsAdvertisement({manufacturerId:820,data})` are pure helpers in the Wave entry. Advertisement data excludes the two company-ID bytes. Serial/model ranges are identification hints, not authentication. Wave Plus/Radon flags expose `smartlink`/`bluetooth` and coarse `full`/`low`/`limited`/`stopped`; unknown/unpopulated flags remain null. `shouldPoll:false` indicates SmartLink or stopped battery; true is only the absence of those blockers, not radio readiness. This helper supplies no scanner, service-only fallback, sensor data, automatic polling or connectivity mutation. Preserve serial privacy in your host logs.

## Local history and server boundary

The reviewed manufacturer Atom request enum contains latest/connectivity only. Wave current radon averages and Corentium period averages are aggregates, not downloadable historical samples. No local archive/history endpoint was established, so neither native connection invents `history()`. Apps can explicitly archive successive raw readings; cloud account/history routes are documented in [the separate cloud guide](../../../docs/environment/AIRTHINGS-CLOUD.md).

For HTTP/socket applications, register only the selected factory with the optional `health-codec-node` server. The server owns the device and participant/resource selection; call common getters remotely. If native diagnostics/connectivity are needed, allowlist those fixed read-only commands in the host definition. Do not expose an arbitrary `.api` method name or raw GATT write. The focused server fixture in `health-codec-node/tests/airthings-local-server-fixture.mjs` demonstrates this pattern. The device package itself imports no HTTP server, Node backend, Capacitor plugin, Python or cloud runtime.

## Minimal selected Wave setup

```ts
import { createHealthApi } from 'health-codec/api';
import { airthingsDevice } from 'health-codec/local/airthings';

const room = createHealthApi({
  room: airthingsDevice('wave-plus', {
    targetUserId: authorizedParticipantId,
    connectionId: crypto.randomUUID(),
    // expectedSerial:'2930123456', // example only;use your actual native serial if pinning
  }),
}).device('room');

// Confirm device is advertising,in BLE mode and available to this host.
await room.start({}); // browser chooser needs a user gesture
const reading = await room.getTemperature();
if (reading.status === 'ok') {
  consumeAmbientTemperature(reading.data.temperature);
  consumeCompleteNativeReading(reading.raw); // includes CO2,VOC,radon,humidity,etc
}
await room.disconnect();
```

Normal explicit setup opens the selected host workflow without a readiness confirmation flag. If your host already knows the device is unavailable or in another mode, set `bluetoothReady:false` to return guidance before chooser/radio activity. This hint is not automatic radio-mode detection. Devices connected to a phone or Airthings Hub may not be available over BLE; SmartLink is a separate route. No silent mode switch or disconnection of another host is attempted. A selected `device` or injected `bluetooth` adapter may be supplied in the factory/setup; factory-pinned selections cannot be retargeted. Credentials, unknown/accessor-backed options, invalid limits and unsupported model selections fail before IO.

Construction creates no radio/account/backend. Setup opens one owned GATT link and verifies native Device Information model code before any sensor read. Optional `expectedSerial` is a10-digit native string with the selected model prefix, and is checked before sensors too. Model/serial readback is a routing fence, not authenticated physical/patient identity. `targetUserId` labels your authorized host participant; it is not a query for another person's Airthings account. Original model/serial text is never put into error messages.

## Selected models and data

| Selector / code | Native current contract | Common getters |
| --- | --- | --- |
| `wave-plus` /2930 | 20-byte version 1:humidity, relative illuminance, 1-day/long-term radon, signed temperature, pressure, CO2, VOC | `getProfile`, `getTemperature`, `getPressure` |
| `wave-radon` /2950 | 20-byte version 1:humidity, relative illuminance, 1-day/long-term radon, signed temperature; remaining bytes stay raw | `getProfile`, `getTemperature` |
| `wave-mini` /2920 | 20-byte layout:relative illuminance, unsigned centikelvin temperature, pressure, humidity, VOC; no guessed version header | `getProfile`, `getTemperature`, `getPressure` |
| `wave-gen1` /2900 | Separate required temperature/humidity/radon characteristics, optional calendar/light-motion; explicit observed service bindings | `getProfile`, `getTemperature` |

`AirthingsCurrent<M>`/`AirthingsReading<M>` propagate the literal model through `createHealthApi`, common getters and `.api.connection().current()`. Wave Radon has no inherited pressure/CO2/VOC fields, Mini has no inherited radon, and unsupported common getters are absent from hints. These are **ambient environmental** temperature/atmospheric pressure, not body temperature or blood pressure. The complete native fields remain on the full API rather than being mislabeled as physiological metrics.

```ts
const native = room.api.connection();
const full = await native.current();
full.current.co2.value; // number|null,ppm for Wave Plus
full.current.radonShortTerm; // manufacturer1-day average,Bq/m3,not instantaneous radon
full.current.raw; // original20-byte Uint8Array for packed models
await native.information('firmware'); // explicit original text/bytes
```

`information` supports model, serial, firmware, hardware and manufacturer Device Information fields. Optional fields may be absent on an actual generation; an explicit native failure is not replaced with a guessed value. `getProfile()` reports selected contracts without reading sensors. No history/Atom/cloud handle is advertised by this Wave current slice.

## Raw values,missing data and clocks

Every quantity keeps original unsigned wire bits as `raw`, decoded `value` or null, unit, `valid`, and a missing/range/dependency `reason` where applicable. This validity concerns the selected format checks, not calibration or clinical accuracy. The complete original bytes always remain available.

| Measurement | Exact interpretation retained |
| --- | --- |
| Plus/Radon temperature | Signed i16 /100 degC; raw FFFF is missing. Missing/invalid humidity suppresses temperature per manufacturer firmware tests. Supported decoding range−40…100 degC |
| Mini temperature | Unsigned centikelvin; `(raw−27315)/100` avoids rounding drift and preserves signed Celsius, including raw words above signed 16 range |
| Gen1 temperature | Independent signed i16 /100; does not inherit the packed FFFF missing sentinel (FFFF decodes−0.01 degC under this contract) |
| Humidity | Plus/Radon u8 /2%; Mini/Gen1 u16 /100%; out-of-range values retain raw/null |
| Pressure | Plus u16 /50hPa with maximum 1310; Mini's separate FFFF missing rule preserves FFFE/50=1310.68 rather than applying Plus's clamp |
| Radon | Native Bq/m3 averages; values above16383 retain raw/null. Long-term window/reset semantics remain device-owned |
| CO2 / VOC | Native ppm/ppb with original zero and missing/range words; no conversion into scores or estimated signals |
| Illuminance | Relative percent derived from the native byte, not lux; Mini's combined FFFF missing check keeps its original high-byte behavior |
| Gen1 motion | Raw unsigned byte code; no published unit, axes, calibrated acceleration waveform or sample rate is invented |

Only the known version 1 Plus/Radon layout is decoded; unknown versions and wrong lengths fail the whole reading. Mini has a different layout and no invented version marker. No automatic retry/model/format fallback occurs. All-zero valid quantities stay zero. Missing sensor values are not filled from another device, account or previous sample.

Native `receivedTimeMs` is the injected host receipt clock (default `Date.now`), including zero. Packed vendor examples generate host time; this library does not insert a fabricated device acquisition timestamp into the sensor data. Gen1 calendar fields, when explicitly selected, remain year/month/day/hour/minute/second without a timezone/UTC assumption. Each Gen1 characteristic retains its own receipt/raw bytes; the group is sequential observations, not an atomic snapshot. Common result envelopes retain the existing coordinator's timing separately from the original native reading.

## Gen1 service bindings

The manufacturer's older reader selects characteristics globally; the current library enumerates discovered services. Neither supplies a universal fixed service placement for every Gen1 characteristic. This integration therefore requires observed service UUIDs, while keeping the characteristic IDs fixed:

```ts
const gen1 = airthingsDevice('wave-gen1', {
  targetUserId,
  connectionId,
  gen1Services: {
    temperature: observedTemperatureServiceUuid,
    humidity: observedHumidityServiceUuid,
    radonShortTerm: observedShortRadonServiceUuid,
    radonLongTerm: observedLongRadonServiceUuid,
    // calendar:observedClockServiceUuid,
    // lightMotion:observedLightMotionServiceUuid,
  },
});
```

Service bindings are host-owned observations, not hidden helpers or assumed defaults. Supply full UUIDs from the actual firmware's GATT inventory. They are snapshotted/frozen and cannot be changed by remote setup. Four scalar bindings are required; optional calendar/light-motion fields appear only when explicitly selected. All selected reads must succeed before a current reading returns; no partial group leaks after a failed field. `AirthingsGen1Current.raw` types the four required observations as present and optional observations separately.

`decodeAirthingsGen1(field,bytes)` exposes the same exact pure decoder. `decodeAirthingsCurrent(model,bytes)` covers packed Wave layouts. The native raw formats stay distinct; Gen1 scalar temperature semantics and optional device calendar do not silently inherit the packed format's dependency/sentinel behavior.

## Demand,callbacks and optional hosts

There is no sensor read, write, notification subscription, poll loop, reconnect or SDK download at construction/setup. Optional diagnostics:true discovers its command characteristic but sends no command. The model/optional serial checks are explicit setup identity reads. Each getter or stream demand performs one complete selected current read; no read ahead occurs during an awaited callback. Default `minReadIntervalMs:1000` limits repeated native demand, and 0 explicitly opts into unthrottled calls. Choose your own slower polling cadence for battery life and actual sensor updates; repeated reads are not new acquisitions. Gen1 temperature/humidity and later Wave generations' update timing differ, and radon updates are much slower than radio reads.

```ts
import { consumeHealthStream } from 'health-codec/api';

await consumeHealthStream(
  room.stream('temperature', { signal }),
  async (result) => {
    if (result.status === 'ok') await storeNativeReading(result.raw);
  },
);
await room.disconnect();
```

One native transaction lease excludes competing direct/common reads. Close/abort/deadline/malformed frames fence late completions and dispose the session. Native operation timeout defaults 10s (1–60000 ms); close waits up to 2s or the shorter operation timeout. A forced close receipt retains quarantine while native work remains unsettled. `.api.lastCloseResult` and startup errors' `closeResult` retain the original owned cleanup receipt. Normal stream return ends that reader; disconnect explicitly to release the link. The library does not retain an idle measurement queue or background polling timer.

Secure browser Web Bluetooth is the default host and needs platform support/user gesture. Node supplies no built-in BLE radio. For mobile, select the independent adapter:

```ts
import { createCapacitorBluetooth } from 'health-codec/local/capacitor';

const bluetooth = createCapacitorBluetooth(BleClient); // explicitly installed native client
await bluetooth.initialize();
// Pass bluetooth into the factory/setup. Disconnect all devices before:
await bluetooth.close();
```

The Wave entry imports no Capacitor plugin, Python/Bleak, Atom/CBOR library, cloud client or other vendor profile. Low-rate scalar decoding needs no per-device worker; the isolated entry works in a module worker with a host-supplied boundary. The existing optional server separately provides authenticated HTTP/socket ownership and request/response handles; common raw bytes, negative/zero values and calendar fields survive its canonical wire. Arbitrary native/GATT write commands are not exposed; hosts may explicitly allowlist fixed read-only diagnostics or connectivity requests. Server/radio/backend selection remains explicit.

## Sources and next increments

The [manufacturer-maintained MIT BLE project](https://github.com/Airthings/airthings-ble/tree/ab83bb2f7360d42343a22d3580ec04e3c75ae858) is the primary reference, including its own signed-temperature/missing-dependency vectors. [Source matrix](source.json), [license notice](NOTICE) and [current increment audit](../../../evidence/audits/airthings-audit.json) record what was implemented. The vectors and transport fixtures prove software behavior; no physical firmware/platform/accuracy acceptance is claimed.

Wave Enhance and Corentium now have the separate Atom route documented above. View/Hub/Renew BLE onboarding does not imply sensor access. Consumer/Business REST authentication, polling and Business history now have separate entries. Current Publisher/webhook support and the selected final source review are complete; explicit contract gaps remain. No physical firmware/platform/accuracy acceptance is claimed.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Bluetooth session · Core · airthingsDevice

`health-codec/local/airthings` · [Type declarations](../../../dist/local/airthings.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `airthingsDevice(model, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `AirthingsSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `current`, `information`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof airthingsDevice>[0];
type Definition = ReturnType<typeof airthingsDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  model: Parameters<typeof airthingsDevice>[0];
  input: Parameters<typeof airthingsDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ model, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof airthingsDevice>;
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
<summary>Your selected channels · Bluetooth session · Core · airthingsAtomDevice</summary>

`health-codec/local/airthings/atom` · [Type declarations](../../../dist/local/airthings/atom.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `airthingsAtomDevice(model, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `AirthingsSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `current`, `connectivity`, `information`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof airthingsAtomDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  model: Parameters<typeof airthingsAtomDevice>[0];
  input: Parameters<typeof airthingsAtomDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ model, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof airthingsAtomDevice>;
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
<summary>Devices · Cloud request · Core · airthingsConsumerDevice</summary>

`health-codec/cloud/airthings-consumer` · [Type declarations](../../../dist/cloud/airthings-consumer.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `airthingsConsumerDevice(client, serialNumber, bindings)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getPressure()` | `result.data.pressure` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `accounts`, `devices`, `sensors`, `remoteControlState` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  client: Parameters<typeof airthingsConsumerDevice>[0];
  serialNumber: Parameters<typeof airthingsConsumerDevice>[1];
  bindings: Parameters<typeof airthingsConsumerDevice>[2];
};
~~~

The typed function starts with `export async function runSensor({ client, serialNumber, bindings }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof airthingsConsumerDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getDevices']>;
type Reply = Awaited<ReturnType<Device['getDevices']>>;
type DevicesData = typeof result.data.devices;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'devices'
  | 'profile'
  | 'temperature'
  | 'pressure'
>['data'];

type Native = Device['api'];
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Devices · Cloud request · Core · airthingsBusinessDevice</summary>

`health-codec/cloud/airthings-business` · [Type declarations](../../../dist/cloud/airthings-business.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `airthingsBusinessDevice(client, serialNumber)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getPressure()` | `result.data.pressure` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `accounts`, `devices`, `device`, `battery`, `latestBattery`, `latestSamples`, `samples`, `hourlyRadon`, `mold`, `virusRisk`, `occupancy`, `ventilation`, `thresholdBreaches`, `segments`, `segment`, `segmentSamples`, `segmentMold`, `segmentVirusRisk`, `segmentOccupancy`, `segmentVentilation`, `segmentHourlyRadon`, `locations`, `location`, `locationLatestSamples`, `webhooks`, `organizations` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  client: Parameters<typeof airthingsBusinessDevice>[0];
  serialNumber: Parameters<typeof airthingsBusinessDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ client, serialNumber }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof airthingsBusinessDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getDevices']>;
type Reply = Awaited<ReturnType<Device['getDevices']>>;
type DevicesData = typeof result.data.devices;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'devices'
  | 'profile'
  | 'temperature'
  | 'pressure'
>['data'];

type Native = Device['api'];
~~~

</details>

<a name="api-5"></a>

<details>
<summary>Your selected channels · Cloud push · Core · airthingsPublisherDevice</summary>

`health-codec/cloud/airthings-push` · [Type declarations](../../../dist/cloud/airthings-push.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `airthingsPublisherDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof airthingsPublisherDevice>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof airthingsPublisherDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Environment and home automation](../README.md#environment-and-home-automation) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
