# BIOPAC AcqKnowledge NDT

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/biofeedback/BIOPAC.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Inspect an AcqKnowledge session or follow its live channels.** Enable network access in AcqKnowledge. Choose a snapshot for one check or a data feed for ongoing samples.

<details>
<summary>Supported formats and testing limits</summary>

AcqKnowledge NDT XML-RPC and TCP/UDP feeds

32-method historical contract and mixed-rate socket/worker proofs. Licensed/current runtime and hardware acceptance pending.

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | AcqKnowledge snapshot · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Network feed · Core | Read, subscribe, save messages |
| [Your selected channels](#option-2) | Network feed · Node | Read, subscribe, save messages |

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

### Choose a reading · AcqKnowledge snapshot · `biopacSnapshotDevice`

#### Setup

[Find the connection settings and examples](../../../docs/biofeedback/BIOPAC.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `options` | Settings for this driver. |
| `setup` | Use the settings for the AcqKnowledge connection that supplies the recording. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { biopacSnapshotDevice } from 'health-codec/local/biopac';

export async function runSensor({ mapping, options, setup, metric, request }) {
  const sensor = biopacSnapshotDevice(mapping, options);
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

Match the AcqKnowledge channel list to the selected snapshot or binary feed. Use the channel’s declared units and rate when interpreting each block.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close`, `stats`, `getMPUnitType`, `getEnabledChannels`, `getChannelScaling`, `getSamplingRate`, `getDownsamplingDivider`, `getDataConnectionMethod`, `getDataConnectionHostname`, `getTransportType`, `getUDPPacketSize`, `getUDPBroadcastEnabled`, `getSingleConnectionModePort`, `getDataDeliveryEnabled`, `getMostRecentSampleValueDeliveryEnabled`, `getDataConnectionPort`, `getDataType`, `getMostRecentSampleValue`, `getMostRecentSampleValueArray`, `getAcquisitionInProgress` |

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

[API reference and types for `biopacSnapshotDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Network feed · Core · biopacStreamDevice</summary>

### Choose a reading · Network feed · `biopacStreamDevice`

#### Setup

[Find the connection settings and examples](../../../docs/biofeedback/BIOPAC.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `options` | Settings for this driver. |
| `setup` | The connection settings your network reader needs to reach the sender. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { biopacStreamDevice } from 'health-codec/local/biopac';

export async function runSensor({ mapping, options, setup, metric, request }) {
  const sensor = biopacStreamDevice(mapping, options);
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

Match the AcqKnowledge channel list to the selected snapshot or binary feed. Use the channel’s declared units and rate when interpreting each block.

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

[API reference and types for `biopacStreamDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Your selected channels · Network feed · Node · biopacDevice</summary>

### Choose a reading · Network feed · `biopacDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/biofeedback/BIOPAC.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `options` | Settings for this driver. Include `transport`, `streams`, `source`, `localAddress`, `remoteAddress`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { biopacDevice } from 'health-codec-node/biopac';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = biopacDevice(mapping, options);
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

Match the AcqKnowledge channel list to the selected snapshot or binary feed. Use the channel’s declared units and rate when interpreting each block.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `inspect`, `close` |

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

[API reference and types for `biopacDevice`](#api-3)

</details>

<!-- end overview -->

Owned independent XML-RPC control client and common latest-value/waveform handles. [integration.json](integration.json) points to the exact source/protocol boundaries. [../../../BIOPAC.md](../../../docs/biofeedback/BIOPAC.md) contains the complete32-method I/O table, setup, native error semantics, threading/server example and continuous-data receiver details.

- `types.ts`: expected native arguments/results, raw typed XML tree and sanitized errors.
- `xmlrpc.ts`: bounded source-preserving XML-RPC codec; canonical shared XML tokenizer.
- `methods.ts`: native method/parameter/result contracts and native scalar validation.
- `client.ts`: explicit endpoint, serial operations, demand-driven pacing, abort/deadline and bounded close.
- `device.ts`: shared explicit metric/channel selection and snapshot getters.
- `binary.ts`: mixed-rate/endian/native-format TCP and UDP codecs,owned raw bytes and honest index continuity.
- `stream-device.ts`: typed waveform getters with the existing exclusive source lifecycle.
- Optional Node receiver:`health-codec-node/src/integrations/biopac`;built-in socket/worker only.

No vendor SDK, hardware driver, native library or backend is downloaded or bundled. The licensed AcqKnowledge application remains an external source. Continuous reverse TCP/per-channel and UDP use the explicitly selected Node worker.

<!-- generated driver guide -->

## BIOPAC AcqKnowledge Network Data Transfer

`health-codec/local/biopac` independently implements the **32 XML-RPC methods in BIOPAC's 2009 NDT reference**, with a typed HTTP(S) client and common latest-value snapshot device. Browser/Node imports require no runtime dependency or vendor SDK. A licensed, configured AcqKnowledge application remains external. Compatibility with an actual current AcqKnowledge version and physical hardware has not been validated.

NDT has separate control and binary-data connections. The core entry implements the control surface, latest-value reads and browser-compatible binary codecs/common waveform projection. Continuous reverse TCP and UDP reception use the explicitly selected `health-codec-node/biopac` worker. UDP discovery, direct MP hardware access and vendor file decoding remain separate work.

## Minimal use

Configure NDT in AcqKnowledge, select its control port, enable latest-value tracking for the desired channels, then start acquisition there. The reference uses port 15010 and path `/RPC2`; the port is configurable. Tracking/data delivery are disabled by default in the reference. Setup here creates an owned client; it does not probe the source, verify its license, enable tracking, start acquisition or select a graph. The first explicit native read/getter performs the first request.

```js
import { createHealthApi } from 'health-codec/api';
import {
  biopacSnapshotDevice,
  createBiopacClient,
} from 'health-codec/local/biopac';

const board = createHealthApi({
  board: biopacSnapshotDevice(
    {
      ppg: [{ type: 'analog', index: 0, label: 'Finger PPG' }],
      heartRate: [
        {
          type: 'calc',
          index: 2,
          label: 'Configured heart rate',
          unit: 'bpm',
        },
      ],
    },
    {
      connect: () =>
        createBiopacClient({ url: 'http://127.0.0.1:15010/RPC2' }),
    },
  ),
}).device('board');

await board.start({});
const ppg = await board.getPpg();
const rate = await board.api.connection().getSamplingRate();
await board.disconnect();
```

The mapping is an explicit declaration by the host: neither the channel index nor analog/digital/calc implies sensor identity or units. Adjust the example to the actual graph. Only declared metric getters exist in types/capabilities. Allowed metrics are EEG, ECG, EMG, EOG, PPG, EDA, respiration, heart rate, HRV, temperature, pressure, blood pressure and oxygen saturation. No HRV or other derived measurement is calculated here; an HRV mapping must select an already configured source calculation.

Each common getter makes one `getMostRecentSampleValueArray()` call and selects the declared channels. Missing selected channels fail the read and close its owned client. Native fields and unselected tracked channels remain in the raw response. No interpolation, filtering, rescaling, sample deduplication or repeat-value suppression occurs.

An OK PPG result contains:

```js
const example = {
  status: 'ok',
  // Common source/receipt metadata also present; receipt time is not acquisition time.
  data: {
    ppg: {
      kind: 'latest-values',
      metric: 'ppg',
      clock: 'not-provided',
      graphIdentity: 'not-provided',
      channels: [
        {
          channel: { type: 'analog', index: 0 },
          value: -0.125,
          label: 'Finger PPG',
        },
      ],
    },
  },
  raw: {
    data: [
      /* all native tracked channel/value records, including unknown fields */
    ],
    raw: {
      method: 'acq.getMostRecentSampleValueArray',
      kind: 'success',
      xml: '...',
      value: { type: 'array', value: [/* typed source values */] },
    },
  },
};
```

These are most-recent values, with no source timestamp, sample index, age or atomic cross-channel capture guarantee. Repeated values may be different samples, repeated reads or stale source values. Snapshot streams do not establish a waveform sampling rate, even if `getSamplingRate()` reports the acquisition base rate. Use the binary receiver below for waveform processing. HRV calculation from raw PPG/ECG is an application/processing decision.

## Complete native methods

`createBiopacClient({url})` exposes read methods directly; the same methods appear on a started common device's `.api.connection()`. Every method returns `Promise<{data:NativeResult, raw:BiopacRpcRaw}>` and accepts an optional final `{signal}` argument. Native numeric acknowledgements remain numbers: 0 is the documented success value, and nonzero codes are retained without being labelled successful. XML-RPC faults throw separately.

`channel` means `{type:'analog'|'digital'|'calc', index:number}`, with a zero-based nonnegative signed 32-bit index. `format` means `{type:'short'|'float'|'double', endian:'little'|'big'}`. These shapes, expected result fields and method notes are in the public declarations. Four representative native method hover descriptions were verified through the installed TypeScript language API. Optional/dynamic metric mappings do not promise getters that may be absent.

| Method                                       | Native arguments                                     | `data` result / meaning                                                                                      |
| -------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `getMPUnitType`                              | none                                                 | signed 32-bit model code; unknown newer codes retained                                                       |
| `getEnabledChannels`                         | channel type                                         | unique zero-based integer indices                                                                            |
| `getChannelScaling`                          | channel                                              | `{scale:number, offset:number}` doubles, unknown fields retained; short physical value=`sample*scale+offset` |
| `getSamplingRate`                            | none                                                 | double base sampling Hz                                                                                      |
| `getDownsamplingDivider`                     | channel                                              | integer divider; channel rate=base/divider                                                                   |
| `getDataConnectionMethod`                    | none                                                 | `'single'                                                                                                    | 'multiple'`                                      |
| `changeDataConnectionMethod`                 | `'single'                                            | 'multiple'`                                                                                                  | integer acknowledgement; subsequent acquisitions |
| `getDataConnectionHostname`                  | none                                                 | string; empty means most recent control client                                                               |
| `changeDataConnectionHostname`               | string, empty permitted                              | integer acknowledgement                                                                                      |
| `getTransportType`                           | none                                                 | `'tcp'                                                                                                       | 'udp'`                                           |
| `changeTransportType`                        | `'tcp'                                               | 'udp'`                                                                                                       | integer acknowledgement                          |
| `getUDPPacketSize`                           | none                                                 | configured datagram bytes, including eight-byte header                                                       |
| `setUDPPacketSize`                           | integer 8..65507 bytes                               | integer acknowledgement; local bound does not prove source support                                           |
| `getUDPBroadcastEnabled`                     | none                                                 | native boolean                                                                                               |
| `changeUDPBroadcastEnabled`                  | boolean                                              | integer acknowledgement                                                                                      |
| `getSingleConnectionModePort`                | none                                                 | integer port                                                                                                 |
| `changeSingleConnectionModePort`             | integer 1..65535                                     | integer acknowledgement                                                                                      |
| `getDataDeliveryEnabled`                     | channel                                              | native boolean                                                                                               |
| `changeDataDeliveryEnabled`                  | channel, boolean                                     | integer acknowledgement; next acquisition                                                                    |
| `getMostRecentSampleValueDeliveryEnabled`    | channel                                              | native boolean                                                                                               |
| `changeMostRecentSampleValueDeliveryEnabled` | channel, boolean                                     | integer acknowledgement; next acquisition                                                                    |
| `getDataConnectionPort`                      | channel                                              | integer port; multiple-connection mode                                                                       |
| `changeDataConnectionPort`                   | channel, integer 1..65535                            | integer acknowledgement                                                                                      |
| `getDataType`                                | channel                                              | format struct; unknown fields retained                                                                       |
| `changeDataType`                             | channel, format                                      | integer acknowledgement; unsupported combinations fault                                                      |
| `setDataConnectionTimeoutSec`                | integer 0..2147483647 seconds                        | integer acknowledgement; native default 0 can lose trailing data                                             |
| `getMostRecentSampleValue`                   | channel                                              | double value; tracking/acquisition must already be enabled                                                   |
| `getMostRecentSampleValueArray`              | none                                                 | `[{channel, value:number,...nativeFields}]`; double values, one per tracked channel                          |
| `loadTemplate`                               | nonempty owned/snapshotted `Uint8Array` of GTL bytes | integer acknowledgement; changes source configuration, may block on UI                                       |
| `getAcquisitionInProgress`                   | none                                                 | boolean; any open graph, not proof of a selected graph                                                       |
| `toggleAcquisition`                          | none                                                 | integer acknowledgement; frontmost graph start/stop, may start configured outputs                            |
| `setOutputChannel`                           | channel, finite double                               | integer acknowledgement; physical output, model/graph constraints apply                                      |

Mutations are absent at runtime and in types unless constructed with literal `allowMutations:true`. A dynamic boolean cannot promise mutation methods in static hints. Nothing automatically calls these methods, retries them or toggles acquisition on disconnect. They are exact native tools rather than an inferred declarative start/stop layer:

```js
const control = createBiopacClient({
  url: trustedEndpoint,
  allowMutations: true,
});
const tracking = await control.getMostRecentSampleValueDeliveryEnabled({
  type: 'analog',
  index: 0,
});
// Explicit host decision only, when needed:
const ack = await control.changeMostRecentSampleValueDeliveryEnabled(
  { type: 'analog', index: 0 },
  true,
);
// Check ack.data and reconcile the source yourself; no acquisition starts automatically.
await control.close();
```

The public `biopacMethods` catalog lists parameters/result kind/mutation flags. `encodeBiopacCall(method, args,{maxBytes})` serializes only documented methods. `decodeBiopacResponse(xml, method, limits)` returns a bounded source tree; it parses transport values but does not validate a method's semantic result until the client checks it. Neither helper performs I/O.

## Raw data and failures

`BiopacRpcRaw` retains the complete original XML and an ordered tagged tree. Integers/doubles retain their original scalar spellings, booleans remain boolean, base64 becomes owned `Uint8Array` alongside its spelling, and dateTime strings acquire no inferred timezone. Struct members remain ordered in raw; unknown members also survive the typed client's plain structured result. Native integer versus double versus boolean tags are checked, not coerced. Duplicate struct fields and duplicate channel identities are rejected.

The shared bounded XML reader rejects DTD/entity expansion, external retrieval and malformed XML. This codec rejects attributes/namespaces, multiple return parameters, unsupported/nil tags, invalid UTF8, nonfinite numbers, invalid signed 32-bit integers and invalid base64/pad bits. Outbound doubles use decimal notation, including subnormals and negative zero. Inbound finite scientific notation is an explicit interoperability extension to the original XML-RPC specification. Original XML always survives a valid semantic result or native fault; malformed/unbounded bodies are not retained as error text.

`BiopacError.message` contains a fixed sanitized code. `.detail.raw`,`.detail.faultCode` and `.detail.faultString` preserve bounded native fault details privately; these may contain graph/user information. The client never logs them. `.lastFailure` is available through native tools, including after the common API converts a failure to a sanitized status. Native XML-RPC faults leave a directly used client open; transport, format, capacity, abort and deadline errors close it. The common pull lifecycle closes the owned session after any source read failure.

If a dispatched mutation is interrupted, loses transport or has an unreadable acknowledgement,`.detail.outcome` is `'unknown'`. The source may already have executed it. A fresh client/readback and explicit source reconciliation are required; no retry is made. Cancellation is not an acknowledgement or a physical stop command.

## Efficiency, ownership and limits

One operation can be in flight per client. Concurrent calls fail `busy`; there is no hidden queue. Use one owned client per selected AcqKnowledge control source and do not create simultaneous clients to bypass the source's control-connection limit. Underlying HTTP connection pooling belongs to the chosen fetch implementation.

Only latest-value reads are paced, from their previous dispatch, default 250ms. There is no timer or polling while idle. An active common snapshot stream makes one request per consumed reading; it adds no prefetch or sample history. All getters/streams share an exclusive consumer lease. Native calls and common getters share the same client's operation guard. A client cannot be reused by another common handle, or reopened after close.

Default whole-call deadline 5000ms includes pacing, HTTP body and XML; max 300000ms. Close waits up to 2000ms(default; max 30000ms), then returns `{forced:true}` if host I/O ignores cancellation. Actual pending I/O retains its lease until it settles; the client stays permanently closed. A custom fetch that ignores abort may keep its underlying operation alive; forced close reports this rather than claiming it stopped.

Request/response default 1MiB, max 4MiB; XML nodes default 16384, max 65536; XML depth default 32, max 64. Limits are configurable via `BiopacClientOptions`. Template input bytes are copied before I/O. Responses are incrementally UTF8-decoded with byte accounting; XML parsing checks abort/deadline per event. No full waveform history or automatic background recorder is retained.

HTTP(S) URL must explicitly end at `/RPC2`, with no URL credentials, query, fragment or redirects. No destination comes from remote read/setup requests. AcqKnowledge's old reference does not define OAuth or participant authentication. Use a trusted host-owned endpoint and registration; do not treat a graph name, model code or latest sample as authenticated patient/device identity. No automatic discovery, broadcast, cloud login or fallback occurs.

## Workers and your own HTTP/socket server

Run the same client/device inside the existing explicit acquisition worker; HTTP callbacks, XML decoding and projection then stay off the application/UI thread. No BIOPAC-specific Node package or native process is required. [SERVER.md](../../../docs/api/SERVER.md) documents the authenticated demo worker and request/response integration. [Trusted registration example](../../../../health-codec-node/examples/biopac-devices.mjs) reads `BIOPAC_NDT_URL` from host configuration and fixes the channel mapping and read-only policy in code.

```js
import { startHealthDemoWorker } from 'health-codec-node/server';

const host = await startHealthDemoWorker({
  moduleUrl: new URL('./biopac-devices.mjs', import.meta.url),
  ownerId: 'selected-owner',
  deviceIds: ['board'],
  allowedOrigins: [],
  sockets: false,
});
// Keep host.token in your authorized application; do not log/share it.
// Other applications use health-codec/api/remote with host.url and that token.
// await host.close() when the host is no longer needed.
```

Remote common getters use the existing canonical wire representation. They do not automatically publish `.api` mutation methods. Put any explicit business/consent/permission policy in the trusted server registration. Browser direct fetch additionally requires source CORS/private-network permissions; Node/gateway access works around those deployment constraints without exposing the source RPC service to arbitrary clients.

## Continuous TCP/UDP reception

The optional Node entry uses only Node built-ins plus core `health-codec`. Importing it starts no socket or worker. `openBiopacReceiver(options)` explicitly starts one owned worker; `biopacDevice(mapping,options)` plugs that receiver into the familiar common API. The same core `biopacStreamDevice(mapping,{connect})` accepts a host-owned `BiopacBinaryConnection`, including a browser gateway.

```js
import { createHealthApi } from 'health-codec/api';
import { biopacDevice } from 'health-codec-node/biopac';

const board = createHealthApi({
  board: biopacDevice(
    {
      ppg: [{ type: 'analog', index: 0 }],
    },
    {
      transport: 'tcp',
      localAddress: '127.0.0.1',
      remoteAddress: '127.0.0.1',
      source: {
        targetUserId: 'owner',
        connectionId: 'acquisition',
        deviceId: 'host-selected-source',
        transport: 'biopac-ndt',
      },
      streams: [
        {
          id: 'single',
          port: 15020,
          startIndex: 0,
          layout: {
            sampleRateHz: 1000,
            indexBasis: 'base-frames',
            channels: [
              {
                channel: { type: 'analog', index: 0 },
                format: { type: 'short', endian: 'little' },
                divider: 1,
              },
            ],
          },
        },
      ],
    },
  ),
}).device('board');

await board.start({}); // Listener bound; acquisition remains under source/host control.
const addresses = board.api.connection().addresses;
// Start a new matching acquisition in AcqKnowledge after the listener is ready.
const reading = await board.getPpg();
// Or consume board.stream('ppg'); all getters/streams share one cursor.
await board.disconnect();
```

Edit the exact graph rate, channel order, format, divider and addresses before use. This example assumes a fresh graph starting at index 0 and one short channel at 1000Hz; it is not a discovered hardware configuration. Configure AcqKnowledge's single/multiple transfer mode, destination host/ports, enabled delivery channels and types through its UI or the explicit XML-RPC methods. Setup does not mutate the source. Port 0 selects a local ephemeral port; use `.addresses` to configure the actual destination before starting acquisition. [Trusted worker/server registration](../../../../health-codec-node/examples/biopac-stream-devices.mjs) reads source addresses from host configuration and keeps remote setup from retargeting it.

`localAddress` and `remoteAddress` are explicit IPv4 addresses. Source peer filtering compares the remote IP, and optional UDP `remotePort` adds a sender-port pin. This is network filtering, not authenticated hardware or participant identity. Bind a specific interface where practical; explicit `0.0.0.0` binding is allowed. There is no DNS lookup, discovery, multicast membership or broadcast setup. IPv6/TLS data ingress is not implemented by this receiver.

### Layout, clocks and native values

`BiopacBinaryLayout` contains `sampleRateHz`, `indexBasis` and an exact ordered `channels` array. Each channel has `{channel:{type,index},format:{type,endian},divider,label?,unit?,scaling?}`. Index/divider/format/rate are mandatory. Unknown units stay absent. The reference prose/table disagree about whether digital channels default to short; this implementation requires an explicit wire format and does not infer supported model/channel combinations from that conflict.

- Single interleaved mode uses `indexBasis:'base-frames'`. A channel appears only when the base index is divisible by its positive integer divider. Sample frames with no configured channel have no wire bytes and are skipped mathematically. Per-channel rate is base Hz/divider.
- Multiple-connection mode supplies one stream/listener per channel, with independent indices. For a channel-local sample counter select `indexBasis:'connection-samples'`, one channel with divider 1, and its actual channel Hz. The reference does not fully disambiguate every multiple-mode UDP index convention; pin the actual publisher convention rather than assuming it. Base-frame mode remains available for an explicitly verified base-index source.
- TCP has no transmitted sample index. `startIndex` is mandatory and host-declared; the decoder then counts the configured schedule. The reference's roughly two-second source buffer can silently lose TCP data without a marker. TCP continuity is always `{kind:'tcp-counted',sourceLoss:'not-observable'}`. A continuously draining receiver reduces host-side stalls but cannot certify source completeness.
- UDP preserves its native uint32 starting index and uint32 data-byte count, both big endian, independently of sample byte order. The exact configured fixed datagram size is required. Only the declared data section is decoded; padding remains in raw. Partial sample frames or oversized lengths fail the source. Zero-data envelopes remain available through native reads.
- UDP continuity reports `first`, `contiguous`, `forward-gap`, or `backward-duplicate-wrap-or-reset`, with observed/expected indices. The worker retains a high watermark and never rewinds it for a late packet. Duplicates/out-of-order packets are delivered with their evidence; no sorting, wrap unrolling, interpolation or reset inference occurs. A known initial index can be pinned as `expectedStartIndex`; without it the first packet does not prove absence of earlier loss. Wrap/new acquisition requires explicit host reconciliation/fresh setup.

Native short values are `Int16Array`, floats `Float32Array`, doubles `Float64Array`. Both endian variants are supported. Float NaN/infinity/signed zero are retained as values; exact source bits remain in raw bytes. Optional short `{scale,offset}` calibration is retained and never applied automatically. Do not treat raw shorts as volts or multiply already scaled source floats. Units/labels from the metric mapping are explicit host projection overrides; raw channel configuration remains untouched.

Every packet has one or more bounded segments. A segment contains its pinned `layout`, `frameIndices:Float64Array`, per-channel `indices:Float64Array`, `values`, `sampleRateHz`, channel `config`, exact complete-frame `raw` bytes and `nextIndex`. Indices are integer schedule values within JavaScript's safe integer range, not UTC. Each channel's `indices` is authoritative; a downsampled channel need not have a value at every segment frame. Source metadata contains only the explicit host registration, not an inferred graph/serial/patient identity.

Native `read()` returns `{source,streamId,packet}` or null. The packet contains `{transport,continuity,segments,raw,udp?}`; `udp` adds `{startIndex,dataBytes,nextIndex}`. UDP `raw` includes its full header/padding; each segment's raw bytes contain only complete frames. A successful common getter returns grouped `data.ppg`/`data.eeg`/etc with `kind:'waveform'`, selected segments, source, stream ID and continuity. Its `raw` is the complete native reading, including unselected channels and bytes. Multiple streams are never aligned or merged into a fabricated synchronized observation. Unrelated packets are consumed/ignored by the shared cursor; use a single combined read/pipeline when all modalities from the same packet are needed.

### Buffering, CPU and lifecycle

The worker keeps socket callbacks active while application getters are idle. It decodes into a byte- and packet-bounded queue. Only a requested native read crosses the worker boundary; typed arrays/raw buffers transfer ownership rather than being cloned. The parent allows one `read`/`inspect` request at a time, has no prefetch queue, and consumes existing canonical wire data when used through the HTTP/socket server.

TCP decoders reuse a bounded typed-array workspace. Their frame schedule uses cached channel widths and reusable active-channel storage rather than allocating arrays per sample. Complete outputs own compact arrays and bytes; later feeds cannot overwrite earlier output. `finish()`/`close()` release the workspace. `stats().workspaceBytes` permits inspection. Source data is not filtered/resampled, and scratch arrays never cross the worker boundary.

| Limit                                                         | Default / range                                                      |
| ------------------------------------------------------------- | -------------------------------------------------------------------- |
| streams per worker                                            | explicit 1..16                                                       |
| channels per stream                                           | explicit 1..256                                                      |
| frames per segment                                            | 256 /1..4096                                                         |
| total configured channel × segment-frame slots across streams | max 262144                                                           |
| buffered packets                                              | 256 /1..4096                                                         |
| buffered owned-array/raw bytes                                | 8MiB /4096..64MiB                                                    |
| UDP requested OS receive buffer                               | 1MiB /8192..8MiB; actual size reported in address metadata           |
| setup and each parent/worker request deadline                 | 5000ms /1..300000ms                                                  |
| graceful close deadline                                       | 2000ms /1..30000ms, then worker termination                          |
| worker JavaScript heap ceiling                                | 64MiB; separate from counted owned-array bytes and OS socket buffers |
| standalone core decoder input per feed                        | 4MiB /1..16MiB                                                       |

Exceeding the application queue's byte/packet limit fails closed with `capacity`, discards unread queued packets explicitly, and stops sockets. It does not silently overwrite data or pause a TCP socket until AcqKnowledge drops its source buffer. This is not a durable recorder or a complete process-RSS bound. Consume continuously, size limits for the workload and separately validate real hardware throughput.

`.api.connection()` exposes `read`, `addresses`, `inspect`, `stats`, `lastFailure` and `close`. `inspect()` requests fresh counters; `stats()` is the most recent worker snapshot with current parent closed state. Counters cover received decoded packets/segments, queued packets/bytes, rejected peers, discarded queued/overflow packets and ended TCP streams. TCP network chunk boundaries may change segment counts. Source/kernel losses cannot all be counted by those counters; UDP index evidence and TCP's unknown loss remain separate.

TCP accepts one selected peer per configured listener. A second/unselected peer cannot replace it. TCP EOF checks incomplete frames, closes that listener and marks the stream ended; after all streams end, queued packets can drain, then the next read closes the receiver. An abrupt socket error fails the owned session. New acquisitions/Autosave reconnects require a fresh receiver/setup; no transparent reconnect or index reset occurs. UDP has no native end marker: idle reads return null, and the host closes the receiver explicitly rather than treating a timeout as proof of acquisition end. Closing the receiver sends no acquisition, output, stimulation or graph command.

Abort/fault/deadline closes the owned worker. `close()` waits for actual exit and returns `{forced:true}` if termination was required. Source leases release only at worker exit. Failed binds and partial startup clean up owned resources. The source/control client is separate: choose its explicit mutation methods only when desired, and respect unknown outcomes described above.

### Remaining source acceptance

Actual licensed/current AcqKnowledge, model/firmware/platform, multiple-mode UDP counter semantics, native capture traces, append/repeat graph indices, source/kernel loss and sustained throughput/clock accuracy remain unverified. The independent synthetic vectors follow the audited reference; they are not vendor capture vectors. The direct BIOPAC Hardware API has separate ownership/licensing/SDK requirements. Discovery and direct hardware/file routes remain unimplemented.

## Evidence and sources

47 focused checks pass: 33 core XML-RPC/binary/projection checks, 12 actual TCP/UDP receiver-worker checks and 2 authenticated HTTP proofs. These cover every TCP split boundary, all six native format/endian combinations, mixed rates, short calibration retention, IEEE special values, UDP padding/gaps/late packets, bounded workspace reuse, byte/packet overflow, EOF, abort, ownership, peer rejection and failed-bind cleanup. Strict core/native positive/negative type consumers and an actual Edge 156 module worker also pass. No actual licensed AcqKnowledge instance or physical BIOPAC device was used. Full historical suite not rerun.

The package has no runtime dependency or implicit backend installation. [biopac-coverage.json](../../../evidence/coverage/biopac-coverage.json) records methods, source hash, validation and remaining work; the owned folder is [src/integrations/biopac](README.md).

- [BIOPAC NDT license/product documentation](https://www.biopac.com/product/network-data-transfer-licenses/):current external-source/licensing context.
- [BIOPAC-authored 2009 Network Data Transfer Reference, distributor mirror](https://jor.se/WP-PDF/BIOPAC/Network-Data-Transfer-Reference.pdf):29 pages; §§6.2.2–6.2.5 methods,§4 binary-delivery requirements. Audited SHA256 `2aa1f97f06d4fc699cff3ac2fb2a8395e7483388dbed057db5adfc3fcbd95c5e`. This source pin is not a guarantee of complete current-version API coverage.
- [Original XML-RPC specification](https://xmlrpc.com/spec.md):transport and tagged-value contract.

No vendor code, SDK, binary or PDF is redistributed. The README icon is original representative artwork, not BIOPAC branding.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · AcqKnowledge snapshot · Core · biopacSnapshotDevice

`health-codec/local/biopac` · [Type declarations](../../../dist/local/biopac.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `biopacSnapshotDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `close`, `stats`, `getMPUnitType`, `getEnabledChannels`, `getChannelScaling`, `getSamplingRate`, `getDownsamplingDivider`, `getDataConnectionMethod`, `getDataConnectionHostname`, `getTransportType`, `getUDPPacketSize`, `getUDPBroadcastEnabled`, `getSingleConnectionModePort`, `getDataDeliveryEnabled`, `getMostRecentSampleValueDeliveryEnabled`, `getDataConnectionPort`, `getDataType`, `getMostRecentSampleValue`, `getMostRecentSampleValueArray`, `getAcquisitionInProgress` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof biopacSnapshotDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof biopacSnapshotDevice>[0];
  options: Parameters<typeof biopacSnapshotDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof biopacSnapshotDevice>;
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
<summary>Your selected channels · Network feed · Core · biopacStreamDevice</summary>

`health-codec/local/biopac` · [Type declarations](../../../dist/local/biopac.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `biopacStreamDevice(mapping, options)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof biopacStreamDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof biopacStreamDevice>[0];
  options: Parameters<typeof biopacStreamDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof biopacStreamDevice>;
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
<summary>Your selected channels · Network feed · Node · biopacDevice</summary>

`health-codec-node/biopac` · [Type declarations](../../../../health-codec-node/src/biopac.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `biopacDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `inspect`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof biopacDevice>[0];
  options: Parameters<typeof biopacDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof biopacDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>
