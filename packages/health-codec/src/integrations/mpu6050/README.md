# Mpu6050

<!-- generated overview -->

[Driver directory](../README.md#bluetooth-and-sensor-boards) · [Guide](../../../docs/sensors/DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Host register bytes → raw IMU decoder**

Decoder only. Host supplies I2C transport, configuration and sampling.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Setup

### Supply the bytes to decode

Sample decoder only; host firmware must supply actual register setup and transport.

[Requirements and supported operations](../../../docs/sensors/DEVICE-PROFILES.md)

Each frame carries a counter, 20 sets of acceleration and gyro counts and raw temperature. Use the configured sensor ranges for conversion.

Replace the zero-filled test packet with one complete firmware frame.

~~~js
import { decodeMpu6050 } from 'health-codec/local/devices';

const frame = new Uint8Array(243);
const packets = decodeMpu6050(frame);

console.log(packets);
~~~

## Cleanup

Decoding a frame opens no connection. Stop your input loop and close the port or device you used to supply bytes.

Entry points · `health-codec/local/devices`

<!-- end overview -->

Integration ID: `mpu6050`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| codec | decoder-only | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
