# AAVAA V3 raw notifications

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/AAVAA.md) · [API reference and types](#api-reference-and-types)

**Decode AAVAA electrical signals and event messages.** Your app connects to the hardware and forwards V3 notification bytes.

**External resources** · [BrainFlow decoder reference](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/aavaa/aavaa_v3.cpp)

<details>
<summary>Supported formats and testing limits</summary>

Host-supplied V3 notification bytes → decoder/common handle

Selected decoder and source contract. Direct radio, setup and hardware acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read events once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Events · App-supplied data · `aavaaV3Device`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/AAVAA.md).

| Pass in | Where it comes from |
| --- | --- |
| `metric` | Pass the measurement name used to set up this device. `AavaaV3Metric`. |
| `options` | Settings for this driver. Include `floatByteOrder`, `tickByteOrder`. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ metric, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { aavaaV3Device } from 'health-codec/local/aavaa';

export async function runSensor({ metric, options, setup }) {
  const sensor = aavaaV3Device(metric, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `kind`, `prefixBytes`, `batch`. The connection closes after the read.

To try brain activity (eeg), change `device.getEvents()` to `device.getEeg()` in the task. Look under `result.data.eeg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `values`, `channels`, `unit`, `sampleCount`, `layout` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `values`, `channels`, `unit`, `sampleCount`, `layout` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `values`, `channels`, `unit`, `sampleCount`, `layout` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `values`, `channels`, `unit`, `sampleCount`, `layout` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind`, `prefixBytes`, `batch`, `pendingBytes` |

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
const live = device.subscribe('events', (data) => {
  console.log(data?.kind, data?.prefixBytes);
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
  for await (const reading of device.stream('events')) {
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

[API reference and types for `aavaaV3Device`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) records the codec route and canonical common factory. [Complete guide](../../../docs/eeg/AAVAA.md) and [source/fixture audit](../../../evidence/coverage/safe-eeg-coverage.json) document exact I/O, data units, clock limits, host transport contract and missing direct device setup.

[codec.ts](codec.ts) is the independent bounded parser; [device.ts](device.ts) registers typed common getters. Shared callback/notification ownership stays shared. No vendor native decoder, SDK runtime or Bluetooth discovery is bundled or triggered.

<!-- generated driver guide -->

## AAVAA V3 raw electrical and rotation data

![Representative electrical and rotation glyph](../../../assets/icons/aavaa.svg)

Public import: **`health-codec/local/aavaa`**. Independent bounded V3 frame/notification decoding and a typed common host-source adapter replace reliance on the audited native parser's unchecked short reads and unreleased rejected buffers. This does not patch or invoke that native driver. The implementation is a **codec plus host-provided normal-signal notification bridge**; direct Bluetooth setup, physical firmware/MTU/platform validation and sensor calibration remain outstanding.

## Choose the actual wire format and signal role

```js
import { createAavaaV3Decoder } from 'health-codec/local/aavaa';

const decoder = createAavaaV3Decoder({
  floatByteOrder: 'little',
  tickByteOrder: 'little',
}); // Pin these from the actual firmware; they are not inferred from your CPU.
const reading = decoder.decode(notificationBytes);
if (reading.batch) consume(reading.batch.electrical, reading.batch);
decoder.finish(); // For a finite complete capture; rejects incomplete trailing records.
```

```js
import { createHealthApi } from 'health-codec/api';
import { aavaaV3Device } from 'health-codec/local/aavaa';

const board = createHealthApi({
  board: aavaaV3Device('eeg', {
    floatByteOrder: 'little',
    tickByteOrder: 'little',
    connect: connectSelectedAavaa, // Your app's selected, owned SDK/BLE bridge.
  }),
}).device('board');
await board.setup({ source, address: selectedDeviceAddress });

try {
  const result = await board.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
} finally {
  await board.disconnect();
}
```

`connect(input,callbacks,signal)` is supplied by your application. It returns `closed`, `close()` and optional `start()`/`stop()` methods, passes whole **normal-signal notifications** to `callbacks.push(Uint8Array)`, handles rejection/errors, honors cancellation, and owns platform/device selection and shutdown. All its concrete native methods and setup input types survive through `.api.connection()` and common setup hints. The host must validate device/firmware, signal mode, byte order and permissions before returning the connection. Source routing identifiers are not radio authentication. No device is discovered/configured by these imports/factories.

Only one host-verified electrical role is registered: `'eeg'`, `'emg'`, `'ecg'` or `'eog'`. They refer to the same8 analog rows; choosing a role does not establish four independent simultaneous signals or medically interpret the electrodes. There is no PPG, oxygenation, heart-rate, optical gaze, accelerometer or gyro getter inferred from those rows. `getEvents()`/`stream('events')` expose every accepted notification while actively reading, including partial frames. A signal getter selects completed electrical batches; use `result.raw.batch` to access rotation, counters, status and clock ticks from that same decoded batch.

## Exact47-byte record

| Byte range | Typed result |
| --- | --- |
| 0 | Required `0xa0` marker |
| 1 | Counter byte, unextended |
| 2–33 | Eight IEEE754 float32 words → sample-major `electrical.values:Float32Array`; explicit float byte order |
| 34–39 | Three signed 16-bit **big-endian** rotation words → `rotation.words:Int16Array` |
| 40 | Uninterpreted battery byte; no verified percentage/range conversion |
| 41 | Uninterpreted IMU status byte |
| 42–45 | Raw uint32 device ticks with explicit tick byte order |
| 46 | Required `0xc0` marker |

`decodeFrames(bytes)` handles1–256 **complete aligned** records. It returns all original47-byte records under `raw`, per-sample counter/battery/status/tick arrays and the electrical/rotation arrays. NaN, infinities and negative zero remain numeric values; exact IEEE payload bits stay in `raw`. Nothing is clamped, filtered, repaired, resampled or rectified. Rotation axes/units and physical byte-order/float semantics require firmware acceptance; the native x86 driver implicitly assumes little-endian floats/ticks, while the signed-word helper reads big endian. Those implicit CPU dependencies are explicit configuration here.

The source documents a nominal 10us tick. `nominalTickSeconds:0.00001` records that convention; uint32 ticks are preserved through wrap with no guessed rollover extension, signed reinterpretation, sample rate, host time or UTC synchronization. Counter changes do not establish a hardware-loss count. `hardwareLossKnown:false` stays explicit. Battery/status bytes are not automatically mapped into device-quality judgments.

### Notification framing and fail-closed behavior

`decode(bytes)` follows the pinned source's envelope convention: **244-byte** notifications have a3-byte prefix; notifications of 2–243 bytes have a1-byte prefix. Prefix semantics are unknown, so the complete current notification is preserved as `reading.raw` and its width as `prefixBytes`. After stripping the prefix, a fixed-format stream reassembles47-byte records, retaining at most 46 pending payload bytes. One notification produces at most 6 records. Complete reconstructed records retain bytes from earlier fragments under `reading.batch.raw`.

Each acquisition must begin at a record boundary. This decoder does not scan float payloads for a guessed sync marker. Wrong markers, invalid lengths, oversized input or framing errors fail visibly and latch the streaming decoder failed until an explicit new-acquisition `reset()`. `finish()` rejects a truncated finite capture; `stats()` reports pending bytes, failed state and notification/frame counts. A successful ordinary getter may stop mid-record, so `.api.lastStopResult.decoder.pendingBytes` exposes trailing bytes instead of claiming a complete capture. Native host stop output retains its concrete return type separately under `.api.lastStopResult.native`; no generic hardware ACK is invented.

The current notification's original envelope and every reconstructed frame are retained, but an EEG getter skips notifications without completed samples. To archive **every original notification boundary/prefix**, consume `stream('events')`; do not reconstruct an exact transport log from electrical-only getter results. Each getter/stream consumes the shared source. Idle/setup pushes are ignored before parsing; host setup/configuration validation belongs in the connection bridge. A new read resets the framer at its explicit acquisition boundary; passive sources must arrange alignment, or use one continuous stream for uninterrupted capture. Host start/stop controls remain responsible for the actual hardware.

### Status, impedance and optional conversion

`decodeAavaaV3Status(bytes)` is a separate bounded, non-streaming path:2–244 bytes with byte 1 `'@'`, preserving all bytes and the native body beginning at byte 1. It does not guess text encoding or fields. Do not feed status strings or impedance-mode notifications into the normal signal stream. No mode switch, command transmission, firmware write, calibration query, log download or radio service UUID is fabricated here. Native control tools remain available only insofar as your concrete host connection offers them.

Electrical values default to their unedited wire floats with `unit:'unknown'`. An explicitly host-verified `scale:{referenceVolts,gain}` adds `nominalMicrovolts:Float64Array` using `wireFloat * referenceVolts *1e6 /(8388607 * gain)`. This is a nominal source-convention conversion, not measured calibration or proof that the wire float is an ADC count. It is valid only after checking actual firmware settings/encoding. The old native 4.5V/gain12 assumptions are **not** silently applied; rotation remains raw signed words with no automatic1/100 scaling.

## Bounds, execution and evidence

All input views—including Node Buffer subarrays—are copied by visible range into owned exact-sized buffers. Normal notification processing uses fixed small bounds and arrays per batch rather than per-sample objects. Standalone complete-record decoding is capped at 256 records. The common source defaults to 4 readings and 1 MiB capacity, conservatively charging8 KiB per notification result; overflow/error closes rather than silently overwriting samples. A streaming framer retains at most 46 bytes; it has no unbounded byte search, queue or timer. No unsolicited polling, reconnection, SDK dependency, cloud account or native library is added.

Pure decoder imports work in workers, verified in an actual worker with transferred typed buffers. Applications choose the host transport/DSP execution location; automatic threaded GATT/Capacitor acquisition is not claimed. No physical V3, radio capture, firmware/OS variant, device identity, timing calibration or clinical suitability has been validated. See the [source/fixture audit](../../../evidence/coverage/safe-eeg-coverage.json), [independent Python vectors](../../../tests/fixtures/generate-safe-eeg.py), [parser/flow/worker tests](../../../tests/safe-eeg.test.mjs), and [strict public declaration checks](../../../tests/consumer-safe-eeg.ts).

The pinned source reference is BrainFlow 5.23 commit `7994b54b4ee23898456d96446dc7e51ebfa18840`: [V3 driver](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/aavaa/aavaa_v3.cpp), [constants](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/board_controller/aavaa/inc/aavaa_v3.h), and [integer helper](https://github.com/brainflow-dev/brainflow/blob/7994b54b4ee23898456d96446dc7e51ebfa18840/src/utils/inc/custom_cast.h). This implementation uses explicit DataView byte order and bounded buffers without vendoring those native implementations. Direct device setup, physical capture validation and unexposed SDK controls/logs remain tracked work.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · App-supplied data · Core · aavaaV3Device

`health-codec/local/aavaa` · [Type declarations](../../../dist/local/aavaa.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `aavaaV3Device(metric, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEmg()` | `result.data.emg` |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getEog()` | `result.data.eog` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `start`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof aavaaV3Device>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  metric: Parameters<typeof aavaaV3Device>[0];
  options: Parameters<typeof aavaaV3Device>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ metric, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof aavaaV3Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'emg'
  | 'ecg'
  | 'eog'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
