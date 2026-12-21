# Max 3010x

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/DEVICE-PROFILES.md) · [API reference and types](#api-reference-and-types)

**Separate red and infrared optical samples.** Read the sensor buffer in firmware first. Supply the packed bytes and the matching bit depth.

**External resources** · [MAX30102 datasheet](https://www.analog.com/en/products/max30102.html)

<details>
<summary>Supported formats and testing limits</summary>

Host FIFO bytes → optical sample decoder

Decoder only. Host supplies I2C/SPI, FIFO configuration and acquisition.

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

FIFO decoder only; host firmware must supply actual register setup and transport.

[Requirements and supported operations](../../../docs/sensors/DEVICE-PROFILES.md)

Each frame holds 32 red and infrared pairs. Match adcBits to the firmware (18, 19 or 24). The default is 24.

Replace the zero-filled test packet with one complete firmware frame.

~~~js
import { decodeMax3010x } from 'health-codec/local/devices';

const frame = new Uint8Array(195);
const packets = decodeMax3010x(frame);

console.log(packets);
~~~

## Cleanup

Decoding a frame opens no connection. Stop your input loop and close the port or device you used to supply bytes.

Entry points · `health-codec/local/devices`

<!-- end overview -->

Integration ID: `max3010x`. [Full guide](../../../docs/sensors/DEVICE-PROFILES.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| codec | decoder-only | [decoder.ts](decoder.ts) | `health-codec/local/devices` |

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated API reference -->

## API reference and types

`health-codec/local/devices` · [Type declarations](../../../dist/local/devices/index.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `decodeMax3010x` | One complete 195-byte example frame | Each frame holds 32 red and infrared pairs. Match adcBits to the firmware (18, 19 or 24). The default is 24. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  decodeMax3010x,
} from 'health-codec/local/devices';

type PacketsArgs = Parameters<typeof decodeMax3010x>;
type Packets = Awaited<ReturnType<typeof decodeMax3010x>>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
