# Hegduino-v1

<!-- generated overview -->

[All drivers](../README.md) / [Optical sensors and NIRS](../README.md#optical-sensors-and-nirs) · [Detailed guide](../../../docs/sensors/DEVICE-PROFILES.md) · [API reference and types](#api-reference-and-types)

**Read an HEGduino running the first firmware format.** Choose this profile for version 1 packets and select Bluetooth or serial.

**External resources** · [HEGduino firmware](https://github.com/joshbrew/HEG_ESP32) · [Original board](https://github.com/joshbrew/hegduino_v0)

<details>
<summary>Supported formats and testing limits</summary>

Explicit older HEGduino BLE or serial profile

Selected historical wire layout implemented. Physical firmware/radio/calibration acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Optical pulse (PPG)](#setup) | Live Bluetooth · Core | Read, subscribe, save messages |
| [Optical pulse (PPG)](#option-1) | Live serial · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read optical pulse (PPG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Optical pulse (PPG) · Live Bluetooth · `profileBleDevice`

#### Setup

Choose the device from a user action. The stream names in the mapping must match the notifications selected at startup. Supply the firmware settings from the profile.

Connecting sends the start command. Remove `{ startOnSetup: true }` if the device is already sending data.

| Pass in | Where it comes from |
| --- | --- |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module.

~~~js
import { createHealthApi } from 'health-codec/api';
import { profileBleDevice } from 'health-codec/api/local/profile-ble';

export async function runSensor({ targetUserId }) {
  const sensor = profileBleDevice(
    'hegduino-v1',
    { ppg: ['data'] },
    { startOnSetup: true },
  );
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      targetUserId,
      connectionId: crypto.randomUUID(),
      streams: ['data'],
    });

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

**What you should see** · The console shows the reading under `ppg`. Look for `packet`, `sequence`, `receivedTimeMs`. The connection closes after the read.

Add `<button id="connect">Connect</button>` to your page. Put this below the function in the same module. Use your own user ID in place of `demo`, click Connect and choose the device. Open the browser console to see the result.

~~~javascript
document.querySelector('#connect').addEventListener('click', async () => {
  await runSensor({ targetUserId: 'demo' });
});
~~~

**No data?** Wake the device, check that another app is not using it, then pair from a button on HTTPS or localhost.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Optical pulse (PPG) | `device.getPpg()` | `'ppg'` | `result.data.ppg` | `packet`, `sequence`, `receivedTimeMs`, `profileId`, `stream` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `write`, `read`, `start`, `stop`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ppg', (data) => {
  console.log(data?.packet, data?.sequence);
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `profileBleDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Optical pulse (PPG) · Live serial · Core · profileSerialDevice</summary>

### Optical pulse (PPG) · Live serial · `profileSerialDevice`

#### Setup

Choose a serial port and match the firmware and baud rate in the profile. Enable a start command only when the board requires it. A metric label applies to the whole packet.

Connecting sends the start command. Remove `{ startOnSetup: true }` if the device is already sending data.

| Pass in | Where it comes from |
| --- | --- |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module.

~~~js
import { createHealthApi } from 'health-codec/api';
import { profileSerialDevice } from 'health-codec/api/local/profile-serial';

export async function runSensor({ targetUserId }) {
  const sensor = profileSerialDevice(
    'hegduino-v1',
    ['ppg'],
    { startOnSetup: true },
  );
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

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

**What you should see** · The console shows the reading under `ppg`. Look for `packet`, `sequence`, `stream`. The connection closes after the read.

Add `<button id="connect">Connect</button>` to your page. Put this below the function in the same module. Use your own user ID in place of `demo`, click Connect and choose the device. Open the browser console to see the result.

~~~javascript
document.querySelector('#connect').addEventListener('click', async () => {
  await runSensor({ targetUserId: 'demo' });
});
~~~

**No data?** Check the port, baud rate and firmware. Close any serial monitor that is using this port.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Optical pulse (PPG) | `device.getPpg()` | `'ppg'` | `result.data.ppg` | `packet`, `sequence`, `stream`, `receivedTimeMs`, `profileId` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `write`, `start`, `stop`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ppg', (data) => {
  console.log(data?.packet, data?.sequence);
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `profileSerialDevice`](#api-2)

</details>

Serial profile `hegduino-v1` · 115200 baud · `line` framing

Bluetooth streams · `data`

<!-- end overview -->

Integration ID: `hegduino-v1`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |

Common handles: [profileBleDevice](../../api/local-profile-ble.ts) (`health-codec/api/local/profile-ble`); [profileSerialDevice](../../api/local-profile-serial.ts) (`health-codec/api/local/profile-serial`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../../local/devices/text.ts).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Optical pulse (PPG) · Live Bluetooth · Core · profileBleDevice

`health-codec/api/local/profile-ble` · [Type declarations](../../../dist/api/local-profile-ble.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `profileBleDevice('hegduino-v1', { ppg: ['data'] }, { startOnSetup: true })` | The driver to register as `sensor`. |
| `await health.start('sensor', { targetUserId, connectionId: crypto.randomUUID(), streams: ['data'] })` | The connected `device`. Settings use `ProfileBleSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getPpg()` | `result.data.ppg` |
| `device.subscribe('ppg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ppg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `write`, `read`, `start`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  targetUserId: string;
};
~~~

The typed function starts with `export async function runSensor({ targetUserId }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof profileBleDevice>;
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

<a name="api-2"></a>

<details>
<summary>Optical pulse (PPG) · Live serial · Core · profileSerialDevice</summary>

`health-codec/api/local/profile-serial` · [Type declarations](../../../dist/api/local-profile-serial.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `profileSerialDevice('hegduino-v1', ['ppg'], { startOnSetup: true })` | The driver to register as `sensor`. |
| `await health.start('sensor', { targetUserId, connectionId: crypto.randomUUID() })` | The connected `device`. Settings use `ProfileSerialSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getPpg()` | `result.data.ppg` |
| `device.subscribe('ppg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ppg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `write`, `start`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  targetUserId: string;
};
~~~

The typed function starts with `export async function runSensor({ targetUserId }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof profileSerialDevice>;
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

[Back to Optical sensors and NIRS](../README.md#optical-sensors-and-nirs) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
