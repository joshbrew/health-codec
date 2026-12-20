# OpenBCI Galea

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/GALEA.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**OpenBCI Galea → BrainFlow**

Versioned multi-metric bindings and actual SDK playback checked. Physical/vendor runtime and direct wire acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model. Include `source`, `libraryPath` in `setup` (`BrainFlowProfileSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = brainFlowProfileDevice('galea');
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data.eeg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `brainFlowProfileDevice` |
| --- | --- |
| Read once | `getEeg()`, `getEmg()`, `getEog()`, `getPpg()`, `getAccelerometer()`, `getGyroscope()`, `getMagnetometer()`, `getEda()`, `getTemperature()` |
| Stream names | `eeg`, `emg`, `eog`, `ppg`, `accelerometer`, `gyroscope`, `magnetometer`, `eda`, `temperature` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg`, `emg`, `eog`, `ppg`, `accelerometer`, `gyroscope`, `magnetometer`, `eda`, `temperature` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('eeg', {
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
  for await (const reading of device.stream('eeg')) {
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
const live = device.subscribe('eeg', {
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

#### Device commands

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Stop the recorder before closing the board session. A reader finishing can leave acquisition active until disconnect.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

[integration.json](integration.json) records the native protocol source and common factory. [Detailed data/access guide](../../../docs/eeg/GALEA.md) documents complete native rows,selector/platform requirements,SDK transformations and remaining physical/control/wire gates.

Model-specific definitions live in the optional Node package's matching folder. Shared native acquisition/ownership stays in the existing coordinator;no SDK binary or vendor JavaScript runtime is bundled.

<!-- generated driver guide -->

## OpenBCI Galea native profile

`brainFlowProfileDevice('galea')` supplies typed EEG, EMG, electrical EOG,
PPG, EDA, temperature and motion getters through the pinned BrainFlow native
driver. It uses the existing isolated native process, bounded binary batches,
deadlines, lease/watchdog, authenticated server and optional DSP workers.
No vendor JavaScript wrapper or SDK binary is bundled.

```js
import { createHealthApi } from 'health-codec/api';
import {
  brainFlowProfileDevice,
  groupBrainFlowProfileBatch,
} from 'health-codec-node/profiles';

const sensor = createHealthApi({
  sensor: brainFlowProfileDevice('galea', {
    metrics: ['eeg', 'emg', 'eog'],
  }),
}).device('sensor');

try {
  await sensor.start({
    libraryPath,
    source,
    params: { ip_address: selectedAddress },
  });
  const result = await sensor.getEog();
  if (result.status === 'ok') {
    const simultaneous = groupBrainFlowProfileBatch(
      result.raw,
      sensor.api.profile(),
    );
    consume(
      simultaneous.data.eog,
      simultaneous.data.eeg,
      simultaneous.data.emg,
      result.raw,
    );
  }
} finally {
  await sensor.disconnect();
}
```

This profile is audited against SDK5.23 and requires that native version. Board3
and metric/preset selection are owned by the factory. Provide an explicit
`ip_address`; `allowDiscovery:true` is required to omit it. Native discovery
uses SSDP and can optionally filter by `serial_number`; a host source ID is not
a device attestation. Discovery, pairing and device/network permissions remain
native/host responsibilities. The native device connection is UDP port2390.

**Native preparation writes device defaults** and forces its default250Hz
electrical rate. Use an exclusively owned device. Normal prepare/start/stop
behavior belongs to the SDK, not a read-only claim by health-codec. No additional
gain/rate/calibration/configuration writes are introduced by this profile.

| Preset | Common groups | Native contents |
| --- | --- | --- |
| default0,250Hz | `getEeg`16 rows, `getEmg`6 rows, `getEog`2 rows |29 total rows, including two native clock/host-time diagnostics, packet counter, adjusted timestamp and marker |
| auxiliary1,50Hz | `getPpg`2 rows, `getEda`2 rows, `getTemperature`1 row, three axes each for accelerometer/gyro/magnetometer |20 total rows, including battery and native timing diagnostics |

EOG is electrical eye-movement data; it does not imply optical gaze coordinates,
pupil measurements or camera data. The driver converts signed24-bit ExG using
its current gain tracker. `raw` retains the entire converted SDK matrix, not
original UDP/ADC bytes. PPG red/IR channels retain native counts; no wavelength,
SpO2, HRV or cerebral NIRS inference is added.

EDA's **two rows have different semantics**: native sensor volts and the SDK's
conductance formula. They are not interchangeable channels with one shared unit.
The SDK temperature division and motion/magnetic scaling remain unchanged.
Unspecified units remain `unknown`; add verified row annotations in setup when
required. Invalid/nonfinite readings are not repaired by the profile.

The SDK retains device time and host receive-time diagnostics in `other_channels`
and adjusts its reported timestamp with its own offset/round-trip estimates.
Those original values stay in raw. No certified clock synchronization or loss
counter is invented. The auxiliary stream is selected from every fifth native
electrical packet. Different presets remain separate buffers/rates; same-preset
groups share arrays through `groupBrainFlowProfileBatch`. Normal read completion
leaves acquisition alive until disconnect, abort, deadline or native lease cleanup.

`.api.connection()` retains typed native reads, ready descriptors, software
markers and close; `.api.profile()` retains checked row/preset/rate bindings.
Native firmware configuration, gains/control replies and raw UDP logging are
not exposed by this wrapper. They require a separately owned direct/control
route. Existing [server](../../../docs/api/SERVER.md) and [native bridge](../../../docs/api/BRIDGES.md) delivery apply.

Both native presets and every semantic group passed actual5.23 synthetic
playback, including two EOG rows and same-frame grouping. Unit checks cover
selector/version ownership and malformed/missing preset rejection. This is
SDK matrix/lifecycle validation, not physical Galea/firmware/network acceptance.
See the [native profile inventory](../../../evidence/coverage/medical-profiles-coverage.json) and
[pinned driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/openbci/galea.cpp).
