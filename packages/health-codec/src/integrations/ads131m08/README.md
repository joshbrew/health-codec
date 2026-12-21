# Ads131m08

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/DEVICE-PROFILES.md) · [API reference and types](#api-reference-and-types)

**Unpack eight channels of voltage measurements.** Supply complete frames from your board. Your firmware controls the sensor and timing.

**External resources** · [TI ADS131M08](https://www.ti.com/product/ADS131M08)

<details>
<summary>Supported formats and testing limits</summary>

Host frames → conversion decoder

Decoder only. Hardware framing and acquisition must be supplied.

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

<!-- generated API reference -->

## API reference and types

`health-codec/local/devices` · [Type declarations](../../../dist/local/devices/index.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `decodeAds131m08` | One complete 225-byte example frame | Each frame carries nine samples of eight signed 24-bit channels. The decoder accepts up to 31 trailing status bytes. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  decodeAds131m08,
} from 'health-codec/local/devices';

type PacketsArgs = Parameters<typeof decodeAds131m08>;
type Packets = Awaited<ReturnType<typeof decodeAds131m08>>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
