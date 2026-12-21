# Clarius Research playback and Cast13.1 receive/native SDK host

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/CLARIUS-NATIVE.md) · [API reference and types](#api-reference-and-types)

**Review saved ultrasound data or receive frames from a running scan.** Choose a research recording or connect through an authorized Clarius Cast host.

**External resources** · [Cast SDK release](https://github.com/clariusdev/cast/releases/tag/v13.1.0)

<details>
<summary>Supported formats and testing limits</summary>

Research recordings, supplied Cast callbacks, optional Cast13.1 native receive

Compiled peer and actual Windows SDK init/destroy checked. Physical probe, endpoint and current firmware acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Imaging](#setup) | Recording or file · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Recording or file · Core | Read, subscribe, save messages |
| [Events](#option-2) | App-supplied data · Core | Read, subscribe, save messages |
| [Events](#option-3) | App-supplied data · Core | Read, subscribe, save messages |
| [Events](#option-4) | Host session · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read imaging once](#connect-and-read-once). Check the console for the result.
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

### Imaging · Recording or file · `clariusRawDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/imaging/CLARIUS-NATIVE.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. `ClariusRawDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusRawDevice } from 'health-codec/files/clarius';

export async function runSensor({ input, setup }) {
  const sensor = clariusRawDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getImaging();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `imaging`. Look for `samples`, `header`, `kind`. The connection closes after the read.

To try profile or device status, change `device.getImaging()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `samples`, `header`, `kind`, `index`, `fileOffset` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `id`, `numFrames`, `numScanLines`, `numSamplesPerLine`, `sampleSizeInBytes` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `readFrame`, `seek`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('imaging', (data) => {
  console.log(data?.samples, data?.header);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 1) {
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
const live = device.subscribe('imaging', {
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

[API reference and types for `clariusRawDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Recording or file · Core · clariusSidecarDevice</summary>

### Choose a reading · Recording or file · `clariusSidecarDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/imaging/CLARIUS-NATIVE.md).

| Pass in | Where it comes from |
| --- | --- |
| `kind` | Choose the format or device type the driver should use. |
| `input` | The data or connection your app gives the driver. `ClariusSidecarDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ kind, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusSidecarDevice } from 'health-codec/files/clarius';

export async function runSensor({ kind, input, setup, metric, request }) {
  const sensor = clariusSidecarDevice(kind, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ kind, input, setup, metric, request })`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose a sidecar type. Inertial vectors and metadata records have different fields. Match the recording clock before aligning them with images.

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

[API reference and types for `clariusSidecarDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Events · App-supplied data · Core · clariusCastDevice</summary>

### Events · App-supplied data · `clariusCastDevice`

#### Setup

[Find the connection settings and examples](../../../docs/imaging/CLARIUS-NATIVE.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. `ClariusCastDeviceOptions`. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusCastDevice } from 'health-codec/local/clarius';

export async function runSensor({ options, setup }) {
  const sensor = clariusCastDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

**What you should see** · The console shows the reading under `events`. Look for `kind`. The connection closes after the read.

To try imaging, change `device.getEvents()` to `device.getImaging()` in the task. Look under `result.data.imaging`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind` |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind`, `data`, `info` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `unit`, `x`, `y`, `z`, `timestampNs` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `unit`, `x`, `y`, `z`, `timestampNs` |
| Magnetometer | `device.getMagnetometer()` | `'magnetometer'` | `result.data.magnetometer` | `unit`, `x`, `y`, `z`, `timestampNs` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.kind);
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `clariusCastDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Events · App-supplied data · Core · clariusCastSourceDevice</summary>

### Events · App-supplied data · `clariusCastSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/imaging/CLARIUS-NATIVE.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusCastSourceDevice } from 'health-codec/local/clarius';

export async function runSensor({ options, setup }) {
  const sensor = clariusCastSourceDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

**What you should see** · The console shows the reading under `events`. Look for `kind`. The connection closes after the read.

To try imaging, change `device.getEvents()` to `device.getImaging()` in the task. Look under `result.data.imaging`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind` |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind`, `data`, `info` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `unit`, `x`, `y`, `z`, `timestampNs` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `unit`, `x`, `y`, `z`, `timestampNs` |
| Magnetometer | `device.getMagnetometer()` | `'magnetometer'` | `result.data.magnetometer` | `unit`, `x`, `y`, `z`, `timestampNs` |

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
const live = device.subscribe('events', (data) => {
  console.log(data?.kind);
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

[API reference and types for `clariusCastSourceDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Events · Host session · Node · clariusCastNativeDevice</summary>

### Events · Host session · `clariusCastNativeDevice`

#### Setup

**Node host** · `health-codec-node` requires Python 3.11+, the Cast library and the authorized scanner endpoint.

[Find the connection settings and examples](../../../docs/imaging/CLARIUS-NATIVE.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `libraryPath`, `port`, `pythonExecutable`, `librarySha256`, `address`, `certificate`, `storeDir`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusCastNativeDevice } from 'health-codec-node/clarius';

export async function runSensor({ input }) {
  const sensor = clariusCastNativeDevice(input);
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

**What you should see** · The console shows the reading under `events`. Look for `kind`. The connection closes after the read.

To try imaging, change `device.getEvents()` to `device.getImaging()` in the task. Look under `result.data.imaging`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind` |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind`, `data`, `info` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `unit`, `x`, `y`, `z`, `timestampNs` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `unit`, `x`, `y`, `z`, `timestampNs` |
| Magnetometer | `device.getMagnetometer()` | `'magnetometer'` | `result.data.magnetometer` | `unit`, `x`, `y`, `z`, `timestampNs` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `probeInfo`, `status`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.kind);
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

[API reference and types for `clariusCastNativeDevice`](#api-5)

</details>

<!-- end overview -->

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Native device protocol family">

Owned [route manifest](integration.json) · [setup/data guide](../../../docs/imaging/CLARIUS.md) · [source pins](source.json) · [provenance](NOTICE.md).

**Selected baseline 3/3 complete:** native already-decompressed Research `.raw` recordings, metadata/geometry, complete recorded IMU and per-frame TGC, plus Cast13.1 callback/source and optional native SDK acquisition. `codec.ts`/`reader.ts`/`device.ts` own raw playback; `yaml.ts`/`sidecar.ts`/`sidecar-reader.ts`/`sidecar-device.ts` own the bounded native sidecar path. Both retain concrete source tools and share the owned input/pull lifecycle. Source IDs and clocks are preserved without firmware or epoch inference.

See the [sidecar setup, complete data contracts and limits](../../../docs/imaging/CLARIUS-SIDECARS.md), [published sidecar source pins](sidecar-source.json) and [step 2 audit](../../../evidence/audits/clarius-step2-audit.json). Native unknown fields/source text remain available; conflicting magnetometer units require explicit host labels and never trigger conversion. Readers await callbacks with no record history.

Public Cast, Research, Solum and IMU sources are pinned separately. The [Cast receive guide](../../../docs/imaging/CLARIUS-CAST.md) covers supplied-host callbacks. `cast-types.ts` owns pinned 13.1 structures, `cast.ts` owns synchronous snapshots/bounds, `cast-device.ts` composes the canonical callback bridge and `cast-source.ts` composes demand-driven sources using the same projections. The [native guide/final audit](../../../docs/imaging/CLARIUS-NATIVE.md) points to the optional `health-codec-node/src/integrations/clarius` C declarations, callback queue, child bridge and client. Cast prose describes v12 while headers declare13.1; full source/compiled ABI checks and real WindowsSDK init/destroy without endpoint pass. Solum is a separate access-gated OEM/probe-certificate workflow. Import/construction opens no runtime; physical acceptance remains priority1,last.

<!-- generated driver guide -->

## Clarius Cast native host and selected baseline audit

**Priority 9 / ultrasound / Clarius: selected receive/playback baseline 3/3 complete.** The optional `health-codec-node/clarius` entry owns a hash-pinned Cast 13.1 C runtime in an isolated Python process. It uses Python 3.11+ standard-library ctypes, not the reduced vendor Python wrapper, NumPy, Koffi or a bundled SDK. Importing/constructing the device opens nothing. Select this entry only when you need a native SDK; [file playback](../../../docs/imaging/CLARIUS.md), [sidecars](../../../docs/imaging/CLARIUS-SIDECARS.md) and [supplied-host callbacks](../../../docs/imaging/CLARIUS-CAST.md) work independently. [Final evidence](../../../evidence/audits/clarius-final-audit.json) · [owned folder](README.md).

```js
import { createHealthApi } from 'health-codec/api';
import { clariusCastNativeDevice } from 'health-codec-node/clarius';

// nativeOptions are host configuration, not values accepted from remote requests.
const api = createHealthApi({
  probe: clariusCastNativeDevice(nativeOptions),
});
const probe = await api.device('probe').start({});
for await (const r of probe.stream('events')) {
  if (r.status === 'ok') await saveNativeEvent(r.data.events);
}
await probe.disconnect();
```

Select `getImaging`, `getAccelerometer`, `getGyroscope`, `getMagnetometer` or `getEvents` with the same handles as the supplied-host route. `raw` retains the full callback event and the original byte order, struct field names, timestamps, TGC and correlated positions. Each getter consumes the next selected event; multiple axis getters consume different standalone IMU samples. Use events for correlated axes and imaging for frame-tagged IMU. No sleep/heart-rate/temperature getter is fabricated. The same host-pinned factory works in the existing authenticated acquisition-worker HTTP/socket server; the [device-module example](../../../../health-codec-node/examples/clarius-devices.mjs) reads a host-only JSON configuration path from `HEALTH_CODEC_CLARIUS_CONFIG`. Keep that credential-bearing file outside source control. The native server test fixture uses a separate synthetic C library.

## Install and bootstrap only what is selected

1. Install `health-codec` and, for this route only, `health-codec-node`. Obtain your platform's [Cast 13.1 release](https://github.com/clariusdev/cast/releases/tag/v13.1.0) separately. The library does not download/distribute the SDK or optional peers. The manufacturer publishes Windows x64, Linux x64/aarch64, macOS arm64 and mobile artifacts; this desktop host accepts 64-bit little-endian Windows/Linux/macOS only. Windows x64 is the native ABI/runtime tested here. Other platform/App/probe acceptance remains pending.
2. Supply absolute `pythonExecutable` and `libraryPath`, plus the trusted exact library `librarySha256`. Keep runtime dependencies beside the library/as required by its publisher. Linux 13.1 requires Ubuntu22.04/ICU70 per release notes; no operating-system dependencies are installed automatically. Match Python/platform architecture to the runtime. A filename/hash alone is not a version query: the host must select the actual 13.1 ABI. `runtimeVersion` remains null because these exports provide no SDK-version getter.
3. Create/select an existing writable absolute `storeDir` for SDK security keys. Configure literal App casting `address`, `port` and an explicit authorized `certificate`. No certificate, research bypass, endpoint discovery, probe selection or security-key directory is invented. The App must already be running with the desired connected probe and relevant feature entitlements.
4. Pin `source: {targetUserId, connectionId, deviceId, transport:'native'}` in your server/backend configuration. These labels retain ownership context; they do not authenticate a patient or attest a physical probe serial. Common `.start({})` rejects additional setup fields, so remote input cannot replace your executable, library, address, certificate, owner or limits. Keep credentials out of logs, saved examples and package source.

`inspectClariusCast({pythonExecutable,libraryPath,librarySha256})` explicitly loads the selected C library in a child and calls only `castDefaultInitParams`. It checks selected exports, zero defaults and eight structure layouts without `castInit`, graphics initialization or connecting. Its result includes `runtime`, `defaultInitZero` and a process close receipt. This is not a probe/connection readiness test.

`openClariusCast(nativeOptions)` initializes the SDK and requests one explicit connection. It resolves only after `CusConnectFn`, valid stream ports, `swRevMatch === 0` and `castIsConnected() === 1`. A successfully accepted connect call alone is insufficient. No automatic retries, reconnects, controls, firmware changes, probe scans or keepalives are performed. A software-revision mismatch rejects and cleans up. Partial native initialization is destroyed even if setup fails.

## Native tools and expected outputs

```js
const native = probe.api.connection();
const info = await native.probeInfo(); // version, elements, pitch, radius, frequency.
const status = await native.status(); // Native queue/connection counters.
console.log(native.runtime.structures.CusRawImageInfo.offsets.samplingRate);
console.log(native.stats()); // Local pipe/process counters, no SDK request.
```

| Native method / field | Expected result |
| --- | --- |
| `read()` | One complete `ClariusCastEvent`, or null after a bounded empty queue wait. Null is not EOF. No background drain or JS frame history. |
| `probeInfo()` | All native signed-int fields: `version` (1 original, 2HD, 3HD3), `elements`, `pitch` (unit unspecified by header), `radius` (mm), `frequency` (Hz). Explicit query only. |
| `status()` | `received`, `delivered`, `retainedReadings/Bytes`, `reservedReadings/Bytes`, `highReadings/Bytes`, native integer `connected`. One explicit native connection/queue observation. |
| `stats()` | Local `pending`, `pendingOperation`, `stderrBytes`, `processExited`, `receiveBufferBytes`; no clinical data, credential or raw exception text. |
| `runtime` | Header version, trusted library hash, actual platform, pointer width, byte order, seven selected exports and all size/alignment/offset facts for eight structs; `runtimeVersion:null`, `vendorPythonImported:false`. |
| `connection` | Native `imagePort`, `imuPort`, `swRevMatch:0`; not a generated physical identity. |
| `source` | Host-pinned ownership labels; not sent to the SDK. |
| `close()` | Idempotent promise with native disconnect request/callback and destroy statuses (null if unavailable), `callbacksDetachedByDestroy`, `forced`, `processExited`, and zero retained queue counters. |

All these methods/types and native event fields have concrete declaration/JSDoc hints. A single pipe request may operate at a time. Native read/status/probe queries that overlap reject `busy` without closing the current request. Do not mix native reads with an active common stream. Common cancellation closes its owned native session; a late result cannot resume delivery. Failures carry sanitized codes and, where available, exact `nativeStatus` and `closeResult`; native text is not embedded in thrown messages. SDK `errorFn` strings are retained as bounded diagnostic events and can be sensitive if your downstream app logs them.

The host uses the same complete receive structures and units as [the Cast callback guide](../../../docs/imaging/CLARIUS-CAST.md): processed/raw/spectral bytes, all ten TGC slots, all tagged positions, native IMU, image-ready/freeze/button/progress/error observations. Signed int64 clocks are bigint, even when they fit number. Spectral blocks have no invented source timestamp. No quaternion normalization, filtering, scaling, endian reinterpretation, scan conversion, decoding or calibration is introduced. The Cast-header earth-field-normalized magnetometer label is kept separate from the recorded-file unit conflict.

## Queue, process and performance contracts

SDK callbacks run on SDK threads. They validate shapes/counts/byte products before dereferencing large payloads, reserve queue capacity under a short lock, snapshot native memory, then return. They never wait for Node/network consumers, serialize frames or call SDK teardown from inside a callback. Multiple simultaneous callbacks cannot oversubscribe the queue: in-flight reservations count against its limits. On callback corruption/overflow, a notifier wakes the owning process main loop for cleanup immediately, without waiting for another user read or the idle lease. There is no silent drop-oldest policy.

One requested `read` removes one queued event. While waiting for data, it sleeps on a condition variable. The shared pull bridge adds no prefetch or callback ring; paused consumers send no requests. The native SDK may continue receiving into the explicitly bounded queue, so slow/paused consumers can overflow and fail. The idle lease stops an abandoned process without a hidden keepalive.

The existing health-wire v1 is the only process/application format. Python writes frames only on demand, preserving bigint, exceptional doubles and typed bytes. This wire uses base64 for byte payloads: it is not shared-memory or zero-copy RF transport. Native pointer snapshot, wire encoding/decoding and JavaScript validation require ownership/serialization copies; no decoded recording-sized tensor is retained. Use raw-file range playback for large recordings or an explicit specialized host/transport when your continuous RF rate exceeds this contract. The browser-only source wrapper selected bundle is about 10 KiB and does not include the native backend.

| Option | Default | Bound / relationship |
| --- | --- | --- |
| `width`, `height` | 640×480 | Each 1..8192; ARGB output width×height×4 must fit frame cap before initialization |
| `maxFrameBytes` | 4 MiB | 32 MiB, checked before pointer copy |
| `maxPositions` | 256 | 1024 per frame; bounds pointer traversal and canonical wire nodes |
| `maxTextBytes` | 16 KiB | 64 KiB diagnostic UTF-8 bytes; invalid UTF-8 fails visibly |
| `maxBufferedReadings` | 4 | 64, including in-flight callback reservations |
| `maxBufferedBytes` | 32 MiB | 1 KiB..64 MiB, payload plus metadata accounting |
| `readWaitMs` | 100 ms | 1..1000 ms; must be below request deadline |
| `connectionTimeoutMs` | 10s | 1 ms..60s; below request deadline |
| `timeoutMs` | 30s | 1 ms..120s per process request; timeout closes owned process |
| `disconnectTimeoutMs` | 1s | 1 ms..10s; below close budget |
| `closeTimeoutMs` | 5s | 100 ms..30s; kills a stalled native teardown |
| `leaseMs` | 30s | 1..60s idle; no implicit keepalive |
| Wire response | 48 MiB | Independent canonical wire budget, including encoding overhead |

Image queue accounting uses payload+1024 bytes+128 per tagged position; fixed events256 bytes, diagnostic text128+four bytes per Unicode scalar as a conservative estimate. These are accounting bounds, not exact interpreter heap measurements. Callback metadata is bounded independently of frame payload. Frame limits do not enlarge queue/HTTP budgets. The generic HTTP/server limits remain independently enforced.

Close marks the session closed, releases queued events, requests disconnect and waits for its callback, then destroys the SDK. Callback roots/library handles remain alive until process exit, including uncertain teardown; there is no manual unload under possible SDK threads. The parent kills the child if the cleanup budget elapses. `forced:true` reports missing/nonzero native acknowledgements or forced termination; `processExited:false` means exit was not yet confirmed at that receipt. The shared worker registry also owns the child during startup and server shutdown. A forced process exit does not prove the physical probe/App stopped imaging; this is a receive client and never implicitly changes that state.

## Evidence and remaining boundaries

The Windows 13.1 SDK release archive was checked against its published SHA256. Its three installed headers match the independently pinned source hashes. A real library inspection and explicit **init/destroy without any endpoint** succeeded with both statuses0. No probe was opened and no vendor Python module was imported.

An original C++ test library compiled against those actual headers emits all nine initialization callback kinds from a real native thread, mutates borrowed buffers after return and exercises failures. All eight struct sizes/alignments and all 69 field offsets (85 layout facts) agree with the Python ABI. Fifteen native-host checks plus seven shared wire/process checks and fourteen Cast regressions pass, including overflow, bad counts/pointers/layouts, revision mismatch, accepted-but-unfinished connections, partial-init cleanup, busy leases, abort/late data, idle expiry, failed disconnect and hung destroy termination. Browser source/callback handles, authenticated native worker HTTP, strict hints and an isolated offline two-package install also pass. No SDK binary or optional backend ships in either package.

This completes the selected **recording + metadata/IMU/TGC + Cast receive/native host** baseline. Actual probe/App/firmware/OS/device-mode/rate/geometry acceptance remains priority 1, last. Solum is a separate access-gated OEM partnership/per-probe-certificate workflow; no Cast/Solum ABI equivalence is assumed. Archive decompression remains caller-selected. Cast raw-buffer availability/download, parameter queries/writes, control commands, capture authoring and direct image-ready buffer retrieval are not implemented by this receive-only host; ready notifications are preserved without inventing a pull function absent from the pinned header. The supplied-host callback route can retain additional host-native tools on `.api.connection()` without replacing its common getters. These boundaries remain recorded rather than being advertised as complete brand-wide coverage.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Imaging · Recording or file · Core · clariusRawDevice

`health-codec/files/clarius` · [Type declarations](../../../dist/files/clarius.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `clariusRawDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `readFrame`, `seek`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof clariusRawDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof clariusRawDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof clariusRawDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'imaging'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Recording or file · Core · clariusSidecarDevice</summary>

`health-codec/files/clarius` · [Type declarations](../../../dist/files/clarius.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `clariusSidecarDevice(kind, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof clariusSidecarDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  kind: Parameters<typeof clariusSidecarDevice>[0];
  input: Parameters<typeof clariusSidecarDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ kind, input, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof clariusSidecarDevice>;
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
<summary>Events · App-supplied data · Core · clariusCastDevice</summary>

`health-codec/local/clarius` · [Type declarations](../../../dist/local/clarius.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `clariusCastDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getMagnetometer()` | `result.data.magnetometer` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof clariusCastDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof clariusCastDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof clariusCastDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'events'
  | 'imaging'
  | 'accelerometer'
  | 'gyroscope'
  | 'magnetometer'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Events · App-supplied data · Core · clariusCastSourceDevice</summary>

`health-codec/local/clarius` · [Type declarations](../../../dist/local/clarius.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `clariusCastSourceDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getMagnetometer()` | `result.data.magnetometer` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof clariusCastSourceDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof clariusCastSourceDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof clariusCastSourceDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'events'
  | 'imaging'
  | 'accelerometer'
  | 'gyroscope'
  | 'magnetometer'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-5"></a>

<details>
<summary>Events · Host session · Node · clariusCastNativeDevice</summary>

`health-codec-node/clarius` · [Type declarations](../../../../health-codec-node/src/clarius.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `clariusCastNativeDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getMagnetometer()` | `result.data.magnetometer` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `probeInfo`, `status`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof clariusCastNativeDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof clariusCastNativeDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'events'
  | 'imaging'
  | 'accelerometer'
  | 'gyroscope'
  | 'magnetometer'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
