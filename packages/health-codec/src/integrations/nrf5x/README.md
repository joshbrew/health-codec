# Nrf5x

<!-- generated overview -->

[Driver directory](../README.md#bluetooth-and-sensor-boards) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Selected BLE/serial EEG, PPG, IMU and environment packets**

Independent frame/profile/worker implementation. Exact custom firmware, radio and calibration acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileBleDevice } from "health-codec/api/local/profile-ble"
import { profileSerialDevice } from "health-codec/api/local/profile-serial"
~~~

Serial profile `nrf5x` · 115200 baud · `nrf5x` framing

Bluetooth streams · `eeg`, `ppg`, `imu`, `eeg2`, `environment`

<!-- end overview -->

Integration ID: `nrf5x`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [profile.ts](profile.ts) | `health-codec/local/devices` |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |
| codec | implemented | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Common handles: [profileBleDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`); [profileSerialDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
