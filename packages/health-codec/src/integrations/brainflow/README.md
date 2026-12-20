# BrainFlow

<!-- generated overview -->

[Driver directory](../README.md#streams-and-recordings) · [Guide](../../../docs/api/BRIDGES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md) · [Example](../../../docs/start/RECIPES.md#native-brainflow-board)

**Selected BoardController library → isolated acquisition**

Actual SDK synthetic board/playback checked. Physical board, driver, presets and platform acceptance remain per model.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### BrainFlow board session · `brainFlowDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Install BoardController on the Node host. Set channels to verified EEG row keys from the preset 0 descriptor. Board ID -1 selects the synthetic board. Include `boardId`, `libraryPath`, `source` in `setup` (`BrainFlowOptions`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';

const sensor = brainFlowDevice({ eeg: { preset: 0, channels } });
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

| While connected | `brainFlowDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats` |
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
