# Freeeeg32-optical

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**32-channel optical-link serial worker**

Selected byte layout implemented. Actual optical transport and voltage calibration acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileSerialDevice } from "health-codec/api/local/profile-serial"
~~~

Serial profile `freeeeg32-optical` · 1000000 baud · `freeeeg32` framing

<!-- end overview -->

Integration ID: `freeeeg32-optical`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |

Common handles: [profileSerialDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../freeeeg).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
