# Statechanger

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Selected BLE/serial red/IR/HEG records**

Independent native layout/profile workflow. Physical firmware, clocks and optical calibration pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileBleDevice } from "health-codec/api/local/profile-ble"
import { profileSerialDevice } from "health-codec/api/local/profile-serial"
~~~

Serial profile `statechanger` · 115200 baud · `line` framing

Bluetooth streams · `data`

<!-- end overview -->

Integration ID: `statechanger`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |

Common handles: [profileBleDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`); [profileSerialDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../../local/devices/text.ts).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
