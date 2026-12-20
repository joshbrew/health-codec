# Freeeeg

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Shared FreeEEG frame decoder**

Shared-family codec. Select the explicit 16/32/128-channel device profile for acquisition.

Entry points · `health-codec/local/devices`

<!-- end overview -->

Integration ID: `freeeeg`. [Full guide](../../../DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| codec | implemented | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Shared implementations: [Shared family](../../local/devices/profiles.ts).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
