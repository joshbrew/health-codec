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

## Set up and read once

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Install BoardController on the Node host. Set channels to verified EEG row keys from the preset 0 descriptor. Board ID -1 selects the synthetic board. Include `boardId`, `libraryPath`, `source` in `setup` (`BrainFlowOptions`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';

const sensor = brainFlowDevice({ eeg: { preset: 0, channels } });
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `brainFlowDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To receive batches of 100 samples for up to ten seconds, use this version with numeric data.

~~~js
const recording = device.record('eeg', {
  batchSize: 100,
  onBatch(batch) {
    console.log(batch);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
} finally {
  clearTimeout(timer);
}
~~~

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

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
