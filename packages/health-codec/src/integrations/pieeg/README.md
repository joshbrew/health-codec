# PiEEG

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/PIEEG.md) · [API reference and types](#api-reference-and-types)

**Read EEG from a PiEEG board.** Use the matching BrainFlow library on the Pi and select the board interface.

**External resources** · [BrainFlow boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html) · [Board implementation](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/pieeg/pieeg_board.cpp)

<details>
<summary>Supported formats and testing limits</summary>

PiEEG → versioned BrainFlow

Actual SDK playback and typed channel bindings checked. Pi platform, native runtime and physical acquisition acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read brain activity (EEG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Brain activity (EEG) · BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Use this setup for 'pieeg'. Set `params.serial_port` to the port for your board.

| Pass in | Where it comes from |
| --- | --- |
| `libraryPath` | Full path to the native library on the computer that runs Node. |
| `targetUserId` | The ID your app uses for the person who owns these readings. |
| `deviceId` | The ID of the device or store you selected. |
| `params` | The connection settings for this board, such as its serial port or IP address. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ libraryPath, targetUserId, deviceId, params })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

export async function runSensor({ libraryPath, targetUserId, deviceId, params }) {
  const setup = {
    libraryPath,
    params,
    source: {
      targetUserId,
      deviceId: deviceId,
      connectionId: crypto.randomUUID(),
      transport: 'brainflow',
    },
  };
  const sensor = brainFlowProfileDevice('pieeg');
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

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check the BoardController path and the model settings. Close any other app using the board.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,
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

[API reference and types for `brainFlowProfileDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) records the native protocol source and common factory. [Detailed data/access guide](../../../docs/eeg/PIEEG.md) documents complete native rows,selector/platform requirements,SDK transformations and remaining physical/control/wire gates.

Model-specific definitions live in the optional Node package's matching folder. Shared native acquisition/ownership stays in the existing coordinator;no SDK binary or vendor JavaScript runtime is bundled.

<!-- generated driver guide -->

## PiEEG native SDK profile

`brainFlowProfileDevice('pieeg')` uses the existing isolated BoardController
host for board56 and its eight native EEG rows. This is the SDK's transformed
matrix route; **it does not provide the original signed ADC samples**.

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = createHealthApi({
  sensor: brainFlowProfileDevice('pieeg'),
}).device('sensor');

try {
  await sensor.start({
    libraryPath,
    source,
    params: { serial_port: '/dev/spidev0.0' },
  });
  const result = await sensor.getEeg();
  if (result.status === 'ok')
    consumeNativeSdkValues(result.data.eeg, result.raw);
} finally {
  await sensor.disconnect();
}
```

The new profile is audited against and requires native SDK5.23. Its
`serial_port` parameter is the native driver's **SPI device path**, not a UART.
It is required explicitly in both runtime validation and model-specific setup
types; discovery cannot replace it. The profile owns board/preset selection.
Playback instead requires `playback:true` and an explicit native file.

## Platform and exact access

The live driver requires a compatible Linux/Raspberry Pi build compiled with
`USE_PERIPHERY`, accessible SPI and GPIO, correct board wiring/configuration,
and host permissions. The pinned implementation opens the selected SPI path
in mode 1, 1MHz, MSB-first, 8-bit transfers and GPIO `/dev/gpiochip0`, line26,
falling-edge input. Startup writes ADC configuration. These are real hardware
resources, so use an exclusively owned board. No host permission/root grant,
SPI enablement, GPIO remapping or electrical setup is silently performed.
Builds without the periphery backend reject live access; Windows playback
does not establish Windows live support or support for every Pi generation.

## SDK transformation limit

The static descriptor exposes eight EEG rows at 250 Hz, within an11-row matrix
including software counter, SDK host timestamp and marker. The actual pinned
driver reads27 SPI bytes on a GPIO event. It assembles each 24-bit sample into
an **unsigned** value, applies its existing conditional magnitude transform,
then multiplies by 0.27. A conventional signed ADC conversion is not what this
implementation returns; the separate signed microvolt scale in the source is
unused. Health-codec preserves these SDK outputs without claiming that they
are original counts, signed microvolts or calibrated physical measurements.
Units therefore remain `unknown` by default.

For raw signed ADC fidelity, the independent [ADS1299 decoder](../../../docs/sensors/ADS1299.md) now
accepts original SPI transactions, with a common host-source adapter. A real
Linux SPI/GPIO capture bridge and physical calibration remain separate work.
Do not repair the missing sign from this SDK matrix or
reuse a generic serial/ADS decoder without verifying the exact board protocol.
The limitation is recorded in the [machine inventory](../../../evidence/coverage/medical-profiles-coverage.json)
so it cannot be mistaken for a physically validated raw electrical path.

The timestamp is host receive/event-processing time and the packet counter is
software-generated. GPIO/SPI failures are handled/logged inside the native
driver; native loss remains unknown. Full original SPI bytes and driver logs
are not exposed by this profile. No inferred ECG/EMG or calibration operations
are added. `.api.connection()` retains native matrix reads, descriptors,
software markers and cleanup; `.api.profile()` supplies checked row/rate
bindings. Existing [server](../../../docs/api/SERVER.md), deadlines, bounded rings and worker
processing remain shared.

Metadata, selectors, row/rate binding, types and actual SDK5.23 **synthetic
playback** passed. No real SPI/GPIO/ADC, signed conversion, Raspberry Pi build,
firmware or calibration acceptance has been performed. Source:
[pinned driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/pieeg/pieeg_board.cpp).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### pieeg · BrainFlow board session · Node · brainFlowProfileDevice

`health-codec-node/profiles` · [Type declarations](../../../../health-codec-node/src/profiles.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainFlowProfileDevice('pieeg')` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `BrainFlowProfileSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `await device.command('describe')` | Check `status` before using the command’s `data`. |
| `await device.command('insertMarker', input)` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats`, `profile` |
| `device.api.connection()` | Connection members · `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof brainFlowProfileDevice<'pieeg'>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  libraryPath: string;
  targetUserId: string;
  deviceId: string;
  params: NonNullable<Exclude<Settings, { playback: true }>['params']>;
};
~~~

The typed function starts with `export async function runSensor({ libraryPath, targetUserId, deviceId, params }: SensorInputs) {`.

Change `const setup =` to `const setup: Settings =`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof brainFlowProfileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
