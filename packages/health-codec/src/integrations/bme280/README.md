# Bme280

<!-- generated overview -->

[Driver directory](../README.md#bluetooth-and-sensor-boards) · [Guide](../../../docs/sensors/DEVICE-PROFILES.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Firmware packets → decoder**

Decoder only. I2C/SPI and sampling are host supplied.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Setup

### Supply the bytes to decode

Read the sensor in firmware and supply complete packets in the expected format. The decoder reads integer and fraction pairs from the firmware.

[Requirements and supported operations](../../../docs/sensors/DEVICE-PROFILES.md)

Use 74 bytes for BME280 with humidity or 50 for BMP280. Supply the firmware decimal widths and pressure factor in the optional second argument for converted values.

Replace the zero-filled test packet with one complete firmware frame.

~~~js
import { decodeEnvironment } from 'health-codec/local/devices';

const frame = new Uint8Array(74);
const packets = decodeEnvironment(frame);

console.log(packets);
~~~

## Cleanup

Decoding a frame opens no connection. Stop your input loop and close the port or device you used to supply bytes.

Entry points · `health-codec/local/devices`

<!-- end overview -->

Integration ID: `bme280`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| codec | decoder-only | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.
