# OYMotion gForce armbands

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/OYMOTION.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**gForce Pro/Dual → BrainFlow**

Actual SDK playback and typed EMG bindings checked. Dual helper has limited samples. Physical/vendor runtime acceptance pending.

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

const sensor = brainFlowProfileDevice('oymotion-gforce-pro');
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEmg();

  if (result.status === 'ok') {
    console.log(result.data.emg);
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
| Read once | `getEmg()` |
| Stream names | `emg` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `emg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('emg', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**emg** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('emg', {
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
  for await (const reading of device.stream('emg')) {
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
const live = device.subscribe('emg', {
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

[integration.json](integration.json) identifies the native protocol route, exact implementation and common factory. [Setup, native I/O and limitations](../../../docs/motion/OYMOTION.md) and the [source/metadata inventory](../../../evidence/coverage/extended-medical-coverage.json) document each supported model, version, selector, output and unvalidated live boundary.

Model definitions live in the optional Node package's matching folder. Shared process acquisition, transport, workers and lifecycle stay in the existing coordinator. No vendor binary or earlier decoder runtime is bundled.

<!-- generated driver guide -->

## OYMotion gForcePro / gForceDual

![Representative EMG armband glyph](../../../assets/icons/oymotion.svg)

`brainFlowProfileDevice('oymotion-gforce-pro')` and `brainFlowProfileDevice('oymotion-gforce-dual')` add typed EMG reads through the optional, isolated Node BoardController route. These are native SDK bindings, not independent radio decoders. The main package gains no runtime dependency. Both models were validated using the actual Windows BrainFlow5.23 library with synthetic playback, not physical armbands or the vendor radio helper.

## Start with an explicitly owned device environment

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const arm = createHealthApi({
  arm: brainFlowProfileDevice('oymotion-gforce-pro'),
}).device('arm');

await arm.setup({ libraryPath, source, allowDiscovery: true });

try {
  const result = await arm.getEmg();
  if (result.status === 'ok') consume(result.data.emg, result.raw);
} finally {
  await arm.disconnect();
}
```

`libraryPath` is an absolute path to your installed BoardController shared library. `source` supplies authorized routing identifiers (`targetUserId`, `connectionId`, `deviceId`, `transport: 'brainflow'`); its `deviceId` is not a radio selector or an identity attestation. Imports and factories do not scan. Setup initiates the vendor connection and native acquisition. Use a device environment owned by this acquisition session, with no competing consumer.

The audited helper chooses the first discovered device. It does **not** apply `mac_address`, `serial_number`, `serial_port` or `ip_address`. Live setup therefore requires `allowDiscovery: true` and rejects those ignored selectors, including when discovery is enabled. Do not use this route when selecting an exact participant's armband cannot be guaranteed externally. There is no automatic reconnection logic in health-codec; the vendor helper itself attempts reconnection after a disconnect.

## Exact data boundary

| Profile | Board / preset | EMG descriptor rows | Nominal rate | Full native matrix |
| --- | --- | --- | --- | --- |
| `oymotion-gforce-pro` |16 /0|1–8|500Hz|11 rows: helper counter0, EMG1–8, receive time9, marker10|
| `oymotion-gforce-dual` |19 /0|1–2|500Hz|5 rows: helper counter0, EMG1–2, receive time3, marker4|

Getters return the existing `BrainFlowBatch`: Float64 channel arrays, the native receive timestamps, the original native matrix as `raw`, and bounded-ring evidence. `groupBrainFlowProfileBatch(raw, arm.api.profile())` projects the same arrays without copying samples. Units remain `unknown` unless the host explicitly supplies accurate channel metadata; the helper's EMG outputs are unsigned ADC codes, **not microvolts**. It configures12-bit acquisition and reads16-bit native containers without an added mask, rectification, reference subtraction, filter or calibration.

The helper assigns a software counter and one host receive timestamp to each notification's samples. Repeated timestamps are preserved. Neither field establishes a device clock, exact capture time or hardware packet-loss count. The native nominal rate is not proof of delivered sample rate. Setup pins a minimum audited SDK5.23; a stricter host minimum is retained. All row selection is validated against descriptors from the loaded native library, not this table alone.

### Important gForceDual limitation in the audited helper

SDK5.23 configures32-byte transactions but computes emitted samples as integer `32 / 12`, yielding **two** two-channel samples and reading only8 payload bytes. The helper also increments its software counter outside that sample loop. We preserve its outputs and do not fill, rescale, extrapolate or claim complete transactions. Physical effective rate, missing payload contents and correct complete-packet decoding remain unvalidated. This route is unsuitable for lossless raw acquisition until the helper is fixed or a separately audited direct decoder is supplied. Synthetic playback validates the API/model boundary, not this live helper behavior.

The Pro helper emits8 samples from a128-byte transaction. Neither profile forwards the helper's available orientation, gesture or device-status callbacks. No common motion, battery, gesture or diagnostic getter is fabricated. Original radio bytes, device-native counters, device firmware/identity reports and arbitrary vendor logs are unavailable through this route. `.api.connection()` exposes the typed session's `ready`, `read(preset)`, `insertMarker` and `close`; it does not expose the proprietary SDK itself. No new board configuration commands are added.

## Runtime, performance and evidence

Live acquisition requires Windows, a matching architecture's `gForceSDKWrapper.dll` or `gForceSDKWrapper32.dll`, and its vendor dependencies alongside the official SDK as required by upstream. The SDK controls dongle/radio compatibility; health-codec does not bundle or download these binaries. Other desktop/native mobile SDKs and browser/Capacitor radio routes are separate, unimplemented routes here. The wrapper allows one instance of each board class per process; a separate process does not grant exclusive ownership of the physical radio.

The shared native child process owns acquisition, deadlines and cleanup. Reads are demand-driven, with no extra JS polling loop per channel, no idle prefetch and one pending native request. Typed arrays use the existing binary gateway and optional worker pipeline. The JS rings and pipe frames are bounded; upstream vendor queues are not established to be bounded. A deadline/forced-close report is not proof that the device stopped physically. Configure host batch/ring limits using [BRIDGES.md](../../../docs/api/BRIDGES.md).

The [versioned source/descriptor audit](../../../evidence/coverage/extended-medical-coverage.json), [unit tests](../../../../health-codec-node/tests/extended-medical-profiles.test.mjs), [actual native playback](../../../../health-codec-node/tests/extended-medical.native.integration.mjs), and [strict consumer hints](../../../../health-codec-node/tests/extended-medical-types.ts) cover both profiles. Source review pins BrainFlow5.23.0 commit `7994b54b4ee23898456d96446dc7e51ebfa18840`, including `gforce_pro.cpp`, `gforce_dual.cpp` and `gforce_handle.h`. The floor is an audited boundary, not a claim that the hardware was introduced in5.23. See the [official board documentation](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#oymotion) and [pinned helper source](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/third_party/gForceSDKCXX/src/inc/gforce_handle.h).
