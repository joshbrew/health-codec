# NeuroPawn Knight / Knight IMU

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../SERIAL-EEG-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Knight/Knight IMU → version-gated BrainFlow serial**

Actual SDK playback and typed rows checked. Hardware, firmware, serial and calibration acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { brainFlowProfileDevice } from "health-codec-node/profiles"
~~~

<!-- end overview -->

Integration ID: `neuropawn`. [Full guide](../../../SERIAL-EEG-PROFILES.md). [Machine-readable routes](integration.json).

Owned model and setup policy: [../../../../health-codec-node/src/integrations/neuropawn/brainflow.mjs](../../../../health-codec-node/src/integrations/neuropawn/brainflow.mjs). Public `health-codec-node/profiles`;canonical `brainFlowProfileDevice` uses the existing shared descriptor/isolated native backend and demand-driven common reader. `.api` exposes native tools.

Imports are inert;all runtimes remain explicit/optional. See the guide for exact output,units,clocks,controls and remaining physical/SDK limitations.
