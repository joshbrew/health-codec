# Muse Bluetooth and Athena native

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/sensors/DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Earlier Muse BLE plus Athena BrainFlow native profile**

Independent earlier formats and actual Athena SDK playback. Newer direct BLE, firmware and physical/platform acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

## Set up and read once

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Bluetooth** · Use Web Bluetooth on HTTPS or localhost from a button, or inject a compatible adapter.

Choose the device from a user action. The stream names in the mapping must match the notifications selected at startup. Supply the firmware settings from the profile. Use the signed-in wearer’s ID for `targetUserId`. This sends the profile’s start command when you connect. Omit the third argument if your device is already sending samples. This resumes the current preset on a classic Muse. [Choose a preset](../../../docs/sensors/DEVICE-PROFILES.md) first if needed. For Muse S Athena use the BrainFlow example below.

~~~js
import { createHealthApi } from 'health-codec/api';
import { profileBleDevice } from 'health-codec/api/local/profile-ble';

const sensor = profileBleDevice(
  'muse',
  { eeg: ['eeg0'] },
  { startOnSetup: true },
);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', {
    targetUserId,
    connectionId: crypto.randomUUID(),
    streams: ['eeg0'],
  });

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `profileBleDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `write`, `read`, `start`, `stop`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.bufferStats()` before closing the connection.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

### Other ways to connect or read

<details>
<summary>brainFlowProfileDevice · health-codec-node/profiles</summary>

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model. Include `source`, `libraryPath` in `setup` (`BrainFlowProfileSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = brainFlowProfileDevice('muse-s-athena');
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `brainFlowProfileDevice` |
| --- | --- |
| Read once | `getEeg()`, `getNirs()`, `getAccelerometer()`, `getGyroscope()` |
| Stream names | `eeg`, `nirs`, `accelerometer`, `gyroscope` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To receive batches of 100 samples for up to ten seconds, use this version with numeric data.

~~~js
const recording = device.record('eeg', {
  batchSize: 100,
  onBatch(batch) {
    console.log(batch);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
} finally {
  clearTimeout(timer);
}
~~~

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

</details>

Bluetooth streams · `eeg0`, `eeg1`, `eeg2`, `eeg3`, `eeg4`, `ppg0`, `ppg1`, `ppg2`, `gyroscope`, `accelerometer`, `telemetry`, `control`

<!-- end overview -->

Integration ID: `muse`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

The older Bluetooth profile/decoder below is distinct from Athena.
[Muse S Athena native workflow](../../../docs/eeg/MUSE-ATHENA.md) adds EEG, motion and
raw optical/NIR processing through the optional version-gated BrainFlow
profile; the13/14 multiplexed Athena characteristics are not the earlier data format.

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| codec | implemented | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Common handles: [profileBleDevice](../../api/local-profile-ble.ts) (`health-codec/api/local/profile-ble`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
