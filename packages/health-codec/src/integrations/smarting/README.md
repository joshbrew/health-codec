# MBrainTrain SMARTING host-pinned numeric/marker LSL and canonical recordings

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/SMARTING-AUDIT.md) · [API reference and types](#api-reference-and-types)

**Collect numeric samples and experiment markers.** Use the LSL streams published by the recording software. Select sample and marker streams separately.

**External resources** · [SMARTING product page](https://mbraintrain.com/smarting-s/)

<details>
<summary>Supported formats and testing limits</summary>

Observed numeric/marker LSL plus canonical BDF/XDF playback

Actual liblsl/worker proofs and standard synthetic recordings. Real vendor exports, publisher/quality schema and hardware pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Profile or device status](#setup) | LSL feed · Core | Read, subscribe, collect samples |
| [Profile or device status](#option-1) | LSL feed · Node | Read, subscribe, collect samples |
| [Events](#option-2) | LSL feed · Core | Read, subscribe, save messages |
| [Events](#option-3) | LSL feed · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read profile or device status once](#connect-and-read-once). Check the console for the result.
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

### Profile or device status · LSL feed · `smartingLslSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/SMARTING-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `uid`, `sourceId`, `name`, `type`, `sampleRateHz`, `format`, `channels`. |
| `options` | Settings for this driver. `SmartingLslOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { smartingLslSourceDevice } from 'health-codec/local/smarting';

export async function runSensor({ input, options, setup }) {
  const sensor = smartingLslSourceDevice(input, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

**What you should see** · The console shows the reading under `profile`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `channels`, `timestamps`, `sampleRateHz`, `streamId`, `sequence` |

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
const live = device.subscribe('profile', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Profile or device status** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('profile', {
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
const recording = device.record('profile', {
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

[API reference and types for `smartingLslSourceDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Profile or device status · LSL feed · Node · smartingLslDevice</summary>

### Profile or device status · LSL feed · `smartingLslDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

[Find the connection settings and examples](../../../docs/eeg/SMARTING-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `uid`, `sourceId`, `name`, `type`, `sampleRateHz`, `format`, `channels`. |
| `options` | Settings for this driver. Include `source`, `libraryPath`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ config, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { smartingLslDevice } from 'health-codec-node/smarting';

export async function runSensor({ config, options }) {
  const sensor = smartingLslDevice(config, options);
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

**What you should see** · The console shows the reading under `profile`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `channels`, `timestamps`, `sampleRateHz`, `streamId`, `sequence` |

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
const live = device.subscribe('profile', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Profile or device status** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('profile', {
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
const recording = device.record('profile', {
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

[API reference and types for `smartingLslDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Events · LSL feed · Core · smartingLslMarkerSourceDevice</summary>

### Events · LSL feed · `smartingLslMarkerSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/SMARTING-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `uid`, `sourceId`, `name`, `type`, `sampleRateHz`, `format`, `channels`. |
| `options` | Settings for this driver. `SmartingLslMarkerOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { smartingLslMarkerSourceDevice } from 'health-codec/local/smarting';

export async function runSensor({ input, options, setup }) {
  const sensor = smartingLslMarkerSourceDevice(input, options);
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

**What you should see** · The console shows the reading under `events`. Look for `length`. The connection closes after the read.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `length` |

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
  console.log(data?.length);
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
4. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

[API reference and types for `smartingLslMarkerSourceDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Events · LSL feed · Node · smartingLslMarkerDevice</summary>

### Events · LSL feed · `smartingLslMarkerDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

[Find the connection settings and examples](../../../docs/eeg/SMARTING-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `config` | Choose the signals and settings supported by your model. Include `uid`, `sourceId`, `name`, `type`, `sampleRateHz`, `format`, `channels`. |
| `options` | Settings for this driver. Include `source`, `libraryPath`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ config, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { smartingLslMarkerDevice } from 'health-codec-node/smarting';

export async function runSensor({ config, options }) {
  const sensor = smartingLslMarkerDevice(config, options);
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

**What you should see** · The console shows the reading under `events`. Look for `length`. The connection closes after the read.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `length` |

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
const live = device.subscribe('events', (data) => {
  console.log(data?.length);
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
4. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

[API reference and types for `smartingLslMarkerDevice`](#api-4)

</details>

<!-- end overview -->

[integration.json](integration.json) lists protocol and shared source pointers.
[../../../SMARTING.md](../../../docs/eeg/SMARTING.md) documents all expected I/O and limits.

- `lsl/types.ts`: observed pins,selections and conditional Float32/Float64 data types.
- `lsl/config.ts`: immutable host mapping and checked original descriptor/XML.
- `lsl/device.ts`: shared owned inlet snapshots and one EEG/motion/profile cursor.
- Core: `health-codec/local/smarting`;optional Node:`health-codec-node/smarting`.

Host-pinned observed numeric LSL route,not a universal schema or hardware driver.
Selected baseline3/3 implemented. Shared backend remains optional.

`lsl/markers.ts` in core and `smartingLslMarkerDevice` in Node add exact observed
opaque string/int32 event handles. [Marker/recording contracts](../../../docs/eeg/SMARTING-MARKERS-RECORDINGS.md) describe
canonical BDF/XDF reuse,raw clocks/codes and remaining SDK/radio/UDP/status gates.

[Final selected scope audit](../../../docs/eeg/SMARTING-AUDIT.md) records source/model/resource dispositions
and SDK/radio/status requirements. Native channel name fallback is checked;
explicit label takes precedence. ProComp next;physical acceptance priority1,last.

<!-- generated driver guide -->

## SMARTING selected direct baseline

The selected direct baseline is complete, **3/3 steps**: numeric LSL with explicit
EEG/motion mapping; opaque marker inlets and canonical recording interoperability;
and this final model, source, control and resource audit. These are concrete data
routes. Direct SDK/radio control and vendor-specific stored status/loss schemas
remain requirements listed below; no hardware acceptance is implied.

## Implemented access

| Route | Canonical access | Exact scope |
| --- | --- | --- |
| Observed numeric LSL | `smartingLslSourceDevice` / Node `smartingLslDevice` | Host-pinned actual UID/source/name/type/rate/rows; Float32/Float64; literal EEG and gyro/accelerometer/magnetometer selections; all extra rows available through raw and `getProfile()`. |
| Observed marker LSL | `smartingLslMarkerSourceDevice` / Node `smartingLslMarkerDevice` | Single irregular `Markers` row. Opaque string codes follow the vendor's functional example; Int32 is explicit interoperability. `getEvents()` retains empty/zero/held/Unicode/NUL codes and source times. |
| Standard BDF | Existing `openEdf` / `edfDevice` with `format: 'bdf'` | Exact host index/label mapping, signed 24 counts/all native rows/header metadata and optional file-defined calibration; standard TAL text, finite cursor and owned cleanup. No guessed vendor status masks. |
| Standard XDF | Existing `readXdf` / recording worker | Typed native stream chunks, original XML, missing-timestamp masks, independent clock observations, unknown chunks and completeness evidence. No duplicate brand parser, reconstructed times or automatic synchronization. |

The two SMARTING factories share `health-codec/local/smarting`; the two Node
factories share `health-codec-node/smarting`. The file routes use existing
`health-codec/files/edf`, `files/edf-device` and `files/xdf` entries. All expected
I/O types and examples are documented in [SMARTING.md](../../../docs/eeg/SMARTING.md) and
[markers/recordings](../../../docs/eeg/SMARTING-MARKERS-RECORDINGS.md). Native tools stay under
`.api.connection()` with the concrete supplied inlet type. No aliases or extra
application wire format are introduced.

## Metadata correction

The native LSL reader accepts channel `name` when `label` is absent. The final
review found that SMARTING's original checks did not compare that fallback field
with the pinned row label. Both numeric and marker adapters now recognize and
check `name`-only metadata. Contradictory/duplicate names fail before data pulls;
the owned inlet is closed. An explicit label takes precedence when both exist,
matching the native reader. Original XML retains both fields and unknown metadata.
No row name is used to infer physiology or a device model.

Explicit empty/malformed known declarations remain rejected by the strict XML
profile. Absent channel metadata can still use explicit observed native fallback
pins. The selected profile is deliberately stricter than accepting arbitrary LSL
XML: namespace/attribute/entity and known-field ambiguity checks remain in place.

## Current model review

These are vendor product descriptions, **not accepted device profiles**. The API
does not turn them into default channel counts, montage, units, stream encoding,
sample rates, clock corrections, sensor orientation or control commands.

| Family | Public capability relevant to route selection | Boundary |
| --- | --- | --- |
| Classic SMARTING | Separate classic Windows streamer/SDK listings and classic support FAQs. | No current classic SDK ABI, exact serial frame or universally valid montage is inferred. |
| [SMARTING S](https://mbraintrain.com/smarting-s/) | 16 EEG channels, 250/500 Hz and accelerometer; PC workflow. | Bluetooth version/product count does not specify protocol bytes or current outlet metadata. |
| [PRO](https://mbraintrain.com/smarting-pro-32/) | 32-channel line; advertised wireless rates up to 1000 Hz and on-device rates up to 2000 Hz; motion and configurable acquisition modes. | On-device and wireless rates are distinct. Actual active rows/ExG mode and publisher processing need observed declarations. |
| [PRO X](https://mbraintrain.com/smarting-pro-x/) | 64-channel line; wireless up to 1000 Hz and on-device up to 4000 Hz, including configurable bipolar rows and motion. | Do not add eight extra EEG channels to the advertised total or assume identical raw/cleaned outlets. |
| [Smartfones](https://mbraintrain.com/smartfones-eeg-headset/) | 11 EEG positions, used with compatible S/PRO/PRO X amplifiers. | Headgear is not a separate Bluetooth/SDK device or automatically observed eleven-row outlet. |
| [Spectra](https://mbraintrain.com/smarting-spectra-hyperscanning/) | Multi-person system; page describes a 16-channel platform and software use with PRO/PRO X. | Product name does not select one width, publisher schema or common source clock. Each actual outlet and participant attribution remains explicit. |

The API retains every native row even when no common getter is mapped to it.
Additional bipolar/ExG physiology, impedance, battery and quality meanings are
not inferred from channel names or product pages. Unsupported common projections
do not remove access to those raw/profile rows.

## Control, export and access dispositions

| Area | Current disposition and requirement |
| --- | --- |
| Direct SDK/CLI | Access required: exact authorized headers/runtime version, architecture, callbacks, error and lifetime/threading contracts. Public SDK listing/email form is not an ABI. No placeholder success or bundled SDK. |
| Serial/Bluetooth hardware protocol | Specification required: exact frames, counters, CRC, layouts, commands and ownership. COM pairing and Bluetooth product descriptions do not supply these bytes. |
| UDP/TTL/UTC triggering | Specification required for command/payload/time semantics before adding a sender or decoder. No default port, packet encoding, trigger width or UTC mapping is guessed. LSL marker reception is independently implemented. |
| Device/SD transfer and configuration | Actual host-owned files can use canonical standard readers. No remote disk selection, formatting, storage-management or acquisition-control command is added. |
| BDF status/loss and native file variations | Exact model/version schema and fixtures required. Standard counts, TAL text, headers and rows remain accessible without interpreting undocumented status words. |
| XDF/EDF conversion | Existing import is separate from conversion. No lossless converter or recovery of lost precision/marker timing is claimed. |
| Clock/loss/processing | Original clocks, repeats and queue evidence stay native. No UTC, synchronization, exact loss, interpolation, fill mask, ASR state or source filter reversal is invented. |

The [vendor download page](https://mbraintrain.com/download/) still exposes SDK
email and detailed-guide role checks. No form was submitted, account invented,
private download accessed or vendor code/recording redistributed. Public workflow
pages are useful scope evidence; a missing exact contract remains explicit rather
than being filled with a synthetic SDK or guessed protocol implementation.

The vendor's [data-loss guidance](https://support.mbraintrain.com/faq/data-loss-monitoring)
describes Android repeated-last-sample behavior and app counters. Flatlines or
repeated codes alone do not establish which samples were filled or how many were
lost. Its [format guidance](https://support.mbraintrain.com/faq/file-format-data-storage)
supports BDF/XDF selection without defining every stored status/clock field.

## Resources, threading and evidence

Construction/import stays inert. Explicit Node starts reuse one existing optional
isolated liblsl host per selected outlet. The core adapter can run in a browser
worker or use an explicitly supplied gateway. Existing async bulk I/O, shared
profile snapshots and pull/abort/late-ready/cleanup owners remain canonical.
There is no new global poller, sample history, backend, SDK download/install hook
or per-sample worker message. The authenticated acquisition worker and HTTP/socket
handles keep canonical health wire v1.

Defaults/maxima remain documented in the route guides: all native rows count
toward sample/value and retained backing/output limits; strings and marker-event
caps fail visibly instead of truncating. LSL processes/FFI and format readers have
their own explicit bounds. Caller-retained history and OS/native buffers are
outside JavaScript output caps; this is not a total-heap or hard-real-time guarantee.
Closing an inlet/file does not claim the remote device stopped acquiring.

The final focused pass records **39 checks**: 28 core including two new metadata
regressions and two standard-file checks, four Node/server checks, four actual
liblsl C outlet/inlet formats using `name`-only channels, one real browser worker,
one actual offline core/Node install and one source/route audit. Strict core/Node
consumers and package/catalog/credential checks pass. Earlier 97-check numeric
and 36-check marker/recording increments retain their original historical evidence.
All native sources and standard files are synthetic; no physical headset or
vendor SDK/recording was used.

The selected baseline is complete. Remaining SDK/radio/UDP/status specifications
and actual model/runtime/OS/firmware, metadata, units/calibration, processing,
source clocks/loss and sustained throughput acceptance stay explicit under
priority 1, last. Priority 6 advances to **ProComp**, then HeartMath.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · LSL feed · Core · smartingLslSourceDevice

`health-codec/local/smarting` · [Type declarations](../../../dist/local/smarting.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `smartingLslSourceDevice(input, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('profile', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof smartingLslSourceDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof smartingLslSourceDevice>[0];
  options: Parameters<typeof smartingLslSourceDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof smartingLslSourceDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

<a name="api-2"></a>

<details>
<summary>Profile or device status · LSL feed · Node · smartingLslDevice</summary>

`health-codec-node/smarting` · [Type declarations](../../../../health-codec-node/src/smarting.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `smartingLslDevice(config, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('profile', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  config: Parameters<typeof smartingLslDevice>[0];
  options: Parameters<typeof smartingLslDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ config, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof smartingLslDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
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
<summary>Events · LSL feed · Core · smartingLslMarkerSourceDevice</summary>

`health-codec/local/smarting` · [Type declarations](../../../dist/local/smarting.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `smartingLslMarkerSourceDevice(input, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof smartingLslMarkerSourceDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof smartingLslMarkerSourceDevice>[0];
  options: Parameters<typeof smartingLslMarkerSourceDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof smartingLslMarkerSourceDevice>;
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

<a name="api-4"></a>

<details>
<summary>Events · LSL feed · Node · smartingLslMarkerDevice</summary>

`health-codec-node/smarting` · [Type declarations](../../../../health-codec-node/src/smarting.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `smartingLslMarkerDevice(config, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  config: Parameters<typeof smartingLslMarkerDevice>[0];
  options: Parameters<typeof smartingLslMarkerDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ config, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof smartingLslMarkerDevice>;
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

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
