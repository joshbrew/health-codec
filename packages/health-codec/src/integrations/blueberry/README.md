# Blueberry

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../docs/sensors/DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected BLE optical notifications**

Independent native packet decoder. Physical firmware, radio and optical calibration pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Live Bluetooth · `profileBleDevice`

#### Setup

**Bluetooth** · Use Web Bluetooth on HTTPS or localhost from a button, or inject a compatible adapter.

Choose the device from a user action. The stream names in the mapping must match the notifications selected at startup. Supply the firmware settings from the profile. Use the signed-in wearer’s ID for `targetUserId`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { profileBleDevice } from 'health-codec/api/local/profile-ble';

const sensor = profileBleDevice('blueberry', { ppg: ['data'] });
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {
    targetUserId,
    connectionId: crypto.randomUUID(),
    streams: ['data'],
  });

  const result = await device.getPpg();

  if (result.status === 'ok') {
    console.log(result.data.ppg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `profileBleDevice` |
| --- | --- |
| Read once | `getPpg()` |
| Stream names | `ppg` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `write`, `read`, `start`, `stop`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ppg` | `packet`, `sequence`, `receivedTimeMs`, `profileId`, `stream` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**ppg** · This example uses nominal elapsed time from the first retained sample. It assumes a continuous recording. Keep the full packets to check gaps and validity flags before using the time axis.

~~~js
let elapsedMs = 0;

const recording = device.record('ppg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const samples = data.packet.samples;
    if (!samples || !('red' in samples)) return;
    const values = samples.red;
    const rate = data.packet.nominalSampleRateHz;
    const unit = data.packet.units?.red;
    if (!values?.length || !rate) return;

    const startTimeMs = elapsedMs;
    elapsedMs += values.length * 1000 / rate;

    return {
      clockId: 'nominal-elapsed',
      startTimeMs,
      sampleRateHz: rate,
      channels: [{ key: 'red', unit, values }],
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

Bluetooth streams · `data`

<!-- end overview -->

Integration ID: `blueberry`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| codec | implemented | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Common handles: [profileBleDevice](../../api/local-profile-ble.ts) (`health-codec/api/local/profile-ble`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
