# Mentalab raw packets and recordings

`health-codec/local/mentalab/wire` adds an independent JavaScript decoder for the
29 packet IDs in Mentalab's public ExplorePy source at
[e0263d7](https://github.com/Mentalab-hub/explorepy/tree/e0263d7af468c85e9661d337a82b03a2a1646835).
It supports passive owned byte feeds and finite binary recordings with the same
native packet representation and common getters. No ExplorePy, Python, NumPy,
BrainFlow, liblsl, Bluetooth library or other runtime is installed or loaded by
these entrypoints. Code is dependency-free and works in browser module workers.

**Priority 6 / Mentalab selected baseline complete, 3/3:** packet decoding, recordings, passive
host feeds and [owned BLE/USB acquisition/control receipts](MENTALAB-NATIVE.md) are
implemented. The [final source/model/runtime/resource/control audit](../../evidence/audits/mentalab-native-audit.json) is complete. These three steps are
tracked in the repository's [priority queue](../../../../docs/health-codec-priority-queue.md).
The passive/file functions below perform no radio/serial setup or device writes.
The native guide defines the selected stream/control lifecycle and its separate
firmware, status, impedance and physical acceptance limits.
The existing [BrainFlow and LSL routes](MENTALAB.md) remain separate acquisition
routes with their native timing and output types.

## A few lines to read a recording

```js
import { createHealthApi } from 'health-codec/api';
import { mentalabRecordingDevice } from 'health-codec/local/mentalab/wire';

const board = createHealthApi({
  board: mentalabRecordingDevice(
    { exgPacketId: 151, eeg: [0, 1], events: true },
    {
      profile: 'explorepy-e0263d7',
      timestampBytes: 8,
      source: {
        targetUserId: 'owner',
        connectionId: 'this-recording',
        deviceId: 'selected-headset',
        transport: 'file',
      },
      bytes: recordingBytes, // Uint8Array obtained by your browser/Node app
    },
  ),
}).device('board');

await board.start({});

try {
  const result = await board.getEeg();
  if (result.status === 'ok') {
    consume(result.data.eeg.channels); // channel-major Float64Array uV
    inspect(result.raw.packet); // raw frame, counts, status, exact source clock
  }
} finally {
  await board.disconnect();
}
```

Select the actual `exgPacketId`, channel assignments and timestamp width from your
source's known recording/protocol contract. The example is an explicit grammar
selection, not automatic recognition or a promise that every Explore model emits
ID151 with an eight-byte timestamp. The audited parser chooses one stream-wide
header width from the first packet: INFO_HYP99 / INFO_TIME_CMD100 select eight-byte
ticks; its other first IDs select four-byte ticks. This API requires the width
explicitly instead of scanning/guessing it. Mixed-width streams need separate
decoders. No clock dialect is named or maintained as a compatibility alias.

`eeg`, `emg`, `ecg`, and `eog` assign zero-based decoded channel indices. The
physiological interpretation is the caller's choice; there is no automatic heart
rate or clinical inference. Literal selections expose only their selected getter
types. `motion:true` adds accelerometer, gyroscope and magnetometer;
`environment:true` adds environment activity and native-temperature getters;
`events:true` adds canonical button/trigger events. `getProfile()` consumes no
packet and returns the source contract plus the latest INFO observed by this
cursor, initially null. Metadata is copied so an earlier raw response cannot alter
later profile snapshots. No INFO request or prefetch occurs implicitly.

Each getter consumes the next matching packet from **one cursor**. Other valid
packets are counted as skipped by the common reader, not fused or retained as a
second log. Use `board.api.connection().read()` when you need every native packet
or all correlated quantities from one observation. Do not mix that cursor with an
active common reader. `board.stream('eeg')` yields successive matching packets and
ends at checked recording exhaustion, even when the final native packet belongs
to another sensor family. Sequential getters can consume different observations.

## Passive host feeds

```js
import { mentalabWireDevice } from 'health-codec/local/mentalab/wire';

const definition = mentalabWireDevice(
  { exgPacketId: 151, eeg: [0, 1] },
  {
    profile: 'explorepy-e0263d7',
    timestampBytes: 8,
    source,
    openPort: (signal) => openMyOwnedBytePort(signal),
  },
);
```

The explicit host factory returns the existing `ReadOnlyBytePort` contract:
`ready:Promise<void>`, `closed:boolean`, `read():Promise<{bytes:Uint8Array,
receivedTimeMs:number}>`, and `close():Promise<{forced:boolean}>`. It must own a
newly selected byte source. No device chooser, radio/serial open, write, scan,
reconnect, publisher or SDK is supplied by this passive route. [Native BLE/USB transports](MENTALAB-NATIVE.md) now use the same decoder. The shared byte owner prevents another
integration from borrowing the same live port, including across public package
entries. Failed attempts do not close a port owned by another session.

Native `connectMentalabWire(options)` opens the passive source and returns the
same session tools. `openMentalabRecording(options)` returns a finite in-memory
session. Both offer `.read()`, `.metadata()`, `.stats()`, `.closed`, `.source` and
`.close()`; common handles expose them at `.api.connection()`. No `.specific`,
deprecated alias, separate application server or alternate transport format is
introduced. Existing authenticated worker HTTP can serve both sources through
`startHealthDemoWorker` and `connectHealthServer` in [SERVER.md](../api/SERVER.md).

The common definition pins source identity, input, dialect and channel selection
at registration. It copies source/selection metadata and rejects nonempty setup
input before opening. Recording bytes are copied on start; do not mutate the
registered input before starting. Each restart gets a new finite cursor. Imports
and registration cause no external I/O or backend/model downloads.

## Expected packet and data shapes

`decodeMentalabPacket(frame, config)` returns a discriminated
`MentalabWirePacket`. Narrow `.kind` to see the complete expected `.data` type.
Every packet includes:

- `id`, `counter`, `declaredPayloadBytes`, and selected `timestampBytes`.
- `clock:{ticks:bigint, tickRateHz:100000, clockId:'mentalab-device-ticks',
mapping:'unresolved-device-clock'}`. The one device timestamp is retained for
  the packet; no per-sample times, UTC offset, reset/wrap unrolling, loss count or
  cross-source synchronization is manufactured. Repeated/backwards ticks survive.
- Owned `raw:Uint8Array` for the complete frame, plus `body` and `trailer` views
  sharing that buffer. Caller pools and parser scratch buffers never escape.
- `integrity:'constant-trailer-only'`. The SDK calls the trailer Fletcher, but it
  checks the constant AFBEADDE, or FFFFFFFF for timestamp packets. It is not a
  checksum, CRC, authentication or corruption-detection guarantee.

The length field is little-endian and includes timestamp, body and trailer. Total
frame size is `4 + declaredPayloadBytes`; header size is `4 + timestampBytes`.
The counter is a raw byte, not a reconstructed sample/loss sequence.

| Packet IDs    | Kind and expected data                                                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 144, 208      | ExG:4 channels ×33 samples, little-endian24-bit, status lane, 2.4V reference                                                                                |
| 146, 150, 210 | ExG:8 ×16, little-endian24-bit, status lane, 2.4V                                                                                                           |
| 62            | ExG:8 ×16, little-endian24-bit, status lane, 4.5V                                                                                                           |
| 148           | ExG:32 ×4, little-endian24-bit, status lane, 2.4V                                                                                                           |
| 151, 153, 152 | ExG:8/16/32 ×1, big-endian24-bit, no status lane, 2.4V                                                                                                      |
| 13, 14        | Orientation:9 original signed 16-bit counts; scaled mg/mdps/mgauss axes; ID14 also float32 quaternion w/x/y/z                                               |
| 19            | Environment:unsigned native temperature byte, light/battery counts, public lux/voltage formulas and empirical battery estimate                              |
| 27            | Timestamp:original unsigned 64-bit host word; no time unit/UTC assertion is added                                                                           |
| 96–100        | INFO:firmware word/source version text, exponent/rate, ADC mask; variant board/reserved/memory/speed/impedance/hypersync/time-command fields and extensions |
| 192, 193      | Acknowledgment/status:opcode, original status byte, reserved and extension bytes; no command success interpretation yet                                     |
| 195–197       | Calibration:every original slope/offset word pair, source factors and explicitly separate four-channel expansion                                            |
| 194           | Button:original unsigned 16-bit code                                                                                                                        |
| 177, 178      | Output/input trigger:original code, four prefix bytes and a 16-bit address word; that word is not a full MAC address                                        |
| 199           | Version:exact bytes, nullable UTF8 text and explicit valid/invalid status                                                                                   |
| Other IDs     | Opaque owned body bytes, header and trailer; no guessed schema                                                                                              |

All signed ADC words are retained in `wireCounts:Int32Array` in original sample
and lane order. `counts:Int32Array[]` and `microvolts:Float64Array[]` are
channel-major. BLE reverses each native block of eight channels as the public SDK
does; original ordering remains in `wireCounts` and raw bytes. Conversion uses
`counts * referenceVolts / (8388607 * 6) * 1e6`; it retains full resolution instead
of the publisher's two-decimal rounding. No filter, reference subtraction, mask
selection, impedance estimate or resampling is applied. Classic status retains
original signed words, ADS/reserved bytes and exponent. Its derived rate evaluates
the mathematical `trunc(16000/2**exponent)` formula without the upstream NumPy
integer-power overflow sentinel for high exponents. Raw exponents are
authoritative; that derived rate is not a validated physical sampling frequency.

ORN_V1 uses 0.061mg, 8.75mdps and 1.52mgauss per count; ORN_V2 uses 0.122mg, 70mdps and
1.52mgauss. The source conversion flips magnetometer X; wire counts retain their
sign. Quaternion values, including nonfinite values, remain native float32 with
no normalization/frame inference. Full bytes retain original float bit patterns.

Environment light is `1000/4095 * lightCounts`; battery voltage is
`(16.8/6.8)*(1.8/2457)*batteryCounts`. The SDK's empirical3.45–4.1V percentage
calculation is labelled `estimatedBatteryPercent`, not a fuel gauge. The source
packet conversion alone doesn't specify the temperature byte's unit; the common
temperature getter explicitly reports `unit:'device-native'`.

INFO board IDs and version strings preserve NULs and all original bytes. Invalid
UTF8 gives null text plus invalid status instead of discarded/replaced bytes.
Calibration preserves all provided pairs, including pairs the SDK's default
four-channel expansion ignores. Missing expansion entries repeat pair0; this is
not 32-channel impedance calibration. No electrode impedance is fabricated from
those coefficients and one waveform packet.

`MentalabWireBatch` retains source identity, packet, `receivedPacketIndex`,
`receivedTimeMs`, diagnostics and `done`. Live receipt time identifies the chunk
that completed the frame; recording receipt is null. The packet index counts
received records, not hardware samples. Explicit end-of-recording reads return
`packet:null, done:true`; no synthetic sensor packet/timestamp is created.
`getEvents()` uses the existing `HealthEventBatch`: device-clock ticks and native
numeric codes with button/trigger-in/trigger-out systems, full original packets in
raw, and checked finite `done`. No event deduplication or trigger timestamp is
inferred from the retained four prefix bytes.

## Bounds, resources and verification

The incremental decoder owns one fixed maximum 554-byte scratch allocation and
decodes once per complete frame. It appends blocks linearly; it doesn't repeatedly
concatenate or retain unconsumed caller input. `feed(bytes, emit)` returns the exact
consumed byte count and stops when the synchronous callback returns false. Async
callbacks, reentrant feeds, invalid lengths/layouts/trailers and partial
`finish()` are rejected. Corruption is terminal; no silent resynchronization or
dropped-record recovery is attempted.

Recordings default to an 8MiB copied span, configurable up to 64MiB, with at most
65536 indexed packets. Header/trailer preflight rejects partial tails before
publication; semantic packet validation remains demand-driven. One frame is
decoded on each read, not the entire expanded signal matrix. `done:true` requires
the final semantic decode to succeed. Output kept by the application and the
registered caller's input allocation are outside the copied-span bound. Standard
input subviews are copied only for their exact span; shared memory and shadowed
buffer accessors reject.

Host feeds reuse the existing byte owner:default 65536/max1048576-byte chunks,
default 15000ms operation and 2000ms cleanup deadlines, maximum300000/30000ms.
There is one exclusive demand reader and no background drain or prefetch. Abort,
transport, decoding and deadline faults close the owned port. Late opens are
released; abandoned cleanup remains leased. Close receipts retain forced status,
port closure and partial bytes, with `nativeAcquisitionStopped:false`:closing a
passive source is not evidence that the headset stopped streaming.

Seventeen new packet/resource/common tests and nineteen existing Mentalab LSL
regressions pass. A development-only probe executes the pinned public packet
classes on 124 synthetic payloads covering all 29 IDs and both explicit header
widths. It uses NumPy without importing the ExplorePy package or executing radio,
parser threads, files, telemetry or Numba JIT. Header dialect combinations in that
probe are grammar tests, not model/firmware compatibility certification. Strict
public consumers check exact selected getters and native hints. Real module-worker
and authenticated worker HTTP tests retain typed ADC/voltage arrays, exact 64-bit
ticks, canonical events, source ownership and EOF. An actual offline installation
of only the core tarball passes the browser proof with no optional backends.

Evidence is in [mentalab-coverage.json](../../evidence/coverage/mentalab-coverage.json) and the
[browser/package report](../../evidence/reports/mentalab-wire-browser-validation.json). Regenerate the
reference fixture with `python scripts/reference-mentalab-wire.py
<audited-public-source-folder> tests/fixtures/mentalab-wire-reference.json`.
Run `node --test tests/mentalab-wire.test.mjs tests/mentalab.test.mjs` after the
normal core build. The optional browser proof needs preinstalled Playwright-Core
and Edge (or an explicitly selected browser channel):set
`HEALTH_CODEC_MENTALAB_WIRE_TOOLS`, then run
`node scripts/check-mentalab-wire-browser.mjs mentalab-wire-browser-validation.json`.
It never installs a tool/backend or accesses physical hardware. Selected [BLE/USB acquisition and explicit controls](MENTALAB-NATIVE.md) are now
implemented; final native/resource audit and the documented firmware/impedance/clock
contract gates remain separate.
