# Independent local device profiles

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Quick start: explicit device and streams](#quick-start-explicit-device-and-streams)
- [Coverage and selection](#coverage-and-selection)
- [Packet shape, ownership and timing](#packet-shape-ownership-and-timing)
- [Serial and worker integration](#serial-and-worker-integration)
- [Firmware contracts and complete data/log notes](#firmware-contracts-and-complete-datalog-notes)
- [DSP without changing the raw record](#dsp-without-changing-the-raw-record)
- [References and evidence](#references-and-evidence)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/bluetooth.svg" width="30" alt="Bluetooth"> <img src="../../assets/icons/serial.svg" width="30" alt="Serial"> <img src="../../assets/icons/typescript.svg" width="30" alt="JavaScript and TypeScript"> <img src="../../assets/icons/capacitor.svg" width="30" alt="Capacitor">

`health-codec/local/devices` contains independently rebuilt wire codecs and a plain
object registry, `deviceProfiles`. They replace the missing device-decoder branches
without loading its runtime or its bundled third-party SDKs. Bluetooth runs through
Web Bluetooth or the optional [native Capacitor transport](CAPACITOR-BLE.md).
Serial runs in a dedicated browser worker. Node/native hosts can feed identical
bytes into the pure streaming interface. No cloud keys are needed.

These are implemented protocol contracts with synthetic/worker validation, **not
claims that physical devices or every firmware revision have been tested**.
See [migration evidence](../../evidence/coverage/device-migration-coverage.json). Existing standard HR,
medical/fitness, Polar and Bangle protocols retain their dedicated APIs/guides.

## Quick start: explicit device and streams

For the common device API, import `profileBleDevice` from
`health-codec/api/local/profile-ble` or `profileSerialDevice` from
`health-codec/api/local/profile-serial`. Choose a registered profile and map its
streams to the metrics you want to expose. Both routes share the built-in profile
registry. The BLE route loads its connection client, while the serial route loads
its worker client and starts the decoder worker during setup.
The worker loads the decoder for the selected profile when it initializes.
Main-thread profile lookup through `deviceProfiles` remains synchronous.

```js
import { connectDeviceBle } from 'health-codec/local/devices';

// Invoke directly from a gesture for the browser chooser.
const session = await connectDeviceBle({
  profile: 'blueberry2',
  streams: ['long', 'short'],
  targetUserId: authorizedParticipant.id,
  connectionId: crypto.randomUUID(),
  onReading(reading) {
    // reading.source, stream, sequence, receivedTimeMs and packet are separate.
    console.log(
      reading.packet.samples,
      reading.packet.metadata,
      reading.packet.raw,
    );
  },
  onError: console.error,
});
await session.close();
```

For native phones, initialize `createNativeBluetooth()` explicitly and pass its
`bluetooth` result to the same function. Await `bluetooth.close()` after acquisition
close to complete native cleanup. Native radio, identity, MTU and permission details
are in [CAPACITOR-BLE.md](CAPACITOR-BLE.md).

Choose only characteristics your physical hardware/firmware exposes. Missing named
characteristics fail setup and close the owned connection; optional sensors are not
silently substituted. The registry's service/characteristic UUIDs are the machine-
readable contract. `session.read(serviceUuid, characteristicUuid)` returns an owned
raw-byte copy for explicit identity/firmware/status reads. Unknown proprietary
commands remain explicit `session.write(bytes)` operations; the library does not
invent configuration handshakes.

## Coverage and selection

All sample values are native counts unless an explicit unit/conversion is given.
Nominal rates describe the referenced firmware, not negotiated rates or wall-clock
synchronization. Separate sensors/banks are separate streams even on one board.

| Registry ID | Acquisition / stream keys | Fields and important contract |
| --- | --- | --- |
| `nrf5x` | BLE: `eeg`, `eeg2`, `ppg`, `imu`, `environment`; serial 115200 | Modular route ID/counter, two ADS banks, PPG, motion and environmental firmware packets |
| `nrf5x-singleended` | Same | Explicit earlier offset-binary mode on both ADS banks; no ambiguous mode detection |
| `ads131m08` | Pure packet codec | Eight signed 24-bit BE channels × nine frames; counter per frame; trailing status/LED bytes |
| `arduino-ads` | Serial 115200, line frames | Exactly eight finite numeric channels, pipe/comma/tab delimiters; other lines remain logs |
| `freeeeg16` | BLE `data`; serial 115200 | 16 signed 24-bit channels, counter and six signed 16-bit IMU fields |
| `freeeeg32` | Serial 921600 | 32 ADC channels plus the same counter/IMU fields |
| `freeeeg32-optical` | Serial 1000000 | Same packet layout; optical transport does not imply a particular voltage calibration |
| `freeeeg128` | Serial 921600 | 128 ADC channels plus counter/IMU fields |
| `cyton` | Serial 115200 | Eight ADS channels, counter, footer packet type, all six auxiliary bytes, supported board timestamps |
| `cyton-daisy` | Serial 115200 | Odd board channels 1–8 / even Daisy 9–16, individual bank packets and optional adjacent-bank pairing |
| `cognixion-one` | BLE `data`; serial 115200 | BLE one to seven 26-byte eight-channel records, counter/status per record; referenced serial branch uses Cyton format |
| `hegduino` / `hegduino-v1` | BLE `data`; serial 115200 | Device time when supplied, red, IR, HEG, optional ambient/temperature, full raw text and logs |
| `statechanger` | BLE `data`; serial 115200 | Timestamp and all nine red/IR/HEG fields across left, center and right; malformed short lines remain logs |
| `peanut` | Serial 38400 | Protocol-3 poor signal, HEG, filtered HEG, sample number, raw 4/6/27 fields and debug 0–5 |
| `blueberry` | BLE `data` | Red, two IR channels, unknown two-byte prefix and explicit derived ratio validity |
| `blueberry2` | BLE `long`, `short` | Same fields with distinct long/short streams; corrected long-channel ratio |
| `espruino` | BLE `data` | Generic Nordic UART arbitrary bytes; explicit UTF-8 command helper, no implicit program upload |
| `muse` | BLE `eeg0`…`eeg4`, `ppg0`…`ppg2`, `accelerometer`, `gyroscope`, `telemetry`, `control` | Classic Muse 1/2/S characteristic family; independent packed EEG/PPG/IMU decoding, raw telemetry words and bounded control JSON fragments |
| `ganglion` | BLE `data` | Four EEG channels, selected firmware compression family, sparse aux updates, impedance and multi-packet logs |
| `max3010x` | Pure codec / nRF `ppg` | 32 red/IR samples, packet counter, original storage counts and die-temperature fields |
| `mpu6050` | Pure codec / nRF `imu` | 20 six-axis signed samples, counter and raw signed temperature |
| `bme280` | Pure codec / nRF `environment` | Both 50-byte BMP and 74-byte BME custom firmware formats, all integer/fraction fields, humidity where present |

The previous `heart_rate` registry branch is covered by the complete existing
standard heart-rate API. Existing Bangle companion/standard BLE and simulated raw
serial sources remain separate. Camera/webgazer, flashing/reset/upload helpers and
every device's board-specific control console are not sensor protocol migrations.

## Packet shape, ownership and timing

`DevicePacket` contains `kind` (`samples`, `status`, `log`, `unknown`), protocol
stream name, optional `samples: { channel: Float64Array }`, units, counter,
optional original `deviceTime`, nominal rate, metadata and an owned `raw` copy.
`DeviceReading` adds immutable participant/connection/device/transport identity,
acquisition stream, host delivery sequence and `receivedTimeMs`.

Host receipt time is not beat/sample time. Missing temperatures, auxiliary axes,
clocks or counters are absent, not invented zeros. Real zero values remain present.
Device timestamps keep firmware-native units unless the protocol establishes ms.
Metadata retains counters/status/header words/unknown fields. Physical scaling is
explicit. The original bytes remain available for future firmware reanalysis.

`connectDeviceBle` owns the connection, permits one owner per device, bounds each
operation to 10 seconds and defaults to 16 queued notifications plus one active
consumer. Async `onReading` callbacks are awaited in order. Oversize values, decode
errors and consumer overflow close the session and report an error. Abort closes
the owned connection; late setup completion is disconnected. Callbacks cannot
cause another participant's session to be closed. No acquisition history is retained.

## Serial and worker integration

```js
import { connectDeviceSerial } from 'health-codec/local/devices/worker';

// From a gesture; worker selection requires exactly one granted matching USB ID pair.
const session = await connectDeviceSerial({
  profile: 'cyton',
  targetUserId: authorizedParticipant.id,
  connectionId: crypto.randomUUID(),
  onReading: consumePacket,
  onError: console.error,
});
await session.start(); // explicit 'b'; connection alone does not start the board
// On exit, optionally await session.stop() ('s'), then:
await session.close();
```

Serial open/read/write/decoding occurs in `dist/workers/device-browser.js`. Serve
the built worker tree intact or provide a `workerFactory` for your bundler/CSP.
The worker rejects ambiguous granted USB devices, rather than opening a different
identical board. Non-USB/Bluetooth virtual COM ports need an explicit host byte
transport because vendor/product IDs cannot identify them safely. This branch is
Web Serial, not a mobile USB/serial Capacitor plugin.

The serial worker reads at most one chunk before awaiting consumer acknowledgement;
it requests a 64-KiB serial buffer and rejects individual chunks over 64 KiB. Host
worker requests default to four in flight and a 10-second deadline. Shutdown is
awaited; a stalled worker is terminated. OS/device buffers remain outside these
JavaScript budgets, so slow consumers can still lose physical data. No polling loop
or unbounded pending-message list is used.

To move BLE decoding off the UI thread:

```js
import { createDeviceDecodeWorker } from 'health-codec/local/devices/worker';
import { connectDeviceBle } from 'health-codec/local/devices';

const decoder = await createDeviceDecodeWorker({
  profile: 'muse',
  streams: ['eeg0', 'eeg1', 'eeg2', 'eeg3', 'control'],
});
const session = await connectDeviceBle({
  profile: 'muse',
  streams: ['eeg0', 'eeg1', 'eeg2', 'eeg3', 'control'],
  targetUserId: authorizedParticipant.id,
  connectionId: crypto.randomUUID(),
  decode: (stream, bytes) => decoder.decode(stream, bytes),
  onReading: consumePacket,
});
// A declared Muse preset is explicit: pause, select, initialize, resume.
await session.write(encodeMuseCommand('h'));
await session.write(encodeMuseCommand('p21'));
await session.write(encodeMuseCommand('s'));
await session.start(); // 'd' resumes; it does not choose a preset
// Exit: await session.close(); await decoder.close();
```

Import `encodeMuseCommand` from `health-codec/local/devices`. Use a device-supported
preset (the referenced family uses `p20` for AUX, `p50` for PPG). Selecting a PPG
preset does not make PPG available on Muse hardware without those sensors. This
does not cover every newer Muse S/Athena firmware or undocumented characteristic.
One worker can retain state for up to 16 explicitly configured streams. Packets
and sample buffers are transferred back; caller input is copied before transfer
and is never unexpectedly detached. Native Capacitor events still enter the main
JavaScript context before that transfer; no claim of native zero-copy BLE is made.

For Node/custom serial/native hosts:

```js
import { createDeviceStream } from 'health-codec/local/devices';

const stream = createDeviceStream({
  profile: 'freeeeg32',
  stream: 'serial',
});
for await (const bytes of hostOwnedSerialReadable) {
  stream.push(bytes, (packet) => consumePacket(packet));
}
stream.finish((packet) => consumePacket(packet));
```

The host supplies serial access/authorization; the pure module adds no Node serial
dependency. Run it inside the host's existing worker/thread if appropriate.
Custom JavaScript profile objects/framing functions can be imported into that
worker; functions are never serialized as code across messages.

## Firmware contracts and complete data/log notes

### nRF5x and component sensors

The referenced nRF UART uses `F0 F0`, type, route counter, then a known-size payload:
types 2/3 ADS bank 1/2 (225 bytes), 4 MPU (243), 5 MAX (195), 6 environment (50/74).
Select `environment: 'bme280'` for 74-byte packets in serial worker options; default
is BMP50. Unknown route IDs are preserved by the pure `decodeNrf5x` function;
unknown serial lengths cannot be inferred and are retained as wire logs while
resynchronizing. Custom firmware with ADS status tails or different lengths must
declare a `FrameSpec` in a custom host/worker, rather than interpreting tail bytes
as the next sample. BLE notifications carry the component payload directly.

ADS stores nine 25-byte records: eight signed BE int24 values and one counter.
Pure ADS decoding preserves up to 31 trailing bytes as status. Single-ended mode
is the old explicitly selected signed value + 2^23 representation, not a guess
about board calibration. Both nRF banks use the selected representation; bank 2
keys are EEG9–16, with no channel/key overlap. Nominal ADS rate is 250 Hz.

MAX payload is counter + 32 × two uint24 storage values + signed die-temperature
integer/fraction. Default layout is `red-ir`, retaining all 24 storage bits.
Select the alternating-pairs option in `max3010xLayout` for that firmware
and `adcBits: 18` or `19` only when its resolution is known. This fixes the earlier
19-versus-18-bit mask ambiguity. Invalid temperature fractions remain raw and
produce `dieTemperatureC: null`. Nominal rate is 96 Hz; channel timing/configuration
still needs firmware validation.

MPU payload is counter + 20 × ax/ay/az/gx/gy/gz int16BE + temperature int16BE.
Axis full-scale ranges and temperature conversion remain explicit host calibration;
the old temperature formula is not assumed. Nominal rate is 100 Hz.

BMP/BME packets are custom **firmware output**, not raw Bosch register reads:
two header bytes and three groups of little-endian int32 integer/fraction pairs.
Humidity is retained in BME74. Fraction digit widths cannot be deduced reliably from
the integer value (especially zero/powers of ten). Supply `environmentDecimals`
with temperature/pressure/humidity digit widths and `pressureIntegerFactor` to
derive degC/hPa/% values. Original pairs remain available. No sea-level altitude,
calibration constants or pressure units are guessed before that declaration.

### FreeEEG and Cyton/Daisy

FreeEEG payload lengths are 61, 109 and 397 bytes: counter, N signed int24BE EEG
channels, six int16BE motion fields. The earlier streaming contract is delimiter
`C0 A0` followed by exactly one payload. Binary lengths govern parsing: an embedded
`C0 A0` in channel data never splits a frame. Every complete frame is delivered,
including multiple frames per notification, with per-session bounded state.
This unescaped format has no checksum, so a false synchronization marker before
the first complete record cannot be cryptographically validated. Different
header/footer firmware needs a declared custom `FrameSpec`. Nominal rates are
250/512/250 Hz respectively; host configuration determines actual rates/gain.

Cyton accepts the full 33-byte A0/counter/8×int24/6aux/Cx wire frame. All footer
variants retain packet type and original aux bytes. Type 0 exposes raw acceleration
including zeros; types 3–6 additionally expose their BE uint32 board time in ms,
retaining the two-byte prefix for firmware-specific aux interpretation. Unknown
footer subtypes retain bytes rather than pretending they contain accelerometer data.
Voltage gain/reference and accelerometer scaling are explicit host choices.

Daisy follows the documented odd board/even expansion bank order. It emits original
banks with distinct keys, rather than flattening different acquisition windows.
`createDaisyPairer()` optionally pairs contiguous odd/even banks into 16 channels,
retaining both counters/device times and auxiliary metadata. Missing banks are not
filled or interpolated. Received Daisy values are firmware-averaged; nominal
per-bank/pair rate is 125 Hz. Counter zero may be an invalid startup sample, or a
normal wrap: it is flagged without silently deleting it.

Bytes outside valid binary frames are delivered as bounded `*-wire-log` packets
with original bytes, best-effort decoded text and discard counters. This preserves
startup/configuration responses while allowing resynchronization. Trailing incomplete
frames fail on `finish()` instead of becoming fabricated samples.

### HEG, Blueberry, Cognixion and Espruino

HEGduino supports full 4–6 fields (`time|red|IR|HEG|ambient?|temperature?`) and the
earlier Android three-field form (`red|IR|HEG`). Statechanger requires all ten fields,
preserving left/center/right independently. No derived cross-location mean is
mislabelled as raw data. Serial always assembles LF/CRLF lines; BLE defaults to
one complete record per notification, matching the earlier contract. For firmware
that fragments newline-delimited text, select `settings: { textFraming: 'line' }`
on **both** connection and decode worker. Non-data lines remain logs. Empty/bad
numeric fields do not turn into zeros. V1's temperature field is firmware-dependent
and is not a verified temperature measurement. Nominal V1/V2/Statechanger rates
from the reference are 19/40/20 Hz; the host must establish actual timing.

HEG `start()` explicitly writes `t` on BLE or `t\n` on serial; Statechanger only
declares the known BLE start. No unsupported stop command is invented. HEG optional
OTA service metadata can be explicitly read using the firmware's declared UUIDs;
OTA upload/reset/flash is outside acquisition. Generic status reads are raw.
Named identity/hardware read descriptors are exposed in `deviceProfiles.hegduino.reads`;
`deviceProfiles['cognixion-one'].reads.controlResponse` supplies the control-response
descriptor. Pass its service/characteristic to `session.read()`. These reads never
run merely by subscribing to sensor data.

Blueberry reads three signed int32BE values after two preserved unknown bytes.
Ratio uses red / mean(IR, IR2); zero denominator returns null/invalid. Blueberry2
long and short characteristics are separate streams. No LED/power writes occur.
The referenced nominal rate is 40 Hz.

Cognixion BLE records are counter + eight uint24 values + status byte. One to seven
records are accepted, including valid zero final channel bytes. Default is unsigned
storage counts; `cognixionSigned: true` explicitly selects signed two's-complement.
The correct physical representation/calibration requires firmware confirmation.
The referenced serial settings use Cyton frames; this is a declared compatibility
branch, not a claim of a vendor-verified USB protocol. Control service/write/response
UUIDs are proprietary; use explicit status reads/writes and retain raw responses,
rather than inventing initialization. Nominal EEG rate is 250 Hz.

Espruino preserves arbitrary notification bytes, including non-UTF8 output. For a
known program's UTF8/LF logs, use an explicit host text stream. `encodeEspruinoCommand`
encodes one bounded UTF8 command with the echo-suppression prefix and newline;
UART writes are fragmented explicitly. Commands run only when the host calls write.
Storage erasure, flash installation, reset and device programming are not implicit
sensor operations.

### Peanut protocol 3

The earlier source establishes `AA AA` synchronization plus fixed-width code/value
records, not a documented ThinkGear length/checksum envelope. This implementation
does not invent a checksum or skip bytes looking for plausible field IDs. It
recognizes sync only at field boundaries; marker bytes inside known payloads are
ordinary data. Unknown codes remain raw `unknown` packets and force stream resync.
Firmware envelope/checksum behavior still needs a real capture/vendor specification.

Recognized codes: 02 one-byte poor signal; 90/91 int32LE HEG/filtered HEG; 93 four
int32; 94 six int32; A0 int32 sample number; B0–B3 int32 debug values; B4/B5 separate
six-int32 debug4/debug5; B6 one byte plus 26 int32 values. Raw native values and
ordered fields are retained, including repeated codes. HEG's referenced fixed-point
conversion is /256; apply it explicitly to `hegRaw`. Filtered/debug/raw arrays do
not inherit that calibration. `start()` writes `protocol 3\n`; nominal timing from
the old source is about 10.101 Hz, not an established device clock.

### Muse and Ganglion

Muse electrode packets retain uint16 counter and twelve signed-offset 12-bit EEG
counts; PPG has six uint24 samples per channel. IMU retains three signed XYZ frames
per packet. Reference calibration metadata is supplied separately (EEG 0.48828125
uV/count, acceleration 0.0000610352 g/count, gyro 0.0074768 deg/s/count). Reference
rates are 256/64/52 Hz; no per-electrode clock interpolation or fake synchronized
channel merge is performed. Telemetry preserves battery/fuel/unknown/temperature
words and known battery/voltage conversions. Control records retain raw fragments
and bounded assembled JSON objects (4096 characters, nesting ≤32), including unknown
fields and malformed complete JSON. Command writes are printable ASCII, length-prefixed
and limited to a 20-byte atomic packet.

Ganglion **requires** `ganglionMode`. Choose the delta option for the archived SDK or `'msb-absolute'` for current firmware. The archived
SDK and current firmware encode incompatible data. The earlier mode needs ID0
four-channel signed 24 reference, then IDs1–100/101–200 hold two four-channel
18/19-bit deltas with the sign at bit0. Deltas subtract from the preceding sample.
Any missing packet/changed compression clears the reference and emits explicit
resync-required status until a new ID0. No chain is continued through a gap.

Absolute-MSB mode follows the referenced firmware: IDs0–99/100–199 carry two
18/19-bit truncated samples with bit0 overwritten by sign. Reconstruction clears
that sign-storage bit and restores the ADC-count scale; metadata declares the
quantization (128/64 counts). It is not full 24-bit precision. Choose the family
from actual firmware identification, not packet-length guessing.

Both modes preserve the original packet, sparse aux updates (only the axis updated
in that packet, never stale synthetic triples), IDs201–205 impedance ASCII/channel,
and 206/207 log fragments/completion. Set `ganglionAux: 'accelerometer'` only if that
mode is known; default labels aux as user data. Start/stop are explicit b/s; n/N
acceleration and z/Z impedance commands require explicit writes. Rate is nominal
200 Hz, not the old wrapper's incorrect 250 Hz.

## DSP without changing the raw record

Use `deviceReadingToSignalBlock(reading, timing)` after establishing actual rate,
clock domain/start time, per-signal sequence and channel calibration. The converter
copies selected equally sized channels, validates units/dimensions, and leaves the
original packet untouched. `receivedTimeMs` and `nominalSampleRateHz` are not used
to manufacture a sample clock. Separate rates/clock domains require separate blocks.

```js
const block = deviceReadingToSignalBlock(reading, {
  sequence: hostVerifiedSequence,
  sampleRateHz: configuredActualRate,
  startTimeMs: synchronizedStart,
  clockId: verifiedClockDomain,
  channels: [{ key: 'eeg1', unit: 'uV', scale: knownMicrovoltsPerCount }],
});
// Send block to the existing SignalProcessor/browser or Node processing worker.
```

Import the converter from `health-codec/local/devices`. Existing EEG/EMG/PPG/motion
filter presets remain optional. For charts use the established uplot-webgpu examples;
no charting package is loaded by the codecs.

## References and evidence

Protocol facts were audited against the local device-decoder sources and primary
software/firmware sources; implementations are independent:

- [OpenBCI Cyton wire format and Daisy bank order](https://docs.openbci.com/Cyton/CytonDataFormat/).
- [Ganglion packet categories](https://docs.openbci.com/Ganglion/GanglionDataFormat/),
  [current firmware packing](https://github.com/OpenBCI/OpenBCI_Ganglion_Library/blob/master/OpenBCI_Ganglion_Library.cpp),
  [archived delta driver](https://github.com/openbci-archive/OpenBCI_Python/blob/master/openbci/ganglion.py).
- [Muse primary driver constants/commands](https://github.com/urish/muse-js/blob/master/src/muse.ts)
  and [packet parsing facts](https://github.com/urish/muse-js/blob/master/src/lib/muse-parse.ts).
- [Original device-decoder protocol registry](https://github.com/joshbrew/device-decoder).

Tests cover signed boundaries/zero data/offset views, all listed sensor fields,
fragmentation at every Cyton byte, embedded markers, multi-frame output, isolated
state, Daisy bank loss/wrap, both Ganglion firmware families, Muse fields/control,
Peanut code widths, worker transfer/backpressure/deadlines and native adapter
lifecycle. Tests and a replay are synthetic; captures, physical sensors, firmware
versions, real serial throughput, phone battery/background behavior and iOS builds
remain separate validation work. No old runtime or vendor binary is redistributed.
