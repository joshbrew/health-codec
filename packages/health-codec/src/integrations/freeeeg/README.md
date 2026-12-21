# Freeeeg

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/sensors/DEVICE-PROFILES.md) · [API reference and types](#api-reference-and-types)

**Decode one FreeEEG packet from an existing capture.** Pick the channel count first. For a live connection, use the separate 16, 32 or 128 channel driver.

**External resources** · [FreeEEG32 hardware](https://neuroidss.com/FreeEEG32) · [Packet examples](https://github.com/joshbrew/device-decoder)

<details>
<summary>Supported formats and testing limits</summary>

Shared FreeEEG frame decoder

Shared-family codec. Select the explicit 16/32/128-channel device profile for acquisition.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Try the example with the included test bytes first. Run it in a JavaScript module. The console shows how the decoder groups the fields. Use real device bytes for actual readings.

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

<!-- generated API reference -->

## API reference and types

`health-codec/local/devices` · [Type declarations](../../../dist/local/devices/index.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `decodeFreeEeg` | One complete 109-byte example frame and the channel count | This frame has 32 channels. For acquisition choose [16](../freeeeg16/README.md), [32](../freeeeg32/README.md) or [128](../freeeeg128/README.md) channels. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  decodeFreeEeg,
} from 'health-codec/local/devices';

type PacketsArgs = Parameters<typeof decodeFreeEeg>;
type Packets = Awaited<ReturnType<typeof decodeFreeEeg>>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
