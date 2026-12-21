# Bme280

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/DEVICE-PROFILES.md) · [API reference and types](#api-reference-and-types)

**Decode temperature, pressure and humidity readings.** Pass packets from your firmware. The board reads the sensor over I²C or SPI.

**External resources** · [Bosch BME280](https://www.bosch-sensortec.com/products/environmental-sensors/humidity-sensors-bme280/)

<details>
<summary>Supported formats and testing limits</summary>

Firmware packets → decoder

Decoder only. I2C/SPI and sampling are host supplied.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Try the example with the included test bytes first. Run it in a JavaScript module. The console shows how the decoder groups the fields. Use real device bytes for actual readings.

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

<!-- generated API reference -->

## API reference and types

`health-codec/local/devices` · [Type declarations](../../../dist/local/devices/index.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `decodeEnvironment` | One complete 74-byte example frame | Use 74 bytes for BME280 with humidity or 50 for BMP280. Supply the firmware decimal widths and pressure factor in the optional second argument for converted values. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  decodeEnvironment,
} from 'health-codec/local/devices';

type PacketsArgs = Parameters<typeof decodeEnvironment>;
type Packets = Awaited<ReturnType<typeof decodeEnvironment>>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
