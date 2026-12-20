# Nrf5x-singleended

<!-- generated overview -->

[Driver directory](../README.md#bluetooth-and-sensor-boards) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Explicit offset-binary nRF5x BLE/serial profile**

Selected older wire contract implemented. Host must select this mode. Physical firmware/calibration acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileBleDevice } from "health-codec/api/local/profile-ble"
import { profileSerialDevice } from "health-codec/api/local/profile-serial"
~~~

Serial profile `nrf5x-singleended` · 115200 baud · `nrf5x` framing

Bluetooth streams · `eeg`, `ppg`, `imu`, `eeg2`, `environment`

<!-- end overview -->

Integration ID: `nrf5x-singleended`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |

Common handles: [profileBleDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`); [profileSerialDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../nrf5x).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
