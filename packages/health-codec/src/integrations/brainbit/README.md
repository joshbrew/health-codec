# BrainBit

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../BRAINFLOW-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**BrainBit → BrainFlow native host**

Descriptor/preset reads and playback checked. Configuration and physical device acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { brainFlowProfileDevice } from "health-codec-node/profiles"
~~~

<!-- end overview -->

Integration ID: `brainbit`. [Full guide](../../../BRAINFLOW-PROFILES.md). [Machine-readable routes](integration.json).

- native: BrainFlow preset reads implemented; device configuration/physical validation pending. Sources: [../../../../health-codec-node/src/integrations/brainbit/brainflow.mjs](../../../../health-codec-node/src/integrations/brainbit/brainflow.mjs), [../../../../health-codec-node/src/integrations/brainflow/profiles.mjs](../../../../health-codec-node/src/integrations/brainflow/profiles.mjs), [../../../../health-codec-node/src/integrations/brainflow/native.mjs](../../../../health-codec-node/src/integrations/brainflow/native.mjs). Imports: `health-codec-node/profiles`.

Common typed handle: [brainFlowProfileDevice](../../../../health-codec-node/src/integrations/brainflow/profiles.mjs) from `health-codec-node/profiles`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.
