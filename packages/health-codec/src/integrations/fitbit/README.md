# Fitbit

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../GOOGLE-HEALTH.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Google Health REST through the shared Google Health provider**

Synthetic OAuth, storage, window and signature checks. Live Google project/user/data acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { googleHealthDevice } from "health-codec/api/sources"
~~~

<!-- end overview -->

Integration ID: `fitbit`. [Full guide](../../../GOOGLE-HEALTH.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [google-health.ts](../google-health/cloud/google-health.ts) | `health-codec/cloud/google-health` |

Common handles: [googleHealthDevice](../google-health/device.ts) (`health-codec/api/sources`). The native tools property is `.api`; common getters/streams remain on the handle.

Shared implementations: [Shared family](../google-health).

Uses the Google Health implementation and googleHealthDevice; no duplicate client.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
