# BITalino

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [Guide](../../../docs/biofeedback/BITALINO.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Serial/RFCOMM byte port or explicit TCP bridge**

Independent CRC decoder and owned client. Physical board/radio acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Serial feed · `bitalinoDevice`

#### Setup

Use a BITalino 2 with ECG on A1 and EMG on A2 for this mapping. Pass your authorized serial port and source settings at startup. Pass the [connection or input settings](../../../docs/biofeedback/BITALINO.md) as `setup`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bitalinoDevice } from 'health-codec/local/bitalino';

const sensor = bitalinoDevice(
  'bitalino-2',
  { ecg: [0], emg: [1] },
  { sampleRateHz: 1000 },
);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEcg();

  if (result.status === 'ok') {
    console.log(result.data.ecg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `bitalinoDevice` |
| --- | --- |
| Read once | `getEcg()`, `getEmg()` |
| Stream names | `ecg`, `emg` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `version`, `setBatteryThreshold`, `close`, `setDigitalOutputs` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg`, `emg` | `analog`, `digital`, `sequences`, `firstReceivedSampleIndex`, `sampleRateHz` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**ecg** · Connect ECG to A1 and EMG to A2 for this example. Keep the ADC counts from channel zero. The received index gives nominal elapsed time. Check sequence counters separately for gaps.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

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

That is raw device bytes, **not OpenSignals TCP JSON**, TLS, cloud discovery or a native Node serial implementation. Custom `openPort(signal)` implementations use the small `BitalinoPort` interface: `ready`, `closed`, `read()`, `write(bytes)` and `close()`. Reads preserve packet receipt time, do not return empty packets, and close must wake pending I/O. Return owned, non-shared `Uint8Array` chunks of at most 64KiB. A structural adapter's own transport must implement its stated close/abort behavior.

Web Serial is exposed in supported dedicated workers. Run `openBitalinoSerialPort`, `connectBitalino`/the common factory, decoding and processing inside the worker; no DOM or Node imports are required. The main thread obtains permission first. Reopen an exactly identified authorized port in the worker; `getPorts()` order and common USB vendor/product IDs do not uniquely identify a participant's board. Reject ambiguous matches. Do not structured-clone a live `SerialPort` or send it over the generic JSON server. See [server ownership](../../../docs/api/SERVER.md) for a host-owned device registry. The actual-worker test uses synthetic Web Streams, not a physical browser radio.

## Native methods and model hints

`board.api.connection()` is the concrete `BitalinoConnection<Model>`. Its native operations retain model-specific signatures. `connectBitalino({...})` exposes the same connection directly for explicit request/response pipelines.

| Method | Contract |
| --- | --- |
| `read()` | First call sends sample rate and channel mask, then returns one bounded native batch. Rates: 1, 10, 100, 1000Hz. |
| `version()` | Initial idle mode only; returns `{text,raw}` from a bounded BITalino version line ending in LF. Does not select a model automatically. |
| `getState()` | Modern models only, initial idle mode; six ADC words, battery ADC word, threshold, four digital bits, original bytes and any 5.2 extra byte. |
| `setBatteryThreshold(value)` | Initial idle mode; integer 0..63, native threshold register rather than a guessed battery percentage. |
| `setDigitalOutputs(values)` | Original model: four 0/1 values while acquiring. Modern: two 0/1 values. Explicit output action only. |
| `setPwm(value)` | Modern models only; integer 0..255, explicit two-part native command. No automatic actuation. |
| `close()` | Best-effort stop if acquisition may have started, then transport close; returns `{forced,stopCommandSent}`. |
| `port`, `state`, `closed` | Owned transport and current coordinator lifecycle. Direct port writes can violate framing and must not compete with managed acquisition. |

Unsupported modern methods are absent from the original model at runtime and in declaration hints. Commands have at least 100ms spacing (default 100ms). `{sent:true}`/`stopCommandSent:true` means the local transport accepted bytes; firmware does not acknowledge those commands here. It is not proof that a device output changed or acquisition stopped. A forced close is visible; a port with uncertain cleanup stays quarantined rather than being reused.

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

Use the existing processing filters and browser/Node workers on those new buffers; transfer does not detach retained native ADC/wire arrays. Acquisition has no per-sample timers, background polling, duplicated history or unbounded callback queue. Frame CRC/decoding writes into batch arrays rather than creating an object for every sample. Default batch size is `min(32,rate)`; allowed 1..4096 samples. Default operation deadline is 15s, configurable 1..300000ms. At low rates, choose a batch size and deadline that permit acquisition of the entire batch.

The deadline bounds the **whole** read/control operation, including fragmented/slow replies and pacing. Startup, reads and close honor cancellation; late opens/callbacks are fenced and cleaned up. Transport chunks are capped at 64KiB. Close waits at most the smaller of the operation deadline and 2s for each stop/transport phase. A custom adapter that ignores cancellation may need a host worker/process termination policy. No reconnect, mode sniffing, device reset, filter auto-selection, output action, persistent health log or network upload is enabled automatically.

## Validation and source audit

16 focused tests pass: every one of 63 masks across 16 sequence values (**1,008 vectors**), 2.0/5.2 state vectors, CRC mutations, fragmented reads, native commands, model-specific methods, ownership/cancel/deadlines, retained raw data, calibration, Web Serial locks, an actual Node acquisition/DSP worker and actual localhost TCP fragmentation. Fixtures use an independent bit-string encoder/polynomial division and were cross-checked by executing the official Python reference with mocked I/O. No hardware/account/browser-radio session or sustained throughput/battery behavior was tested. The full main suite was not rerun.

Protocol audit: official [BITalino Python API](https://github.com/BITalinoWorld/revolution-python-api/tree/7128b3bab800e1143991679b57a0b4fe74fea0ba), commit `7128b3bab800e1143991679b57a0b4fe74fea0ba`. The GPL reference is research-only; it is not copied into the runtime, imported as a dependency or packaged. The independent implementation and test-only synthetic vectors keep transport, decoding and processing separate. [Machine coverage](../../../evidence/coverage/bitalino-coverage.json), [PLUX alternatives](../../../docs/biofeedback/PLUX.md).
