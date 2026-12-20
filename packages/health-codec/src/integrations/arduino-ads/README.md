# Arduino-ads

<!-- generated overview -->

[Driver directory](../README.md#bluetooth-and-sensor-boards) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Serial line frames → eight-channel decoder**

Selected protocol/worker implementation. Firmware, scaling and physical acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { profileSerialDevice } from "health-codec/api/local/profile-serial"
~~~

Serial profile `arduino-ads` · 115200 baud · `line` framing

<!-- end overview -->

Integration ID: `arduino-ads`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| serial | implemented | [profile.ts](profile.ts) | `health-codec/local/devices/worker` |

Common handles: [profileSerialDevice](../../api/local-sources.ts) (`health-codec/api/local-sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../../local/devices/text.ts).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
