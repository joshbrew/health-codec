# Ads131m08

<!-- generated overview -->

[Driver directory](../README.md#bluetooth-and-sensor-boards) · [Guide](../../../docs/sensors/DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Host frames → conversion decoder**

Decoder only. Hardware framing and acquisition must be supplied.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Setup

### Supply the bytes to decode

Conversion-frame decoder only; supply the real hardware framing/transport in a callbackDevice or pullDevice.

[Requirements and supported operations](../../../docs/sensors/DEVICE-PROFILES.md)

Each frame carries nine samples of eight signed 24-bit channels. The decoder accepts up to 31 trailing status bytes.

Replace the zero-filled test packet with one complete firmware frame.

~~~js
import { decodeAds131m08 } from 'health-codec/local/devices';

const frame = new Uint8Array(225);
const packets = decodeAds131m08(frame);

console.log(packets);
~~~

## Cleanup

Decoding a frame opens no connection. Stop your input loop and close the port or device you used to supply bytes.

Entry points · `health-codec/local/devices`

<!-- end overview -->

Integration ID: `ads131m08`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| codec | decoder-only | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
