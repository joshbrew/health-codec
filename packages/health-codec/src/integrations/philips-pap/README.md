# Philips PAP PRS1 sessions, events, reports, signals and card files

<!-- generated overview -->

[All drivers](../README.md) / [Home health and sleep](../README.md#home-health-and-sleep) · [Detailed guide](../../../docs/home-health/PHILIPS-PAP.md) · [API reference and types](#api-reference-and-types)

**Review events and signals from a saved breathing therapy session.** Supply supported unencrypted report, event or signal files and choose the matching format.

**External resources** · [OSCAR source](https://gitlab.com/CrimsonNape/oscar-sql/-/blob/58bfe121498d1e0059ac3b697a8c4c0698117110/oscar/SleepLib/loader_plugins/prs1_parser.cpp)

<details>
<summary>Supported formats and testing limits</summary>

Selected plaintext PAP report/event/signal files

Source-backed CRC/EOF/common/worker baseline checked. DreamStation2 decryption, ambiguous semantics and physical/current files remain gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Profile or device status](#setup) | Recording or file · Core | Read, subscribe, save messages |
| [Profile or device status](#option-1) | Recording or file · Core | Read, subscribe, save messages |
| [Profile or device status](#option-2) | Recording or file · Core | Read, subscribe, save messages |
| [Profile or device status](#option-3) | Recording or file · Core | Read, subscribe, save messages |
| [Profile or device status](#option-4) | Recording or file · Core | Read, subscribe, save messages |
| [Profile or device status](#option-5) | Recording or file · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read profile or device status once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Profile or device status · Recording or file · `philipsPrs1Device`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/PHILIPS-PAP.md).

| Pass in | Where it comes from |
| --- | --- |
| `inputOptions` | The recording source and the settings for opening its files. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ inputOptions, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { philipsPrs1Device } from 'health-codec/files/philips-pap';

export async function runSensor({ inputOptions, setup }) {
  const sensor = philipsPrs1Device(inputOptions);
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

**What you should see** · The console shows the reading under `profile`. Look for `header`, `kind`, `index`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `header`, `kind`, `index`, `offset`, `endOffset` |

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

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.header, data?.kind);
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

[API reference and types for `philipsPrs1Device`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsPropertiesDevice</summary>

### Profile or device status · Recording or file · `philipsPropertiesDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/PHILIPS-PAP.md).

| Pass in | Where it comes from |
| --- | --- |
| `inputOptions` | The recording source and the settings for opening its files. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ inputOptions, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { philipsPropertiesDevice } from 'health-codec/files/philips-pap';

export async function runSensor({ inputOptions, setup }) {
  const sensor = philipsPropertiesDevice(inputOptions);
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

**What you should see** · The console shows the reading under `profile`. Look for `kind`, `format`, `identity`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `kind`, `format`, `identity`, `sourceText`, `lines` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.kind, data?.format);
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

[API reference and types for `philipsPropertiesDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsSignalsDevice</summary>

### Profile or device status · Recording or file · `philipsSignalsDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/PHILIPS-PAP.md).

| Pass in | Where it comes from |
| --- | --- |
| `kind` | Choose the format or device type the driver should use. `PhilipsSignalKind`. |
| `profile` | The model or data format that matches the source. |
| `inputOptions` | The recording source and the settings for opening its files. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ kind, profile, inputOptions, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { philipsSignalsDevice } from 'health-codec/files/philips-pap';

export async function runSensor({ kind, profile, inputOptions, setup }) {
  const sensor = philipsSignalsDevice(kind, profile, inputOptions);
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

**What you should see** · The console shows the reading under `profile`. Look for `channels`, `kind`, `profile`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `channels`, `kind`, `profile`, `coverage`, `format` |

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

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.channels, data?.kind);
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

[API reference and types for `philipsSignalsDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsReportsDevice</summary>

### Profile or device status · Recording or file · `philipsReportsDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/PHILIPS-PAP.md).

| Pass in | Where it comes from |
| --- | --- |
| `kind` | Choose the format or device type the driver should use. `PhilipsReportKind`. |
| `profile` | The model or data format that matches the source. |
| `inputOptions` | The recording source and the settings for opening its files. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ kind, profile, inputOptions, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { philipsReportsDevice } from 'health-codec/files/philips-pap';

export async function runSensor({ kind, profile, inputOptions, setup }) {
  const sensor = philipsReportsDevice(kind, profile, inputOptions);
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

**What you should see** · The console shows the reading under `profile`. Look for `records`, `kind`, `format`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `records`, `kind`, `format`, `profile`, `settingsEntries` |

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

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.records, data?.kind);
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

[API reference and types for `philipsReportsDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsEventsDevice</summary>

### Profile or device status · Recording or file · `philipsEventsDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/PHILIPS-PAP.md).

| Pass in | Where it comes from |
| --- | --- |
| `profile` | The model or data format that matches the source. |
| `inputOptions` | The recording source and the settings for opening its files. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ profile, inputOptions, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { philipsEventsDevice } from 'health-codec/files/philips-pap';

export async function runSensor({ profile, inputOptions, setup }) {
  const sensor = philipsEventsDevice(profile, inputOptions);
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

**What you should see** · The console shows the reading under `profile`. Look for `records`, `events`, `kind`. The connection closes after the read.

To try events, change `device.getProfile()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `records`, `events`, `kind`, `profile`, `unprojectedRecordIndices` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `data`, `done`, `standard` |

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

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.records, data?.events);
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

[API reference and types for `philipsEventsDevice`](#api-5)

</details>

<a name="option-5"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsSessionsDevice</summary>

### Profile or device status · Recording or file · `philipsSessionsDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/PHILIPS-PAP.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { philipsSessionsDevice } from 'health-codec/files/philips-pap';

export async function runSensor({ options }) {
  const sensor = philipsSessionsDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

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

**What you should see** · The console shows the reading under `profile`. Look for `kind`, `clock`, `scope`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `kind`, `clock`, `scope`, `files`, `anchors` |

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

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.kind, data?.clock);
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

[API reference and types for `philipsSessionsDevice`](#api-6)

</details>

<!-- end overview -->

Integration ID: `philips-pap`. [Guide](../../../docs/home-health/PHILIPS-PAP.md). [Route inventory](integration.json). [Coverage](../../../evidence/coverage/philips-pap-coverage.json).

`health-codec/files/philips-pap` owns [one PRS1 V2/V3 envelope reader](reader.ts),[independent payload checksums](checksum.ts),[explicit native types/literal selector hints](types.ts),[finite common/native handles](device.ts),[bounded plaintext properties](properties.ts),[lazy exact-path card selection](card.ts) and [selected waveform/oximetry decoding](signals.ts) with [mode-specific I/O types](signal-types.ts). Header checksum and body-only KERMIT/word-expanded MPEG-2 CRC are verified before their respective evidence is delivered. Duplicate/unknown header pairs,interval hints,raw body and original chunk bytes remain native. Properties retain all18 documented aliases,unknown fields,ordered duplicates,conflicts,raw lines/endings and reported identity without assigning an owner or guessing a model.

`../../files/owned-input.ts` supplies the same deadline/abort/late-open/acknowledged-close owner as the other file readers;[one PRS1 connection coordinator](connection.ts) keeps raw and interpreted reads/calibration within that same operation. `../../api/pull.ts` supplies one exclusive finite demand cursor. [Selector admission](selector.ts) is shared before file I/O. Native tools use `.api`. Card paths/sizes/callbacks/extensions are pinned;independent leases wait for native acknowledgement. Encrypted/empty/unknown files and backup candidates remain explicit;no silent backup/radix/session/owner choice is made. No model inference,clock repair,DS2 decryption,prefetch or backend/SDK import is added.

`philipsSignalsDevice('waveform'|'oximetry',profile,options)` and `card.signalsDevice(path,kind,profile)` add selected .005 signed flow/unsigned mask pressure and .006 pulse/SpO2 getters over12 explicit format profiles. Digital+scaled arrays,0.1/0.125 gains,254/255 missing masks,separate SpO2 range evidence,channel-specific partial tails,nominal clock declarations and original chunks remain together. No coalescing,stretching,clipping repair,declared-missing allocation or clinical validity is inferred.

Selected [F0V6 report decoding](reports.ts),[nested settings](report-settings.ts) and [native report types](report-types.ts) add .000/.001 summary/compliance through `philipsReportsDevice`/native connection and `card.reportsDevice`. All32 known tags retain ordered/raw/duplicate data;pressure/ramp/Flex/tubing/humidifier/access fields are typed. Ambiguous EZ-Start,unknown options/statistics and duplicate/conflicting modes are not promoted to guessed configuration or clinical measurements. Unknown outer records fence later relative time;documented deltas and original clock words remain separate from verified session duration.

Selected [F0 events](events.ts) and [event I/O types](event-types.ts) add actual F0V2/F0V4/F0V6 .002 routes with familiar getEvents/profile and the existing authoritative HealthEventBatch. [Shared outer framing](records.ts) now serves reports/events;unknown fixed codes stop while mapped unknowns fence relative time. Exact lag/duration words,1x/2x scaling,signed clock candidates,opaque fields and complete checked chunks remain native. Uncertain variable breathing/pulse duration and average-pressure meaning are not guessed.

Selected [fixed F0 reports](fixed-reports.ts),[fixed settings](fixed-settings.ts),[profile registry](report-profiles.ts) and [profile-specific I/O](fixed-report-types.ts) extend the same report API to F0V2/V3/V4 summary/compliance and F0V5 compliance only. Seven exact combinations use actual file/header family versions. Equipment-on settings retain complete raw bytes,field offsets,nullable absent menu/duration,Series50/60 humidity and conservative pressure/Flex semantics. F0/ASV code-prefixed source offsets are translated to body-relative fields;F0V5 never reads a nonexistent body15;V4 duration uses body16/source17 within its actual24byte record. Clock/clear candidates fence later relative offsets without correction.

Selected [ASV summaries](asv-reports.ts),[ASV settings/alarms](asv-settings.ts) and [profile-specific types](asv-report-types.ts) extend the same report factory to F5V0/V1/V2/V3. Family5/header/version pins,0.1/0.125pressure gains,fixed18/19byte settings versus V3TLV settings/alarms are explicit. Code-prefixed source offsets become body-relative fields. No fabricated mode byte,derived IPAP clamps,forced Flex validity/level2 fallback or unknown alarm units. The [shared TLV cursor/index](tagged-settings.ts) now serves F0 and ASV without merging their conflicting tags. Raw/CRC/source/leases/deadline/clock fences remain under the original owner.

Selected [ASV events](asv-events.ts) and [ASV event types](asv-event-types.ts) extend the same getEvents/profile/native/card handles to all4F5profiles. [Event profile facts](event-profiles.ts) pin exact family/version/gain and explicit active widths;[one canonical event projection](event-batch.ts) serves F0/F5. Timed breaths retain100ms duration bytes and integer-ms end-relative onsets;point lag is not duration. All ASV statistical fields retain native gain/units,absent V0leak and nominal-only120s interval evidence. V3code0F keeps its known delta but unresolved pressure meaning/unprojected onset. Unknown mapped records fence time;fixed unknowns stop.

Selected [ventilator summaries](ventilator-reports.ts),[fixed/TLV settings](ventilator-settings.ts) and [profile-specific I/O/clocks](ventilator-report-types.ts) extend the existing report API to F3V0/V3/V6. Fixed records preserve actual source coordinates/V0inserted prefix,unsigned16pressure words and absolute reported low16times with third-byte/backwards uncertainty,not delta sums. V6 retains separate20tag settings/alarm contracts,0.125pressure/10mL tidal gains and delta timing. F3V3 humidity has its own lossless bit decoder;no no-data fallbacklevel3/bit repair. Contextual AVAPS/backup/Flex,raw candidates/absent menu/unknown alarms and full chunks/source remain together under the same owner.

Selected [F3 interval/timed events](ventilator-events.ts) and [profile-specific interval/event types](ventilator-event-types.ts) complete the F3branch through the same getProfile/getEvents/native/card API. Interval headerType1profiles retain no-prefix16byte aggregates/full16bit pressure words,version-specific counts/alarm masks/candidates/absence and nominal-only120s boundaries. Records have code:null and no synthetic point-event expansion. F3V6normal records retain distinct statistical fields,explicit delta-only alarms,unknown-candidate bytes and shared100ms timed-breath/projection helpers. [Canonical interval/record framing](records.ts) remains bounded and owned with CRC,source,abort/deadline/close/path leases intact.

Selected plaintext baseline6/6 audited with explicit gates. [Session association](sessions.ts)/[I/O types](session-types.ts) add card.sessions()/sessionsDevice() and finite getProfile/native api. All selected CRC/EOF/cleanup,raw bytes/source/candidate clocks retained;no first-wins,implicit merging or verified clinical duration.21new+205focused regressions+12worker HTTP=238checks,25independent session vectors,strict hints and9primary hashes. [Final audit](../../../evidence/audits/philips-format-audit.json) retains format/semantics/DS2decryption/real-acceptance gates. Priority4 Tobii Pro,then EyeLink next.

<!-- generated driver guide -->

## Philips PAP: PRS1 chunk files

`health-codec/files/philips-pap` reads selected **plaintext PRS1 envelope versions 2/3**, properties/card selection, waveform/oximetry, 12family/version report profiles and 10 event/interval profiles. F0V2/V4/V6, F5V0/V1/V2/V3 and F3V0/V3/V6 have their own explicit body types. F0V3 event timing remains ambiguous; F0V5 has no active event parser in the source. [Coverage](../../../evidence/coverage/philips-pap-coverage.json). [Owned integration](README.md).

Original chunks, header/body/CRC bytes, all fields/candidates/unknowns and host ownership remain available. Older F3intervals retain aggregate counts and nominal-only timing without invented point events; timestamped F0/F5/F3V6 records share one canonical event projection. **The selected plaintext baseline is audited6/6 with explicit gates**, including conservative selected session evidence and the final profile/integrity audit. DS2decryption remains unimplemented. A valid decoded envelope does not establish model/firmware, physical or clinical acceptance.

## A few lines to inspect an authorized file

```ts
import { createHealthApi } from 'health-codec/api';
import { philipsPrs1Device } from 'health-codec/files/philips-pap';

const pap = createHealthApi({
  pap: philipsPrs1Device({
    source: {
      targetUserId: 'owner',
      connectionId: 'selected-file-a',
      deviceId: 'selected-pap',
      transport: 'file',
    },
    expected: {
      fileVersion: 3,
      headerType: 0,
      family: 0,
      familyVersion: 6,
      extension: 1,
    },
    open: () => ({ input: authorizedFile }), // Uint8Array,File/Blob,or bounded BinaryFileSource.
  }),
}).device('pap');
await pap.start(undefined); // First header only,including additive checksum and exact pins.
try {
  for await (const reading of pap.stream('profile')) {
    if (reading.status !== 'ok' || !reading.data.profile) continue;
    const chunk = reading.data.profile; // Payload CRC checked before this is emitted.
    saveNativeChunk(chunk, reading.raw.source);
  }
} finally {
  await pap.disconnect();
}
```

`expected` is optional for raw research imports; when supplied, it pins exact `fileVersion`, `headerType`, `family`, `familyVersion`, `extension` and/or `sessionId` on **every** header. Only versions 2/3 and header types0/1 are supported. Byte fields are unsigned 0..255 and sessionId is unsigned 32-bit. Unknown selector keys/undefined values reject before a selected handle opens, including hidden/symbol keys. Null/array selectors also reject rather than being erased by a spread. Literal pins narrow hints, including header layout and CRC algorithm. They do not authenticate a machine or assign a patient.

The `open(input,signal)` callback belongs to trusted host code. Native hosts return `{input,close}` and acknowledge actual cleanup before close resolves. Arbitrary remote filesystem paths and login/account lookup are not accepted. Source owner, device and connection IDs remain host-assigned, even when native session/timestamp fields disagree. Give distinct selected files distinct connection IDs. Do not infer patient/owner identity from session IDs.

## Selected flow,pressure and oximetry

```ts
import { createHealthApi } from 'health-codec/api';
import { philipsSignalsDevice } from 'health-codec/files/philips-pap';

const api = createHealthApi({
  airflow: philipsSignalsDevice('waveform', 'f0v6', {
    source,
    open: () => ({ input: selected005 }),
  }),
  oxygen: philipsSignalsDevice('oximetry', 'f0v6', {
    source,
    open: () => ({ input: selected006 }),
  }),
});
const pap = api.device('airflow');
await pap.start(undefined);

try {
  for await (const reading of pap.stream('profile')) {
    if (reading.status === 'ok' && reading.data.profile) {
      const { flow, maskPressure } = reading.data.profile.channels;
      saveSignals(
        flow,
        maskPressure,
        reading.raw.chunk,
        reading.raw.source,
      );
    }
  }
} finally {
  await pap.disconnect();
}
```

The host supplies the same explicit file `source`/owned `open` as above. `philipsSignalsDevice(kind,profile,options)` registers one selected plaintext signal file. `kind` is `waveform` (.005) or `oximetry` (.006). For card-selected input, use `card.signalsDevice(exactPath,kind,profile,options?)`; it shares the card's exact file pins and exclusive cleanup lease. No properties files or neighboring recordings are automatically opened.

`connectPhilipsSignals(kind,profile,input,options,signal)` is the native equivalent:await `.ready`, then `.read()`, `.metadata()` and `.close()`. Each reading is `{source,chunk,signals,done}`. `chunk` is the same complete checked original envelope/body/CRC as the raw reader; `signals` is a discriminated `PhilipsSignalBatch` with `kind:'philips-prs1-signals'`, `format`, `profile`, `coverage` and mode-specific `channels`. An entirely empty file yields explicit null chunk/signals and done; an empty body with a checked nonempty header yields empty channel arrays and short coverage. No public decoder trusts a caller-supplied 'verified' flag.

| Kind | Typed common getters | Native channels |
| --- | --- | --- |
| `waveform` | `getRespiration()`, `getPressure()`, `getProfile()` and matching streams | `flow`, nullable `maskPressure` |
| `oximetry` | `getHeartRate()`, `getOxygenSaturation()`, `getProfile()` and matching streams | `pulse`, `oxygenSaturation` |

A metric getter returns its `PhilipsSignalSeries` or null; its unchanged `raw` reading includes **all peer channels** and the original checked chunk. `getProfile()` returns the complete batch and is convenient when consuming peers together. All getters/native reads share one cursor. A second getter advances to the next chunk; it does not replay the same samples. Concurrent demand rejects busy; early iterator return releases its reader without prefetch. Checked final chunks end finite streams without another pull. There is no PPG, sleep, AHI or event inference from these signals.

`philipsSignalProfiles` is a frozen object tree of source-format facts, not a model/firmware compatibility whitelist:

| Profiles | Header family/version | Mask-pressure gain |
| --- | --- | --- |
| f0v2, f0v3, f0v4, f0v5, f0v6 | 0 /2, 3, 4, 5, 6 | 0.1 |
| f3v0, f3v3 | 3 /0, 3 | 0.1 |
| f3v6 | 3 /6 | 0.125 |
| f5v0, f5v1 | 5 /0, 1 | 0.1 |
| f5v2, f5v3 | 5 /2, 3 | 0.125 |

The selected profile fixes family/version, interval headerType1 and extension5/6 on every chunk. Optional `expected` pins can additionally narrow fileVersion/sessionId; contradictory profile pins reject before opening. Literal kind/profile/version hints propagate through common/native/card methods. Some models report usage only or do not export every channel; these format entries do not claim such models can produce missing data. Encrypted DreamStation2 wrappers are still unsupported even if their decrypted content uses a familiar family.

Selected layout admission requires positive interval count/seconds, one or two ordered waveform descriptors (kinds0[, 1]), exactly two oximetry descriptors (kinds0, 1), positive per-channel byte counts, V3 sampleBitsHint8 and trailing byte 0. Oximetry requires one byte per channel per interval. Other hints/extra channels/bit widths remain readable with the raw envelope API, which preserves them without interpretation; the selected signal adapter rejects them. Family3 interval-header .002 event files are not mistaken for waveforms. The original CRC is verified before any signal batch is delivered. Every later chunk rechecks layout and budgets, including when `consistency:'per-chunk'` is explicitly used.

### Channel data and missing values

Each channel has `role`, `channelIndex`, original `descriptor`, `digital`, calibrated Float64 `values`, explicit `unit`, `gain`, zero `offset`, presence/range masks, `timing` and native payload `layout` geometry:

| Channel | Digital/calibration | Unit and marker policy |
| --- | --- | --- |
| flow | Int8 two's-complement,-128..127, gain1 | L/min; no implicit filtering, smoothing or clipping |
| maskPressure | Uint8, 0..255, selected gain0.1 or 0.125 | cmH2O; one-channel flow returns null pressure, not zero samples |
| pulse | Uint8, gain1 | bpm; 0..253 retained as present, 254/255 missing |
| oxygenSaturation | Uint8, gain1 | %; 0..253 retained as present, 254/255 missing; present values101..253 also have an out-of-range flag |

Oximetry `present` is an equally sized Uint8Array, 1 for a source-present value and 0 for 254/255. Original marker bytes remain in `digital`; calibrated `values` have NaN at the same positions. No samples/indices are dropped. SpO2 `outsideExpectedRange` is a separate equally sized mask for present values above100; those values are not clamped or silently treated as missing. Pulse253 remains present, as documented by the loader. Waveform masks are null; only SpO2 has an out-of-range mask. These masks describe source markers/range expectations, not clinical validity.

The pinned loader notes that F5V3 900X firmware1.0.1 may clamp pressure at 127 before export, with a later firmware fix. This reader preserves exported values; it does not extrapolate/recover clipped pressure or infer firmware from the trace.

### Partial intervals,clocks and compute bounds

Interleaving is by channel blocks per declared interval, not by a universal sample-pair rule. Different channel widths are retained. For example, 5flow bytes then2pressure bytes repeat each interval. A short final block may give channels different observed lengths. Decoder output retains every actual byte and its channel-specific tail; bytes beyond declared interval capacity reject. `coverage` reports payload/expected bytes, bytesPerInterval, declared/complete/whollyAbsent interval counts, partialIntervalBytes, complete/short state, nominalDurationSeconds and exact derived-array bytes. No missing intervals are padded or allocated. Complete means byte-count agreement within this selected layout, not whole-session or physiological validity.

Channel `timing` keeps `originRawSeconds` as the original unsigned timestamp word, `intervalSeconds`, `samplesPerInterval`, `observedSamples`, `declaredSamples`, and nominal rate/step from the header. `basis:'header-interval-declaration'` and `verifiedElapsedSeconds:null` explicitly avoid claiming a measured cadence or verified duration. A short body is **not stretched across the entire declared duration**. No per-sample wall-clock arrays, UTC/epoch/timezone/DST repair, clock-drift shift, neighbor coalescing or session-ID-based filtering occurs. Chunk boundaries, session changes and raw timestamp changes remain visible for later session analysis.

New `maxSamples` defaults/hard-caps at 65535 actual digital values total per chunk. `maxDecodedBytes` defaults to 1 MiB with hard 8 MiB and counts digital+Float64 arrays plus oximetry masks; original chunk/metadata/JS heap/wire overhead are separate. Header-declared body length is checked against these bounds before sample allocations or body reads at setup; every demanded chunk repeats the check. Existing file/chunk/header/count/time/close limits still apply. Allocations follow actual payload length, never potentially billions of declared missing samples. Deinterleaving walks native channel blocks directly without per-sample division/modulo, temporary slices or padded intervals. Work is linear in one bounded chunk and happens on demand.

CRC, deinterleaving and calibration run inside the **same canonical owned operation**, including its deadline/abort/close behavior. `connection.ts` coordinates both raw and interpreted readers over the existing parser and `files/owned-input.ts`; there is no second acquisition loop/owner/container decoder. The optional existing acquisition-worker HTTP server moves this work off the caller's UI thread; browser imports do not start a worker or install a backend automatically. Actual worker transport preserves Int8/Uint8/Float64 arrays, NaN masks, source ownership and original bytes.

## F0V6 summary,settings and compliance

```ts
import { createHealthApi } from 'health-codec/api';
import { philipsReportsDevice } from 'health-codec/files/philips-pap';

const pap = createHealthApi({
  pap: philipsReportsDevice('summary', 'f0v6', {
    source,
    open: () => ({ input: selected001 }),
  }),
}).device('pap');
await pap.start(undefined);

try {
  for await (const reading of pap.stream('profile')) {
    if (reading.status === 'ok' && reading.data.profile) {
      for (const record of reading.data.profile.records) {
        if (record.kind === 'settings')
          saveReportedSettings(record.settings, reading.raw.source);
      }
      saveOriginalChunk(reading.raw.chunk);
    }
  }
} finally {
  await pap.disconnect();
}
```

Use `compliance` for .000 or `summary` for .001. `card.reportsDevice(exactPath,kind,'f0v6',options?)` adds the same adapter to host-selected card handles without reading properties/siblings. `connectPhilipsReports(kind,'f0v6',input,options,signal)` exposes native `.ready`, `.metadata()`, `.read()` and `.close()`. A reading is `{source,chunk,report,done}`; common `getProfile()`/profile streams return `report` and retain the full reading as `raw`. Settings are **reported configuration**, not measured mask pressure, sleep, clinical events or prescribed adjustments. Only profile is registered by this adapter; native tools stay on `.api`.

The **f0v6** report profile fixes normal-v3/fileVersion3/headerType0/family0/familyVersion6 and extension0/1. The same `philipsReportProfiles` registry now also contains the fixed F0V2/V3/V4/V5 layouts described below. Optional expected sessionId pins still narrow native hints; contradictory/unknown/undefined pins reject before opening. F3/F5 formats are never fed into F0 parsers; selected ASV F5 summaries use the separate decoder below, and F3 intervals/events use their own decoder below. The 12report profiles select exact kinds/layouts, not a model/firmware whitelist. Plaintext F0V6 content does not enable encrypted DreamStation2 wrappers or prove a model/firmware identity.

### Header-declared outer records

The normal-v3 header supplies `(code,bodyLength)` pairs. Each body record starts with one code byte followed by exactly its declared body length. The parser rebuilds this map for **every chunk**, because sizes can change even within one device/file. Duplicate header codes reject as ambiguous, including identical duplicates; the raw envelope reader remains available for original evidence. Missing maps, overrunning records and short known records reject the decoded chunk. Header/payload CRC behavior remains the same as the canonical reader. Setup reads/checks the first header/profile/map admission only; body interpretation waits for consumer demand and matched CRC.

Selected source byte floors are 51body bytes for summary and 82for compliance, matching the pinned loader's admission. These floors do not prove a complete session or understood statistics. An empty whole file has explicit null report/done behavior; an empty/short checked report body fails this selected adapter and remains accessible through the raw envelope reader.

Every `PhilipsReportRecord` has `index`, `code`, `headerPairIndex`, `payloadOffset`, `length`, complete `raw`, `data`, undecoded `extension` and a discriminated `kind`. These are views into the one checked original chunk, not re-encoded copies. Header pair order, unknown body records, extensions and multiple settings records remain visible.

| Summary code | Compliance code | Selected interpretation |
| --- | --- | --- |
| 0 | 0 | Summary equipment-on; compliance equipment-on **candidate**, reflecting the reference's uncertainty. Original status byte/suffix retained; no time reset inferred. |
| 1 | 1 | Nested settings TLVs below. |
| 2 | 2 | Equipment-off, u16 little-endian delta seconds; other bytes remain extension evidence. |
| 3 | 3 | Mask-on, delta plus two native humidifier bytes. |
| 4 | 4 | Mask-off, delta seconds. |
| 9 | — | Elapsed-time delta. |
| 10 | 6 | Humidifier change, delta plus two humidifier bytes. |
| 11 | — | CPAP-Check interval, documented delta with remaining data opaque. |
| 5/6/7/8/12/13/14 | 7 | Known opaque blocks; no invented pressure statistics, OA/H/AHI counts or usage totals. No delta advancement in the reference. |
| — | 5 | Unclassified known code; preserved opaque and treated as an unknown timing effect. |
| other mapped codes | other mapped codes | Preserved opaque using explicit header size; unknown timing effect. A zero-length unknown outer body still advances past its code byte. |

Timed records expose native `deltaSeconds`, `knownDeltaSumSeconds`, nullable `relativeSeconds` and optional decoded humidifier fields. `report.timeline` retains `originRawSeconds`, `clock:'native-chunk-relative-delta-seconds'`, the sum of documented deltas, `relativeOffsetsComplete`, `unknownRecordIndices` and `verifiedSessionDurationSeconds:null`. Once an unknown timing-effect record appears, later `relativeSeconds` stays null; documented deltas continue to accumulate separately. No reset, skip or hidden clock repair restores confidence. These are source-relative record offsets, not UTC dates, verified therapy duration, sleep time or reconstructed mask-on sessions. Records/chunks are not sorted, coalesced or linked by matching filenames/session IDs.

### Nested settings and complete native preservation

For F0V6, `record.settings` has `layout:'tlv'` and contains exact `raw`, ordered `entries`, a null-prototype `byCode` map from code to **all entry indices**, `duplicateCodes` and conflict-aware original mode declarations. `byCode[code]` can be undefined. Repeated settings never collapse into a last-wins current-configuration object. Each entry has `index`, `code`, relative `offset` within the settings slice, `length`, complete tag/length/data `raw`, `data`, undecoded `extension` and discriminated `value`.

Known tags enforce their minimum data widths; overlong known tags keep suffix bytes. Unknown tags retain complete data, including a zero-length unknown TLV as structural evidence. A one-byte tail, short known value or length overrun rejects; the source's permissive trailing-byte behavior is not used to hide malformed suffixes. Length 0 is never accepted for a known one-or-more-byte setting. Multiple settings blocks share one per-chunk settings budget.

`philipsReportSettingCodes` provides the 32 documented tag IDs as a frozen object tree:

| Tags | Typed fields / explicit limits |
| --- | --- |
| 00 | `mode`:native 0CPAP, 1bilevel, 2AutoCPAP, 3AutoBilevel, 4CPAP-Check; unknown values retain digital with null mode. |
| 0A | `cpap-pressure`, reported pressure byte. |
| 0C | `cpap-check-pressure`, minimum/maximum/initial bytes. |
| 0D | `auto-cpap-pressure`, minimum/maximum. |
| 0E | `bilevel-pressure`, EPAP/IPAP plus their unmodified arithmetic difference for pressure support. Reversed values remain a negative difference; no clamp. |
| 0F | `auto-bilevel-pressure`, EPAP minimum/IPAP maximum/support minimum/maximum. |
| 10 | `auto-trial`, native duration days and pressure minimum/maximum; does not rewrite device mode. |
| 2A /42 | `ez-start`, original byte with enabled:null and ambiguous-in-reference explanation. The reference comments describe both0/80 as potentially enabled; we do not invent a boolean. |
| 2B /2C /2D | Explicit ramp type (0linear/80SmartRamp, else null), native minutes and pressure. Missing2B does not silently create Ramp+ or any default. |
| 2E /30 | Context-dependent Flex mode and original level. Unknown/incompatible context remains null. |
| 2F /36 /39 | Flex/mask-resistance/tubing locks as native flag entries. |
| 35 | Two native humidifier bytes, decoded below. |
| 38 | Native mask-resistance level, not a measured resistance. |
| 3B /40 /46 | Native tubing type, documented diameter22/15/12mm when recognized. Type2 has heated:true; type4 keeps heated:null because the cited context is tentative. Unknown types stay null. |
| 3C /3E /3F | Optional-screen/auto-on/auto-off flags. |
| 45 | Humidifier target time:0off, 1auto, 40..100 in 5-unit steps produce4..10 hours; others retain unknown/null hours. Sentinels do not become0/0.1 hour durations. |
| 4A /4B | Patient-controls/data-access flags, kept as their own native settings. They do not synthesize duplicate Flex-lock or display measurements. |
| 01 /43 /44 /48 | Recognized **opaque** options:complete bytes retained, without promoting tentative bits/meaning. |
| other tags | Opaque, knownCode:false. |

Pressure fields retain `digital`, calibrated `value`, gain0.1 and unitcmH2O. Pressure support is explicitly a derived native-byte difference. All reported configuration values remain unmodified even outside expected clinical ranges; this decoder does not choose safe settings or prescribe values. Flag `enabled` is only false for 00, true for 80, and null for other bytes. Raw bytes are always authoritative.

Mode declarations have absent/single/repeated-identical/conflicting states; contradictory modes have no preferred digital/mode. Flex interpretation uses only an unambiguous recognized mode **already declared in the same settings slice**. No later mode retroactively labels earlier Flex entries. Compatible mappings include C-Flex/C-Flex+/A-Flex/Bi-Flex/RiseTime/P-Flex; unknown or incompatible combinations stay null. Original device mode is not rewritten for Auto-Trial. Settings in separate slices are not silently merged into a current-mode state.

Humidifier decoding is shared by tag35, mask-on and humidifier-change records. `PhilipsHumidifierV3` preserves original two bytes, mode code/fixed/adaptive/heated-tube/passover/absent/error-or-null, present-or-null, independent `humidityLevel`, `tubeHumidityLevel`, `tubeTemperatureLevel`, nullable active level, both reserved low-bit pairs, agreement and range flags. Conflicting humidity levels are not forced equal. Unknown modes6/7 do not imply presence or active settings. Levels are encoded integers, not physical humidity/temperature measurements or degrees. No value is clamped or repaired.

### Bounded decoding and typed server use

`maxRecords` defaults to 16384outer records/chunk with hard 65535. `maxSettings` defaults to 4096nested settings/chunk with hard 32767, total across every settings slice. Both are positive safe integers checked before opening. Native file/chunk/header limits still apply. Raw data uses bounded zero-copy views of a checked chunk; metadata/entry objects remain bounded by both record counts and native 16-bit block length. Parsing is linear in actual bytes/records, without background reads, polling, global model lookups or allocations for missing settings. Shared lookup tables are created once.

The existing PRS1 connection coordinator keeps CRC, outer framing, nested parsing and calibration inside one canonical owned deadline/abort operation. Common/native/card getters share one cursor, acknowledged close, late-open cleanup and quarantine rules. The optional acquisition-worker HTTP server uses these exact adapters; typed arrays, null values, duplicates, opaque records and ownership survive transport. No SDK/backend is downloaded or loaded by import. JSON/NoSQL storage can persist the resulting structure plus original chunk/source; it is not a second wire/storage format or a substitute for source provenance.

## Older fixed F0 reports and settings

The **same report API** now accepts actual native profiles `f0v2`, `f0v3`, `f0v4` and `f0v5`:

```ts
const api = createHealthApi({
  systemOne: philipsReportsDevice('summary', 'f0v2', {
    source,
    open: () => ({ input: selected001 }),
  }),
  sixtySeries: card.reportsDevice('P0/00000010.001', 'summary', 'f0v4'),
  dorma: card.reportsDevice('P0/00000010.000', 'compliance', 'f0v5'),
});
const pap = api.device('systemOne');
await pap.start(undefined);

try {
  const reading = await pap.getProfile();
  if (reading.status === 'ok' && reading.data.profile) {
    for (const record of reading.data.profile.records) {
      if (record.kind === 'equipment-on')
        saveSettings(record.settings, reading.raw.source);
    }
  }
} finally {
  await pap.disconnect();
}
```

| Actual profile | Header requirements | Selected kinds |
| --- | --- | --- |
| f0v2 | fileVersion2, normal header, family0/version 2 | summary .001 and compliance .000 |
| f0v3 | fileVersion2, normal header, family0/version 3 | summary .001 and compliance .000 |
| f0v4 | fileVersion2, normal header, family0/version 4 | summary .001 and compliance .000 |
| f0v5 | fileVersion2, normal header, family0/version 5 | compliance .000 only |
| f0v6 | fileVersion3, normal header, family0/version 6 | summary .001 and compliance .000, as above |

There are **seven older profile/kind combinations**, plus the two F0V6 combinations. `PhilipsReportProfileFor<kind>` limits hints accordingly; F0V5 summary rejects before host opening. No separate older-format factory or compatibility alias is added. Literal profile/kind/session pins propagate through native/common/card methods and metadata. Actual F0V3 report headers remain F0V3; properties advertising version 3 never rewrite a version 2 header. Actual F0V3 **events** still have their separate unresolved duration contract.

These report formats embed settings in **equipment-on record0**, rather than a standalone settings TLV record. `record.settings` therefore has `layout:'fixed'`, `encoding:'f0v23'|'f0v45'`, exact full equipment-on `raw`, real `fieldOffsets`, `uninterpretedOffsets`, native mode/pressure slots, ramp, Flex, humidifier, menu/options and presence-aware duration fields. There are no fabricated TLV code IDs, entry lengths or `byCode` dictionary for fixed bytes. `PhilipsReportSettings<profile>` gives the appropriate actual encoding; F0V6 remains `layout:'tlv'`. For dynamic-profile code, narrow settings by layout before using encoding-specific fields.

### Exact fixed record framing

All lengths below exclude the record's code byte. Only active, source-backed cases are admitted. Unknown or commented-out cases stop instead of becoming zero-length/default records.

| Profile/kind | Equipment-on | Equipment-off | Mask-on | Mask-off | Additional admitted codes |
| --- | --- | --- | --- | --- | --- |
| F0V2/V3 summary | 15 | 5 | 2 | 33 | 5clock candidate(4 bytes), 6clear candidate(0 bytes) |
| F0V2/V3 compliance | 13 | 5 | 2 | 2 | None |
| F0V4 summary | 24 | 7 | 7 | 36 | 4elapsed(2), 5clock candidate(4), 6clear candidate(0), 7humidifier change(4), 8CPAP-Check interval(11) |
| F0V4 compliance | 24 | 7 | 4 | 2 | 6clear candidate(0), 7humidifier change(4) |
| F0V5 compliance | 15 | 7 | 4 | 15 | 5clock candidate(4), 7humidifier change(4) |

Codes1/2/3 mean equipment-off/mask-on/mask-off here, unlike F0V6. Framing uses the existing shared `records.ts`; headerPairIndex is null. The actual chunk CRC is checked before interpreting records. Source-delimited zero-byte clear candidates still advance by their code byte. A partial EOF record or unknown fixed code rejects the decoded chunk without resynchronization. Raw envelope access remains available for exact evidence.

Timed records use u16 little-endian delta seconds, including long65535 second elapsed records. No minute rounding or one-second repair is applied. Mask-off tails retain opaque statistics; tentative pressures/counts/AHI are not promoted. Series50 humidifier metadata appears in equipment-off, while Series60 metadata can appear in mask-on and humidifier-change. Sparsely decoded record extensions preserve the remaining unknown bytes even when humidifier fields occur later in the record.

Clock-adjustment candidates preserve a full unsigned `timestampWord`, not an inferred epoch or correction. Clear candidates preserve a zero-byte native record, not proof that user data was deleted. Both fence relative time for later records in the chunk. Known delta sums continue as evidence; there is no reset, UTC conversion, night merge or verified duration assertion.

### Settings boundaries and native fields

The decoder is bounded to each actual equipment-on record. The primary F0 fixed-settings helpers receive the **whole code-prefixed payload**. All documented fields here use body-relative offsets after that code; source offset 2 is body1. A follow-up ASV audit exposed and corrected an earlier one-byte shift in these F0 projections and independent fixtures. Regression anchors now compare decoded mode/pressure directly with the source-coordinate payload offsets.

- F0V2/V3 compliance has 13body bytes. Source reserved index13 is body12 and is present; it remains uninterpreted. Summary has 15body bytes; all uninterpreted tail bytes remain visible.
- F0V4's source duration index17 is body16, inside its actual24 byte equipment-on body. It remains raw duration evidence, without a reserved-zero assertion or a read into adjacent data.
- F0V5's source short prefix includes fields through source index12/body11. Body12/13/14 remain opaque. Menu and auto-trial duration stay null; the reference's separate body15diagnostic is beyond the actual15 byte record and is never read.

`fieldOffsets`/`uninterpretedOffsets` are relative to equipment-on data. They are frozen shared layout arrays, not rebuilt for each record. Menu/reserved/ramp/options bytes are never filled with synthetic zeros. Repeated equipment-on/settings declarations stay ordered as separate records, without a last-wins current configuration.

| Field | Selected interpretation |
| --- | --- |
| Device mode | F0V2/V3 body1:0CPAP/1bilevel/2AutoCPAP/3AutoBilevel. F0V4/V5 body1:00CPAP/20bilevel/40AutoCPAP/60AutoBilevel/80AutoTrial/A0CPAP-Check. Unknown bytes retain raw digital and null mode. |
| Pressure slots | Native minimum/maximum/support bytes retained separately with 0.1cmH2O calibration. Fixed bilevel support is the unmodified signed IPAP-minus-EPAP difference. |
| Auto-bilevel | Encoded EPAP minimum/IPAP maximum/support maximum retained. F0V2/V3 has **no encoded support minimum**, so it stays null; the reference's assumed2cmH2O and unconfirmed derived extrema are not invented. F0V4/V5 preserves an explicitly encoded support minimum, including zero. |
| CPAP-Check | Both candidate slots remain visible; selectedPressure stays null instead of choosing a slot using a zero/nonzero heuristic. |
| Ramp | Native minutes, pressure and enabled-by-nonzero-time flag retained. A disabled ramp does not erase its encoded pressure byte. |
| Flex | Original enabled/lock/plain/rise/plus/level/reserved bits. Compatible known modes yield C-Flex/C-Flex+/A-Flex/Bi-Flex/RiseTime or the separate F0V5 Flex label. Unexpected combinations remain null; flags are never silently rewritten. |
| Menu | Actual resistance/control bytes and native masks, including unknown bits. F0V2/V3's tentative hose15 bit is retained, but hoseDiameterMillimeters stays null. F0V4's source-backed15/22mm mapping and tubing-lock bit are exposed. F0V5 menu is null. |
| Auto-Trial | F0V4 retains actual body16 (source17) as autoTrialDurationRaw, and exposes days only when the native mode is AutoTrial. Other profiles have null duration fields. No mode is rewritten based on this byte. |
| Options | F0V4/V5 body6 (source7) is kept as optionsByte, without a guessed Opti-Start boolean. |

### Series50 and Series60 humidifier encodings

`PhilipsHumidifier50` has `layout:'series50'`, original raw byte, encoded present bit, humidity level, nullable active level, unknown bits and range evidence. Absent devices do not force the underlying level byte to zero.

`PhilipsHumidifier60` has `layout:'series60'`, both original bytes, independent humidity level/tube-humidity candidate/split tube-temperature level, and original Classic/adaptive/heated/no-data/unknown/reserved bits. The tube-humidity mask is explicitly a candidate because the reference calls it tentative. No encoded level is a measured physical humidity or temperature.

No-data retains present:null, mode:null and activeHumidityLevel:null; it does not fabricate SystemOne mode/level3 or authenticate physical disconnection. Heated/adaptive conflicts remain visible instead of clearing a supposedly spurious heated-tube bit. Heated plus Classic follows the documented heated precedence while retaining Classic's original bit. No-data, conflicts and unknown mode bits never get repaired into a preferred configuration. Raw levels and range flags remain available independently.

The existing maxRecords/owned deadlines/close/lease limits apply. `maxSettings` counts actual TLV entries for F0V6 or decoded fixed byte fields across **all** equipment-on records for older profiles (10 fields for F0V2/V3, 14for F0V4, 11for F0V5). Bounds are checked before field allocations; there is no allocation for absent settings. No backend/SDK/thread starts at import. Optional acquisition-worker HTTP uses the exact same adapters and preserves fixed layouts, nullable fields, raw bytes and source ownership.

## ASV F5 summary,settings and alarms

Use the same report factory and generic `getProfile()` handle. The selected profile pins **actual header family5**, not a model or properties alias. `compliance` is not a selected ASV format and rejects before opening. Reported settings never add measured-pressure, ventilation or sleep getters.

```ts
import { createHealthApi } from 'health-codec/api';
import { philipsReportsDevice } from 'health-codec/files/philips-pap';

const pap = createHealthApi({
  pap: philipsReportsDevice('summary', 'f5v2', {
    source,
    open: () => ({ input: authorizedFile }),
  }),
}).device('pap');
await pap.start(undefined);

try {
  for await (const reading of pap.stream('profile')) {
    if (reading.status === 'ok' && reading.data.profile)
      saveReport(
        reading.data.profile,
        reading.raw.chunk,
        reading.raw.source,
      );
  }
} finally {
  await pap.disconnect();
}
```

Native `connectPhilipsReports('summary',profile,input,options,signal)` retains `ready/metadata/read/close`; card `reportsDevice(exact001Path,'summary',profile)` retains the same explicit file/size/owner/lease behavior. Each native reading is `{source,chunk,report,done}`. `report.records` is ordered with code/index/body/raw/extension/headerPairIndex; full original chunk/CRC/source stay in `raw`. Fixed `headerPairIndex` is null; F5V3 has its actual mapped pair index. Each demand consumes one checked chunk with no prefetch or background backend. Start checks the header; body CRC and semantics are checked only on demand.

| Profile | Actual header | Settings layout | Encoded pressure gain |
| --- | --- | --- | --- |
| `f5v0` | File2, normal0, family5/version 0, extension1 | Fixed equipment-on, 18body bytes; Series50 humidity | 0.1cmH2O |
| `f5v1` | File2, normal0, family5/version 1, extension1 | Fixed equipment-on, 19body bytes; Series60 humidity | 0.1cmH2O |
| `f5v2` | File2, normal0, family5/version 2, extension1 | Fixed equipment-on, 19body bytes; Series60 humidity | 0.125cmH2O |
| `f5v3` | File3, normal0, family5/version 3, extension1 | Standalone TLV settings, standalone TLV alarms; V3 humidity | 0.125cmH2O |

These are format profiles, not vendor-wide product/firmware acceptance. `PhilipsReportSettings<'f5v2'>`, record unions and common/native/card hints carry the exact gain, humidity layout and settings encoding. `PhilipsAsvPressure<profile>` includes native `digital`, scaled `value`, literal `gain` and `unit:'cmH2O'`. The existing F0 pressure types keep their0.1gain hints.

### Fixed F5V0/V1/V2 records

Only active source cases have widths. Body sizes exclude the code byte:

| Code | Meaning | F5V0 | F5V1 | F5V2 |
| --- | --- | --- | --- | --- |
| 0 | Equipment-on plus settings | 18 | 19 | 19 |
| 1 | Equipment-off | 4 | 7 | 7 |
| 2 | Mask-on | 3 | 5 | 5 |
| 3 | Mask-off plus opaque native statistics | 31 | 32 | 34 |
| 5 | Clock-adjustment candidate | 4 | 4 | 4 |
| 6 | Clear candidate | 0 | 0 | 0 |
| 7, 8 | Elapsed delta | 2 | 2 | 2 |
| 9 | Humidifier-change | Unsupported | 4 | 4 |

Code 4 and all unknown fixed codes reject; zero in a reference width table is not permission to guess a record. Equipment-off/mask/elapsed/humidifier records sum exact unsigned LE16delta seconds. F5V0 equipment-off has a Series50 byte atbody3; F5V1/V2 humidifier-change has Series60 bytes atbody2/3. Tentative mask-on pressure/humidity and mask-off statistics remain original extensions. A clock candidate retains the exact unsigned 32 word; clock and clear candidates fence subsequent `relativeSeconds`, while known delta sums continue. They do not repair time or establish UTC/session duration. Empty checked fixed bodies produce empty reports; empty files have null report.

The reference fixed-settings function receives the **entire code-prefixed payload**, whereas our settings `raw` starts after that code. Therefore source offset 2 is settings body offset 1. This distinction is tested with unique byte patterns; no next-record byte is borrowed.

| Fixed settings body offsets | Output |
| --- | --- |
| 0 | Equipment-on digital/unknown byte, also retained in `uninterpretedOffsets` |
| 1..5 | `maximumPressure`, `epapMinimum`, `epapMaximum`, `supportMinimum`, `supportMaximum` |
| 6..8 | Backup mode, rate, inspiration bytes |
| 9..10 | Ramp minutes and scaled pressure; encoded pressure retained even when ramp is off |
| 11 | Complete Flex validity/lock/rise/level/reserved bits |
| 12 (V0), 12..13 (V1/V2) | Series50/60 humidifier using the same lossless scalar decoders as older F0 |
| 13..14 (V0), 14..15 (V1/V2) | Menu resistance/tubing/control bits, including unknown bit masks |
| 15..17 (V0), 16..18 (V1/V2) | Apnea, low-minute-ventilation and disconnect alarm bytes |

`layout:'fixed',encoding:'f5v012'` retains the full body and actual field offsets (17forV0, 18forV1/V2). No therapy-mode byte exists, so `mode:{digital:null,mode:null,format:'asv'}` describes that absence. Encoded pressure slots are exposed without calculating/clamping IPAP extrema; `inferredIpapMinimum/Maximum` remain null.

Backup bytes 0/1/2 mean off/auto/fixed for these older profiles. Native rate/inspiration bytes always remain; only fixed backup exposes `rateBpm` and `timedInspirationSeconds` (0.1s gain). Out-of-reference-range4..29 bpm or 0.5..3.0s and nonzero auto parameters are flagged, not clamped. Flex preserves all 256raw values:V1 `0x08` does not become an invented level2; V2 does not force the validity bit on from one observed example. Tentative/invalid combinations have nullable interpreted mode and `referenceAmbiguous:true`, with all bits/levels intact.

Fixed alarm bytes preserve their exact digital values and nonzero enabled indication. Confirmed apnea1/3 map to 10/30 seconds; disconnect1/2 map to 15/60 seconds. Zero is off; unknown codes have null seconds. Low-minute-ventilation remains digital with null seconds because the selected source does not establish its unit; nonzero values outside20..99 are separately flagged. This is reported configuration, not a measured clinical alarm event.

### F5V3 tagged settings and alarms

F5V3 uses per-chunk header maps, never fixed F5V0/V1/V2 widths. Duplicate map codes reject. Body floors are 0:1, 1:0, 2:9, 3:4, 4:2, 5:4, 6:30, 7:2, 8:4, 9:9. Settings remain variable-length despite the source's advisory53 byte setting size; the selected aggregate source body floor is 63 bytes. The source's75 byte warning is not promoted to a hard floor. All outer/nested lengths are bounded before field reads.

`PhilipsAsvTaggedSettings` has the same ordered/raw `entries`, null-prototype `byCode` lists, `duplicateCodes` and absent/single/repeated-identical/conflicting mode evidence as F0, with its **own ASV value union**. A shared bounded TLV cursor handles structural rules without sharing conflicting tag meanings. Known minima are strict; unknown zero-length TLVs and extensions remain lossless; one-byte tails/overruns reject. `philipsAsvSettingCodes` exposes16active source tag facts:

| Tag | ASV value |
| --- | --- |
| 00 | Mode 0=ASV, other codes null; missing/conflicting declarations never default to ASV |
| 01 | Opaque options; no guessed Opti-Start flag |
| 0A | Five encoded pressure slots, 0.125gain; no inferred IPAP sum or maximum clamp |
| 14 | Three backup bytes; 1auto/2fixed, 0unknown for this profile; fixed expected4..16 bpm/1.2..3.0s with separate range evidence |
| 2B, 2C, 2D | Ramp type, minutes and 0.125gain pressure; unknown type remains null |
| 2E | Separate mode/level bytes:0Bi-Flex, 20rise-time; raw level and range evidence retained |
| 2F | Opaque source lock candidate; no F0 flex-lock interpretation |
| 35 | Shared V3 humidity bits/levels/reserved/range evidence |
| 36, 38 | Mask-resistance lock and level |
| 39 | Opaque source field; no F0 tubing-lock meaning |
| 3B | Source tubing0=22mm, 1=15mm, 2=15mmheated, other codes null |
| 3C | Optional screens, strict00/80flag |
| 3D | Auto-on, strict00/80flag; F0's3Ecode is not aliased |

Equipment-on 0 retains its digital byte; settings1 and alarms9 retain separate native record types. Alarm9 is its own bounded TLV record:tag0apnea (0off, 4=40 seconds), tag1low-minute-ventilation (0off/1..3native values, unit unresolved), tag2disconnect (0off, 1=15 seconds, 2=60 seconds). Unknown values/tags, duplicates, extensions and original records remain available. No last-wins alarm configuration is generated. Settings and alarm entries share the same per-chunk `maxSettings`budget.

Equipment-off2, mask-on 3, mask-off4 and humidity-change8 have documented LE16deltas; 3/8 decode V3 humidity atbody2/3. Source pressure/patient statistics5/6 remain opaque with `timeEffect:'none-in-reference'`. Sized code 7 has no active source semantic case, so it stays unknown and fences time, as does any other mapped unknown code. Known delta sums remain separate, subsequent offsets stay null, and no session duration, AHI, diagnosis or clinical settings validity is inferred.

## Selected F0 event files

```ts
import { createHealthApi } from 'health-codec/api';
import { philipsEventsDevice } from 'health-codec/files/philips-pap';

const pap = createHealthApi({
  pap: philipsEventsDevice('f0v6', {
    source,
    open: () => ({ input: selected002 }),
  }),
}).device('pap');
await pap.start(undefined);

try {
  for await (const reading of pap.stream('events')) {
    if (reading.status !== 'ok') continue;
    const batch = reading.data.events; // Existing authoritative HealthEventBatch.
    saveEvents(
      batch.data.events,
      batch.raw,
      reading.raw.source,
      reading.raw.chunk,
    );
  }
} finally {
  await pap.disconnect();
}
```

`philipsEventsDevice(profile,options)` exposes `getEvents()`, `getProfile()` and matching finite streams. `card.eventsDevice(exact002Path,profile,options?)` pins the same selected file/source/lease. Native `connectPhilipsEvents(profile,input,options,signal)` has `.ready`, `.metadata()`, `.read()` and `.close()`. Every native reading is `{source,chunk,eventBatch,done}`. The complete original checked chunk, all records/unknown extensions and host owner/device IDs remain together. Both common getters/native reads share **one advancing cursor**, with no replay, prefetch or separate event loop.

`philipsEventProfiles` deliberately distinguishes actual native headers:

| Profile | Required envelope | Framing and interpretation |
| --- | --- | --- |
| f0v2 | fileVersion2, normal header, family0/version 2, extension2 | Explicit fixed sizes; pressure-adjustment code 2; periodic-breathing/large-leak duration word uses 1 second units. |
| f0v4 | fileVersion2, normal header, family0/version 4, extension2 | Explicit fixed sizes; pressure-adjustment code 1; periodic-breathing/large-leak duration word uses 2 second units. |
| f0v6 | fileVersion3, normal header, family0/version 6, extension2 | Per-chunk header-map sizes; pressure-adjustment code 1; periodic-breathing/large-leak duration word uses 2 second units. |

Optional `expected` pins cannot contradict the selected profile. Actual F0V3 event duration semantics remain unresolved in the audited reference; properties reporting F0V3 do not silently rewrite an actual F0V2 header or enable a F0V3 alias. F3/F5 events use separate formats under the same factory; F3V0/V3 .002 interval records are not sent through the normal-header decoder.

Reports/events now share `records.ts` for bounded outer-record framing. F0V6 header maps are rebuilt per chunk, duplicates reject, and unknown size-declared records remain opaque. Older fixed-size unknown codes **stop**, because a generic3 byte fallback would invent the next boundary. Native prefixes/trailing records cannot be resynchronized, skipped or repaired. An empty checked body has an empty event batch; an empty whole file has null native chunk/batch and explicit finite done behavior. There are no synthetic clinical flags for either case.

### Native event records and uncertain fields

`PhilipsEventBatch` has `kind:'philips-prs1-events'`, `profile`, ordered `records`, canonical `events`, `unprojectedRecordIndices` and `timeline`. Every record keeps code/index/payloadOffset/length, nullable headerPairIndex, original raw/data/extension byte views, a discriminated `value` and explicit `timing`. Header-pair index is null for fixed-size formats. Record indices link canonical event channels to native records. Suffix bytes are never discarded.

| Native meaning | Selected values and limitations |
| --- | --- |
| Pressure adjustment | Original byte and 0.1cmH2O scalar. F0V2 uses code 2; F0V4/V6 use code 1. This is a reported set point, not a sampled pressure waveform. |
| Bilevel adjustment | EPAP/IPAP bytes plus their unmodified signed difference for support. F0V2 uses code 3; F0V4/V6 use code 2. |
| Auto pressure setting | F0V4/V6 code 3; original pressure retained. The source notes it may affect a later session, so this is not asserted to be the current measured pressure. |
| Pressure pulse | Code 4, original byte retained; duration stays null because the source questions that byte's meaning. |
| RERA/OA/CA/hypopnea/flow limitation/snore flags | Native vendor labels and report lag retained. OA/CA/RERA/hypopnea/flow flags use reference lag offsets; vibratory snore is at report time. Hypopnea code 0B keeps its extra uninterpreted byte. Point-flag lag bytes are **not apnea durations**. |
| Periodic breathing /large leak | Codes0F/10, u16 little-endian duration word, profile-specific1x/2x duration and original lag. Onset follows reference report-minus-lag-minus-duration. |
| Variable-breathing candidate | Code 0E, word/lag and reference multiplier retained; candidate duration is explicit. Duration interpretation/classification remains tentative, so no canonical event/onset is invented for it. |
| Statistics | Code 11, original total-leak byte (L/min), snore count and pressure byte where present. Pressure meaning stays unresolved; priorBilevelObserved is trace evidence, not a mode or average-pressure diagnosis. F0V2 has no statistics pressure byte. |
| Snores at pressure | Code 12 has **no added timestamp delta**. Preserve channel code 0CPAP/1EPAP/2IPAP-or-null, pressure and u16 count. Unknown channel values are not forced to a role. |
| F0V2 humidifier marker | Code 0, original older-format byte preserved without pretending it uses the newer V3 humidifier bit layout. |
| F0V2 clock-adjustment candidate | Code 1, signed 16 candidate word retained. The source calls its adjustment meaning tentative; the decoder does not silently subtract it from subsequent timestamps. |
| F0V6 unknown mapped record | Entire bytes and any raw delta candidate preserved. Relative time is fenced rather than assuming an unknown record's clock behavior. |

Each record's `timing` includes nullable `deltaSeconds`, `knownDeltaSumSeconds`, nullable reportRelativeSeconds/onsetSeconds/durationSeconds and `onsetBasis`. Source flags/reference-lag calculations describe reported file semantics, not verified physiological onset or diagnosis. Negative relative onsets are preserved; they are not clipped to the chunk start. Periodic-breathing/large-leak words can reach65535, including 131070 second durations under the 2x formats. No16 bit/32 bit signed truncation occurs.

### One canonical event projection and clock

`philipsEvents(nativeReading)` produces the **existing** `HealthEventBatch<PhilipsEventRecord>` shape: `{data:{events},raw:records,done}`. `getEvents().data.events` is this same batch, consistent with existing file event adapters; the outer result's `raw` remains the full original native reading. `getProfile()` returns the native eventBatch. No second simplified/earlier event format is introduced.

Projected events use only `HealthEvent` fields:device `clock`, numeric native `code` and native-record-index `channel`. Code systems are `Philips-PRS1-f0v2-record`, `Philips-PRS1-f0v4-record` or `Philips-PRS1-f0v6-record`; different native codes are not renamed into an invented clinical code system. Durations, lag, calibration, counters and complete bytes stay in raw records. Projection includes timed nonclinical vendor records as well as vendor flags; the numeric code is authoritative.

The device clock is relative seconds (`unit:'s'`), not UTC. Clock ID contains host user/connection/device plus chunk index/native session/native timestamp, so separate chunks do not silently become one synchronized timeline. `timeline.originRawSeconds` keeps the unsigned native timestamp word; verifiedSessionDurationSeconds stays null. There is no epoch/timezone/date repair, filename-based joining, night merge, AHI calculation or pressure interpolation.

Unknown mapped F0V6 records and F0V2 adjustment candidates add a timing barrier. Known delta sums continue as separate evidence, but subsequent relative offsets/onsets remain null and those records are not projected. `unprojectedRecordIndices` also lists uncertain variable-breathing candidates. Earlier resolved records remain visible in that checked chunk. No later record silently restores a clock that has become unresolved. Native data is retained even when it cannot produce a canonical event.

`maxRecords` defaults to 16384, hard 65535; at most one canonical event is allocated per record. Existing16 bit chunk, file/header/count and owned-operation limits still apply. Framing, CRC, decode and projection run inside the same owned operation, with linear actual-record work and static profile tables. Native/common/card abort, late-open cleanup, forced-close quarantine and source ownership remain canonical. Optional server workers transport the same Int8/Uint8/native arrays, relative clocks and source; imports do not start a worker or install a backend.

## ASV F5 events and reported statistics

The existing `philipsEventsDevice(profile,options)`, native `connectPhilipsEvents(profile,input,options,signal)` and `card.eventsDevice(exact002Path,profile)` now accept actual `f5v0`, `f5v1`, `f5v2`, `f5v3` event profiles. They retain familiar `getEvents()`, `getProfile()`, matching finite streams, and one canonical `.api.connection()` cursor. There is no ASV-specific setup factory, backend or duplicate common event format.

```ts
import { createHealthApi } from 'health-codec/api';
import { philipsEventsDevice } from 'health-codec/files/philips-pap';

const pap = createHealthApi({
  pap: philipsEventsDevice('f5v3', {
    source,
    open: () => ({ input: authorized002File }),
  }),
}).device('pap');
await pap.start(undefined);

try {
  for await (const reading of pap.stream('events')) {
    if (reading.status === 'ok')
      saveEvents(
        reading.data.events,
        reading.raw.chunk,
        reading.raw.source,
      );
  }
} finally {
  await pap.disconnect();
}
```

`getEvents()` carries the same authoritative `HealthEventBatch` as F0:`{data:{events},raw:records,done}`. `getProfile()` carries `PhilipsEventBatch<profile>` with native records, canonical events, unprojected indices and timeline. The unchanged outer `raw` reading is `{source,chunk,eventBatch,done}`. `PhilipsEventRecord<profile>`/`PhilipsAsvEventValue<profile>`/`PhilipsAsvStatistics<profile>` and both common/native/card paths retain the actual family5/version/fileVersion pins, literal pressure gain, record layout and nullable/absent fields. Fixed headerPairIndex is null; F5V3 is the actual number. F5V0 has no pressure-pulse value branch; F5V2 has no large-leak branch. Statistics do not add measured pressure, respiration or sleep getters.

### Explicit native code layouts

F5V0/V1/V2 pin normal fileVersion2/headerType0/family5 with the actual familyVersion and extension2. F5V3 pins normal fileVersion3/family5/version 3/extension2 and rebuilds its header map per chunk. Neither F0 codes nor neighboring F5 codes are aliases. Sizes below are record-body bytes, excluding the code:

| Meaning | F5V0 | F5V1 | F5V2 | F5V3 minimum |
| --- | --- | --- | --- | --- |
| Earlier humidifier | 00:3 | Unsupported | Unsupported | Unsupported |
| EPAP adjustment | 02:3 | 02:3 | 02:3 | 01:3 |
| Pressure pulse, uncertain duration byte | Unsupported | 03:3 | 03:3 | 04:3 |
| Timed breath | 04:3 | 04:3 | 04:3 | 02:3 |
| Obstructive/clear-airway apnea flags | 05/06:3 | 05/06:3 | 05/06:3 | 05/06:3 |
| Hypopnea, one lag byte | 07:3 | 07:3 | 07/08:3 | 0D/0E:3 |
| Hypopnea, unknown byte then lag | 08:4 | 08:4 | Unsupported | 07:4 |
| Flow limitation | 09:3 | 09:3 | 0A:3 | 08:3 |
| Vibratory snore, no data after delta | 0A:2 | 0A:2 | 0B:2 | 09:2 |
| Periodic breathing | 0B:5 | 0B:5 | 0C:5 | 0A:5 |
| Large leak | 0C:5 | 0C:5 | Unsupported | 0B:5 |
| Reported statistics | 0D:12 | 0D:13 | 0E:13 | 03:13 |
| Tentative pressure adjustment | Unsupported | Unsupported | Unsupported | 0F:3 |

Only active fixed-format source cases are admitted; the reference's generic3 byte fallback and width entries for unhandled codes are not support claims. Unknown fixed codes reject rather than guessing subsequent boundaries. F5V3 also enforces native safety minima00:2 and 0C:3 for these unhandled mapped codes, but leaves them opaque. Duplicate map codes, missing map entries, short known bodies and partial records reject. Valid V3suffix bytes remain in `extension`; unknown mapped entries, including zero-body entries, retain their full original body and fence subsequent relative time.

### Exact event timing and ambiguity

All recognized ASV records here carry a LE16delta before their value bytes. Deltas sum in native integer seconds and preserve original unsigned header/session/time words. Pressure adjustment gains are 0.1cmH2O forF5V0/V1 and 0.125forF5V2/V3. No clipping or maximum 30cm restriction is applied to encoded bytes.

Timed-breath duration is a **100 ms byte**, not integer seconds. Output retains `durationDigital`, `durationGain:0.1`, `durationMilliseconds=digital*100` and `durationSeconds=milliseconds/1000`. The native reference time marks the breath's end. Onset is computed as `(knownDeltaSumSeconds*1000-durationMilliseconds)/1000` before projection, with `onsetBasis:'reference-end-duration'`. This avoids integer truncation, double gain and avoidable floating multiplication/subtraction error. Negative starts and zero encoded duration remain explicit. All 256duration bytes are tested in every profile.

Apnea/hypopnea/flow-limitation bytes remain report-lag evidence with null asserted duration. Two-byte hypopnea variants retain `uninterpretedByte`; their lag is the second value byte. Vibratory snore uses report time with no synthetic data byte. Pressure-pulse bytes remain raw `digital` and null duration. Periodic-breathing/large-leak values retain unsigned 16duration words, exact2xseconds and lag; onset is report time minus lag minus duration. Native statistical/snore counts never become additional apnea or snore flag events.

F5V3 unknown/inactive mapped records preserve `rawDeltaCandidate` but do not add guessed deltas to the known sum. They add a timing barrier; subsequent report/onset seconds remain null, while known deltas continue separately. Code 0F is different:the active source handler establishes its delta but leaves its tentative pressure meaning unresolved. It exposes `pressure-adjustment-candidate` with original `digital`, null projected onset and no invented pressure calibration. Its known delta remains in the timeline, so it does not fence later known records. Candidate/unknown records remain in `unprojectedRecordIndices`.

The existing shared projection emits at most **one** `HealthEvent` per record with a resolved onset, using code system `Philips-PRS1-<profile>-record`, numeric code, record index and the source/chunk-scoped device clock. Durations/statistics/details remain native in `raw`; no duplicate per-statistic events or fabricated interval-boundary event is added. `event-batch.ts` owns this projection for both F0 and F5. Existing F0 event vectors remain unchanged.

### Complete ASV statistical fields

Statistics have `kind:'asv-statistics'`. Fields remain in the native record along with raw bytes, extensions and report timing. Pressure/statistic fields retain `digital`, `value`, `gain`, `unit`:

| Value byte after delta | Field | Gain/unit |
| --- | --- | --- |
| 0, 1, 2 | `ipapAverage`, `ipapLow`, `ipapHigh` | Profile0.1/0.125cmH2O |
| 3 | `totalLeak` | 1L/min |
| 4 | `respiratoryRate` | 1breaths/min |
| 5 | `patientTriggeredBreaths` | 1%; above100retained with separate `patientTriggeredBreathsOutsideExpectedRange` |
| 6 | `minuteVentilation` | 1L/min |
| 7 | `tidalVolume` | 10mL, not1mL |
| 8 | `snoreCount` | Original unsigned byte |
| 9 | `epapAverage` | Profile0.1/0.125cmH2O |
| 10 | `unintentionalLeak` | 1L/min forF5V1/V2/V3; **null inF5V0** because absent |

The source describes reports appearing roughly every 120 seconds and tentative aggregation semantics. `interval:{basis:'reference-nominal',nominalSeconds:120,verifiedStartSeconds:null,verifiedDurationSeconds:null}` retains that distinction. It does not invent missing rows, subtract120from a timestamp, interpolate/spread samples, derive pressure support from unrelated aggregates, or claim a verified window/whole-night duration. Counts/percentages/pressures remain unmodified even outside expected ranges. Every statistical byte value0..255 is checked across all four profiles.

The existing `maxRecords` (default 16384/hard 65535), native chunk limits, CRC checks, one-demand cursor, abort/deadline, acknowledged cleanup and exact card leases apply. Header-only setup does not fetch the body. Decoding/projection execute inside the original owned operation, so late body reads cannot return after abort. Worker HTTP preserves subsecond numeric clocks, typed bytes, nullable fields, original owner and complete native data without installing a vendor backend.

## Ventilator F3 summaries,settings and reported clocks

The same `philipsReportsDevice('summary',profile,options)`, native `connectPhilipsReports` and `card.reportsDevice(exact001Path,'summary',profile)` now accept `f3v0`, `f3v3`, `f3v6`. Each profile pins **actual family3/version**, normal headerType0 and extension1. F3compliance is not a selected format and rejects at registration. All raw/source/CRC/limit/owned-file behavior remains shared; there is no new server/backend or second canonical report format.

```ts
const pap = createHealthApi({
  pap: philipsReportsDevice('summary', 'f3v3', {
    source,
    open: () => ({ input: authorized001File }),
  }),
}).device('pap');
await pap.start(undefined);

try {
  for await (const reading of pap.stream('profile')) {
    if (reading.status === 'ok' && reading.data.profile)
      saveReport(
        reading.data.profile,
        reading.raw.chunk,
        reading.raw.source,
      );
  }
} finally {
  await pap.disconnect();
}
```

`PhilipsReportSettings<profile>`, native/common/card record types and `PhilipsVentilatorPressure<profile>` retain literal gains, settings/humidity encodings and clock differences. There are no acquired-pressure, sleep or inferred alarm-event getters from reported configuration. All pressure slots remain native even when incompatible with a reported mode; mode declarations do not erase data.

### Fixed F3V0/V3 bodies and absolute reported times

F3V0/V3 use normal fileVersion2. The only active fixed outer codes are 0equipment-on/settings, 1equipment-off, 2mask-on and 3mask-off. Body sizes exclude the code:

| Code | F3V0 | F3V3 |
| --- | --- | --- |
| 0 | 25 | 27 |
| 1 | 3 | 3 |
| 2 | 3 | 5 |
| 3 | 9 | 9 |

Commented-out clock/clear/elapsed/humidity codes and all unknown fixed codes reject; no default zero width or 3 byte skip is guessed. Full mask-off statistical tails remain in `extension`, without inferred counts. F3V3 mask-on includes its custom two-byte humidity atbody3/4; F3V0 only declares initial humidity in settings.

These handlers **assign a reported low16 word**, not a delta sum. Timed records expose `reportedWord16`, original `thirdByte`, `word24Candidate`, `nonMonotonic` and nullable `relativeSeconds`. A nonzero third byte is only tentative high-byte evidence; we do not assert a24 bit clock. Backwards low words are retained and flagged, without wrap or reset repair. Either uncertainty fences that and later relative offsets. Original header time/session words stay separate.

The fixed report timeline has `clock:'native-chunk-reported-relative-seconds'`, `knownDeltaSumSeconds:null`, `reportedLastWord16`, `reportedEndSeconds`, `relativeOffsetsComplete`, `unresolvedRecordIndices` and `verifiedSessionDurationSeconds:null`. With words59,120,121, the reported end is 121 rather than 300. After a timing fence, the last native word remains visible but `reportedEndSeconds` is null. Empty checked fixed bodies have empty records and null last/end words; an entirely empty file has null report. The literal profile narrows these clock hints so fixed F3times cannot be mistaken for F0/ASV/F3V6delta records.

### Fixed settings,source coordinates and pressure words

The reference helper receives a code-prefixed pointer; F3V0 additionally shifts it by one inserted byte. Our `raw` retains the **entire actual equipment-on body**. `fieldOffsets` and `uninterpretedOffsets` are actual body coordinates. F3V0's `insertedPrefixByte` is present; F3V3's is null. The prefix is never discarded or treated as a mode.

| Fields | F3V0 body offsets | F3V3 body offsets |
| --- | --- | --- |
| Mode/modifier | 2, 3 | 1, 2 |
| EPAP/IPAP minimum/IPAP maximum slots | 4..9 | 3..8 |
| Rise time/lock, Bi-Flex level/lock | 10..13 | 9..12 |
| Tidal-volume byte | 14 | 13 |
| Backup rate/inspiration bytes | 15, 16 | 14, 15 |
| Ramp minutes/pressure/high-byte candidate | 18, 19, 20 | 17, 18, 19 |
| Humidifier | 21, Series50 | 20..21, customF3V3 |
| Menu | Absent/null | 22..23 |
| Alarm/unknown triplet | 22..24 | 24..26 |

Pressure slots are full **unsigned LE16 words**, with 0.1cmH2O gain for both profiles. Values above255 and all signed-boundary patterns remain unchanged; no byte truncation, signed coercion or maximum-pressure clamp occurs. `pressure` contains `epapSlot`, `ipapMinimumSlot`, `ipapMaximumSlot` and `derivedSupport:null`. It does not derive support or choose a CPAP/IPAP interpretation from missing/conflicting settings.

`mode` preserves `baseDigital`, `modifierDigital`, `baseMode`, `mode`, `flexMode`. Base0=CPAP, 1=S/spontaneous, 2=S/T, 4=PC. Confirmed pairs are 0/0CPAP-none, 1/0S-rise, 2/0S/T-rise, 1/1S-BiFlex, 2/2S/T-AVAPS-rise and 4/2PC-AVAPS-rise. Other/absent/unknown combinations remain unresolved; no default CPAP/AVAPS is assigned. Source-observed models/modes do not constitute physical/firmware acceptance.

All four Flex bytes remain, including disagreeing rise/Bi-Flex levels and lock bytes. A selected native level/lock is exposed only under a resolved compatible mode; non0/1lock bytes remain null, not truthy flags. Tidal volume retains native byte/gain10mL; its interpreted value is null outside resolved AVAPS. Backup rate/inspiration bytes always remain; fixed mode/rate/duration are source-mode-dependent projections for resolved S/T/AVAPS, not an invented encoded mode byte. Inactive S/CPAP bytes are not automatically treated as a live backup rate. Inspiration uses native 0.1 seconds.

Ramp retains its actual low pressure byte plus separate `highByteCandidate` and `combinedWordCandidate`; the source only decodes the low byte and calls the extra byte tentative. F3V3 menu exposes original resistance/tubing bytes, lock bits and exact known diameter15/22; resistance level1 is exposed only for the observed0x10/0x90pattern, not hard-coded for arbitrary bytes. F3V0 has null menu.

Fixed `alarms.raw` preserves the triplet and `firstDigital/secondDigital/thirdDigital`. F3V0 alone has `interpretation:'f3v0-alarms'`:confirmed apnea0/10/30 seconds and disconnect0/15 seconds; unknown values are null and low-minute-ventilation unit remains null. F3V3's triplet is `interpretation:'unresolved'`, with both seconds fields null; the source checks zeros without establishing the older alarm meanings. Raw nonzero values are retained rather than silently reusing F3V0units.

### F3V3 custom humidifier bits

This format uses `PhilipsVentilatorHumidifier3`, with `layout:'f3v3'`; it is neither Series60 nor V3humidity. The first byte carries humidity low3 bits, tentative tube humidity bits 5..7, expected bit0x40 and unknown0x98 bits. The second carries tube-temperature low3 bits, adaptive0x08, tube0x10, no-data0x60 and classic0x80. Every original flag/mask remains available.

No-data makes presence/mode/active level null; it does not fabricate SystemOne mode, level3 or a physical-disconnect assertion. Adaptive/tube/classic conflicts stay explicit. A tube can take precedence while the original classic bit remains true; no flag is cleared. Levels are not clamped or repaired; candidate tube humidity and range evidence remain separate from physical humidity/temperature. All 65536 byte pairs are checked against independent integer expectations through128native chunks.

### F3V6 mapped records,settings and alarms

F3V6 uses normal fileVersion3/family3/version 6/extension1, with a per-chunk header map. Body minima are 0:1, 1:0, 2:9, 3:7, 4:4, 5:2, 6:1, 7:2, 8:2, 9:1, 0A:24, 0B:2, 0C:4. Settings1 are variable-length despite the source's advisory37 byte setting length. The aggregate source body floor is 47 bytes; the source's58 byte warning is not promoted to a hard requirement.

Record0equipment-on retains its digital byte. Record1 uses `PhilipsVentilatorTaggedSettings`; record2 contains separate `PhilipsVentilatorTaggedAlarms`. Equipment-off3, mask-on 4, mask-off5 and humidity-change0C use LE16deltas; 4/0C include shared V3humidity atbody2/3. Pressure/patient statistics6/7/8/0A remain complete opaque native data with no timing advancement or invented counters. Sized but unhandled9/0B and other unknown records fence subsequent relative timing. Known delta sums continue separately; verified session duration stays null.

`philipsVentilatorSettingCodes` contains20active source tags. The bounded TLV cursor/index is shared with F0/ASV, but these value meanings and mode context are specific to F3:

| Tags | Typed value |
| --- | --- |
| 00, 01 | Base mode and separate ventilation modifier; original declarations/order/duplicates preserved |
| 02 | Opaque options; no guessed AAM flag |
| 03, 04, 07, 08, 09 | Encoded CPAP, EPAP, IPAP, IPAP minimum/maximum; each 0.125cmH2O, no cross-entry support subtraction/default EPAP |
| 19 | Tidal volume, gain10mL |
| 1E | Three backup bytes:0off, 2fixed, 1unknown; raw rate/inspiration always retained; fixed expected9..15 bpm/0.8..2.0s gives separate range evidence |
| 2C, 2D | Ramp minutes and 0.125pressure |
| 2E | One-byte level with prior unambiguous Flex/rise context; not ASV's two-byte mode/level |
| 2F | Flex/rise lock, strict00/80flag |
| 35 | Shared V3humidity |
| 36, 38, 39 | Resistance lock/level and tubing lock |
| 3B, 3C | Tubing0=22/1=15/2=15heated and optional screens00/80 |

`mode.base` and `mode.modifier` independently report absent/single/repeated-identical/conflicting declarations, with null digital values for conflicts. `mode.interpretation` resolves only a unique compatible pair. Individual contextual entries use **prior** declarations and are never retroactively rewritten when a later mode appears. Unknown fields, all occurrences, zero-length unknown tags, raw data and suffix bytes stay available; known minima, odd tails and overruns are strict. There is no last-wins current-configuration dictionary.

Alarm2 uses its own TLVs:tag0apnea0/1/2=off/10/20 seconds; tag1low-minute-ventilation0/1native values with unresolved unit; tag2disconnect is confirmed off0only, so a nonzero byte is retained with null seconds rather than importing ASV's15 second mapping. Source optional tag3 remains known-opaque. Unknown tags, duplicates, extensions and all original bytes remain visible. This is reported configuration, not an emitted clinical alarm event.

Existing `maxSettings` counts23 decoded fixed fields forF3V0, 25forF3V3 or all actual F3V6settings/alarm TLVs across the chunk. Limits apply before projections; body CRC, deadline/abort, late-open cleanup, close acknowledgement and exact card leases remain under the canonical owner. Worker HTTP preserves the distinct clock contracts, full16 bit words, typed humidity/alarms and host ownership. No SDK/backend download or worker starts on import. F3interval/event decoding uses the separate selected profiles below.

## F3 interval statistics and timestamped events

The **same** `philipsEventsDevice(profile,options)`, native `connectPhilipsEvents(profile,input,options,signal)` and `card.eventsDevice(exact002Path,profile)` now select all 3ventilator event formats. Common handles remain `getProfile()`, `getEvents()` and matching finite streams, with canonical `.api.connection().metadata/read/close`. The literal profile narrows interval versus timestamped headers, record/value types, gains, missing data and clocks. No `getIntervals`alias, second device workflow or backend is required.

```ts
const pap = createHealthApi({
  pap: philipsEventsDevice('f3v3', {
    source,
    open: () => ({ input: authorized002File }),
  }),
}).device('pap');
await pap.start(undefined);

try {
  for await (const reading of pap.stream('profile')) {
    if (reading.status === 'ok' && reading.data.profile)
      saveNativeBatch(
        reading.data.profile,
        reading.raw.chunk,
        reading.raw.source,
      );
  }
} finally {
  await pap.disconnect();
}
```

For F3V0/V3, `getProfile()` is convenient for complete interval aggregates. `getEvents()` uses the existing authoritative `{data:{events},raw:records,done}` shape:its point-event array is **empty**, while `raw` retains all interval statistics/counts/alarms. For F3V6, the same event array carries supported records with resolved native onsets. The outer raw reading always retains original `{source,chunk,eventBatch,done}`. Counts/statistics do not automatically add acquired pressure, respiration or sleep getters.

### F3V0/V3 interval admission and native records

Profiles `f3v0`, `f3v3` pin **fileVersion2/headerType1/family3/actual familyVersion/extension2**, not the normal header used by their summary files. Payload is exactly 16 bytes per interval with **no code prefix**. Setup checks the original header checksum, declared payload divisibility, count equal to actual16 byte rows, interval seconds120and every advertised descriptor interleave equal1. Header-known count budgets apply before a body read. Partial rows, count/cadence/width mismatches reject without skipping/resynchronization. The checked raw envelope remains independently accessible through the PRS1 reader.

Descriptor kinds/order/duplicates and trailing byte remain original header evidence; the source does not establish a sensor-role lookup from these codes. Empty descriptor lists do not change the selected fixed 16 byte body layout. We do not invent channel mappings or require a guessed descriptor count. F3V3interval files using fileVersion3 are mentioned as an unobserved possibility in the source; the selected profile explicitly supports version 2only and rejects the unverified variant.

`PhilipsVentilatorIntervalRecord<profile>` has index/offset/length 16, complete raw/data views, empty extension, **code:null**, headerPairIndex:null, typed value, interval metadata and unresolved timing. Null represents absence of a native event code; it is never converted to code 0or another synthetic code. `records.ts` owns the bounded no-prefix interval framing alongside the existing code-prefixed framer. The body CRC is checked before records are projected, and views share the same owned original chunk buffer.

### Complete interval fields and version differences

| Byte offsets in 16 byte row | Native field |
| --- | --- |
| 0..1 | Unsigned LE16IPAP average, 0.1cmH2O |
| 2..3 | Unsigned LE16EPAP average, 0.1cmH2O |
| 4 | Total leak, 1L/min |
| 5 | Tidal volume, 10mL |
| 6 | `peakFlowCandidate.digital`; source FlowRate/PeakFlow label remains explicitly uncertain, unit null |
| 7 | Patient-triggered breaths, 1%; above100retained with separate range evidence |
| 8 | Respiratory rate, 1breaths/min |
| 9 | `unknownByte9`, not guessed minute ventilation |
| 10 | Original interval alarm bitmask |
| 11 | Minute ventilation, 1L/min |
| 12 | F3V0reserved raw byte; F3V3hypopnea count |
| 13 | F3V0hypopnea count; F3V3clear-airway count |
| 14 | F3V0clear-airway count; F3V3obstructive count |
| 15 | F3V0obstructive count; F3V3unintentional leak, 1L/min |

Value kind is `ventilator-interval-statistics`. Every calibrated field retains digital/value/gain/unit; pressure words are full unsigned 16 bit values without signed coercion, byte truncation or clinical maximum clamps. `derivedPressureSupport` is null; unrelated interval averages are not subtracted into a reported setting. `reservedByte12` is present only forF3V0; `unintentionalLeak` is **null** forF3V0 and a typed value forF3V3. No missing byte becomes a zero measurement.

Counts remain the original unsigned totals in `counts.hypopnea/clearAirwayApnea/obstructiveApnea`. F3V0clear/obstructive classification is marked tentative by the reference, so `counts.interpretation:'partly-tentative-reference'`; F3V3is `'reference-reported'`. Totals are not spread across time, expanded into individual flags or converted to an AHI/diagnosis. This also keeps allocation/compute bounded by actual native rows rather than count magnitude.

For F3V0, the source confirms alarm bits 1apnea, 2disconnect, 4low-minute-ventilation and 8low-pressure; upper unknown bits remain in `alarms.unknownBits`. F3V3only confirms bit8low-pressure here. Its other low bits stay unknown, with nullable apnea/disconnect/low-minute-ventilation interpretations rather than inheriting F3V0labels. These are aggregate indications within an interval, with no invented individual alarm onset/duration.

### Nominal intervals are not verified clocks

Each record retains `interval.index`, `nominalStartSeconds=index*120`, `nominalEndSeconds=(index+1)*120`, `nominalDurationSeconds:120`, `finalInChunk`, and **null verified start/end/duration**. All record `timing`fields stay null with onsetBasis unresolved. The source cannot establish a complete last interval and notes that multiple mask-on slices may create additional truncated intervals. Even non-final nominal boundaries are not promoted to observed clinical event times.

The batch timeline uses `clock:'native-chunk-nominal-intervals'`, original header `originRawSeconds`, declared/observed interval counts, nominal 120 second cadence/duration, `knownDeltaSumSeconds:null`, `relativeOffsetsComplete:false` and `verifiedSessionDurationSeconds:null`. Chunk-scoped clock IDs prevent accidental coalescing across chunks. Every record is listed in `unprojectedRecordIndices`; the canonical event array remains empty. Empty checked interval bodies remain explicit empty native batches; an empty whole file has null chunk/batch. No session end, UTC, clock repair or count timing is inferred.

### F3V6 native timed/statistical/alarm codes

Profile `f3v6` pins normal fileVersion3/headerType0/family3/version 6/extension2. It uses per-chunk header maps, not16 byte interval rows or ASVcode aliases. Active body minima after the code are:

| Code | Meaning | Minimum bytes |
| --- | --- | --- |
| 01 | Timed breath | 3 |
| 02 | Reported ventilator statistics | 14 |
| 03 | Pressure pulse, uncertain duration byte | 3 |
| 04, 05 | Obstructive/clear-airway point flags | 3 |
| 06 | Hypopnea:unknown byte then lag | 4 |
| 07, 09 | Periodic breathing/large leak | 5 |
| 08 | RERA point flag | 3 |
| 0A, 0B | Additional hypopnea point flags | 3 |
| 0C, 0D | Apnea/low-minute-ventilation alarm flags; delta only | 2 |

Every recognized record has a LE16delta. The known sum, report-relative time, onset, duration and basis remain native. Timed breaths use the **same authoritative100 ms helper as ASV**:duration byte times100integer milliseconds, and end-relative onset before conversion to seconds. No integer-second truncation or double gain. Point-event lag is not an apnea/hypopnea/RERA duration; the extra hypopnea byte stays uninterpreted. Pressure-pulse duration remains null. Periodic/leak durations are full unsigned 16 words times2 seconds, with lag/duration subtracted from report time; negative starts are preserved.

Code 0C/0Dproduce `value:{kind:'alarm',name:'apnea'|'low-minute-ventilation',durationSeconds:null}` at the native report time. There is no extra value byte to read and no inferred severity, threshold or duration. The same canonical `HealthEvent`code system/numeric code/record index projection is used as F0/ASV. It emits at most one event per resolved native record; details and statistics remain in raw data.

Source-sized but unhandled00/0E/0Frecords have minimum 2 bytes and remain opaque. Other unknown mapped records, including zero bodies, remain original bytes with a nullable raw delta candidate. They fence subsequent relative onsets rather than advancing a guessed clock. Duplicate map codes, missing maps, too-short known bodies and partial records reject; valid suffix bytes stay in `extension`. No recovery, default-code sizing or silent map overwrite is performed.

### F3V6 reported statistic fields

Code 02retains `kind:'ventilator-statistics'` with these12 value bytes after its delta:

| Value byte | Field |
| --- | --- |
| 0 | `unknownByte0` |
| 1, 2 | EPAP/IPAP average, 0.125cmH2O |
| 3 | Total leak, 1L/min |
| 4 | Respiratory rate, 1breaths/min |
| 5 | Patient-triggered percent, with separate above100range evidence |
| 6 | Minute ventilation, 1L/min |
| 7 | Tidal volume, 10mL |
| 8, 9 | `flowCandidateDigital`, `tmvCandidateDigital`, unresolved native bytes |
| 10 | Native snore count |
| 11 | Unintentional leak, 1L/min |

No ASVIPAP-low/high fields, flow units, derived support or synthetic snore events are invented. The reported interval remains nominal 120 seconds with null verified start/duration. These are reported statistics, not reconstructed acquired waveforms.

Header-only readiness, demanded CRC and decoding all use the existing owned file operation. Record/count budgets apply before projection; native abort/deadline/acknowledged-close/path-lease behavior survives browser/native/card/worker HTTP. Null-code interval records and subsecond timed events remain intact over the same server bridge. No vendor backend, thread or download starts on import. Verified session association and final integrity/clock/recovery audit remain step 6.

## Remaining-family and encrypted-wrapper audit

[Machine-readable format audit](../../../evidence/audits/philips-format-audit.json) records all 12existing waveform family/version branches, their report/event source functions, implemented versus queued routes, 9pinned primary sources and exact remaining requirements. Source availability is not marked as an external approval gate. Step 5 is **complete for selected source-backed body formats and the DS2 contract audit**. Unknown semantics/header variants and unimplemented decryption remain explicit follow-ups; session/final integrity audit is step 6.

- Mainstream F0V2/V4/V6 selected events are implemented. Actual F0V3 timing ambiguity and F0V5's absent event parser remain explicit.
- Older F0V2/V3/V4/V5 selected reports/settings are implemented through the same factory, with exact fixed widths, combined equipment-on settings and bounded handling of the audited source size/index hazards.
- ASV F5V0/V1/V2/V3 summary/settings/alarms and events/statistics are implemented with separate widths, pressure/statistics codes, scales and 100 ms timed-breath clocks.
- Ventilator F3V0/V3/V6 summaries/settings/alarms and interval/event bodies are implemented. V0/V3 .002 uses 16 byte nominal 120 second interval summaries with an unresolved final-interval end; V6 uses header-map events and tenth-second timed breaths. These cannot be aliases of F0 event parsing.

DreamStation2 is **contract-audited, not decrypted**. The reference's nominal 202 byte header contains three u16 little-endian words13/1/1, eight length-prefixed fields (GUID36, IV12, salt16, device-wrapped key32/tag16, export-wrapped key32/tag16, payload tag16), and middle words0/1. Full offsets/lengths are recorded in the audit. The GUID does not authenticate a patient, host owner or physical device. Ciphertext begins after that header.

The reference uses AES-256-GCM for wrapped keys/payloads and PBKDF2-HMAC-SHA25610000iterations in its export-key derivation, with additional static bootstrap material. That material is **not copied into this package**, nor is Qt/Botan/OSCAR executed or distributed. Existing encrypted card candidates remain indexed and rejected by plaintext methods.

A future encrypted adapter needs an explicit authorized host-supplied payload key or scoped key-unwrap provider, bounded/authenticated decryption under the same selected-file owner, worker/lazy-provider support, and independent encrypted/tag/key/abort vectors. Any cache must be bounded and scoped to host ownership/header, without logging or default persistence. The reference includes unauthenticated zero-tag recovery; this package does not implement or accept it. Payload CRC must not substitute for authentication, especially for properties content without a verified inner CRC. Audit completion does not mean a decryption API or backend is available.

## Selected card and reported identity

```ts
import { createHealthApi } from 'health-codec/api';
import { createPhilipsCard } from 'health-codec/files/philips-pap';

const card = createPhilipsCard(hostSelectedFiles, {
  source: {
    targetUserId: 'owner',
    connectionId: 'selected-card',
    deviceId: 'selected-pap',
    transport: 'file',
  },
  rootPrefix: 'SDCARD', // Explicit selected outer folder,if present in every path.
});
const reported = await card.properties('P-SERIES/machine/PROP.TXT');
const api = createHealthApi({
  identity: card.propertiesDevice('P-SERIES/machine/PROP.TXT'),
  pap: card.device('P-SERIES/machine/P0/00000010.001', {
    expected: { fileVersion: 3, family: 0, familyVersion: 6 },
  }),
});
const pap = api.device('pap');
await pap.start(undefined);

try {
  const reading = await pap.getProfile();
  saveReading(reading);
} finally {
  await pap.disconnect();
}
```

`hostSelectedFiles` is an array of `{path,size,open(signal)}`. An opener returns `{input,close?}` using the same Uint8Array/Blob/range source as the standalone reader. The card index does not open anything at construction. It snapshots exact paths, sizes, source and callbacks; sorts a frozen `inventory`; and groups `machines` by selected directory only. It does not scan disks, choose a machine, assign an owner or merge sessions. An explicit `rootPrefix` is stripped once. Exact selected paths must be used by subsequent methods; case-fold collisions, traversal, absolute/Windows paths, backslashes, empty/dot segments and oversized metadata reject.

Known filename candidates are `PROP.TXT`, `properties.txt`, their explicitly selected `.BAK` companions, encrypted `PROP.BIN`, and `P<number>/<hex-stem>.<three decimal digits>` or encrypted `.B<two decimal digits>` chunks. Names are case-insensitive for classification, while selection uses the original exact relative path. Other names/folders stay visible as `unknown`; there is no wildcard import or D/E-directory decoder. `availability` distinguishes empty files. `backupCandidates` reports an existing name-related companion; even an empty/malformed TXT never silently opens a backup. Encrypted candidates are indexed but rejected by plaintext properties/chunk methods.

| Card handle | Evidence and ownership |
| --- | --- |
| `properties(path,options?)` | One bounded plaintext properties load plus acknowledged close; returns `{file,source,data,close,complete}`. Malformed prefix or forced cleanup yields `complete:false`, not a silently repaired identity. |
| `propertiesDevice(path,options?)` | Same selected source through finite `getProfile()`/profile stream and native `.api.connection().metadata()`. Incomplete syntax/cleanup rejects readiness. |
| `inspect(path,options?)` | Reads/checks the first PRS1 header only, then closes; no payload CRC or properties I/O. Returns file/source/metadata, explicit filename comparison and close receipt. Even in-memory recordings use header ranges instead of an entire recording snapshot. |
| `device(path,options?)` | Same existing opaque chunk device with exact selected path and filename extension pinned before registration. Caller-supplied contradictory extension rejects. Literal other selectors retain their native type hints. |
| `signalsDevice(path,kind,profile,options?)` | Selected .005/.006 flow/pressure or oximetry adapter using the same file pins and cleanup lease, with exact profile/layout admission. |
| `reportsDevice(path,kind,profile,options?)` | Selected fixed F0V2/V3/V4/V5 or TLV F0V6 .000/.001, ASV F5V0/V1/V2/V3 and ventilator F3V0/V3/V6 .001 native reports/settings through profile, with the same file lease and source pins. |
| `eventsDevice(path,profile,options?)` | Selected F0V2/V4/V6 .002 native/canonical events, with the same exact file lease, source pins and consumer cursor. |

Each selected path has an independent exclusive lease until native cleanup acknowledges. Abort/deadline with late opening cannot release it early. Forced/rejected cleanup quarantines the path; other selected files remain independent. Declared byte size must match the opened handle. Source `targetUserId` and `deviceId` remain exactly host-assigned; connectionId is the collision-safe JSON pair `[hostConnectionId,exactPath]`. Reported serial/model fields never overwrite those IDs.

`inspect(path,{filenameRadix:10|16})` optionally compares the filename stem with the **first header only** as `same-numeric-value`, `different-numeric-value` or `unresolved`. Without an explicit radix it is unresolved. The reference selects decimal stems for `properties.txt` and hexadecimal for `PROP.TXT`/`PROP.BIN`; we do not choose a properties file or radix automatically. Names can disagree with body sessions, and one file can contain different sessions. Extension is enforced, but filename session is never an implicit sessionId pin. Grouping and first-header inspection do not establish a verified session or whole-file integrity.

## Plaintext properties contract

`readPhilipsProperties(Uint8Array|string,options?)` returns one `PhilipsProperties`. `loadPhilipsProperties(input,{source,open,...},signal)` adds the canonical one-shot owned lifecycle. `philipsPropertiesDevice(options)` is the corresponding standalone common handle. Use these only for selected plaintext properties; strict UTF8 with an optional initial BOM is supported. No earlier text encoding or DreamStation2 decryption is guessed.

The native result includes exact `raw`/`sourceText`, ordered `lines` with physical line numbers/endings, accepted `entries` with original `key`, `canonicalKey` and untrimmed `value`, a null-prototype last-declaration-wins `fields` dictionary, `duplicateKeys`, `stoppedAtLine`, `syntaxComplete`, `recognized` and `reported`. The first line's parsing view omits an initial BOM; raw/sourceText retain it. CR/LF/CRLF and a missing final newline remain explicit. A line must contain exactly one `=`; matching the source loader, the first malformed/blank line stops accepted declarations. All remaining physical lines remain `unparsed` and still count against bounds. No later serial/model is promoted past that failure.

Recognized short aliases map to the loader's public long names:SN/MN/PT/DF/DFV/F/FV/SV/FD/LD/BK/DK/EK/FN/PFN/EFN/DFN/VC. Unknown keys, including prototype-like keys, remain native text. Alias and long-name collisions are duplicates, not separate silent identities. No trimming, case correction, model-whitelist lookup or calendar/key interpretation is applied.

`reported.serialNumber`, `modelNumber`, `productType`, `dataFormat`, `dataFormatVersion`, `softwareVersion`, `family` and `familyVersion` expose `{state,value,values,entryIndices}`. States are `absent`, `single`, `repeated-identical` or `conflicting`; conflicts have `value:null` while retaining every original value. Empty strings stay empty. Family/version add nullable `number` for an exact unsigned decimal byte; the reference's named Family values `xPAP`/`Ventilator` additionally map to 0/3. The original strings stay unchanged. A repeated `F=xPAP` then `F=0` remains a lexical conflict, not an inferred equivalence. ProductType and date/version/key fields remain text.

`identity:'reported-file-fields-not-authenticated'` is explicit. `complete` means syntax plus acknowledged cleanup only; plaintext properties have no implemented vendor integrity/authentication check. An unknown but syntactically valid document can be preserved with `recognized:false`. Callers decide whether reported fields satisfy their workflow; they are not patient/account bindings or proof a particular model is supported.

Properties limits default to 1 MiB/16384lines/64 KiB per line, with hard 16 MiB/131072lines/1 MiB per line. Size checks precede loading/snapshotting. The complete bounded properties file is read once; there is no watcher or background polling. Card limits default to 10000 files, 512UTF8 path bytes, 64 GiB total and 8 GiB/file; hard limits100000 files, 4096path bytes, 2^48total bytes andMAX_SAFE_INTEGER/file. There are at most 64path segments and 255UTF8 bytes per segment. Property duplicate lookup and backup association use indexed maps; no pairwise file scan or eager recording read is added.

## Native and common handles

| Handle | Contract |
| --- | --- |
| `openPhilipsPrs1(input,options)` | Standalone single file cursor. Reads/validates the first header, then `read()` returns one verified `PhilipsPrs1Chunk` or null at EOF. `metadata()` is a snapshot. `close()` closes the cursor and drops its source reference; the caller still owns its passed native file/range source. |
| `connectPhilipsPrs1(input,options,signal)` | Same parser inside the canonical owned-file lifecycle. Await `.ready`; use `.metadata()`, `.read()` and `.close()`. Owns the host handle, deadline, abort, late-open cleanup and native close receipt. |
| `philipsPrs1Device(options)` | Finite `getProfile()` / `stream('profile')`, one chunk per pull, with `.api.connection().metadata/read/close` and pull stats. Common result `raw` is the unchanged `{source,chunk,done}` native reading. |

The first header is validated before readiness; **payload integrity is checked when its chunk is demanded**, not by scanning the file at setup. `metadata().verifiedChunks` is initially0. `firstHeader.checksum` refers only to the additive header checksum. A successful chunk has its own matched payload integrity. A checked final chunk sets native `done:true`; finite common streams end without another read. Empty files return one explicit null/done reading without fabricated fields. Native owned reads after the checked final chunk reject `closed`; standalone EOF reads return null without I/O.

Both native/common pulls share one cursor. Concurrent reads reject `busy`; early stream return releases the common consumer lease without closing or reopening the selected file. There is no background reader, prefetch, skip-on-corruption, resynchronization or automatic concatenation. A valid prefix may have been delivered before a later error; that prefix is not proof the entire file is valid. Any partial/trailing chunk or failed checksum stops the reader. Keep snapshots you need before closing; post-close owned metadata access fails.

The raw `philipsPrs1Device` deliberately offers only `getProfile()` and keeps the body opaque. Use the explicit `philipsSignalsDevice` above for selected waveform/oximetry interpretation over the same checked container. Selected F0 reports, F5 ASV and F3 ventilator summaries/settings use `philipsReportsDevice`, and selected F0/F5/F3 events/intervals use `philipsEventsDevice`. Sleep classification is not inferred from PAP records.

## One authoritative native structure

`PhilipsPrs1Chunk` has `kind`, `index`, `offset`, `endOffset`, `header`, `payload`, `integrity` and `raw`. Header, payload and CRC views use its owned complete original `raw` buffer. Header metadata snapshots cannot retarget later reads. Memory inputs are snapshotted once; Blob/range inputs read bounded ranges. Node Buffer ranges are normalized to ordinary native byte arrays. Prefer Blob/range sources for large files. Unknown fields remain numeric/native bytes, not guessed enums, strings or record layouts.

The 15-byte common prefix contains:

| Offset | Field |
| --- | --- |
| 0 | `fileVersion` (2/3) |
| 1..2 | unsigned 16 little-endian complete `blockBytes` |
| 3 | `headerType` (0 normal, 1 interval) |
| 4, 5, 6 | native family, familyVersion, extension |
| 7..10 | unsigned 32 little-endian sessionId |
| 11..14 | unsigned 32 little-endian timestampSeconds |

Session/timestamp words remain exact numbers, including values above2^31. There is no `Date`, UTC/century/DST correction, sessionId==timestamp assumption or inferred clock synchronization. Interval `count*seconds` is only `nominalDurationSeconds`; the reference notes that the last advertised interval can be incomplete. No last-time or physiological sampling rate is synthesized.

| Header layout | Preserved extension |
| --- | --- |
| `normal-v2` | No variable header; null headerBlock/interval and empty duplicate codes. |
| `normal-v3` | Byte 15 pair count, then ordered code/size byte pairs. All duplicates/zero sizes/unknown codes retained; `duplicateHeaderCodes` identifies duplicate codes without choosing a winner. The body is not split using these hints yet. |
| `interval-v2` | Count u16, seconds byte, signal count byte; each descriptor has kind + samplesPerInterval u16. `sampleBitsHint:null`. Original trailing byte retained. |
| `interval-v3` | Same prefix, 4-byte descriptors adding the native sampleBitsHint byte. Values other than 8, zero cadence, duplicate/nonsequential kinds and trailing values remain explicit native declarations, not sample decoding guarantees. |

Default `consistency:'first-header'` requires fileVersion/headerType/family/familyVersion/extension to agree with the first header. Session/timestamp words can vary and remain untouched. `consistency:'per-chunk'` explicitly admits mixed envelopes while still applying every `expected` pin. Neither policy merges, sorts or deduplicates chunks.

## Selected session evidence

Use the same card and generic device workflow for explicitly selected cross-file evidence:

```ts
const pap = createHealthApi({
  pap: card.sessionsDevice({
    anchorPaths: ['P0/00000099.001'], // Host-selected .000/.001 reports.
    paths: ['P1/00000088.002', 'P1/00000077.005'], // Optional;defaults to none.
    clock: 'shared-device-reported-seconds', // Required host assertion;not UTC.
  }),
}).device('pap');
await pap.start(undefined);

try {
  const reading = await pap.getProfile();
  if (reading.status === 'ok') saveSessionEvidence(reading.data.profile);
} finally {
  await pap.disconnect();
}
```

`card.sessions(options)` returns the same `Promise<PhilipsSessionReport>` directly and accepts an optional `signal`. `card.sessionsDevice(options)` snapshots paths/parser/limits at registration and exposes finite `getProfile()`/`stream('profile')` plus `.api.connection().metadata()/read()/close()`. As with the other finite devices, those reads share one cursor. A trusted custom provider can use `philipsSessionsDevice({source,load(signal)})`; the preferred card factory supplies the canonical selected-file owner, source validation and path leases. Remote setup remains `undefined`; it cannot select paths, assign owners or replace clock policy. Register the definition in the existing server's `createDevices()` and use the same client `start('pap')`/`getProfile()` calls. No extra backend is needed.

Every nonempty selected file is checked through **every chunk and strict EOF**, including chunks whose native session IDs disagree with the filename. All native files must acknowledge clean close before report delivery or common readiness. A late CRC/truncation/format/budget/abort/deadline error rejects the whole report; there is no successful verified-prefix result. Forced/late native cleanup keeps the existing exact-path quarantine. Whole-operation deadlines may be followed by the bounded native cleanup grace; unacknowledged native work is quarantined rather than assumed stopped.

The returned shape is `{kind:'philips-session-report',source,clock,scope,files,anchors,associations,complete,allDetailsAssociated,counts}`. `files` retain the original `PhilipsPrs1Reading[]`, exact inventory metadata, per-file source and `{forced:false}` close receipts. `source` remains host-assigned; file connection IDs remain the card's `[baseConnectionId,exactPath]` JSON encoding. `anchors` retain decoded report/settings/raw records, profile and native format/session IDs, candidate mask windows, nullable equipment bounds, issues and overlapping anchor IDs. Unknown report formats retain their checked raw chunks with `report:null`; a malformed selected supported report rejects instead of being downgraded to opaque success.

Association uses **actual** fileVersion/family/familyVersion/sessionId and the supporting chunk's native origin word within `[equipmentStart,equipmentEnd)`. Required `clock:'shared-device-reported-seconds'` declares one unchanged device clock; it does not establish synchronization, UTC, owner identity or reset recovery. Bounds require a complete compatible report clock, one correctly ordered equipment-on/off, closed positive mask windows, no overflow and no recognized timed records beyond equipment-off. Zero-length equipment runs remain raw unresolved evidence. UInt32 overflows, backwards/uncertain native times and clock barriers are fenced without wrap/epoch/DST repair. Candidate mask windows on an unresolved anchor remain evidence, not accepted intervals.

Exact paths may span P directories within the same selected machine directory; cross-machine selection rejects before opening. No automatic properties/backup/radix choice, card-wide body scan, owner inference, whole-night merging, resampling or deduplication occurs. Reused IDs at disjoint native times can resolve separately. Duplicate/conflicting or overlapping anchors keep **all** candidates, including overlaps across different session IDs. An unresolved same-key anchor blocks a unique successful match. Same-role/same-origin supporting chunks keep every competitor instead of preferring the first file or silently discarding byte-identical copies.

| Association status | Meaning |
| --- | --- |
| `associated` | Unique compatible native-key equipment window; declared interval extent fits when present. |
| `ambiguous` | Multiple clock matches or overlapping anchor windows; all candidates retained. |
| `unmatched` | No selected anchor has the native format/session key. |
| `anchor-unresolved` | Same-key report clock/sequence is unresolved, even if another same-key window appears usable. |
| `outside-anchor` | Native origin lies outside all usable same-key half-open windows. |
| `nominal-extent-outside-anchor` | Interval count × seconds exceeds the chosen window or UInt32 clock range. |
| `competing-support` | Multiple otherwise matching chunks share anchor, extension and origin. |
| `unsupported-role-layout` | No selected compatible event/interval role layout; native bytes remain available. |

`nativeAnchorIds` preserves every same-key anchor, `anchorIds` every equipment window containing the origin, `competingChunks` every retained peer. An interval's `nominalDurationSeconds`/`nominalEndRawSeconds` come only from its header. **`verifiedDurationSeconds` is always null**. Supporting bodies are original CRC-checked bytes; association does not decode their individual event/sample positions or prove containment/completeness/clinical duration. Continue using the existing profile-specific event/signal handles for those decoded bodies. `complete:true` means all selected bytes were checked and native cleanup acknowledged; it does not mean association is unique. `allDetailsAssociated` is false for an empty detail selection and true only when every selected detail has status `associated`.

| Session option | Default / hard limit |
| --- | --- |
| `maxFiles` | 128 /2048 selected paths; checked before selection copies/open |
| `maxChunks` | 4096 /65536 aggregate original chunks |
| `maxNativeBytes` | 16 MiB /128 MiB aggregate original chunk bytes; preflight selected sizes before open |
| `maxReportRecords` / `maxSettings` | 65536 /262144 each, aggregate across anchors |
| `maxAssociations` | 65536 /1000000 retained native-key/matching/overlap/competing links |
| `maxComparisons` | 1000000 /10000000 bounded association/overlap/competing comparisons |
| `operationTimeoutMs` | 30000 /300000 ms for the whole collection |
| `timeoutMs` / `closeTimeoutMs` | 5000 /2000 ms defaults; hard 300000 /30000 ms per native owner |

`parser` accepts only the raw reader's byte/chunk/header/descriptor limits. Session selection pins each extension, admits per-chunk native identities and does not accept nested `expected`/`consistency`/`signal` overrides. The native-byte limit measures retained original chunk bytes, not host buffers, temporary snapshots, decoded objects or total JS heap. Sorted per-format/native-key window indexes and shared candidate ID arrays avoid repeated card scans and duplicate raw buffers. Comparisons/links still fail closed under heavy conflicts. Processing is finite and demand-driven; use the existing optional worker host to keep acquisition/HTTP/file work off the browser UI thread.

## Final selected-scope audit and remaining gates

The six selected plaintext implementation steps are audited complete. [The format audit](../../../evidence/audits/philips-format-audit.json) reconciles raw envelopes, 12report/10 event/12signal profiles, source/body offsets, clock barriers, selected association, cleanup/resource ownership and inert optional-backend packaging. This closes the planned baseline, while these contracts remain explicit gates:

- Actual-header F0V3 event timing and the unobserved F3V3 fileVersion3 interval branch need independently verified contracts/vectors.
- Unknown descriptors/firmware and uncertain statistics, counters, pressure/mode defaults and clinical meanings remain raw or rejected.
- Native timestamps/common-clock assertions do not establish synchronization, verified final intervals, per-event/sample containment, clinical duration or whole-night reconstruction. No implicit reset/recovery policy is shipped.
- DS2's encrypted202 byte wrapper has a contract audit, **no decryption implementation**. Host key/provider/authentication contracts and independent good/bad vectors are required; no embedded keys or unauthenticated zero-tag recovery.
- Synthetic testing does not establish authorized real-card/model/firmware/platform or clinical acceptance. Physical/account acceptance remains priority 1, last.

Priority 3's ResMed and Philips selected baselines are complete with their documented gates. The implementation queue moves to priority 4, Tobii Pro screen trackers followed by EyeLink.

## Integrity and limits

Every header ends with the unsigned 8-bit sum of all preceding header bytes. Payload CRC is stored little-endian after the body and excludes the header:

| Version | Independent implementation |
| --- | --- |
| 2 | CRC-16/KERMIT, reflected polynomial0x8408, seed0, no final XOR. |
| 3 | CRC-32/MPEG-2, polynomial0x04c11db7, seed0xffffffff, no final XOR; each payload byte is processed as `[0,0,0,byte]`. This is not ordinary MPEG-2 over the unexpanded body and not gzip CRC32. |

`integrity.scope:'payload-only'` distinguishes this from the separately checked header. No synthetic word buffers are allocated for the v3 calculation; small generated lookup tables are lazy. All checks precede successful chunk delivery. These are format-integrity checks, not cryptographic source/device/patient authentication.

| Option | Default / hard limit |
| --- | --- |
| `maxFileBytes` | 8 GiB /Number.MAX_SAFE_INTEGER; memory size checked before snapshot |
| `maxChunks` | 100000 /1000000 |
| `maxChunkBytes` | 65535 /65535, minimum 18 |
| `maxHeaderBytes` | 2048 /4096, minimum 16 |
| `maxSignals` | 32 /255 interval descriptors |
| `maxHeaderEntries` | 128 /255 V3 normal-header pairs |
| Owned `timeoutMs` / `closeTimeoutMs` | 5000 /2000 ms defaults, existing owner hard caps300000 /30000 ms |

Variable-header lengths are checked against file/chunk/header budgets before reading their ranges. The physical unsigned 16-bit chunk maximum is covered by an independent65535-byte vector. One chunk is allocated/verified per demanded pull. The shared owner supplies whole-operation deadlines, abort, late-open acknowledgement, forced-close reporting and parser-state release. Standalone cursors accept `signal` but do not invent native ownership or a separate timeout layer. Hosts must fence sharing of the same native handle across separate connections.

## Worker/server use and source audit

The existing server module contract is unchanged:

```ts
export function createDevices() {
  return {
    pap: { device: philipsPrs1Device(hostPinnedOptions), setup: undefined },
  };
}
```

Register that trusted module with the existing [worker/server](../../../docs/api/SERVER.md). A client uses `await client.start('pap')` then `getProfile()`/profile stream. File selection, source owner and expected format stay in host code. Actual acquisition-worker HTTP checks cover v2/v3/interval output, UInt32 fields, raw byte arrays, duplicate headers, unknown interval hints, corruption rejection, and card/properties identity/raw/source transport. Signal worker checks additionally cover signed flow, pressure gains, Float64 NaN masks, SpO2 out-of-range evidence and card-pinned ownership. No Philips SDK, Node backend, firmware tool or runtime dependency is downloaded by import. Browser file providers and optional Node/server providers use the same parser; no renderer/charting dependency is added.

Format facts were audited in the pinned public [OSCAR PRS1 parser](https://gitlab.com/CrimsonNape/oscar-sql/-/blob/58bfe121498d1e0059ac3b697a8c4c0698117110/oscar/SleepLib/loader_plugins/prs1_parser.cpp) and [loader](https://gitlab.com/CrimsonNape/oscar-sql/-/blob/58bfe121498d1e0059ac3b697a8c4c0698117110/oscar/SleepLib/loader_plugins/prs1_loader.cpp). Channel units are checked against the same commit's [schema](https://gitlab.com/CrimsonNape/oscar-sql/-/blob/58bfe121498d1e0059ac3b697a8c4c0698117110/oscar/SleepLib/schema.cpp). Report/tag/width facts are audited in the same commit's [F0 parser](https://gitlab.com/CrimsonNape/oscar-sql/-/blob/58bfe121498d1e0059ac3b697a8c4c0698117110/oscar/SleepLib/loader_plugins/prs1_parser_xpap.cpp). Only structural/polynomial/scale/unit facts inform this independent implementation; no source/tables, Qt, vendor SDK, model whitelist or patient file is redistributed. The parser code, despite a nearby broader comment, computes payload CRC over the body after reading the header; the scope is independently tested here by changing and re-summing a header without changing the body CRC.

Latest increment:21 new session tests+205focused PRS1/card/F0/F5/F3/report/event/signal regressions+12actual worker HTTP checks (238total), strict public session/raw/source/clock hints and 25independent Python session vectors. All 9primary hashes rechecked. Build, package/import/pointer and authority/mirror/checklist checks pass; no runtime/backend dependencies added. Philips selected plaintext6/6baseline complete with gates; priority 4 Tobii Pro screen tracking next. DS2decryption and physical/firmware/clinical acceptance remain unimplemented or unverified, as listed above.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · Recording or file · Core · philipsPrs1Device

`health-codec/files/philips-pap` · [Type declarations](../../../dist/files/philips-pap.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `philipsPrs1Device(inputOptions)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof philipsPrs1Device>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  inputOptions: Parameters<typeof philipsPrs1Device>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ inputOptions, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof philipsPrs1Device>;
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

<a name="api-2"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsPropertiesDevice</summary>

`health-codec/files/philips-pap` · [Type declarations](../../../dist/files/philips-pap.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `philipsPropertiesDevice(inputOptions)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof philipsPropertiesDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  inputOptions: Parameters<typeof philipsPropertiesDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ inputOptions, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof philipsPropertiesDevice>;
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

<a name="api-3"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsSignalsDevice</summary>

`health-codec/files/philips-pap` · [Type declarations](../../../dist/files/philips-pap.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `philipsSignalsDevice(kind, profile, inputOptions)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof philipsSignalsDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  kind: Parameters<typeof philipsSignalsDevice>[0];
  profile: Parameters<typeof philipsSignalsDevice>[1];
  inputOptions: Parameters<typeof philipsSignalsDevice>[2];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ kind, profile, inputOptions, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof philipsSignalsDevice>;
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

<a name="api-4"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsReportsDevice</summary>

`health-codec/files/philips-pap` · [Type declarations](../../../dist/files/philips-pap.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `philipsReportsDevice(kind, profile, inputOptions)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof philipsReportsDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  kind: Parameters<typeof philipsReportsDevice>[0];
  profile: Parameters<typeof philipsReportsDevice>[1];
  inputOptions: Parameters<typeof philipsReportsDevice>[2];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ kind, profile, inputOptions, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof philipsReportsDevice>;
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

<a name="api-5"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsEventsDevice</summary>

`health-codec/files/philips-pap` · [Type declarations](../../../dist/files/philips-pap.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `philipsEventsDevice(profile, inputOptions)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof philipsEventsDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  profile: Parameters<typeof philipsEventsDevice>[0];
  inputOptions: Parameters<typeof philipsEventsDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ profile, inputOptions, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof philipsEventsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'profile'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-6"></a>

<details>
<summary>Profile or device status · Recording or file · Core · philipsSessionsDevice</summary>

`health-codec/files/philips-pap` · [Type declarations](../../../dist/files/philips-pap.d.ts) · [Setup example](#option-5)

| Call | What you get |
| --- | --- |
| `philipsSessionsDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof philipsSessionsDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof philipsSessionsDevice>;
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

[Back to Home health and sleep](../README.md#home-health-and-sleep) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
