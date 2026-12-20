# Cyton-daisy

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Cyton/Daisy serial banks and optional pairing**

Selected native packet/worker implementation. Physical bank alignment, firmware and throughput acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileSerialDevice } from "health-codec/api/local/profile-serial"
~~~

Serial profile `cyton-daisy` · 115200 baud · `cyton` framing

<!-- end overview -->

Integration ID: `cyton-daisy`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |

Common handles: [profileSerialDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../cyton).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
