# ANT Neuro EE-series

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/ANT-NEURO.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**EE-series → BrainFlow native host**

Versioned model descriptors and SDK playback checked. Physical amplifier, driver and controls acceptance pending.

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

const sensor = brainFlowProfileDevice('ant-neuro-ee-411');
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
| Read once | `getEeg()` |
| Stream names | `eeg` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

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

[integration.json](integration.json) records the native protocol source and common factory. [Detailed data/access guide](../../../docs/eeg/ANT-NEURO.md) documents complete native rows,selector/platform requirements,SDK transformations and remaining physical/control/wire gates.

Model-specific definitions live in the optional Node package's matching folder. Shared native acquisition/ownership stays in the existing coordinator;no SDK binary or vendor JavaScript runtime is bundled.

<!-- generated driver guide -->

## ANT Neuro amplifier profiles

Fourteen explicit EE-series models use `health-codec-node/profiles`, the
independent BoardController ABI and an isolated native process. Each profile
exposes only EEG/EMG fields present in that model's actual descriptor; additional
trigger/counter/resistance rows remain in its unedited native matrix.

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const amp = createHealthApi({
  amp: brainFlowProfileDevice('ant-neuro-ee-214', {
    metrics: ['eeg', 'emg'],
  }),
}).device('amp');

try {
  await amp.start({
    libraryPath,
    source,
    params: { serial_number: selectedAmplifierSerial },
  });
  const result = await amp.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
} finally {
  await amp.disconnect();
}
```

The audited native version is5.23, required by these new profiles. A live
serial selector is required unless the host explicitly opts into
`allowDiscovery:true`. The SDK matches the model's amplifier name and optional
serial; no generic amplifier substitution is added. Host source IDs remain
routing/authorization context, not authenticated amplifier identity.

| Profile suffix (`ant-neuro-ee-…`) | Board ID | Default SDK rate | Common readings |
| --- | --- | --- | --- |
|410|24|2000Hz|EMG only|
|411|25|2000Hz|EEG only|
|430|26|512Hz|EEG only|
|211|27|2000Hz|EEG only|
|212|28|2000Hz|EEG only|
|213|29|2000Hz|EEG only|
|214|30|2000Hz|EEG and EMG|
|215|31|2000Hz|EEG and EMG|
|221|32|16000Hz|EEG only|
|222|33|16000Hz|EEG only|
|223|34|16000Hz|EEG and EMG|
|224|35|16000Hz|EEG only|
|225|36|16000Hz|EEG and EMG|
|511|51|4096Hz|EEG and EMG|

Complete row counts, channel indices and additional native fields are recorded
per model in the [machine inventory](../../../evidence/coverage/medical-profiles-coverage.json); they are
not inferred from a generic channel-count rule. All use native preset0.
`groupBrainFlowProfileBatch(raw, amp.api.profile())` extracts simultaneous
EEG/EMG groups from the exact same matrix without copying samples. Separate
getters consume different periods from the native ring.

## Vendor/runtime requirements

The released driver supports Windows and non-Android Linux builds and loads
the architecture-matching **eego SDK** (`eego-SDK.dll`/`eego-SDK32.dll` or
`libeego-SDK.so`/`libeego-SDK32.so`) next to the native library when available.
The host must obtain/authorize/install the vendor runtime, drivers and device
permissions. No proprietary library is redistributed. Metadata/playback on
Windows does not prove a connected amplifier, authorized eego installation,
Linux configuration or physical model acceptance.

The SDK opens an EEG stream with its native rate/reference/bipolar ranges.
Converted reference/bipolar signal values, raw native counters/trigger fields,
SDK timing and every resistance row stay in raw. These are **SDK values**, not
original amplifier ADC words. Unspecified units remain `unknown`; verified
annotations can be supplied through the native setup channel map.

The native driver can support impedance mode and configuration commands for
rates/ranges. This profile does not change modes or expose those commands.
Impedance rows may be inactive in the default signal stream; zero-filled or
present rows do not prove valid impedance. No impedance getter or automatic
mode switch is invented. Native hardware-control/query/log exposure remains
separate future work, including proper mode/rate rebinding before acquisition.

The native timestamps are assigned in the SDK acquisition thread. No hardware
trigger clock, synchronized electrode impedance, exactly-once delivery or
clinical interpretation is asserted. Sampling-rate readback is retained beside
the original static descriptor; native loss remains unknown. Bounded worker
reads, deadlines/leases, server authorization and DSP workers are shared with
other [BrainFlow profiles](../../../docs/eeg/BRAINFLOW-PROFILES.md).

Each of the fourteen models passed descriptor/semantic tests **and actual
SDK5.23 playback** with every native row and all common EEG/EMG fields checked.
Wrong board/rate/timestamp-row bindings are rejected and release the owner.
Physical amplifier, proprietary runtime, mode/configuration, host platform
and clinical validation remain open. Source:
[pinned native driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/ant_neuro/ant_neuro.cpp).
