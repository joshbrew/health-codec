# BrainAlive BA_FLEX raw notifications

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/BRAINALIVE.md) · [API reference and types](#api-reference-and-types)

**Decode brain and movement data from BA_FLEX packets.** Your app starts the headset and supplies the incoming notifications.

**External resources** · [BrainFlow decoder reference](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/brainalive/brainalive.cpp)

<details>
<summary>Supported formats and testing limits</summary>

Host-supplied BA_FLEX notifications → decoder/common handle

Selected frame/source contract implemented. Direct radio, startup and physical acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read brain activity (EEG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Brain activity (EEG) · App-supplied data · `brainAliveDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/BRAINALIVE.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainAliveDevice } from 'health-codec/local/brainalive';

export async function runSensor({ options, setup }) {
  const sensor = brainAliveDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEeg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `sampleCount`, `layout`. The connection closes after the read.

To try motion, change `device.getEeg()` to `device.getAccelerometer()` in the task. Look under `result.data.accelerometer`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `sampleCount`, `layout`, `counts`, `nominalMicrovolts` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `channels`, `unit`, `sampleCount`, `layout`, `counts` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `channels`, `unit`, `sampleCount`, `layout`, `counts` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.sampleCount);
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `brainAliveDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) records the codec route and canonical common factory. [Complete guide](../../../docs/eeg/BRAINALIVE.md) and [source/fixture audit](../../../evidence/coverage/safe-eeg-coverage.json) document exact I/O, data units, clock limits, host transport contract and missing direct device setup.

[codec.ts](codec.ts) is the independent bounded parser; [device.ts](device.ts) registers typed common getters. Shared callback/notification ownership stays shared. No vendor native decoder, SDK runtime or Bluetooth discovery is bundled or triggered.

<!-- generated driver guide -->

## BrainAlive BA_FLEX raw notifications

![Representative EEG and motion glyph](../../../assets/icons/brainalive.svg)

Public import: **`health-codec/local/brainalive`**. This independent, dependency-free decoder and typed common handle read the BA_FLEX notification layout documented by the pinned BrainFlow source. They do **not** invoke its native driver. That driver allocates sample packages without releasing them; this implementation uses bounded typed arrays per notification instead.

This is a **codec plus host-supplied notification bridge**, not a shipped direct Bluetooth connection or validated headset. Firmware/radio, MTU, platform and physiological calibration acceptance remain outstanding. No device is discovered or configured at import or factory construction.

## Decode or use the common workflow

```js
import { createBrainAliveDecoder } from 'health-codec/local/brainalive';

const decoder = createBrainAliveDecoder();
const reading = decoder.decode(notificationBytes);
if (reading.kind === 'signal') consume(reading.eeg.counts, reading);
```

```js
import { createHealthApi } from 'health-codec/api';
import { brainAliveDevice } from 'health-codec/local/brainalive';

// connectSelectedBrainAlive is your app's explicitly selected SDK/BLE bridge.
const brain = createHealthApi({
  brain: brainAliveDevice({ connect: connectSelectedBrainAlive }),
}).device('brain');
await brain.setup({ source, deviceId: selectedDeviceId });

try {
  const result = await brain.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
} finally {
  await brain.disconnect();
}
```

The host's `connect(input, callbacks, signal)` returns a concrete connection with `closed` and `close()`, and optional `start()`/`stop()`. It routes **whole individual notification Uint8Arrays** to `callbacks.push(bytes)`, handles rejected pushes, honors the lifetime signal, and reports errors with `callbacks.fail(error)`. SDK/device methods remain concretely typed on `.api.connection()`. The host-defined input shape also survives setup autocomplete. `source` is authorized routing context, not proof of physical identity. The host must select/own the actual headset, validate its firmware/configuration, and implement cancellation/teardown; supplying this callback does not grant radio or SDK permissions.

The shared bridge enables acquisition on the first getter/stream and stops on completion/cancellation when host controls exist. Idle pushes are acknowledged and ignored **before decoding**, including setup-time configuration; validate setup using the standalone decoder inside your host bridge if needed. A passive host source without stop controls remains its host's responsibility. No artificial sampling timer or polling loop is added. All common getters share one source reader, so successive EEG/motion getters consume different notifications. Use a signal result's `raw.eeg`, `raw.accelerometer` and `raw.gyroscope` for views from that same notification. `getEvents()`/`stream('events')` yield the complete notification union, including configuration responses.

## Complete expected wire and output shapes

Exactly two notification layouts are accepted:

| Notification | Layout / parsed fields | Preserved output |
| --- | --- | --- |
| 8-byte configuration | byte 0 `0x0a`, byte 2 command 7, gains3/4, uint16 big-endian reference5/6, final `0x0d` | `kind:'configuration'`, integer gains, `referenceRaw`, all 8 original bytes including unknown byte 1 |
| 220-byte signal | five44-byte records | `kind:'signal'`, all 220 original bytes, five samples in sample-major arrays |

Each 44-byte signal record has:

| Byte range | Result |
| --- | --- |
| 0–3 | Undocumented header, preserved in `raw` |
| 4–27 | Eight signed 24-bit big-endian electrical codes → `eeg.counts:Int32Array`, 40 total values |
| 28–33 | Three signed 16-bit big-endian accelerometer words →15 values |
| 34–39 | Three signed 16-bit big-endian gyroscope words →15 values |
| 40 | Undocumented byte, retained |
| 41 | Unmodified8-bit counter → `counters:Uint8Array(5)` |
| 42 | Unmodified marker byte → `markers:Uint8Array(5)` |
| 43 | Undocumented trailer, retained |

The source does not establish signal-header/trailer checksums or authenticating delimiters. A220-byte input is structurally decodable, not authenticated as a headset packet. No CRC, sensor identity, motion unit, contact/quality flag, hardware-loss count or capture clock is invented. `nativeClock:null` and `hardwareLossKnown:false` are explicit. The source's250 Hz setup command is not a timestamp field or measured delivery rate; counter wrap is preserved without extending it into a clock or claiming missing samples.

The old native motion conversion subtracts65535 from negative words. This decoder uses actual two's-complement signed 16 interpretation (`0xffff` is−1, `0x8000` is−32768), preserving original bytes for comparison. It does not reproduce that off-by-one transform or apply unverified motion calibration. The eight raw electrical codes are never rectified, filtered or replaced with derived features.

### Explicit optional nominal voltage scaling

Default outputs are raw counts. If the host has independently verified the analog configuration, supply:

```js
const decoder = createBrainAliveDecoder({
  scale: {
    referenceVolts: actualReferenceVolts,
    referenceRaw: verifiedConfigurationReferenceCode,
    internalGain: actualInternalGain,
    externalGain: actualExternalGain,
  },
});
```

This adds `eeg.nominalMicrovolts:Float64Array` alongside counts using `counts * referenceVolts *1e6 /(internalGain * externalGain *8388607)`, matching the source denominator convention with an explicitly supplied physical reference. It is **nominal scaling, not measured calibration**. Configuration responses expose a `referenceRaw` integer whose encoding/physical unit is not inferred. Observed configuration gains/reference must match the pinned scale or decoding fails. No packet absence proves unchanged hardware state: the host must verify actual acquisition settings. Configuration is snapshotted at construction, and zero/invalid calibration settings are rejected.

## Bounds, workers, tests and remaining access

Parsing accepts only 8 or 220 bytes; arbitrary byte fragments/concatenated notifications fail rather than being guessed into records. Every raw buffer copies only the visible input range, including Node Buffer subarrays; unrelated backing bytes cannot be retained. Outputs allocate arrays per notification, not per sample. The common queue defaults to 4 readings, conservatively charged8 KiB each, and 1 MiB byte capacity; bounds are configurable through the shared callback bridge. A full queue or active parse failure closes the owned source instead of silently replacing data. Stop results retain the host's concrete return type on `.api.lastStopResult.native`; a write-completed result is not asserted to be a hardware acknowledgement.

The module is worker-safe; an actual worker test decodes and transfers typed buffers. The application chooses where to run its host bridge/decoder or existing DSP worker pipeline. This factory does not silently move native SDK/BLE access into a worker or claim cross-platform browser radio support. There is no native library, vendor package, automatic scan, server or background thread started by import.

The [source/fixture inventory](../../../evidence/coverage/safe-eeg-coverage.json), [independent Python vectors](../../../tests/fixtures/generate-safe-eeg.py), [focused parser/lifecycle/worker checks](../../../tests/safe-eeg.test.mjs), and [strict declaration/consumer checks](../../../tests/consumer-safe-eeg.ts) document synthetic validation. The source pin is BrainFlow 5.23 commit `7994b54b4ee23898456d96446dc7e51ebfa18840`: [driver](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/brainalive/brainalive.cpp) and [layout constants](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/brainalive/inc/brainalive.h). These are references for a new implementation; no native decoder code is vendored. Direct browser/Capacitor GATT setup, verified command acknowledgements, firmware variants, physical validation, sensor logs and unexposed native tools remain future routes.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · App-supplied data · Core · brainAliveDevice

`health-codec/local/brainalive` · [Type declarations](../../../dist/local/brainalive.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainAliveDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `start`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof brainAliveDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof brainAliveDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof brainAliveDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'accelerometer'
  | 'gyroscope'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
