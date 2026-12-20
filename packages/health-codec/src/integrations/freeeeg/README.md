# Freeeeg

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/sensors/DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Shared FreeEEG frame decoder**

Shared-family codec. Select the explicit 16/32/128-channel device profile for acquisition.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Setup

### Choose a hardware profile

Shared family codec; choose the concrete FreeEEG16/32/128 profile and its serial/BLE common factory.

[Requirements and supported operations](../../../docs/sensors/DEVICE-PROFILES.md)

This frame has 32 channels. For acquisition choose [16](../freeeeg16/README.md), [32](../freeeeg32/README.md) or [128](../freeeeg128/README.md) channels.

Replace the zero-filled test packet with one complete firmware frame.

~~~js
import { decodeFreeEeg } from 'health-codec/local/devices';

const frame = new Uint8Array(109);
const packets = decodeFreeEeg(frame, 32);

console.log(packets);
~~~

## Cleanup

Decoding a frame opens no connection. Stop your input loop and close the port or device you used to supply bytes.

Entry points · `health-codec/local/devices`

<!-- end overview -->

Integration ID: `freeeeg`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| codec | implemented | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Shared implementations: [Shared family](../../local/devices/profiles.ts).

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
