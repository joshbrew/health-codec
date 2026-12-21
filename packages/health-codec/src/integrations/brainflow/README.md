# BrainFlow

<!-- generated overview -->

[All drivers](../README.md) / [Streams and recordings](../README.md#streams-and-recordings) · [Detailed guide](../../../docs/api/BRIDGES.md) · [API reference and types](#api-reference-and-types) · [Example](../../../docs/start/RECIPES.md#native-brainflow-board)

**Collect samples from a supported board or try generated EEG.** Install BoardController on the computer. Start with the synthetic board, then select your own model and channels.

**External resources** · [BrainFlow installation](https://brainflow.readthedocs.io/en/stable/BuildBrainFlow.html) · [Supported boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html) · [Downloads](https://github.com/brainflow-dev/brainflow/releases)

<details>
<summary>Supported formats and testing limits</summary>

Selected BoardController library → isolated acquisition

Actual SDK synthetic board/playback checked. Physical board, driver, presets and platform acceptance remain per model.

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

### Brain activity (EEG) · BrainFlow board session · `brainFlowDevice`

#### Setup

Try the synthetic board first. Install BoardController and run `npm install koffi@3.3.3`. Board −1 generates test data. For hardware, set the board ID, connection settings and EEG channel rows for that model.

| Pass in | Where it comes from |
| --- | --- |
| `libraryPath` | Full path to the native library on the computer that runs Node. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ libraryPath })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';

export async function runSensor({ libraryPath }) {
  const targetUserId = 'demo';
  const channels = ['row:1'];
  const setup = {
    libraryPath,
    boardId: -1,
    presets: [0],
    source: {
      targetUserId,
      deviceId: 'synthetic-board',
      connectionId: crypto.randomUUID(),
      transport: 'brainflow',
    },
  };
  const sensor = brainFlowDevice({ eeg: { preset: 0, channels } });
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
| `device.api` | `connection`, `stats` |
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

[API reference and types for `brainFlowDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `brainflow`. [Full guide](../../../docs/api/BRIDGES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native | implemented | [native.mjs](../../../../health-codec-node/src/integrations/brainflow/native.mjs), [device.mjs](../../../../health-codec-node/src/integrations/brainflow/device.mjs) | `health-codec-node`, `health-codec-node/api` |

Common handles: [brainFlowDevice](../../../../health-codec-node/src/integrations/brainflow/device.mjs) (`health-codec-node/brainflow`). The native tools property is `.api`; common getters/streams remain on the handle. The aggregate `health-codec-node/api` reexports the same factory.

See [selected-backend setup and callbacks](../../../docs/api/DEVICE-ACCESS.md) for board,
preset/descriptor selection, optional prerequisites, gateway access and cleanup.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Native BrainFlow board

[Download BrainFlow](https://github.com/brainflow-dev/brainflow/releases/tag/5.23.0) · [Board settings](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html)

Install koffi@3.3.3 and supply the BoardController library path. Board -1 is synthetic. Hardware requires its exact board ID and documented transport params. Map verified EEG channels using row:N keys, or choose a named brainFlowProfileDevice that binds the actual native descriptors.

~~~js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';

export async function readBrainFlow({
  libraryPath,
  targetUserId,
  boardId = -1,
  params = {},
  eegChannels,
  signal,
  onReading,
}) {
  const eeg = {
    preset: 0,
    ...(eegChannels ? { channels: eegChannels } : {}),
  };
  const health = createHealthApi({
    board: brainFlowDevice({ eeg }, { preserveRaw: true }),
  });
  try {
    const board = await health.start('board', {
      libraryPath,
      boardId,
      params,
      presets: [0],
      batchSamples: 128,
      source: {
        targetUserId,
        connectionId: crypto.randomUUID(),
        deviceId: 'selected-brainflow-board',
        transport: 'brainflow',
      },
    });
    await consumeHealthStream(board.stream('eeg', { signal }), onReading);
  } finally {
    await health.close();
  }
}
~~~

Each preset retains its native rows, rate and clock. Full rows remain available through raw preservation. Native descriptors, markers and configuration remain on the connected .api. [Named profiles](../../../docs/reference/SUPPORT.md#brainflow-model-profiles) · [BrainFlow guide](../../../docs/eeg/BRAINFLOW-PROFILES.md)

The example's default mapping retains the whole synthetic preset. For hardware EEG, pass verified row:N keys through eegChannels or select the named profile's descriptor-bound mapping before assigning EEG semantics.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · BrainFlow board session · Node · brainFlowDevice

`health-codec-node/brainflow` · [Type declarations](../../../../health-codec-node/src/integrations/brainflow/public.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainFlowDevice({ eeg: { preset: 0, channels } })` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `BrainFlowOptions`. Catch setup errors here. |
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
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof brainFlowDevice>[0];
type Definition = ReturnType<typeof brainFlowDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  libraryPath: string;
};
~~~

The typed function starts with `export async function runSensor({ libraryPath }: SensorInputs) {`.

Change `const setup =` to `const setup: Settings =`.

Declare the channel list as ``const channels: `row:${number}`[]``.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof brainFlowDevice>;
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

[Back to Streams and recordings](../README.md#streams-and-recordings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
