# Checkme Monitor / CheckADV stream profile

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact setup](#compact-setup)
- [Startup and identity scope](#startup-and-identity-scope)
- [Fixed frame and complete native data](#fixed-frame-and-complete-native-data)
- [Explicit calibration discrepancy](#explicit-calibration-discrepancy)
- [Pure framing, bounds and cleanup](#pure-framing-bounds-and-cleanup)
- [Worker/server use](#workerserver-use)
- [Evidence and remaining work](#evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` provides an explicit SDK1.3.9 fixed 43-byte Monitor/CheckADV/Vetcorder stream profile. It carries five signed ECG samples, five unsigned pulse-wave samples, heart rate, pulse rate, saturation, perfusion index and native analysis/status fields. It is separate from [Checkme LE](VIATOM-CHECKME-LE-NATIVE.md), [Pod](VIATOM-CHECKME-POD.md), Pro records and PC80 framing. No vendor SDK, backend, implicit scan or dependency download is required.

## Compact setup

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeMonitorDevice } from 'health-codec/local/viatom';

const monitor = createHealthApi({
  monitor: viatomCheckmeMonitorDevice(
    {
      ecg: true,
      ppg: true,
      heartRate: true,
      oxygenSaturation: true,
      profile: true,
    },
    {
      profile: 'checkme-monitor-a55a43-v1',
      source,
      device: grantedDevice,
      expectedDeviceId: grantedDevice.id,
      headerByte3: 'preserve', // or an exact captured fourth-header-byte pin
      startup: 'passive', // explicit alternative:"request-byte01"
    },
  ),
}).device('monitor');
await monitor.start({});

try {
  for await (const reading of monitor.stream('ecg')) consume(reading);
} finally {
  await monitor.disconnect();
}
```

Select `ecg`, `ppg`, `heartRate`, `oxygenSaturation`, `events` or `profile`. Every selected getter uses the same exclusive common stream cursor. Separate getters consume separate native frames. For ECG, pulse wave and parameters from the same frame, use the full generic reading's `raw.data` or `.api.connection().read()`. There is no hidden multi-metric history/cache or interpolation. Temperature, stored files and other unsupported methods are not invented.

`.api.connection()` exposes the complete typed native handle: `read()`, `requestStream()`, `metadata()`, `stats()`, `close()`, `ready` and `closed`. `createViatomCheckmeMonitor(options)` provides this handle directly. `read()` is a nonblocking bounded-ring pull; `null` means no complete frame yet. The common pull layer backs off normally rather than spinning. Profile reads do not consume frames. Native byte notifications acquire independently; decoding of waveform/parameters occurs on demand.

## Startup and identity scope

Choose exactly one granted Web Bluetooth/Capacitor-compatible facade or an explicit `openLink(signal, fail)` provider. It must match `expectedDeviceId` and be unowned. `viatomCheckmeMonitorGatt` points to the existing classic service/write/notify UUIDs; the underlying **stream framing is different**. Shared GATT and Viatom host-link ownership prevent stealing an already connected/owned session. The host binds source user/connection/device ownership; remote setup data cannot replace it.

This stream does not establish serial/firmware INFO or an authenticated patient identity. Metadata explicitly reports `identity:"selected-device-only"`. The SDK method named getInfo writes one byte 01 but its shown stream path supplies no reviewed serial/INFO response transaction. This API therefore exposes `requestStream`, without claiming a native getInfo/file/config/clock protocol.

`startup:"passive"` subscribes and writes nothing. The caller/device must already be producing the selected stream. `startup:"request-byte01"` subscribes, then writes exactly one01 byte, reproducing the inspected SDK operation. Readiness is respectively `"subscribed"` or `"request-byte01-written"`; neither claims that measurement began or an identity reply arrived. Explicit `requestStream()` after readiness returns original request bytes and `acknowledgement:"transport-write-only"`. No ACK, retry, reconnect, automatic clock or measurement-stop command is inferred.

The fourth header byte is exposed as `headerByte3`. The SDK parser does not establish its semantics. Required option `headerByte3:"preserve"` preserves it without treating it as a sequence or identity. A numeric0–255 pin additionally enforces an exact captured byte. There is no automatic counter/loss classification or model sniffing.

## Fixed frame and complete native data

The selected frame is exactly 43 bytes: header `A5 5A`, one-byte **total frame length 43**, uninterpreted byte 3, then the fields below. It is not an Oxy CRC envelope or a PC80 packet. All multibyte words are little-endian. No checksum field/validation is established; the SDK framing path shown does not perform one. Both frame data and metadata report integrity as **`"not-established"`**, even when header/structure checks pass. Payload corruption cannot be detected by an invented checksum.

| Byte offset | Native type | Exposed field |
| ---: | --- | --- |
| 0–2 | bytes | A5, 5A, 43 |
| 3 | u8 | Uninterpreted header byte |
| 4–13 | five i16 | ECG source words |
| 14 | u16 | ECG heart rate |
| 16 | u16 | `qrsRaw` |
| 18 | u16 | `stRaw` |
| 20 | u16 | `pvcsRaw` |
| 22 | u8 | R-wave marker code |
| 23 | u8 | ECG note/status code |
| 24 | u8 | Reserved/preserved |
| 25–34 | five u16 | Pulse/SpO₂ waveform source words |
| 35 | u16 | Pulse rate, distinct from ECG heart rate |
| 37 | u8 | Oxygen saturation |
| 38 | u8 | PI raw byte; percent = byte/10 |
| 39 | u8 | Pulse-marker code |
| 40 | u8 | Oxygen note/status code |
| 41 | u8 | Reserved/preserved |
| 42 | u8 | Battery percentage, unmodified |

`decodeViatomCheckmeMonitor(bytes, options)` returns `{profile,headerByte3,integrity,parameters,ecg,ppg,raw}`. Complete original43-byte data is retained independently of ECG/pulse byte arrays. ECG uses `Int16Array`, including−32768; pulse wave uses `Uint16Array`, including 65535. HR/PR/analysis words retain their full unsigned values. In particular `stRaw` is not silently reinterpreted as signed ST or converted to mV; QRS/PVC/ST units are not established by this audit. All marker/note/battery codes and reserved bytes survive. Marker booleans reproduce only the SDK's exact code 1 test, while the original codes remain available.

Generic `heartRate` exposes ECG HR as `Uint16Array` in `bpm`; the separate native pulse rate remains in `raw.data.parameters.pulseRate`. Saturation uses `Uint8Array` in `%`. Both report `validity:"not-specified"` and host-receipt clock basis: no zero/sentinel/range validity policy is borrowed from other devices. Events use canonical event batches with native ECG/oxygen note codes, complete raw data and an explicit host-receipt clock identity. They are source statuses, not recomputed clinical alerts.

## Explicit calibration discrepancy

The pinned README and inspected SDK disagree on the ECG scale. Default `calibration:"native-counts"` therefore produces `millivolts:null` alongside all original signed words. Optional policies are deliberately explicit:

| Policy | Float64 millivolt projection |
| --- | --- |
| `documented-0.0097683451362458` | `n * 0.0097683451362458` |
| `sdk-4033/393204*1.05` | `(n * 4033 / 393204) * 1.05` |

These policies implement the documented/inspected expressions using Float64 arithmetic; the SDK's intermediate float32 rounding is not reproduced or claimed bit-exact. No attempt is made to choose a scale from a device name, normalize a discrepancy, replace source sentinels, multiply an undocumented gain or filter raw samples. Pulse wave stays native counts without an invented mV/wavelength calibration.

ECG and pulse waveform metadata use the README's documented25 Hz label and `clockBasis:"sample-index-within-frame"`. This is a selected profile property, not a measured sample clock, frame cadence or proof of inter-frame continuity. Five samples per frame do not establish timing of gaps. Header byte 3, receipt time and local delivery index are not repurposed as a device sample counter or UTC acquisition timestamp. Downstream timing-sensitive work must retain raw frames/receipt metadata and establish actual device continuity separately.

## Pure framing, bounds and cleanup

`createViatomCheckmeMonitorDecoder({profile,headerByte3,...})` handles fragmented/coalesced input with one fixed 43-byte buffer. `push(bytes)` returns owned complete raw frames; `finish()` rejects a partial final frame; `stats()` reports complete-frame count, pending bytes and failure state. Wrong prefix/length/header pin, excessive input/frame counts or EOF truncation fail closed. There is no resynchronization scan, skipped-byte recovery, silent truncation or checksum fabrication.

Pure defaults/hard caps:16,384/65,536 input bytes and 64/1,024 complete frames per push. Native complete-frame queue defaults 8, hard 64. Overflow closes without replacing unread frames. The notification callback validates framing and enqueues bounded raw frames; full waveform decoding waits for reads. There is no complete acquisition history or extra raw-stream queue. The packet's original values remain in each returned reading.

Native stage deadlines default 5,000 ms, hard 300,000 ms for open/provider-ready/subscribe/write. No idle read timer exists. Close defaults 2,000 ms, hard 30,000 ms and fences actual pending native/provider work. Writes serialize; a second explicit request while one is pending fails busy. A failed/late write closes with a sanitized failure code. Lifetime cancellation closes owned communication. A provider resolving after cancellation is closed without subscribing/sending requests. Borrowed/owned links belonging to another session are not closed.

`close()` publishes one stable promise before native callbacks can reenter it. It discards unread/partial frames, closes/fences its owned link and returns `forced`, `linkClosed`, `nativeAcquisitionStopped:false`. Uncertain/forced cleanup retains ownership. A transport close or byte 01 write never claims physical acquisition stopped or started. Native metadata remains available after successful readiness, including after close, with sanitized failure code. Stats distinguish received/delivered/buffered frames, pending bytes, completed request writes and unread/partial bytes discarded on close. They are communication diagnostics, not a source loss model or signal quality score.

## Worker/server use

Register `viatomCheckmeMonitorDevice` directly in the existing `health-codec-node/server` acquisition worker using host-owned source/provider/profile/startup policy. HTTP/socket clients use normal start/getters/streams. Signed ECG, unsigned pulse/native HR, optional Float64 scales, raw status fields and original bytes use the canonical typed wire. Native controls remain trusted host logic, not arbitrary remote command RPC. No Node export, SDK installation, Python runtime or optional backend is needed. Serial/network host providers may supply the same explicit byte link if they carry this exact reviewed stream; automatic discovery and other formats are not implied.

## Evidence and remaining work

The primary reference is the public manufacturer [LepuDemo SDK1.3.9 archive at the pinned commit](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. Read-only development inspection used `javap` on stream class `doab.dogi`, frame class `doae.dogf` and scalar helpers `doaj.doab`/`doaj.doac`. Class hashes are recorded in [coverage](../../../../evidence/coverage/viatom-coverage.json). No SDK/vendor bytecode/source is installed, executed or redistributed. This implementation is original JS from observed protocol facts.

The pinned [manufacturer README](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md#vetcorder-bluetoothmodel_vetcorder) documents25 Hz and the alternate scale; the [Monitor example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/CheckmeMonitorActivity.kt), blob `d42ad7e40351b8697403c5a37592003a03333977`, supplies the SDK event surface. SDK file/time/config methods in this inspected Monitor interface are stubs; they are not exposed as working controls here.

21 new cases cover raw fields/scales, framing fragmentation/coalescing/caps, checksum non-claims, passive/explicit startup, shared ownership, queue overflow, cancel/deadline, late/reentrant/forced cleanup, GATT and common getters. Current Viatom total:313 focused checks. Strict browser/Node type consumers, actual browser-worker/granted-facade and authenticated acquisition-worker HTTP proofs cover this stream. Independent Python frames exercise all 65,536 signed ECG and unsigned pulse words, all 256 header/marker bytes, four input widths and three scale choices:157,296 decoded frames/786,480 samples per signal. All peers are synthetic; physical/current-firmware/platform acceptance remains priority 1, last.

Other Monitor lengths/types/checksum/identity/startup/clock/loss/calibration dialects remain open. This profile does not implement Checkme Pro's125 Hz live format or Pro users/lists/ECG/sleep files. Pro review has identified separate user-scoped daily-check, BP, glucose and pedometer filenames plus unscoped user/temperature/oximetry/ECG/sleep lists. Device user IDs must remain separate from host `source.targetUserId`; [Nine selected Pro list readers](VIATOM-CHECKME-PRO.md) are now implemented separately; native files now use the [shared classic engine](VIATOM-CHECKME-PRO-NATIVE.md); [passive live](VIATOM-CHECKME-PRO-LIVE.md) and [selected ECG/sleep bodies](VIATOM-CHECKME-PRO-RECORDINGS.md) are now implemented; other controls/editions remain open. Wellue/Viatom stays active in priority 2, with no vendor-complete or universal Checkme claim.

The inspected43-byte field/framer/acquisition/common-projection implementation is now shared with [Pro passive live](VIATOM-CHECKME-PRO-LIVE.md). Monitor retains its own25 Hz, documented scale, optional01 policy, profile tag and event clock IDs. Shared public stream parameter/port/decoder/close contracts have neutral names; no compatibility aliases or duplicate formats. Pro retains125 Hz ECG and unknown independent PPG rate.
