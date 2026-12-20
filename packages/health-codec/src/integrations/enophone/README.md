# Enophone EEG headphones

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/ENOPHONE.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Enophone → BrainFlow native host**

Versioned descriptor and actual SDK playback proof. Hardware, runtime and platform acceptance pending.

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

const sensor = brainFlowProfileDevice('enophone');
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

[integration.json](integration.json) identifies the native protocol route, exact implementation and common factory. [Setup, native I/O and limitations](../../../docs/eeg/ENOPHONE.md) and the [source/metadata inventory](../../../evidence/coverage/extended-medical-coverage.json) document each supported model, version, selector, output and unvalidated live boundary.

Model definitions live in the optional Node package's matching folder. Shared process acquisition, transport, workers and lifecycle stay in the existing coordinator. No vendor binary or earlier decoder runtime is bundled.

<!-- generated driver guide -->

## Enophone EEG

![Representative EEG headphones glyph](../../../assets/icons/enophone.svg)

The `enophone` native model profile supplies a typed `getEeg()` workflow through the optional Node BrainFlow adapter. It uses **paired Bluetooth Classic**, not browser GATT/Web Bluetooth. Physical headphones, radio behavior, Linux/macOS and mobile platforms have not been accepted here. Actual Windows SDK5.23 synthetic playback validates the model, data types, all native rows and cleanup.

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const headphones = createHealthApi({
  headphones: brainFlowProfileDevice('enophone'),
}).device('headphones');
await headphones.setup({
  libraryPath,
  source,
  params: { mac_address: pairedAddress },
});

try {
  const result = await headphones.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
} finally {
  await headphones.disconnect();
}
```

`libraryPath` is the absolute installed BoardController path. `source` contains your authorized routing IDs and `transport: 'brainflow'`; its `deviceId` does not select or authenticate the headphones. Pair them in the OS first. Provide the OS Bluetooth identifier expected by the native library as `params.mac_address`. This profile requires it even when `allowDiscovery: true` is supplied: upstream paired-device discovery varies by platform, so it cannot silently select another headset. A `serial_number` is not a substitute. `ip_port` is the native RFCOMM/Bluetooth port (default1), **not an IP server**. Host settings remain passed through under `params` and validated by the native adapter. No acquisition happens at import/factory time; setup opens and starts the session.

## Native outputs and interpretation

Board37/preset0 has7 rows at a nominal250Hz: software/device package number0, EEG1–4, host timestamp5 and marker6. Native electrode labels are `A2,A1,C4,C3`. The EEG getter selects those four rows from the loaded descriptor. The original matrix—including counter, native time and marker—is returned unchanged as `raw`; sample arrays are shared with the semantic projection.

The audited driver parses20-byte records, converts big-endian words, performs integer division by256, then scales using a5V reference, 2^23 denominator, gain100 and1e6 multiplier. These are **SDK-converted electrical values**, not original signed ADC codes or wire bytes. Health-codec does not claim independent validation of that analog conversion, reverse it, calibrate it, apply filters or replace the native values. Row units stay `unknown` by default; a host can label them only with justified metadata. No impedance, signal-quality, contact, battery, audio or device log getter is inferred.

The timestamp is captured by the native host when it receives the first record byte. It is not a device capture clock or certified synchronized UTC. The native code waits for the remaining18 bytes but assumes they arrive in one read; fragmented delivery can discard/misalign data before resynchronization. This implementation does not repair that upstream parser. Delivered rate, physical sample loss and behavior under fragmented Bluetooth delivery require hardware acceptance. `raw.native.droppedSamples` remains `null`; a nominal250Hz descriptor is not evidence of uninterrupted delivery.

The concrete `.api.connection()` is a `BrainFlowSession`: `ready`, `read(0)`, `insertMarker` and `close`. `.api.profile()` provides validated model/rate/channel bindings. `groupBrainFlowProfileBatch` groups the same arrays without copying. Arbitrary device commands/configuration are not exposed; the audited Enophone driver reports configuration unsupported. Markers are software/native-ring events, not asserted hardware triggers.

## Runtime, efficient acquisition and validation

Supply the official SDK5.23+ and its matching `BrainFlowBluetooth` helper/dependencies. The source has Windows, Linux, macOS and Raspberry Pi Bluetooth paths; build options, OS pairing permissions and Linux BlueZ dependencies remain the host's responsibility. This is a Node desktop/gateway route; it does not imply iOS, Android, Capacitor or browser-native Bluetooth Classic support. No SDK binary is shipped, installed at import, or downloaded at runtime. The minimum5.23 floor records the audited release; stricter host floors are preserved.

The shared child process owns native threads, cleanup deadlines, one pending request, ring/frame limits and the existing binary browser gateway. There is no added per-channel polling, automatic reconnection or sample object allocation in JS. A forced process close is reported separately from confirmed native release; it cannot certify physical radio/device shutdown. [BRIDGES.md](../../../docs/api/BRIDGES.md) explains queue, clock and capacity limits.

See the [source/descriptor inventory](../../../evidence/coverage/extended-medical-coverage.json), [unit and source-policy tests](../../../../health-codec-node/tests/extended-medical-profiles.test.mjs), [actual synthetic SDK playback](../../../../health-codec-node/tests/extended-medical.native.integration.mjs), and [strict consumer examples](../../../../health-codec-node/tests/extended-medical-types.ts). The pinned BrainFlow5.23 commit is `7994b54b4ee23898456d96446dc7e51ebfa18840`: [Enophone driver](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/enophone/enophone.cpp), [Bluetooth ownership/selection](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/bt_lib_board.cpp), and [official setup](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#enophone). Live physical validation and an independent fragmentation-safe direct decoder remain outstanding.
