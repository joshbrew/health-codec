# BrainFlow

<!-- generated overview -->

[Driver directory](../README.md#streams-and-recordings) · [Guide](../../../BRIDGES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md) · [Example](../../../RECIPES.md#native-brainflow-board)

**Selected BoardController library → isolated acquisition**

Actual SDK synthetic board/playback checked. Physical board, driver, presets and platform acceptance remain per model.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { brainFlowDevice } from "health-codec-node/brainflow"
~~~

<!-- end overview -->

Integration ID: `brainflow`. [Full guide](../../../BRIDGES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native | implemented | [native.mjs](../../../../health-codec-node/src/integrations/brainflow/native.mjs), [device.mjs](../../../../health-codec-node/src/integrations/brainflow/device.mjs) | `health-codec-node`, `health-codec-node/api` |

Common handles: [brainFlowDevice](../../../../health-codec-node/src/integrations/brainflow/device.mjs) (`health-codec-node/brainflow`). The native tools property is `.api`; common getters/streams remain on the handle. The aggregate `health-codec-node/api` reexports the same factory.

See [selected-backend setup and callbacks](../../../DEVICE-ACCESS.md) for board,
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

Each preset retains its native rows, rate and clock. Full rows remain available through raw preservation. Native descriptors, markers and configuration remain on the connected .api. [Named profiles](../../../SUPPORT.md#brainflow-model-profiles) · [BrainFlow guide](../../../BRAINFLOW-PROFILES.md)

The example's default mapping retains the whole synthetic preset. For hardware EEG, pass verified row:N keys through eegChannels or select the named profile's descriptor-bound mapping before assigning EEG semantics.
