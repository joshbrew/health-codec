# ResMed selected file baseline

<!-- generated overview -->

[All drivers](../README.md) / [Home health and sleep](../README.md#home-health-and-sleep) · [Detailed guide](../../../docs/home-health/RESMED.md) · [API reference and types](#api-reference-and-types)

**Inspect recorded breathing, pressure and session details.** Open the supported files from a copied data card. Check the signal labels in the recording.

**External resources** · [OSCAR downloads](https://www.sleepfiles.com/OSCAR/)

<details>
<summary>Supported formats and testing limits</summary>

Selected SAD/SA2/TCV/EDF card files and session evidence

Source-backed containers/CRC/EOF/common/worker baseline checked. Unknown checksums, semantics, recovery and actual files remain limited.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Respiration](#setup) | Recording or file · Core | Read, subscribe, collect samples |
| [Profile or device status](#option-1) | Recording or file · Core | Read, subscribe, save messages |
| [Profile or device status](#option-2) | Recording or file · Core | Read, subscribe, save messages |
| [Profile or device status](#option-3) | Recording or file · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read respiration once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Respiration · Recording or file · `resmedEdfDevice`

#### Setup

Choose a BRP recording and verify the first signal matches Flow.40ms. Set the source and file opener in options.

[Find the connection settings and examples](../../../docs/home-health/RESMED.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { resmedEdfDevice } from 'health-codec/files/resmed';

export async function runSensor({ options, setup }) {
  const sensor = resmedEdfDevice(
    'BRP',
    [{ role: 'flow', signalIndex: 0, label: 'Flow.40ms' }],
    options,
  );
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

**What you should see** · The console shows the reading under `respiration`. Look for `channels`, `recordIndex`, `onsetSeconds`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Respiration | `device.getRespiration()` | `'respiration'` | `result.data.respiration` | `channels`, `recordIndex`, `onsetSeconds`, `clockId`, `done` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `container`, `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('respiration', (data) => {
  console.log(data?.channels, data?.recordIndex);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Respiration** · The recorder uses EDF onset times and the rate in the signal header. Choose channels with one rate and a known onset. Keep the full record for other channels.

~~~js
const recording = device.record('respiration', {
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
const recording = device.record('respiration', {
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `resmedEdfDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Profile or device status · Recording or file · Core · resmedIdentificationDevice</summary>

### Profile or device status · Recording or file · `resmedIdentificationDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/RESMED.md).

| Pass in | Where it comes from |
| --- | --- |
| `kind` | Choose the format or device type the driver should use. `ResmedIdentificationKind`. |
| `inputOptions` | The recording source and the settings for opening its files. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ kind, inputOptions, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { resmedIdentificationDevice } from 'health-codec/files/resmed';

export async function runSensor({ kind, inputOptions, setup }) {
  const sensor = resmedIdentificationDevice(kind, inputOptions);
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

**What you should see** · The console shows the reading under `profile`. Look for `kind`, `format`, `sourceText`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `kind`, `format`, `sourceText`, `recognized`, `reported` |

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

[API reference and types for `resmedIdentificationDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Profile or device status · Recording or file · Core · resmedStrDevice</summary>

### Profile or device status · Recording or file · `resmedStrDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/RESMED.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { resmedStrDevice } from 'health-codec/files/resmed';

export async function runSensor({ options, setup }) {
  const sensor = resmedStrDevice(options);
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

**What you should see** · The console shows the reading under `profile`. Look for `representation`, `recordIndex`, `clock`. The connection closes after the read.

To try respiration, change `device.getProfile()` to `device.getRespiration()` in the task. Look under `result.data.respiration`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `representation`, `recordIndex`, `clock`, `mask`, `summary` |
| Respiration | `device.getRespiration()` | `'respiration'` | `result.data.respiration` | `representation`, `recordIndex`, `clock`, `fields`, `done` |
| Pressure | `device.getPressure()` | `'pressure'` | `result.data.pressure` | `representation`, `recordIndex`, `clock`, `fields`, `done` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `container`, `schema`, `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.representation, data?.recordIndex);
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

[API reference and types for `resmedStrDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Profile or device status · Recording or file · Core · resmedSessionsDevice</summary>

### Profile or device status · Recording or file · `resmedSessionsDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/home-health/RESMED.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { resmedSessionsDevice } from 'health-codec/files/resmed';

export async function runSensor({ options }) {
  const sensor = resmedSessionsDevice(options);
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

**What you should see** · The console shows the reading under `profile`. Look for `kind`, `clock`, `str`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `kind`, `clock`, `str`, `identification`, `unresolvedStrRecords` |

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

[API reference and types for `resmedSessionsDevice`](#api-4)

</details>

<!-- end overview -->

Integration ID: `resmed`. [Guide](../../../docs/home-health/RESMED.md). [Route inventory](integration.json). [Coverage](../../../evidence/coverage/resmed-coverage.json). [Completed format audit](../../../evidence/audits/resmed-format-audit.json).

`health-codec/files/resmed` owns [explicit numeric/annotation profiles](device.ts),[lazy card/header indexing](card.ts),[Identification JSON/TGT](identification.ts),[STR records](str.ts) with one [typed role registry](str-profile.ts),[session evidence](sessions.ts)/[contracts](session-types.ts) and [bounded opaque vendor sidecars](sidecar.ts). [Civil calendars](calendar.ts) have one shared owner. BRP/TCV/PLD/SAD/SA2/EVE/CSL selected profiles are implemented;AEV is header-only and unresolved fields remain native. The registry audits60 exact ASCII labels;STR retains117 roles/157 labels,duplicates,unknown channels and mode limits.

Canonical `../../files/edf.ts` owns EDF parsing/calibration. `../../files/gzip.ts` adds bounded native gzip plus independently checked aggregate CRC32/ISIZE;`../../files/edf-device.ts` owns wrapper provenance and demand-driven records. `../../files/owned-input.ts` supplies one deadline/abort/late-open/acknowledged-close owner,now releasing parser/decoded state on close. No SDK/backend/worker is created by import. Native tools use `.api`.

`card.device`, `strDevice`, `sessions`/`sessionsDevice`, `inspect` and `checksum` pin exact paths and share per-file leases/forced-close quarantine. Compressed and plain copies remain distinct. Source identities,clocks,raw arrays and conflicts survive native/common/worker HTTP workflows. Vendor sidecars and Crc16 are explicitly unverified.

ResMed6/6 selected source-backed baseline steps are complete. Vendor CRC/undocumented encodings or semantics/recovery and real model acceptance remain explicit gates;blanket firmware,clinical,UTC,archive/member,cloud or device-control claims are excluded. Priority3 continues with Philips DreamStation;physical/account acceptance stays priority1,last.

<!-- generated driver guide -->

## ResMed local EDF, STR summaries and metadata

`health-codec/files/resmed` adds an independent, explicitly selected ResMed EDF profile over the canonical [EDF reader](../../files/edf.ts) and [finite device handle](../../files/edf-device.ts). [Coverage](../../../evidence/coverage/resmed-coverage.json). [Owned integration](README.md).

Current coverage includes **individual standards-compliant BRP, TCV, PLD, SAD, SA2, EVE and CSL profiles**, plus a bounded, lazy SD/export index with filename groups and independent header inspection. It also decodes bounded JSON/TGT Identification metadata through native and finite getProfile handles. Selected STR summaries/settings are now organized into typed native fields with generic profile/respiration/pressure getters. Selected cross-file session evidence is now available for closed STR intervals on an explicitly shared civil clock. Noon repair, clock changes and unsupported/discontinuous layouts remain outside that baseline. The selected baseline is now audited across 6/6 implementation steps; [the format audit](../../../evidence/audits/resmed-format-audit.json) records exact unresolved contracts. It does not establish blanket AirSense/AirCurve/S9/Lumis or firmware compatibility. Host selection determines actual file/model provenance; labels are not hardware attestation.

## A few lines to read a file

```js
import { createHealthApi } from 'health-codec/api';
import { resmedEdfDevice } from 'health-codec/files/resmed';

const pap = createHealthApi({
  pap: resmedEdfDevice(
    'BRP',
    [
      { role: 'flow', signalIndex: 0, label: 'Flow.40ms' },
      { role: 'maskPressure', signalIndex: 1, label: 'Press.40ms' },
    ],
    {
      source: {
        targetUserId: 'owner',
        connectionId: 'file-a',
        deviceId: 'selected-pap',
        transport: 'file',
      },
      open: () => ({ input: authorizedFile }), // File/Blob,Uint8Array,or bounded BinaryFileSource.
    },
  ),
}).device('pap');
await pap.start({});

try {
  const reading = await pap.getRespiration();
  if (reading.status === 'ok') {
    console.log(reading.data.respiration.channels); // Native digital/physical samples and header metadata.
    console.log(reading.raw); // Complete record,all channels and original header.
  }
} finally {
  await pap.disconnect();
}
```

Inspect the authorized file with `openEdf(file)` from `health-codec/files/edf` to see its header before choosing indices and exact labels. `resmedEdfProfiles` exposes the immutable supported role/label table. If labels differ, retain the file through generic EDF tooling or add a separately audited profile; there is no prefix/locale guessing.

| File profile | Selected common data | Boundary |
| --- | --- | --- |
| BRP | Flow under `getRespiration`, mask pressure under `getPressure` | Flow/mask pressure and native respiratory-event code words; rate comes from the header, not `.40ms` |
| TCV | Standalone native trigger/cycle code samples under `getRespiration` | Exact `TrigCycEvt.40ms`; newer stock AS11 source fact, not a firmware/model claim or clinical classification |
| PLD | Respiratory rate, leak, ventilation, volumes, ratios, snore, flow limitation, timing, target/alveolar ventilation and spontaneous trigger/cycle ratios under `getRespiration`; native/mask/inspiratory/expiratory pressure under `getPressure` | Header units/rates/calibration remain authoritative; no setting or mode inference |
| SAD / SA2 | Selected pulse under `getHeartRate`, oxygen under `getOxygenSaturation` | Recorded scalar channels; not raw PPG |
| EVE / CSL | `getEvents`, with empty numeric selection `[]` | Original EDF annotation text and relative onset; raw duration and bytes retained, not a derived diagnosis |

Only the chosen families get typed common methods. A SAD selection containing only oxygen has no typed heart-rate method. EVE/CSL permit no numeric channel selections. Duplicate roles or indices, unknown/cross-family labels and empty numeric selections fail before opening. The actual header index/label is checked after opening; failure closes the owned input. Changing the caller's selection array later does not change the pins.

## Index an authorized SD-card/export selection

```js
import { createResmedCard } from 'health-codec/files/resmed';

const card = createResmedCard(
  [...selectedFiles].map((file) => ({
    path: file.webkitRelativePath,
    size: file.size,
    open: () => ({ input: file }),
  })),
  {
    rootPrefix: 'SDCARD', // Explicit outer folder in this selection;omit if paths are already root-relative.
    source: {
      targetUserId: 'owner',
      connectionId: 'card-a',
      deviceId: 'selected-pap',
      transport: 'file',
    },
  },
);
console.log(card.inventory); // No open callback or sample read has occurred.
const group = await card.inspectGroup(card.groups[0].id);
console.log(
  group.files.map((f) => ({
    path: f.file.path,
    comparison: f.filenameHeaderCalendar,
    close: f.close,
  })),
);

const path = card.inventory.find(
  (f) => f.kind === 'BRP' && f.availability === 'present',
).path;
const definition = card.device(path, 'BRP', [
  { role: 'flow', signalIndex: 0, label: 'Flow.40ms' },
]);
// Register definition with createHealthApi;use the same start/getRespiration/disconnect workflow.
```

`selectedFiles` is an explicitly authorized directory selection, not an automatic disk scan. Native hosts supply the same `{path,size,open(signal)}` descriptors; `open` returns the existing `{input,close?}` owned-input contract. Bind any filesystem path inside that trusted callback. Only metadata is snapshotted at indexing; open callbacks are pinned and file size is rechecked against each actual handle. A card index does not verify patient assignment, serial number or cryptographic provenance.

Recognized layout subsets:

- Root `Identification.json` / `Identification.tgt`:listed lazily; explicit bounded decoding is available below. Root `Identification.crc` is an opaque sidecar, not verified identification.
- Root `STR.edf`, root `STR_YYYYMMDD.edf`, or `STR_Backup/STR_YYYYMMDD.edf` (and exact `.edf.gz` counterparts):lazy inventory/header inspection and explicit `card.strDevice(path,settings)`; no newest-backup selection or merging.
- `DATALOG/YYYYMMDD_HHMMSS_KIND.edf`, optionally inside one eight-digit date folder:BRP, TCV, PLD, SAD, SA2, EVE, CSL and AEV. `.edf.gz` counterparts are recognized without choosing/deleting duplicates. AEV supports header evidence only. Classification is ASCII case-insensitive; original spelling is retained.
- Matching detail `.crc`, root `STR.crc` and root `Identification.crc` entries support bounded opaque reads, without verifying or interpreting the vendor checksum. `checksumCandidates` lists all filename-related paths; there is no single preferred-copy field.
- Other paths/alternate layouts remain `unknown`. Empty files remain listed and cannot be opened through this API. No archives are extracted and no card files are written.

Paths must be relative, forward-slash separated and unambiguous:no absolute/drive/UNC paths, backslashes, empty/dot/traversal segments, control characters or trailing dot/space components. Duplicate paths are rejected case-insensitively. An explicit `rootPrefix` must match every supplied path; it is never guessed. Indexing is bounded by `maxFiles` (default 10000, maximum 100000), `maxPathBytes` (default 512, maximum 4096), `maxFileBytes` (default 8 GiB) and `maxTotalBytes` (default 64 GiB). Per-component paths are bounded to 255UTF-8 bytes and 64components. These are metadata limits, not payload allocations.

`card.groups` associates **only the same folder and filename timestamp**. Folder dates and filename calendars are retained separately; no noon-to-noon therapy day is inferred by filename grouping. Gregorian filename validation uses arithmetic, without allocating per-record dates. Matching stamps in different folders stay separate. A group may contain missing or empty signal families and is not a verified sleep/therapy session.

`card.inspect(path,options)` reads only the EDF header from plain files and closes the owned input. It supports selected detail files, AEV and STR; SA2 has the shared SAD numeric profile. Gzip requires complete bounded container expansion first, then only the decoded EDF header is inspected. `inspectGroup(id,options)` inspects present non-checksum files sequentially. Each result contains the original `EdfHeader`, a filename/header comparison (`same-printed-fields`, `different-printed-fields` or `unresolved`), nominal recorded seconds and the native cleanup receipt. Comparing the printed two-digit year does not resolve its century/timezone. Nominal recorded seconds exclude discontinuous gaps and are not elapsed session duration. No header is repaired from a filename.

Header inspection reuses the canonical `connectEdf(input,options,signal)` EDF connection from `health-codec/files/edf-device`; await its `ready` before direct `metadata/read` use and always close it. EDF and Identification share one parser-independent owned-file deadline/abort/late-open/acknowledged-close implementation (`src/files/owned-input.ts`); EDF still has one canonical container parser. Card inspection additionally bounds the header byte range with `maxHeaderBytes` (default 128 KiB, maximum 1 MiB), and pulls no decoded signal records. Compressed inputs still require full bounded container preparation. In-memory inputs are sliced by range instead of copied in full merely to inspect a header. Optional `parser`, `timeoutMs`, `closeTimeoutMs` and `signal` retain the EDF contracts.

Only one acquisition per indexed path may be active within a card instance. Concurrent inspection/device acquisition is rejected without closing the current owner. Cleanup must resolve after native acknowledgement; an explicit forced receipt or rejected close keeps the path quarantined. A late opening is closed when it arrives; until then its lease remains held. Failed inspection rejects the group request. Forced cleanup stops before opening the next file and returns `complete:false`; empty/checksum-only groups also report false. The host must fence native handle sharing across different card instances. No worker/backend is downloaded; low-cost indexing is synchronous and header inspection is sequential. A host may put the existing file/server workflow in a worker.

`card.device(path,kind,channels,settings)` pins an exact indexed file and checks its filename kind before opening. Familiar typed methods still depend only on the explicit channel selections. Common setup cannot supply a different path or owner. Each file's source connection ID includes its relative path, keeping native file-relative clocks separate. The original source device/user assignment remains host-authored. Unknown channels and raw headers can contain identifying information; they remain application data, not diagnostic messages.

## Identification metadata: JSON and TGT

```ts
import {
  readResmedIdentification,
  resmedIdentificationDevice,
} from 'health-codec/files/resmed';

const metadata = readResmedIdentification('json', bytes); // Or explicit 'tgt'.
const serial = metadata.reported.serialNumber;
if (serial.state === 'present') saveReportedSerial(serial.value);

const pap = createHealthApi({
  pap: resmedIdentificationDevice('json', {
    source,
    open: () => ({ input: authorizedIdentificationFile }),
  }),
}).device('pap');
await pap.start(undefined); // One bounded load,then acknowledged close before readiness.
try {
  const result = await pap.getProfile();
  if (result.status === 'ok') saveProfile(result.data.profile, result.raw);
  console.log(pap.api.connection().metadata()); // Full typed native Identification data.
} finally {
  await pap.disconnect();
}
```

On an indexed card the same operation is compact:

```ts
const identification = await card.identification(); // JSON preferred when present.
if (identification.complete)
  saveProfile(identification.data, identification.source);
const definition = card.identificationDevice(); // Register with createHealthApi,getProfile().
// Explicitly choose a different file only when intended:
const tgt = await card.identification('Identification.tgt');
```

The default picks root JSON when present, otherwise TGT, as the pinned primary implementation does for cards that may contain an older Identification file. Empty, malformed, oversized or unrecognized JSON does **not** automatically fall back to TGT. Empty/malformed files reject; valid but unrecognized JSON is returned with `recognized:false`. Explicit paths must refer to exact recognized indexed paths. Case-insensitive classification does not change the original path spelling. No files are opened during indexing or definition creation.

Both readers return `kind:'resmed-identification'`, complete owned `raw` bytes, strict UTF8 `sourceText` including BOM/original spacing, line endings and numeric/escaped spellings, and `identity:'reported-file-fields-not-authenticated'`. The three reported fields are `serialNumber`, `productCode`, `productName`. Every field distinguishes `state:'absent'` with null value, `state:'invalid-type'` with the original JSON `rawValue`, or `state:'present'` with the exact string, including empty strings/leading zeros. Numeric IDs are never coerced to strings. These reported values do not replace host `source.deviceId`, grant account access, authenticate a device/patient or prove that adjacent recordings came from the same machine.

| Format | Preserved data and projection |
| --- | --- |
| JSON | Full bounded `document` and exact `FlowGenerator.IdentificationProfiles.Product` object at `.product`, or null if missing/wrong type. Only case-sensitive `SerialNumber`, `ProductCode`, `ProductName` at that exact path are projected. Unknown fields/arrays remain available. |
| TGT | Every source line with `lineNumber`, original text and `ending:'lf'|'crlf'|'cr'|'none'`, plus ordered `entries`, a null-prototype case-sensitive last-declaration-wins `fields` map and unique `duplicateKeys`. Exact `SRN`, `PCD`, `PNA` project to the three reported fields. Blank and unrecognized lines remain visible. |

The selected TGT dialect recognizes `#KEY value` with an ASCII-space separator, ASCII whitespace around the line, and an optional empty value. Extra spaces after the separator remain in the value; leading/trailing line whitespace is stripped for the projection only. Raw/source text retains original bytes. A single initial UTF8 BOM is removed only from parsing; the first parsed line excludes that BOM. CR/LF/CRLF boundaries are explicit. Tab-separated declarations, Unicode-whitespace alternatives and malformed lines are preserved as unrecognized rather than repaired. Duplicate fields remain fully visible in ordered entries even though the projected map uses the last declaration. The parser does not apply the reference loader's underscore/parenthesis edits, S9 prefix or series/mode inference. Product names remain reported strings.

JSON uses the existing bounded strict parser, with duplicate-key rejection, null-prototype frozen objects, depth/value limits and lossless unsafe lexical integers as `bigint`. Full source text remains authoritative for decimals/escaped spellings. Unsupported numeric representations that would lose integer precision, malformed UTF8/syntax and unpaired surrogate escapes fail explicitly; there is no replacement-decoding or schema guessing. Unknown JSON structures remain visible, with absent reported fields and `recognized:false`.

Limits apply before loading native payloads where indexed size is known:default 1 MiB/hard 16 MiB `maxBytes`; JSON default 16384/hard 131072 keys+values and default 32/hard 128 depth; TGT default 16384/hard 131072 lines and default 64 KiB/hard 1 MiB UTF8 bytes per line. `Uint8Array`/string standalone inputs are snapshotted; Blob/range sources use a single bounded read. Parsing is synchronous and bounded; hosts can use the existing acquisition-worker gateway to move it off their UI thread. No file-system paths are evaluated, no patient files are written, and no backend or worker is downloaded implicitly.

`card.identification(path?,options?)` returns `{file,source,data,close,complete}`. It shares the indexed per-file lease, size pin and late/forced-close quarantine with header/device reads. `complete` requires acknowledged cleanup; forced/rejected cleanup returns false and keeps the path quarantined. Per-file `source.connectionId` retains the exact indexed path. `signal`, `timeoutMs` (default 5s, maximum 300s) and `closeTimeoutMs` (default 2s, maximum 30s) apply to opening/reading/cleanup; pre-abort and indexed size caps prevent opening. A late opener is closed on arrival without reading data while its lease remains held.

`resmedIdentificationDevice(kind,options)` and `card.identificationDevice(path?,settings?)` expose only finite `getProfile()` and its one-element stream. Setup loads once and requires unforced cleanup before readiness; repeated getters reuse the parsed metadata during that active session. `.api.connection().reading` preserves full source/data/cleanup evidence, and `.metadata()` returns the complete typed Identification result. Explicit JSON/TGT selection has concrete output types in editor hints. No `getSleep`, treatment settings, session association, cloud login or shared-data permissions are inferred. The same definitions work through the existing authenticated HTTP/socket host; the source/open callback stays host-owned.

## STR summary and settings records

```ts
import { createHealthApi } from 'health-codec/api';
import { resmedStrDevice } from 'health-codec/files/resmed';

const pap = createHealthApi({
  pap: resmedStrDevice({
    source,
    open: () => ({ input: authorizedStrFile }),
  }),
}).device('pap');
// For an indexed card,replace the definition with card.strDevice('STR.edf').
// Backups require an explicit path,e.g. card.strDevice('STR_Backup/STR_20261001.edf').
await pap.start(undefined);

try {
  for await (const reading of pap.stream('profile')) {
    if (reading.status !== 'ok' || !reading.data.profile) continue;
    const record = reading.data.profile;
    saveNativeRecord(record, reading.raw.raw); // Complete original EdfReading.
    console.log(record.settings.mode?.map((field) => field.digital));
    console.log(record.summary.respiration.leakMedian); // Every matching native channel.
  }
} finally {
  await pap.disconnect();
}
```

This is a distinct aggregate-record API, not a waveform channel mapping. One immutable registry, `resmedStrProfiles`, exposes **117 roles / 157 exact selected labels**:4 mask, 22 respiratory-summary, 9 pressure-summary and 82 setting roles. Missing roles remain absent. All matching occurrences, including different aliases present together and repeated `Min PS`/`Max PS`, stay in header order; there is no silent first/last occurrence or mode-dependent choice. Known fields remain arrays of native channels rather than guessed scalar values, so unusual samples-per-record are retained. Unknown labels and annotation channels remain in `unmapped` and the complete original record. `labelOccurrence` is zero-based among identical labels in the full header.

| Handle / field | Output contract |
| --- | --- |
| `getProfile()` / `stream('profile')` | Entire `ResmedStrRecord`:mask fields/alignment, respiration/pressure summaries, settings, clock and unmapped channels. An empty selected range returns null, not zero-valued settings. |
| `getRespiration()` | `ResmedStrSummary<'respiration'>`:reported median/maximum/95 leak, respiratory rate, minute ventilation, tidal volume and I:E; reported AHI/AI/HI/UAI/CAI/OAI/CSR channels. Not computed indices, breath-level samples or clinical diagnoses. |
| `getPressure()` | `ResmedStrSummary<'pressure'>`:reported median/maximum/95 mask pressure, target expiratory pressure and target inspiratory pressure. It does not return settings as measurements. |
| `record.settings` | Native mode, pressure/PS limits/setpoints, CPAP/AutoSet/ForHer/bilevel/VAuto/iVAPS/ASV/ASVAuto start/setpoint fields, EPR/comfort, ramp, backup rates, timing/sensitivity, mask/access/filter/climate/humidity/temperature/tube fields. Prefix-specific roles coexist independently. |
| `record.mask.fields` | Original on/off slots, event counts and reported duration. `alignment` checks only whether on/off each have one matching channel with equal sample counts; missing, ambiguous or different-sample-count states remain explicit. No clinical/chronological validation or event-count assumption. |
| Every channel | Exact `EdfSignal`, signed `digital`, optional affine-calibrated `physical`, owned `raw` bytes and `labelOccurrence`. Original header unit, calibration offset, rate, prefilter and reserved fields survive. Arrays share the native record buffers; copy them if the application needs mutable independent storage. |

The reference implementation interprets mask on/off counts as minutes relative to device-local noon. This reader leaves signed counts, negative sentinels, zero, 1440 and out-of-day values untouched. It does not fill midnight boundaries, discard days, pair intervals or infer calendar dates. The source's daily-record interpretation does not override the actual EDF `recordDurationSeconds`, printed calendar or annotation/nominal relative onset. No timezone, century, UTC, therapy-day date or sleep duration is synthesized. These choices allow later session work to use evidence rather than repaired timestamps.

Every summary and setting uses the canonical EDF **complete affine calibration**, including its offset. Leak stays in the header unit (not implicitly L/min), tidal volume stays in its header unit (not implicitly mL), and raw digital counts remain available. Mode/comfort/EPR/timing codes are not generation-remapped or coerced to booleans. Ramp sentinels remain numeric. EPR fields are not hidden/defaulted based on flags. No derived IPAP=EPAP+PS, mode selection, AHI calculation or settings write is provided. `physical:false` avoids physical-array allocation for the whole file.

Direct native usage is `connectResmedStr(input,options,signal)`:await `.ready`, then `.metadata()` for the full EDF header, `.schema()` for exact role-to-index/unknown/duplicate-label evidence, and `.read()` for one `{source,data,raw,done}`. Always `.close()` in finally. Common results contain that unchanged `ResmedStrReading` under `raw`; its `.raw` is the full original `EdfReading`. Source remains host-pinned, including owner/device and indexed per-file connection identity. Schema/header snapshots cannot retarget projection. Exact label matches do not authenticate a device or its family/mode.

All three common methods share one exclusive cursor:calling profile then pressure reads different records. Use `getProfile()` once to correlate all fields within one record. `parser`, `fromRecord`, `toRecord`, `physical`, `timeoutMs` and `closeTimeoutMs` retain the canonical EDF limits/lifetime. A header-to-role index is compiled once per connection; projection makes one channel wrapper per native channel without copying waveform arrays. No background read, prefetch, resampling, SDK or backend is added. Per-path card leases and forced-close quarantine also apply to STR.

The existing [worker/server registration](../../../docs/api/SERVER.md) accepts `export function createDevices(){return {pap:{device:card.strDevice('STR.edf'),setup:undefined}}}` from a host-owned module. Clients use `await client.start('pap')` and the same getters; source and typed arrays survive the wire format. Hosts choose files, accounts/access and ownership; remote setup cannot supply arbitrary disk paths. There is no vendor cloud dependency.

Only exact selected standard-EDF ASCII labels are projected, including source-listed ASCII locale spellings. Additional observed localized/model/firmware labels, nonstandard headers, CRC semantics and broader session/clock recovery remain explicit follow-up work. Synthetic test coverage does not establish compatibility with every machine or treatment mode.

## Cross-file sessions with explicit evidence

```ts
const options = {
  strPath: 'STR.edf', // Or an exact STR_Backup path.
  strStartDate: '2026-10-01', // Host-confirmed full date of STR record0.
  clock: 'shared-device-local-civil', // Host asserts these files share one civil clock.
} as const;
const report = await card.sessions(options);
for (const session of report.sessions) {
  console.log(
    session.id,
    session.startSeconds,
    session.endSeconds,
    session.files,
  );
}
console.log(
  report.files.map((f) => ({
    path: f.file.path,
    status: f.status,
    issue: f.issue,
  })),
);
```

For the same finite report through the familiar API:

```ts
const pap = createHealthApi({ pap: card.sessionsDevice(options) }).device(
  'pap',
);
await pap.start(undefined); // Bounded sequential collection and acknowledged cleanup.
try {
  const result = await pap.getProfile();
  if (result.status === 'ok')
    saveSessionEvidence(result.data.profile, result.raw);
  console.log(pap.api.connection().metadata()); // The same authoritative report shape.
} finally {
  await pap.disconnect();
}
```

`ResmedSessionReport` is evidence on a **host-declared shared local civil clock**, not authenticated device/patient ownership, measured sleep or a UTC timeline. Every start/end is a half-open offset in seconds from `clock.origin` (the supplied STR record0 date at 12:00). The supplied full date must match STR's printed date, its header must start at 12:00 with 86400-second daily records, and it must not be discontinuous. A native record onset that disagrees with its daily ordinal also blocks links; annotation timing is not silently replaced. The date anchor is explicit; no century pivot, DST/timezone conversion or header repair occurs. Ordinal arithmetic works across leap days, centuries and year boundaries without allocating per-sample dates. `str.clockIssue` blocks session links when those clock declarations disagree. The host must select a coherent immutable card/export snapshot and separate clock changes; sequential reads are not an atomic live-SD snapshot.

The collector retains all selected native STR readings under `str.records`, including original headers, counts, unknown fields and settings. It uses `physical:false` to avoid unused floating arrays; native calibration is still in each header. A selected record number stays its original number, including when `fromRecord/toRecord` select a bounded slice. `unresolvedStrRecords` reports missing, ambiguous or unequal-length mask channels. Aligned slots retain signed counts under `maskSlots`, with explicit `closed`, `negative-sentinel`, `zero-boundary-unresolved`, `out-of-range` or `nonpositive-span` states. Only unique aligned pairs with **0 < on < off <=1440** create windows. Zero is ambiguous at a noon boundary; it is not repaired. Negative endpoints are not synthesized. No day/session is discarded merely because it contains unresolved slots. Reported duration/event counts do not invent endpoints or validate sleep.

### Association checks

| Evidence | Required behavior |
| --- | --- |
| Reported device serial | Exactly one nonempty standalone `SRN=` token in STR and each detail EDF recording-identification field. Preserve all token values; missing, empty, embedded-only or duplicate declarations never pick a winner. Detail and STR serials must agree. |
| Identification metadata | JSON-if-present, otherwise TGT, when available; its nonempty reported serial must also agree. Malformed/empty JSON does not fall back. `identificationPath:false` explicitly omits this extra check; it does not omit STR/detail serial agreement. Strings are compared exactly, including leading zeros. These are reported consistency checks, not authentication or host source reassignment. |
| Detail calendar | Full date/time from an indexed detail filename must agree with the EDF's printed date/time. No folder/stamp grouping, nearest-file guess or repaired header substitutes for this check. All raw declarations remain visible. |
| Numeric BRP/TCV/PLD/SAD/SA2 files | Continuous/ordinary standard EDF only. For plain inputs, read and close only the header; gzip expands the complete container before inspection but never pulls decoded numeric records; its checked record count/duration defines an interval. Unique containment in one closed STR window associates it; overlap-only stays partial and competing windows stay ambiguous. SA2 association does not add physiological signal decoding. |
| EVE/CSL annotations | Read bounded native EDF annotation records. Each non-timekeeping TAL uses its original onset/duration and explicit native record/signal/annotation indices. One file can be `partitioned` across several windows. A point exactly at a mask-off boundary is outside that window. Cross-boundary annotations stay overlap-only; no diagnosis/classification is inferred from text. EDF+D annotation timing is retained directly. |
| Overlaps | Overlapping STR windows remain ambiguous. Same-family numeric-file overlaps appear in `recordingOverlaps`; both files survive and no data is merged, deduplicated, resampled or automatically preferred. |
| Cleanup | One canonical owned-file connection at a time, with existing card per-path leases. A forced STR close stops before details; a forced detail close clears its links and stops before the next file. Native reports return `complete:false`; common setup refuses readiness. Late-open cleanup and quarantined paths retain the existing owner contract. |

`files[].segments` retain all candidate IDs and `associated`, `ambiguous`, `overlap-only` or `unmatched` status. `files[].issue` explains blocked identity, clock, discontinuity, empty-file, missing-annotation or cleanup evidence. The file-level status can also be `partitioned`, `partial` or `blocked`. Native demanded event records remain in `files[].records`; numeric files retain full headers and can be opened through the existing `card.device()` for selected data. `sessions[].files` means the file has at least one associated segment; inspect its segment statuses before using other parts of that file. STR daily summary statistics/settings are not copied onto a session as if they were measured for that session.

`complete:true` means collection finished with acknowledged cleanup, including explicitly blocked/unmatched evidence. It does not mean every file matched. `allFilesAssociated:true` additionally requires at least one selected detail file, all selected files associated/partitioned, and no same-family numeric overlap. Neither flag asserts physical or clinical acceptance. Common setup requires complete collection, consistent report source and clean close receipts; `getProfile()` and its `raw` use the same canonical `ResmedSessionReport` format. No alternate earlier representation is added.

`paths` can select exact detail files; the default includes all indexed BRP/TCV/PLD/SAD/SA2/EVE/CSL entries, with empty entries retained as blocked evidence. Unknown/checksum files remain in the card inventory. Backups are never selected or merged automatically. Optional `toleranceSeconds` is an explicit integer0..60, default 0, for minute-resolution boundary comparisons; it never changes native endpoints or turns a multi-window candidate into a unique link. Noon-crossing open boundaries, clock changes, discontinuous numeric-record reconstruction, unknown serial formats and unsupported headers remain unresolved instead of being silently repaired.

### Collection budgets and hosting

| Option | Default / hard limit |
| --- | --- |
| `maxFiles` | 1024 /10000 selected detail entries |
| `maxStrRecords` | 366 /4096 selected STR records; use `fromRecord/toRecord` for larger files |
| `maxMaskSlots` | 8192 /65536 aligned slots, including unresolved/sentinel slots |
| `maxEventRecords` | 4096 /65536 total demanded EVE/CSL records |
| `maxNativeBytes` | 16 MiB /128 MiB conservative native buffers plus gzip workspace; JS objects/strings/heap and wire encoding have additional overhead |
| `maxAssociations` | 65536 /1000000 segments and links, each independently bounded; overlap diagnostics also consume link budget |
| `maxComparisons` | 1000000 /10000000 interval candidate checks |
| `maxHeaderBytes` | 128 KiB /1 MiB; session collection requires at least 512 bytes for a valid EDF header |
| `operationTimeoutMs` | 30000 /300000 ms for the collection, including processing; native close retains its separate bounded cleanup grace |

Existing `parser`, `timeoutMs`, `closeTimeoutMs`, `signal` and Identification-specific budgets also apply. Record/native-byte limits are preflighted from each header before demanding its payload. Header-only numeric sources are range-fenced. Event record data is retained unchanged; physical arrays are omitted. Gzip limits are clamped to the remaining native-buffer budget and wrappers/workspace are charged conservatively. A sorted interval index with prefix-end bounds avoids scanning every session for each segment; pathological overlaps remain bounded by explicit comparison/link budgets. Absolute deadline checks also cover synchronous processing when timers cannot run. There is no idle poll, prefetch, second EDF parser or downloaded backend.

Use the existing host-module worker/server registration with `card.sessionsDevice(options)` and `setup:undefined`; the file selection, clock anchor and owner stay in trusted host code. A client calls `await client.start('pap')` then `getProfile()` as usual. The acquisition-worker HTTP fixture verifies raw typed arrays, reported identity, annotation durations/indices and clean-close gating. Browser directory/File/Blob providers and trusted Node range-readable handles use the same collector. `resmedSessionsDevice({source,load})` is also public for a host-owned collector; `load(signal)` must remain bounded and resolve after cleanup. Wire/server byte limits are independent of retained-native-buffer limits; choose budgets suitable for the host. No cloud/account API, device controls, worker or SDK is installed by importing the file adapter.

## Individual EDF profile output and native tools

Each numeric individual-file profile result contains the existing `EdfWaveform` structure:source, record index, relative onset/source, clock ID, done flag and a `channels` array. Every channel retains its exact `EdfSignal` (label, unit, prefilter, range, samples per record/rate), signed digital counts, optional calibrated `Float64Array` and owned raw record bytes. The complete `EdfReading` accompanies it as `raw`, including unselected channels and the original header. Annotation events use the canonical `EDF-TAL-text` code system; the unchanged annotations and their durations remain in raw.

Event getters reuse the existing EDF `HealthEventBatch` projection:after an `ok` result, `result.data.events.data.events` contains canonical events and `result.data.events.raw` contains native annotation entries with durations. `result.raw` remains the full EDF reading. This is the existing EDF API shape, with no ResMed-specific alias or alternate event format.

Use `.api.connection().metadata()` for the full native header and `.container()` for complete wrapper evidence/original gzip bytes or `.api.connection().read()` for one full record. Common getters share **one** record cursor:calling respiration then pressure consumes different records. Read once natively to correlate all channels, or independently open another authorized file handle for another analysis. Different channels/files retain their own native rates and timelines. No resampling, minute conversion, thresholding, missing-value replacement, quality assertion or per-sample `Date` allocation is performed. Suffixes in labels never override the header's rate.

EDF stores a local calendar without timezone. Header `startDate`/`startTime` and relative TAL/record onsets remain distinct; no UTC offset, century repair, DST correction, clock drift fix, noon-to-noon therapy day or cross-file alignment is inferred. PAP use is not proof of sleep; there is no `getSleep()` or calculated AHI. `Press.2s` remains a native pressure channel because its physiological meaning can depend on mode. Unknown channels, including `Crc16`, remain in native output; vendor CRC validation is **not** implemented.

## Ownership,limits and optional hosts

The original EDF handle supplies bounded header/record reads, explicit parser budgets, exclusive consumer access, per-operation deadline, abort, late-open cleanup and idempotent close. The options retain `parser`, `physical`, `fromRecord`, `toRecord`, `timeoutMs` and `closeTimeoutMs`. Setup opens/validates the header for plain EDF; explicit gzip preparation expands one complete bounded stream first. Numeric array/calibration work remains demand-driven. It does not scan disks or archives. Streams end after the checked final record and add no background prefetch or idle timers. `physical:false` avoids calibrated arrays when raw counts suffice. No second EDF implementation, worker, SDK or native backend is bundled.

The host `open(input,signal)` callback pins file ownership and can return `{input,close}` to acknowledge cleanup of an actual file descriptor. Do not accept arbitrary browser-supplied filesystem paths; use a trusted host registry and the existing [worker/server](../../../docs/api/SERVER.md) integration when remote access is needed. A shared server registration can expose the same common getters without a ResMed cloud login. This increment adds no cloud polling, device controls, card writes or account access.

## Gzip exports, remaining profiles and checksum evidence

Card entries expose filename-declared `compression:'none'|'gzip'`. Recognized `.edf.gz` files use the same individual, STR, inspection and session handles; no alternate data format or compressed-file alias is needed:

```ts
const definition = card.device(
  'DATALOG/20261001_120000_SA2.edf.gz',
  'SA2',
  [
    { role: 'pulse', signalIndex: 0, label: 'Pulse.1s' },
    { role: 'oxygenSaturation', signalIndex: 1, label: 'SpO2.1s' },
  ],
  {
    gzip: {
      maxCompressedBytes: 8 * 1024 ** 2,
      maxDecodedBytes: 32 * 1024 ** 2,
    },
  },
);
// Register definition with createHealthApi,then start/getHeartRate/getOxygenSaturation/disconnect.
const header = await card.inspect('STR.edf.gz');
console.log(header.container.metadata); // Checked gzip trailer CRC32/size,source sizes and fixed raw header/trailer.
console.log(header.container.raw); // Complete original gzip bytes,once per source.
```

Direct `resmedEdfDevice`/`resmedStrDevice` hosts explicitly supply `gzip:{...limits}` when their opener returns compressed data. Generic `connectEdf`/`edfDevice` use the same option. `decodeGzip(input,options,signal)` is available from `health-codec/files/edf-device` for explicit host preparation, returning `{bytes,raw,metadata}`; no second decoder/parser is introduced. Plain files retain demand-driven range reads and `container:{kind:'plain'}` metadata with native `.container().raw===null`.

Gzip preparation happens **inside the canonical owned-file initialization**, under its existing timeout/abort/late-open/close rules. Defaults are 16 MiB compressed, 64 MiB decoded and 1024x expansion ratio; hard limits are 128 MiB, 256 MiB and 8192x. The EDF `parser.maxFileBytes` also restricts expansion before output allocation. The final32-bit ISIZE must fit all limits before a size-checked output buffer is allocated. Platform `DecompressionStream('gzip')` performs DEFLATE/header validation; an independent CRC32 calculation and actual byte count must match the final trailer. Optional filename/header-CRC bytes remain in the original wrapper. Missing platform support reports `unsupported`; no native addon, Node dependency, SDK or decoder download is silently installed.

Every `EdfReading.container` contains small wrapper metadata. Full original gzip bytes are exposed once by `.api.connection().container().raw` and by card inspection/session `container` fields, without repeating the full compressed input in every record. Arrays are shared native data; copy before modifying. Session collection retains one wrapper per source, charges compressed/decoded workspace against its buffer budget, and keeps all source paths, including `.gz`, distinct. Plain and compressed copies are never preferred, deleted or merged automatically; overlap diagnostics apply to both.

EDF needs random access, so a gzip stream must be fully expanded before header-only inspection or record seeks. This cost occurs once per connection; typed sample/calibration arrays are still produced only on demand. Source compressed size, output bytes, ratio, operation deadline and owned cleanup are bounded. Closing now releases parser/decoded state; the readiness promise carries no parser buffer and post-close native state access fails. Original delivered records and wrapper snapshots remain application-owned. For heavy work use the existing worker/server module workflow; the import creates no worker or background task.

The decoder verifies accepted aggregate output against the final gzip trailer; it does **not** infer member count/segmentation or provide a general concatenated-member/ZIP/TAR archive API. Platform acceptance of extra members may differ. Unsupported or mismatched output, trailing data, damaged CRC/header, invalid expanded EDF and expansion limits produce no successful reading. Gzip CRC32 is container-corruption evidence, not a ResMed vendor checksum or device/patient authentication.

SA2 shares the single SAD profile because the pinned loader routes both through one oximetry handler. Exact source-listed ASCII Pulse/Puls/Pouls/Pols/Nabiz and SpO2 labels are supported. Native `-1` words and other unusual values remain unchanged; no disappearance of all-sentinel channels, range clamp, rate override or implicit PPG claim. Newer standalone TCV accepts exact `TrigCycEvt.40ms` and preserves every integer code, including unknown values. The stock-source reference identifies TCV separately from patched/superset exports; no patched 134-row STR schema or complete firmware compatibility is assumed. BRP's `Resp Event`/`TrigCycEvt.40ms` codes and additional PLD pressure/ventilation/spontaneous ratios similarly remain native numeric streams. Duplicate Ti/Te labels require an explicit signal index; there is no first-occurrence positional hack. `Va`, blank/unrecognized labels and `Crc16` stay in full native records. AEV is recognized for inventory/header evidence but has no invented event/physiology profile.

Vendor checksum sidecars have one opaque representation:

```ts
const evidence = await card.checksum('STR.crc'); // Or Identification.crc/exact detail .crc path.
if (evidence.complete)
  saveChecksumEvidence(evidence.data.raw, evidence.companions);
console.log(evidence.data.verification); // 'unverified-vendor-format'
```

The sidecar owner shares the same file lease/lifetime. `maxBytes` defaults 64 KiB, hard 1 MiB; size budgets are checked before opening. Raw bytes of any admitted length remain unchanged; no integer/endian/polynomial is guessed. `checksumCandidates` is the sole candidate-path field. It can name both `.edf`/`.edf.gz` copies, or JSON/TGT for `Identification.crc`; `companions` contains actual matching indexed entries. These are filename relationships, not evidence of which bytes the vendor checksum covers. Forced cleanup returns `complete:false` and fences the path. `Crc16` channels remain unverified native header/count/raw data. The pinned loader copies sidecars and skips that channel; it supplies no validation algorithm.

[The completed format audit](../../../evidence/audits/resmed-format-audit.json) records source hashes, selected roles and explicit remaining contracts:vendor CRC parameters/coverage, nonstandard/localized header encodings, AEV/Va/blank or additional firmware semantics, noon/clock/discontinuous reconstruction, and general archive/member layouts. Public unknown data is retained where parseable; none of these limits is silently converted into a compatibility claim. Real card/model/firmware/platform acceptance remains priority 1, last. The selected source-backed ResMed baseline has 6/6 implementation steps complete; the next priority 3 target is Philips DreamStation.

## Format research and remaining scope

OSCAR's published loader is a primary implementation reference for the role/label facts used here. This adapter was written independently and reuses this repository's EDF engine; no OSCAR source, Qt runtime, patient file or vendor binary is redistributed or imported.

- [Official OSCAR distribution/source pointer](https://www.sleepfiles.com/OSCAR/).
- [Pinned OSCAR ResMed loader](https://gitlab.com/CrimsonNape/oscar-sql/-/blob/58bfe121498d1e0059ac3b697a8c4c0698117110/oscar/SleepLib/loader_plugins/resmed_loader.cpp):selected label/file facts and mode ambiguity; GPL source inspected only.
- [Pinned ResMed EDF identity facts](https://gitlab.com/CrimsonNape/oscar-sql/-/blob/58bfe121498d1e0059ac3b697a8c4c0698117110/oscar/SleepLib/loader_plugins/resmed_EDFinfo.cpp):reported `SRN=` field and container start/duration facts; independent strict token handling, no source redistribution.
- [Pinned stock AS11 signal facts](https://github.com/m-kozlowski/airbreak-plus/blob/355090e03913bf8703b1936073ea242add60fb19/docs/as11/edf_signals.md):standalone TCV and exact Ti.2s label, with explicit stock/patched provenance; no firmware/tool downloads.
- [WHATWG Compression](https://compression.spec.whatwg.org/) and [RFC1952](https://www.rfc-editor.org/rfc/rfc1952):native gzip container/CRC facts.
- [Official ResMed SD export guide](https://www.resmed.com.au/hubfs/ResMed%20-%20ANZ%20-%202022/AirSense%2010%20SD%20Card%20Data%20Transfer%20Instructions%20Using%20Email%20-%20WS.pdf):Identification.crc file presence; no vendor checksum specification.
- [EDF specification](https://www.edfplus.info/specs/edf.html) and [EDF+](https://www.edfplus.info/specs/edfplus.html):existing canonical container/annotation reader contracts.

Remaining ResMed contracts:additional stock model/firmware semantics, malformed/vendor header encodings, vendor CRC parameters and explicit recovery/clock policies. Selected closed STR-window association and annotation partitioning are implemented; noon-crossing repairs, clock changes and discontinuous numeric reconstruction remain unresolved evidence for the final audit. Philips DreamStation is now the active priority 3 target. Real card/firmware, timezone/device identity, platform and sustained acceptance remain priority 1. Synthetic fixtures deliberately use unusual rates/counts to verify preservation; they are not evidence of actual machine output.

Final selected-baseline audit validation:25 new integrity/profile/gzip/sidecar/lifecycle checks+136 focused existing ResMed/EDF/NeXus/recording regressions+4 actual acquisition-worker HTTP checks (165 total), strict public consumer types, independent Python gzip/header-CRC fixtures and pinned primary hashes. Synthetic acceptance only; no real card/firmware or clinical claim. ResMed6/6 source-backed baseline steps complete with explicit gates; priority 3 continues with Philips DreamStation.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Respiration · Recording or file · Core · resmedEdfDevice

`health-codec/files/resmed` · [Type declarations](../../../dist/files/resmed.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `resmedEdfDevice('BRP', [{ role: 'flow', signalIndex: 0, label: 'Flow.40ms' }], options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getRespiration()` | `result.data.respiration` |
| `device.subscribe('respiration', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('respiration')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('respiration', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `container`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof resmedEdfDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof resmedEdfDevice>[2];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof resmedEdfDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getRespiration']>;
type Reply = Awaited<ReturnType<Device['getRespiration']>>;
type RespirationData = typeof result.data.respiration;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

<a name="api-2"></a>

<details>
<summary>Profile or device status · Recording or file · Core · resmedIdentificationDevice</summary>

`health-codec/files/resmed` · [Type declarations](../../../dist/files/resmed.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `resmedIdentificationDevice(kind, inputOptions)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof resmedIdentificationDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  kind: Parameters<typeof resmedIdentificationDevice>[0];
  inputOptions: Parameters<typeof resmedIdentificationDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ kind, inputOptions, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof resmedIdentificationDevice>;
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
<summary>Profile or device status · Recording or file · Core · resmedStrDevice</summary>

`health-codec/files/resmed` · [Type declarations](../../../dist/files/resmed.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `resmedStrDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getRespiration()` | `result.data.respiration` |
| `await device.getPressure()` | `result.data.pressure` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('profile', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('profile')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `container`, `schema`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof resmedStrDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof resmedStrDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof resmedStrDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'profile'
  | 'respiration'
  | 'pressure'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Profile or device status · Recording or file · Core · resmedSessionsDevice</summary>

`health-codec/files/resmed` · [Type declarations](../../../dist/files/resmed.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `resmedSessionsDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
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
type SensorInputs = {
  options: Parameters<typeof resmedSessionsDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof resmedSessionsDevice>;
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
