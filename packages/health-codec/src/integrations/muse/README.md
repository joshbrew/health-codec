# Muse Bluetooth and Athena native

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Earlier Muse BLE plus Athena BrainFlow native profile**

Independent earlier formats and actual Athena SDK playback. Newer direct BLE, firmware and physical/platform acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileBleDevice } from "health-codec/api/local/profile-ble"
import { brainFlowProfileDevice } from "health-codec-node/profiles"
~~~

Bluetooth streams · `eeg0`, `eeg1`, `eeg2`, `eeg3`, `eeg4`, `ppg0`, `ppg1`, `ppg2`, `gyroscope`, `accelerometer`, `telemetry`, `control`

<!-- end overview -->

Integration ID: `muse`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

The older Bluetooth profile/decoder below is distinct from Athena.
[Muse S Athena native workflow](../../../MUSE-ATHENA.md) adds EEG, motion and
raw optical/NIR processing through the optional version-gated BrainFlow
profile; the13/14 multiplexed Athena characteristics are not the earlier data format.

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| codec | implemented | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Common handles: [profileBleDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
