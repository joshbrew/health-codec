# Cyton

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**OpenBCI Cyton serial → worker decoder**

Native packets, start policy and common EEG implemented. Physical board/firmware acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileSerialDevice } from "health-codec/api/local/profile-serial"
~~~

Serial profile `cyton` · 115200 baud · `cyton` framing

<!-- end overview -->

Integration ID: `cyton`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |
| codec | implemented | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Common handles: [profileSerialDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
