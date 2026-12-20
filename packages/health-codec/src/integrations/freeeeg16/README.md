# Freeeeg16

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**16-channel BLE or serial worker**

Independent frame/profile implementation. Physical transport, firmware and calibration pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileBleDevice } from "health-codec/api/local/profile-ble"
import { profileSerialDevice } from "health-codec/api/local/profile-serial"
~~~

Serial profile `freeeeg16` · 115200 baud · `freeeeg16` framing

Bluetooth streams · `data`

<!-- end overview -->

Integration ID: `freeeeg16`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |

Common handles: [profileBleDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`); [profileSerialDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../freeeeg).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
