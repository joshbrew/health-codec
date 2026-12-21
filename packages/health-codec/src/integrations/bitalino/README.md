# BITalino

<!-- generated overview -->

[All drivers](../README.md) / [Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Detailed guide](../../../docs/biofeedback/BITALINO.md) · [API reference and types](#api-reference-and-types)

**Compare heart and muscle signals from two inputs.** Open the serial connection and match the sensor sockets to the channels in the example.

**External resources** · [BITalino implementation](https://github.com/BITalinoWorld/revolution-python-api/tree/7128b3bab800e1143991679b57a0b4fe74fea0ba) · [Bluetooth serial](https://developer.chrome.com/docs/capabilities/serial/bluetooth-serial)

<details>
<summary>Supported formats and testing limits</summary>

Serial/RFCOMM byte port or explicit TCP bridge

Independent CRC decoder and owned client. Physical board/radio acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read heart electrical signal (ECG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Heart electrical signal (ECG) · Serial feed · `bitalinoDevice`

#### Setup

Use a BITalino 2 with ECG on A1 and EMG on A2 for this mapping. Pass your authorized serial port and source settings at startup.

[Find the connection settings and examples](../../../docs/biofeedback/BITALINO.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | Provide the source identity and the function that opens the selected port. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bitalinoDevice } from 'health-codec/local/bitalino';

export async function runSensor({ setup }) {
  const sensor = bitalinoDevice(
    'bitalino-2',
    { ecg: [0], emg: [1] },
    { sampleRateHz: 1000 },
  );
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEcg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `ecg`. Look for `analog`, `digital`, `sequences`. The connection closes after the read.

To try muscle activity (emg), change `device.getEcg()` to `device.getEmg()` in the task. Look under `result.data.emg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `analog`, `digital`, `sequences`, `firstReceivedSampleIndex`, `sampleRateHz` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `analog`, `digital`, `sequences`, `firstReceivedSampleIndex`, `sampleRateHz` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `version`, `setBatteryThreshold`, `close`, `setDigitalOutputs` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ecg', (data) => {
  console.log(data?.analog, data?.digital);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart electrical signal (ECG)** · Connect ECG to A1 and EMG to A2 for this example. Keep the ADC counts from channel zero. The received index gives nominal elapsed time. Check sequence counters separately for gaps.

~~~js
const recording = device.record('ecg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const lead = data.analog.find(a => a.channel === 0);
    if (!lead?.counts.length) return;

    return {
      clockId: 'received-samples',
      startTimeMs: data.firstReceivedSampleIndex * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: [{ key: 'A1', unit: 'count', values: lead.counts }],
    };
  },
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
const recording = device.record('ecg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const lead = data.analog.find(a => a.channel === 0);
    if (!lead?.counts.length) return;

    return {
      clockId: 'received-samples',
      startTimeMs: data.firstReceivedSampleIndex * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: [{ key: 'A1', unit: 'count', values: lead.counts }],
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
  for await (const reading of device.stream('ecg')) {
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
const live = device.subscribe('ecg', {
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

[API reference and types for `bitalinoDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `bitalino`. [Full guide](../../../docs/biofeedback/BITALINO.md). [Machine-readable routes](integration.json).

- serial: independent serial/RFCOMM byte-port client and CRC decoder; hardware validation pending. Sources: [codec.ts](codec.ts), [client.ts](client.ts), [serial.ts](serial.ts), [device.ts](device.ts). Imports: `health-codec/local/bitalino`.
- native: explicit raw TCP byte-port hook implemented; no cloud or BLE inference. Sources: [client.ts](client.ts), [../../../../health-codec-node/src/transports/network/tcp-port.mjs](../../../../health-codec-node/src/transports/network/tcp-port.mjs). Imports: `health-codec/local/bitalino`, `health-codec-node/ports`.

Common typed handle: [bitalinoDevice](device.ts) from `health-codec/local/bitalino`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## BITalino: local biosignal acquisition

`health-codec/local/bitalino` provides an independent, dependency-free byte decoder, command coordinator, Web Serial/RFCOMM adapter and typed common device. Models are explicit: `bitalino-1`, `bitalino-2` or `bitalino-52`. Select the model using the actual hardware/firmware documentation; the library does not probe, reset or guess an occupied device's mode. The fresh port must connect to an **idle** device.

## Common workflow

```js
import { createHealthApi } from 'health-codec/api';
import {
  bitalinoDevice,
  openBitalinoSerialPort,
} from 'health-codec/local/bitalino';

// Inside a user gesture; the user chooses the already paired/authorized port.
const port = await navigator.serial.requestPort();
const board = createHealthApi({
  biosignals: bitalinoDevice(
    'bitalino-2',
    {
      ecg: [0],
      emg: [1], // explicit attached sensors: connector A1 -> channel 0
    },
    {
      sampleRateHz: 1000,
      source: { targetUserId, connectionId, deviceId, transport: 'serial' },
      openPort: (signal) => openBitalinoSerialPort(port, { signal }),
    },
  ),
}).device('biosignals');

await board.start({}); // opens an idle port; acquisition starts on the first read
try {
  for await (const item of board.stream('ecg')) {
    if (item.status !== 'ok') break;
    consume(item.data.ecg.analog, item.raw); // selected ECG + complete native batch
  }
} finally {
  await board.disconnect();
}
```

Only the mapped common getters appear in TypeScript: the example has `getEcg()` and `getEmg()`. Attach PPG, EEG, EDA, respiration, accelerometer or another supported sensor explicitly with the matching metric/channel map. A connector number cannot establish which sensor is attached or what its physical unit is. Selecting one metric still acquires **every analog channel in this definition**, plus all four native digital bits. `data.ecg.analog` projects the ECG channel; `raw` retains all selected channels. Apply authorization to that entire batch before exposing it to another user/app.

Each getter consumes a new batch. Calling `getEcg()` followed by `getEmg()` gives successive acquisition intervals. For simultaneous signals, consume a single `raw.analog` batch and group its channels. One common consumer owns the connection at a time. Getter completion/stream return leaves the pull connection alive until `disconnect()`; it does not start an idle drain, restart acquisition or silently change the channel mask.

Host-side factories can pin `source` and `openPort`, then accept `start({})` from an authorized request. Conflicting source identity is rejected; a caller cannot replace the host's port factory. `targetUserId`, `connectionId` and `deviceId` are host labels, not physical identity proofs. The host must bind the chosen port/address to its authorized device and participant. Never accept a remote address or device selection without the host's own policy.

## Transports and threading

The serial adapter opens the supplied **unopened** port at 115200 baud, 8 data bits, one stop bit, no parity or flow control. It leases that exact port, takes one reader/writer lock and closes it on teardown. It rejects sharing, concurrent reads/writes of the same direction and oversized chunks. One pending read and one write can coexist so shutdown can send the stop command.

This route covers wired serial and browser-supported **Bluetooth Classic/RFCOMM serial ports**, not BLE GATT. Pairing, a compatible serial service and browser/platform support are prerequisites. The existing Capacitor BLE transport does not create a Classic Bluetooth adapter. A mobile Classic-serial adapter is not implemented here. [Chrome Bluetooth serial support](https://developer.chrome.com/docs/capabilities/serial/bluetooth-serial), [Web Serial guide](https://developer.chrome.com/docs/capabilities/serial).

For Node, use an explicitly configured transparent TCP-to-BITalino bridge with the existing optional port transport:

```js
import { openTcpPort } from 'health-codec-node/ports';

// Supply to the same bitalinoDevice options; host is an authorized IP literal.
const openPort = (signal) => openTcpPort({ host, port, signal });
```

That is raw device bytes, **not OpenSignals TCP JSON**, TLS, cloud discovery or a native Node serial implementation. Custom `openPort(signal)` implementations use the small `BitalinoPort` interface: `ready`, `closed`, `read()`, `write(bytes)` and `close()`. Reads preserve packet receipt time, do not return empty packets, and close must wake pending I/O. Return owned, non-shared `Uint8Array` chunks of at most 64 KiB. A structural adapter's own transport must implement its stated close/abort behavior.

Web Serial is exposed in supported dedicated workers. Run `openBitalinoSerialPort`, `connectBitalino`/the common factory, decoding and processing inside the worker; no DOM or Node imports are required. The main thread obtains permission first. Reopen an exactly identified authorized port in the worker; `getPorts()` order and common USB vendor/product IDs do not uniquely identify a participant's board. Reject ambiguous matches. Do not structured-clone a live `SerialPort` or send it over the generic JSON server. See [server ownership](../../../docs/api/SERVER.md) for a host-owned device registry. The actual-worker test uses synthetic Web Streams, not a physical browser radio.

## Native methods and model hints

`board.api.connection()` is the concrete `BitalinoConnection<Model>`. Its native operations retain model-specific signatures. `connectBitalino({...})` exposes the same connection directly for explicit request/response pipelines.

| Method | Contract |
| --- | --- |
| `read()` | First call sends sample rate and channel mask, then returns one bounded native batch. Rates: 1, 10, 100, 1000 Hz. |
| `version()` | Initial idle mode only; returns `{text,raw}` from a bounded BITalino version line ending in LF. Does not select a model automatically. |
| `getState()` | Modern models only, initial idle mode; six ADC words, battery ADC word, threshold, four digital bits, original bytes and any 5.2 extra byte. |
| `setBatteryThreshold(value)` | Initial idle mode; integer 0..63, native threshold register rather than a guessed battery percentage. |
| `setDigitalOutputs(values)` | Original model: four 0/1 values while acquiring. Modern: two 0/1 values. Explicit output action only. |
| `setPwm(value)` | Modern models only; integer 0..255, explicit two-part native command. No automatic actuation. |
| `close()` | Best-effort stop if acquisition may have started, then transport close; returns `{forced,stopCommandSent}`. |
| `port`, `state`, `closed` | Owned transport and current coordinator lifecycle. Direct port writes can violate framing and must not compete with managed acquisition. |

Unsupported modern methods are absent from the original model at runtime and in declaration hints. Commands have at least 100 ms spacing (default 100 ms). `{sent:true}`/`stopCommandSent:true` means the local transport accepted bytes; firmware does not acknowledge those commands here. It is not proof that a device output changed or acquisition stopped. A forced close is visible; a port with uncertain cleanup stays quarantined rather than being reused.

## Raw output, framing and time

`BitalinoBatch` preserves:

| Field | Expected shape/meaning |
| --- | --- |
| `source`, `sequence` | Explicit participant/connection/device/transport identity and monotonically increasing batch index. |
| `sampleRateHz`, `firstReceivedSampleIndex` | Configured rate and number of previously **received** samples in this connection. Not an exact loss-corrected hardware clock. |
| `receivedTimeMs` | Receipt time of the final transport chunk contributing to the batch. No device timestamp is transmitted. |
| `analog` | Ascending selected channels; each `{channel:0..5,resolutionBits:10|6,counts:Uint16Array}`. No physical scaling is applied. |
| `digital` | Four `Uint8Array` rows of native bits. Their electrical direction/meaning depends on model/configuration. |
| `sequences` | `Uint8Array` of four-bit hardware sequence numbers, including wraparound. |
| `raw` | Owned complete wire frames, including counter, digital, padding and CRC bits. |
| `counter` | Bits=4; batch/session discontinuity counts; batch minimum missing samples; `exactDroppedSamples:null`. |

Frames use CRC-4 polynomial x^4+x+1, with the final checksum nibble zeroed during calculation. All masks are compiled once; incoming chunks may split or coalesce frames. The **first four packed selected analog values** are 10-bit and fifth/sixth 6-bit. Sparse masks follow selected-channel order; connector number alone does not determine resolution. No header is available to prove realignment. Bad CRC fails closed; no silent byte dropping or speculative resynchronization is attempted.

Four-bit counters cannot detect loss in multiples of 16 or distinguish every duplicate/reset/loss case. `exactDroppedSamples` always stays null. Default `discontinuity:'fail'` closes on a visible unexpected counter. Explicit `'report'` retains raw samples and ambiguity, but dense DSP refuses that connection after a visible gap. Counter continuity alone cannot prove loss-free acquisition.

## Processing, budgets and lifecycle

`bitalinoBatchToSignalBlock(batch,{channels?,calibration?})` creates new Float64 buffers. Default unit is `adc-count`. Explicit per-channel affine calibration `{scale,offset?,unit}` computes `count*scale+offset`; supply verified model/sensor/reference-voltage calibration yourself. No ECG/EMG gain, voltage, placement or clinical meaning is inferred. Its clock ID explicitly names **nominal received samples**, starting at `firstReceivedSampleIndex*1000/rate`, not UTC or device acquisition time. Receipt time remains separately available. It cannot promise cross-device synchronization.

Use the existing processing filters and browser/Node workers on those new buffers; transfer does not detach retained native ADC/wire arrays. Acquisition has no per-sample timers, background polling, duplicated history or unbounded callback queue. Frame CRC/decoding writes into batch arrays rather than creating an object for every sample. Default batch size is `min(32,rate)`; allowed 1..4096 samples. Default operation deadline is 15s, configurable 1..300000 ms. At low rates, choose a batch size and deadline that permit acquisition of the entire batch.

The deadline bounds the **whole** read/control operation, including fragmented/slow replies and pacing. Startup, reads and close honor cancellation; late opens/callbacks are fenced and cleaned up. Transport chunks are capped at 64 KiB. Close waits at most the smaller of the operation deadline and 2s for each stop/transport phase. A custom adapter that ignores cancellation may need a host worker/process termination policy. No reconnect, mode sniffing, device reset, filter auto-selection, output action, persistent health log or network upload is enabled automatically.

## Validation and source audit

16 focused tests pass: every one of 63 masks across 16 sequence values (**1,008 vectors**), 2.0/5.2 state vectors, CRC mutations, fragmented reads, native commands, model-specific methods, ownership/cancel/deadlines, retained raw data, calibration, Web Serial locks, an actual Node acquisition/DSP worker and actual localhost TCP fragmentation. Fixtures use an independent bit-string encoder/polynomial division and were cross-checked by executing the official Python reference with mocked I/O. No hardware/account/browser-radio session or sustained throughput/battery behavior was tested. The full main suite was not rerun.

Protocol audit: official [BITalino Python API](https://github.com/BITalinoWorld/revolution-python-api/tree/7128b3bab800e1143991679b57a0b4fe74fea0ba), commit `7128b3bab800e1143991679b57a0b4fe74fea0ba`. The GPL reference is research-only; it is not copied into the runtime, imported as a dependency or packaged. The independent implementation and test-only synthetic vectors keep transport, decoding and processing separate. [Machine coverage](../../../evidence/coverage/bitalino-coverage.json), [PLUX alternatives](../../../docs/biofeedback/PLUX.md).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Heart electrical signal (ECG) · Serial feed · Core · bitalinoDevice

`health-codec/local/bitalino` · [Type declarations](../../../dist/local/bitalino.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `bitalinoDevice('bitalino-2', { ecg: [0], emg: [1] }, { sampleRateHz: 1000 })` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getEmg()` | `result.data.emg` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('ecg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ecg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('ecg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `version`, `setBatteryThreshold`, `close`, `setDigitalOutputs` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof bitalinoDevice<'bitalino-2', {}>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof bitalinoDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEcg']>;
type Reply = Awaited<ReturnType<Device['getEcg']>>;
type EcgData = typeof result.data.ecg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'ecg'
  | 'emg'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
