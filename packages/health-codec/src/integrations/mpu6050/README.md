# Mpu6050

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/DEVICE-PROFILES.md) · [API reference and types](#api-reference-and-types)

**Split motion packets into acceleration, rotation and temperature.** Supply the firmware packets and the ranges used by the sensor.

**External resources** · [Adafruit MPU-6050 board](https://www.adafruit.com/product/3886)

<details>
<summary>Supported formats and testing limits</summary>

Host register bytes → raw IMU decoder

Decoder only. Host supplies I2C transport, configuration and sampling.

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

<!-- generated API reference -->

## API reference and types

`health-codec/local/devices` · [Type declarations](../../../dist/local/devices/index.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `decodeMpu6050` | One complete 243-byte example frame | Each frame carries a counter, 20 sets of acceleration and gyro counts and raw temperature. Use the configured sensor ranges for conversion. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  decodeMpu6050,
} from 'health-codec/local/devices';

type PacketsArgs = Parameters<typeof decodeMpu6050>;
type Packets = Awaited<ReturnType<typeof decodeMpu6050>>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
