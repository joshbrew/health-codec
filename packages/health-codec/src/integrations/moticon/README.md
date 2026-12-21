# Moticon OpenGo exports, desktop UDP and opaque Endpoint framing

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/MOTICON.md) · [API reference and types](#api-reference-and-types)

**Read pressure and movement from OpenGo insoles.** Start with a supported export or enable the desktop data feed. The endpoint reader can also retain raw messages.

**External resources** · [Moticon OpenGo tools](https://github.com/moticon-rego/moticon-opengo/tree/086e04585f59caa4a12e1f7959a5a8a1a09c6f30)

<details>
<summary>Supported formats and testing limits</summary>

OpenGo exports, selected desktop UDP and opaque Endpoint TCP

Vendor-reader parity plus synthetic native/browser/HTTP proofs. Direct BLE, opaque payload semantics and actual models remain limited.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | Recording or file · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Network feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-2) | Network feed · Node | Read, subscribe, save messages |
| [Your selected channels](#option-3) | App-supplied data · Core | Read, subscribe, save messages |
| [Your selected channels](#option-4) | Host session · Node | Read, subscribe, save messages |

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

### Choose a reading · Recording or file · `moticonTextDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/MOTICON.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `input` | The data or connection your app gives the driver. Include `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { moticonTextDevice } from 'health-codec/local/moticon';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = moticonTextDevice(mapping, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, input, metric, request })`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select left and right insoles and match the export or network layout. Keep pressure cells, acceleration and force separate. Preserve opaque Endpoint payloads unchanged.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close` |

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

[API reference and types for `moticonTextDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Network feed · Core · moticonUdpDevice</summary>

### Choose a reading · Network feed · `moticonUdpDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/MOTICON.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `input` | The data or connection your app gives the driver. Include `source`, `layout`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { moticonUdpDevice } from 'health-codec/local/moticon';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = moticonUdpDevice(mapping, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select left and right insoles and match the export or network layout. Keep pressure cells, acceleration and force separate. Preserve opaque Endpoint payloads unchanged.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `write`, `stats`, `close` |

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

[API reference and types for `moticonUdpDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Your selected channels · Network feed · Node · moticonUdpDeviceNode</summary>

### Choose a reading · Network feed · `moticonUdpDeviceNode`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/motion/MOTICON.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `options` | Settings for this driver. Include `udp`, `source`, `layout`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { moticonUdpDeviceNode } from 'health-codec-node/moticon';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = moticonUdpDeviceNode(mapping, options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select left and right insoles and match the export or network layout. Keep pressure cells, acceleration and force separate. Preserve opaque Endpoint payloads unchanged.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats`, `udp` |
| `device.api.connection()` | `metadata`, `read`, `write`, `stats`, `close` |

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

[API reference and types for `moticonUdpDeviceNode`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Your selected channels · App-supplied data · Core · moticonEndpointDevice</summary>

### Choose a reading · App-supplied data · `moticonEndpointDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/MOTICON.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `MoticonEndpointMapping`. |
| `options` | Settings for this driver. `MoticonEndpointDeviceOptions`. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { moticonEndpointDevice } from 'health-codec/local/moticon-endpoint';

export async function runSensor({ mapping, options, setup, metric, request }) {
  const sensor = moticonEndpointDevice(mapping, options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select left and right insoles and match the export or network layout. Keep pressure cells, acceleration and force separate. Preserve opaque Endpoint payloads unchanged.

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

[API reference and types for `moticonEndpointDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Your selected channels · Host session · Node · moticonEndpointDeviceNode</summary>

### Choose a reading · Host session · `moticonEndpointDeviceNode`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/motion/MOTICON.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `MoticonEndpointMapping`. |
| `options` | Settings for this driver. Include `profile`, `source`, `tcp`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  moticonEndpointDeviceNode,
} from 'health-codec-node/moticon/endpoint';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = moticonEndpointDeviceNode(mapping, options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select left and right insoles and match the export or network layout. Keep pressure cells, acceleration and force separate. Preserve opaque Endpoint payloads unchanged.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `tcp`, `metadata`, `read`, `stats`, `close` |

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

[API reference and types for `moticonEndpointDeviceNode`](#api-5)

</details>

<!-- end overview -->

Owned implementation: typed native desktop-export columns, incremental file input, numeric UDP codec, common selected getters and lifecycle. Public core import: `health-codec/local/moticon`. Optional Node socket: `health-codec-node/moticon`, implemented in `packages/health-codec-node/src/integrations/moticon/`.

See [../../../MOTICON.md](../../../docs/motion/MOTICON.md) for exact input/output shapes, units/clocks, few-line usage, bounds, host file ownership, worker/server integration and remaining SDK/physical acceptance. [integration.json](integration.json) records protocol/runtime/source pointers. The new independent implementation does not reuse the vendor Python package. SDK protobuf/Bluetooth routes remain outside this implementation.

## Endpoint byte framing

[../../../MOTICON-ENDPOINT.md](../../../docs/motion/MOTICON-ENDPOINT.md) documents the independently implemented `endpoint/` route and `health-codec/local/moticon-endpoint`. It uses the shared byte-session owner and selected activity/profile handles;all protobuf bytes remain opaque. Optional incoming Node TCP is described below. This does not decode SDK sensors or implement direct BLE.

[Endpoint incoming TCP](../../../docs/motion/MOTICON-ENDPOINT-TCP.md) now adds the optional `health-codec-node/moticon/endpoint` route in the same owned Moticon folder,with shared `transports/network/tcp-listener.mjs`. Registration is inert;source/peer/binding stay host-owned. No sensor schema or direct BLE is inferred.

[Final selected baseline audit](../../../docs/motion/MOTICON-ENDPOINT-AUDIT.md) closes3/3 with92focused checks,synthetic backpressure/IPv6/abort/reopen and actual worker shutdown/port reuse. Overall direct-device coverage stays partial/gated;matching schemas,BLE and other model contracts are not supplied. Priority9/bedside monitors is next.

<!-- generated driver guide -->

## Moticon OpenGo: recorded exports and desktop UDP

`health-codec/local/moticon` provides independent, browser-safe file and live-feed adapters. `health-codec-node/moticon` adds a passive UDP socket. Neither imports a vendor SDK or downloads a backend. See [coverage](../../../evidence/coverage/moticon-coverage.json) and the [owned integration folder](README.md).

## Recorded files

```ts
import { createHealthApi } from 'health-codec/api';
import { moticonTextDevice } from 'health-codec/local/moticon';

const insoles = createHealthApi({
  insoles: moticonTextDevice(
    {
      pressure: true,
      force: true,
      accelerometer: true,
      gyroscope: true,
      activity: true,
      events: true,
      profile: true,
    },
    {
      source: {
        targetUserId: 'owner',
        connectionId: 'recording',
        deviceId: 'insoles',
        transport: 'moticon-text',
      },
      open: () => selectedFile,
    }, // granted File/Blob, Uint8Array, or BinaryFileSource
  ),
}).device('insoles');

await insoles.start({});
const profile = await insoles.getProfile(); // does not move the data cursor
for await (const result of insoles.stream('pressure')) {
  if (result.status === 'ok') {
    consume(result.data.pressure); // per-column Float64Array, masks, native units
    saveNative(result.raw.batch); // all columns, original rows, events and header
  }
}
await insoles.disconnect();
```

Select only offerings present in the file: requesting an absent pressure/force/motion family fails setup. Getter names infer from the selected mapping. `getActivity()` contains every numeric column, including center-of-pressure, computed channels and external sensor inputs. `getEvents()` projects event names/groups to canonical events while native event values stay in `raw.batch.events`. Event pairs use the documented adjacent `Group label[]` / `Group[]` layout. Duplicate metadata keys remain ordered entries.

All sensor getters share **one exclusive demand cursor**. A second getter advances to the next batch; it does not reread the previous batch. For simultaneous processing of several metrics, consume activity or the raw batch once and fan it out. Profile reads are independent snapshots. Finished file streams end at EOF; each batch carries `done`. Empty numeric cells become NaN with `present=0`; supplied NaN has `present=1`. `finite` distinguishes finite values from NaN/infinities. Raw rows retain the distinction. Text event labels stay strings; event values stay native numeric values, including missing values.

Native desktop labels identify these typed families:

| Native field | Common view | Retained unit |
| --- | --- | --- |
| `left/right pressure 1..16[N/cm²]` | pressure | N/cm² |
| `left/right total force[N]` | force | N |
| `left/right acceleration X/Y/Z[g]` | accelerometer | g |
| `left/right angular X/Y/Z[dps]` | gyroscope | dps |
| `left/right center of pressure X/Y[-0.5...+0.5]` | activity | native dimensionless range |
| Other numeric columns | activity | original bracketed unit, possibly empty |

No left/right averaging, summation, unit conversion, axis transform, COP reconstruction, gait analysis, gap filling, trimming, sorting or duplicate removal occurs. The file time column is recording-relative seconds, including gaps/repeated or decreasing timestamps as supplied. Start timestamp, start local time, serial strings, duration, size and notes remain original metadata strings. No timezone, UTC alignment, sampling rate or authenticated device/user identity is inferred. These desktop units differ from some raw SDK protobuf units.

The parser accepts UTF-8 tab-separated OpenGo exports with English `time` and the required `Start time`, `Duration`, `Sensor insoles` header fields. It preserves other comments; an initial UTF-8 BOM and line terminators are removed from the text views. A nonnumeric cell outside a recognized event-label column, ragged row, repeated in-body header, invalid UTF-8 or nonfinite time fails with a code/position; source content is excluded from errors. Unknown numeric labels are retained without physiological classification. Translated headers and other file families need their own verified profile.

`openMoticonText(input, options)` offers direct `metadata()`, bounded `read()`, `closed` and `close()` methods. A Uint8Array is copied once before parsing; Blob/File and custom random-access `BinaryFileSource` read bounded ranges. Defaults are 256 MiB maximum file size, 64 KiB line/header/read chunk, 512 columns and 128 rows per batch. Configurable hard maxima are 8 GiB, 1 MiB line/header/chunk, 4096 columns and 1024 rows/batch. Memory follows one chunk, header, lookahead row and bounded batch; no whole-file row index is built. Per-range timeout defaults to 15s, maximum 300s. Cancellation/deadline stops waiting and passes an aborted signal to the host. A custom source must honor cancellation; its external file handle remains host-owned and is **not** closed by this adapter. No timer runs while idle.

## Live desktop UDP

Moticon's public software manual documents whitespace-separated numeric UDP output during Live Capture. Packets contain a timestamp followed by the configured channel selection; **labels, units, channel identities and a schema version are absent**. Copy the exact ordered preview from the installed sender. Check timestamp meaning/units there; if unavailable, declare `native-unspecified`. The following is an illustrative host configuration, not a claim that all installations use this layout:

```ts
import { createHealthApi } from 'health-codec/api';
import { moticonUdpDeviceNode } from 'health-codec-node/moticon';

const device = createHealthApi({
  insoles: moticonUdpDeviceNode(
    { force: true, accelerometer: true, activity: true, profile: true },
    {
      source: {
        targetUserId: 'owner',
        connectionId: 'live',
        deviceId: 'selected-insoles',
        transport: 'moticon-udp',
      },
      layout: {
        profile: 'opengo-desktop-udp-text',
        clock: {
          unit: 'native-unspecified',
          clockId: 'selected-desktop-timestamp',
        },
        columns: [
          { label: 'timestamp', kind: 'time', unit: 'native-unspecified' },
          {
            label: 'left total_force',
            kind: 'force',
            unit: 'N',
            side: 'left',
          },
          {
            label: 'left acc_x',
            kind: 'accelerometer',
            unit: 'g',
            side: 'left',
          },
        ],
      },
      udp: {
        localAddress: '127.0.0.1',
        localPort: 8888,
        remote: { address: '127.0.0.1' },
      },
    },
  ),
}).device('insoles');
await device.start({});

try {
  const reading = await device.getForce();
  consume(reading);
} finally {
  await device.disconnect();
}
```

In OpenGo, turn UDP Output off, choose destination address/port and channel filter, inspect the full preview order and then enable Output with Live Capture. Downloading recordings/replaying Analyze measurements does not produce live UDP output according to the manual. Licensing/features depend on the installed vendor software.

All configured columns, including timestamp index0, are required. The host explicitly assigns meaning, units and optional side. This is host configuration, not wire authentication. Equal-width channel reordering, changed units or a forged sender cannot be detected from numeric packets: disable/reconfigure the receiver whenever sender settings change. The socket filters literal selected peer IP and optional port before decoding. UDP delivery can lose/reorder/duplicate packets; the received datagram index is receiver-local and proves no acquisition continuity. Source timestamp remains native, separate from host `receivedTimeMs`. No UTC conversion or sample-rate assertion is made.

Node uses only built-in datagram networking. A fixed ring defaults to 256 datagrams/1 MiB and fails closed on overflow rather than silently evicting samples. One checked packet is one native row; count/ASCII/number validation happens before projection. Explicit NaN/infinities in sensor values and signed zero are retained; overflowing decimal literals and nonfinite timestamps fail. Raw datagram bytes are copied. There is no active discovery, retransmission, keepalive, sender start/stop command or background polling.

Browsers can use `moticonUdpDevice(mapping, {source, layout, openDatagrams})` with a host-granted `DatagramPort`, or `decodeMoticonUdp(bytes, layout)` independently. Browsers do not acquire native UDP permissions through this API. The common feed shares the existing cross-integration port ownership registry. `.api.connection()` exposes native read/metadata/stats/close; Node `.api.udp()` exposes socket address and ring/peer counters. Disconnect closes the receiver, reporting `nativeAcquisitionStopped:false`; the vendor application remains host-controlled.

## Workers, servers and validation

Both routes fit the existing `createHealthApi` and acquisition-worker HTTP/socket server. Create the device map in the worker's host module and use fixed setup entries. Remote callers cannot replace the host's file, source identity, UDP binding or layout by passing setup data. Transfer batches with the existing canonical health wire format; do not invent JSON conversions that lose typed arrays, NaN or signed zero. Browser module workers can parse Blob/File or host feeds directly. No additional backend installation is required.

Focused checks cover UTF-8/chunk/CRLF boundaries, native masks/events, limits, malformed rows, range deadlines/abort, exclusive readers, schema snapshotting, peer selection and ring overflow. Real Edge module-worker and local acquisition-worker/HTTP proofs pass. Against vendor reader commit `086e04585f59caa4a12e1f7959a5a8a1a09c6f30` with `trim=False, fill_method='keep'`, every one of 26,447 numeric values and 16 events matched across 499 public sample rows/53 numeric columns. Windows Python needed UTF-8 mode to read the vendor's Unicode unit labels correctly. The vendor code/sample are research-only and are not redistributed.

Direct BLE, Endpoint SDK and their protobuf/calibration/control definitions require vendor-supplied SDK material. They are **not implemented** by this desktop route. Physical insole/current desktop acceptance, native pairing/recording controls, live timestamp-unit verification and sustained-rate/loss testing remain. No gait/clinical interpretation is provided.

Primary references: [public Python reader](https://github.com/moticon-rego/moticon-opengo/tree/086e04585f59caa4a12e1f7959a5a8a1a09c6f30), [software manual](https://moticon.com/wp-content/uploads/2025/06/OpenGo-Software-Documentation_A4_EN_03.06.pdf) (UDP output, pp25–27; footer says03.05 despite03.06 filename), [Programmer's Guide3.4](https://moticon.com/wp-content/uploads/2023/09/AN-002-OpenGo-Programmers-Guide-A4-EN-03.04.pdf), [software](https://moticon.com/opengo/software), [documentation index](https://moticon.com/opengo/docs).

The separate [Endpoint framing guide](../../../docs/motion/MOTICON-ENDPOINT.md) documents an independent bounded u16BE raw-envelope reader over an authorized byte source. It preserves all messages with typed activity/profile handles. Matching SDK protobuf sensor decoding, direct BLE and controls are still outside that reader.

The optional [incoming Endpoint TCP route](../../../docs/motion/MOTICON-ENDPOINT-TCP.md) is now implemented for opaque envelopes and typed activity/profile handles, including canonical worker/server/browser access. Sensor decoding still requires matching authorized protobuf definitions.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Recording or file · Core · moticonTextDevice

`health-codec/local/moticon` · [Type declarations](../../../dist/local/moticon.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `moticonTextDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof moticonTextDevice>[0];
  input: Parameters<typeof moticonTextDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof moticonTextDevice>;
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
<summary>Your selected channels · Network feed · Core · moticonUdpDevice</summary>

`health-codec/local/moticon` · [Type declarations](../../../dist/local/moticon.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `moticonUdpDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `write`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof moticonUdpDevice>[0];
  input: Parameters<typeof moticonUdpDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof moticonUdpDevice>;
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
<summary>Your selected channels · Network feed · Node · moticonUdpDeviceNode</summary>

`health-codec-node/moticon` · [Type declarations](../../../../health-codec-node/src/moticon.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `moticonUdpDeviceNode(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats`, `udp` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `write`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof moticonUdpDeviceNode>[0];
  options: Parameters<typeof moticonUdpDeviceNode>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof moticonUdpDeviceNode>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Your selected channels · App-supplied data · Core · moticonEndpointDevice</summary>

`health-codec/local/moticon-endpoint` · [Type declarations](../../../dist/local/moticon-endpoint.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `moticonEndpointDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof moticonEndpointDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof moticonEndpointDevice>[0];
  options: Parameters<typeof moticonEndpointDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof moticonEndpointDevice>;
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
<summary>Your selected channels · Host session · Node · moticonEndpointDeviceNode</summary>

`health-codec-node/moticon/endpoint` · [Type declarations](../../../../health-codec-node/src/moticon-endpoint.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `moticonEndpointDeviceNode(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `tcp`, `metadata`, `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof moticonEndpointDeviceNode>[0];
  options: Parameters<typeof moticonEndpointDeviceNode>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof moticonEndpointDeviceNode>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
