# Checkme Pro passive live stream

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Native tools and identity](#native-tools-and-identity)
- [Exact fields and types](#exact-fields-and-types)
- [Common getters,workers and bounded lifetime](#common-gettersworkers-and-bounded-lifetime)
- [Sources and validation](#sources-and-validation)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` supports the explicit `checkme-pro-live-a55a43-v1` stream through a selected GATT device or host byte link. It provides five signed ECG samples, five unsigned pulse-wave samples, ECG heart rate, pulse rate, SpO₂, PI, analysis/status codes and original bytes per 43-byte frame. ECG is documented125 Hz; independent PPG rate is not established.

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomCheckmeProLiveDevice } from 'health-codec/local/viatom';

const pro = createHealthApi({
  pro: viatomCheckmeProLiveDevice(
    { ecg: true, ppg: true, heartRate: true, profile: true },
    {
      profile: 'checkme-pro-live-a55a43-v1',
      headerByte3: 'preserve',
      startup: 'passive',
      source,
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
    },
  ),
}).device('pro');
await pro.start();

try {
  for await (const reading of pro.stream('ecg')) {
    console.log(reading.data.ecg.values); // Int16Array,125Hz documented ECG
    console.log(reading.raw.data.parameters.pulseRate); // same native frame
  }
} finally {
  await pro.disconnect();
}
```

The host supplies `source` and an authorized already selected device. Exactly one `device` or `openLink(signal,fail)` is required. The latter returns the existing `CommandGattLink` for a host/native/Capacitor bridge; permissions/platform plumbing remain provider-owned. No scan, SDK, backend, implicit download, poll request or automatic measurement command is performed.

The device must already be producing the selected stream, enabled through an established device/host workflow. The inspected SDK parses unsolicited realtime frames but its `getRtData` method reports that it is not implemented. Its request-builder command constants alone do not establish safe measurement start/stop semantics. **This API performs zero control writes.** It does not expose start/stop/query/INFO/clock/file methods or borrow Monitor's optional one-byte 01 request. These controls remain explicitly unestablished, not implemented scaffolds.

## Native tools and identity

`createViatomCheckmeProLive(options)` returns `ready`, `closed`, `read()`, `metadata()`, `stats()`, `close()`. Common `.api.connection()` exposes that exact typed handle. `read()` is nonblocking:it returns one decoded frame or null. All decoding/scaling occurs on demand; notifications only frame and enqueue bounded raw packets. `metadata()` reports profile/source/device/header policy/calibration, `documentedSampleRateHz:125` for ECG, `readyScope:'subscribed'`, `identity:'selected-device-only'`, `frameIntegrity:'not-established'`, `controls:'not-established'` and a sanitized failure code. Readiness does not claim a packet has arrived or the device started measuring.

The selected device ID is checked and snapshotted, but this passive mode performs no native INFO/serial authentication. `source.targetUserId` is host attribution, not an identity read from sensor bytes; frames contain no established person/device-user ownership field. Keep authorization/mapping in the host. Remote setup cannot replace server-owned source/device/profile/calibration/startup policy.

The [Pro file/control client](VIATOM-CHECKME-PRO-NATIVE.md) remains a separate explicit mode with six INFO pins and AA/55 control replies. A live and file client cannot steal/share one selected link. This increment does not implement simultaneous file/live multiplexing or verified switching/stop commands. Disconnecting releases the transport; it does not prove the device stopped an independent native measurement.

## Exact fields and types

The frame prefix is A5, 5A, total length 43, uninterpreted fourth byte. Require `headerByte3:'preserve'` or an exact u8 captured pin; that byte is not invented as a sequence, type, checksum or identity. The 39-byte native body follows at offset 4. All multibyte words are little-endian.

| Frame offset | Native field | Output |
| --- | --- | --- |
| 0..3 | Prefix/length/header byte | `headerByte3`, complete `raw` |
| 4..13 | Five signed 16 ECG words | `ecg.values:Int16Array`, `ecg.raw` |
| 14..15 | ECG heart rate:u16 | `parameters.heartRate` |
| 16..17 | QRS:u16 | `qrsRaw` |
| 18..19 | ST:u16 | `stRaw` |
| 20..21 | PVC:u16 | `pvcsRaw` |
| 22 | R-wave marker:u8 | `rWaveMarkCode`, boolean only when code===1 |
| 23 | ECG note:u8 | `ecgNote` |
| 24 | Reserved:u8 | first `parameters.reserved` byte |
| 25..34 | Five unsigned 16 pulse words | `ppg.values:Uint16Array`, `ppg.raw` |
| 35..36 | Pulse rate:u16 | `parameters.pulseRate` |
| 37 | SpO₂:u8 | `oxygenSaturation` |
| 38 | PI:u8 | `perfusionIndexRaw`, `perfusionIndexPercent` /10 |
| 39 | Pulse marker:u8 | `pulseMarkCode`, boolean only when code===1 |
| 40 | Oxygen note:u8 | `oxygenNote` |
| 41 | Reserved:u8 | second `parameters.reserved` byte |
| 42 | Battery:u8 | `batteryPercent` |

Full signed/unsigned extrema, zeroes, unknown codes and reserved bytes survive. ST/QRS/PVC remain raw unsigned words:their units, sign reinterpretation and clinical thresholds are not inferred. No sentinel invalid mask is borrowed from another product. Heart rate and pulse rate remain distinct. No checksum validation is established for this stream; structurally valid payload changes remain visible with `integrity:'not-established'`.

`ecg.unit` and `ppg.unit` are `native-count`. ECG `sampleRateHz` is the manufacturer's documented125, not measured transport cadence. PPG `sampleRateHz` is null; five pulse words in the same packet do not independently establish a sampling rate. Both use `clockBasis:'sample-index-within-frame'`. There is no native sample counter, UTC clock or guaranteed continuity across frames. `receivedTimeMs` is host notification receipt time; coalesced frames may share it. Reading `index` counts locally delivered frames, not device sequence numbers.

Calibration defaults to `native-counts` and `ecg.millivolts:null`. Two explicit alternatives retain counts/raw bytes and provide a separate Float64 projection:

- `documented-0.010769600512711`: count ×0.010769600512711 from the manufacturer Pro sample.
- `sdk-4033/393204*1.05`: (count ×4033 /393204) ×1.05 from the inspected SDK.

JavaScript Number arithmetic is used; bit-identical SDK Float32 intermediate rounding is not promised. Monitor's different documented scale is rejected here. The corresponding Monitor profile retains25 Hz and its own scale/control policies. Pro and Monitor share the inspected43-byte layout implementation, not inferred product identity.

## Common getters,workers and bounded lifetime

Select `ecg`, `ppg`, `heartRate`, `oxygenSaturation`, `events`, `profile` to obtain their usual getters/streams. ECG and PPG return the exact waveform structures above. Heart rate uses Uint16Array/bpm; SpO₂ uses Uint8Array/percent. Their scalar projection is labeled `validity:'not-specified'`, `clockBasis:'host-receipt'`. Canonical events retain ECG/oxygen note codes and explicit source-scoped host-receipt clocks, with the full native reading alongside them. No EEG, EMG, temperature, sleep or recording fields are synthesized.

All data routes share one exclusive stream cursor. Separate getter calls consume successive frames; use a returned frame's complete `raw.data` to inspect all signals together. Profile reads never consume. There is no prefetch/history/independent getter sampling. Returning from a consumer stream releases its read lease; explicit disconnect closes acquisition. A second reader reports busy through the existing pull layer.

Default queue8 complete frames, hard 64; default input/notification cap16384 bytes, hard 65536. Overflow closes with a capacity fault rather than overwriting or silently dropping old frames. Stats report received/delivered/buffered frames, pending bytes, zero request writes, and frames/partial bytes discarded on close. Default open/subscribe stage timeout5s, hard 300s; no idle packet timer. Default close fence2s, hard 30s. Uncertain native cleanup retains ownership; late open/subscribe/provider work is fenced. Cancellation/fault closes only the owned link. Close is stable and idempotent and reports `nativeAcquisitionStopped:false`.

`decodeViatomCheckmeProLive(bytes,options)` handles one exact frame. `createViatomCheckmeProLiveDecoder(options)` is the same bounded strict framer used by Monitor:default 64, max 1024 complete frames returned per push; partial EOF, prefix/length/header mismatch or capacity faults fail closed. It does not resynchronize or skip corrupt bytes. The decoder returns owned raw frames; payload decoding remains a separate demand step.

Canonical shared code lives in `checkme/stream-codec.ts`, `stream-native.ts`, `stream-device.ts`, `stream-types.ts`. Family folders contain only their policy/wrappers/types. Shared parameter/port/decoder/close contracts have one neutral public name and no compatibility aliases. The existing Monitor profile tags, event clock IDs, rate, calibration and optional01 policy are preserved.

Register this definition with the [existing acquisition-worker/demo HTTP/socket server](../../../api/SERVER.md) for backend apps. No new worker/server protocol or optional runtime is needed. Browser module workers can run the pure decoder and existing selected-device provider; actual platform/provider permissions remain explicit. The browser and HTTP proofs cover signed ECG, unsigned pulse, explicit Float64 scale, raw vital/status fields, source ownership and passive policy.

## Sources and validation

Primary manufacturer [Checkme sample](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/CheckmeActivity.kt), blob `eae6a551fe76fb5f14ceb359156bbb870bbc7c39`, documents ECG125 Hz and scale. [SDK1.3.9](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`, was inspected read-only for `doab.dobi` framing/dispatch/request stub, `doad.doec` four-byte body offset and `doad.dofg`39-byte fields/scale. Hashes/proof scope are in [coverage](../../../../evidence/coverage/viatom-coverage.json). No SDK class/method loaded or executed; no SDK/vendor source/recording redistributed.

21 new cases plus Monitor/shared Pro-file/list/pull regressions:116 core+1 expanded authenticated worker HTTP=117 focused checks. Strict core/Node consumer types and actual browser-module-worker/granted-GATT proofs passed. Independent Python vectors cover all 65,536 signed ECG/unsigned pulse words, all 256 header/marker codes, 3 calibrations and 4 fragmentation widths:157,296 decoded frames/786,480 samples per signal. Monitor's independent vectors passed again after shared extraction. All peers are synthetic; physical/current-firmware/mobile/Capacitor acceptance remains priority 1, last.

[Full500 Hz ECG and two-second sleep-point recording bodies](VIATOM-CHECKME-PRO-RECORDINGS.md) are now implemented as separate finite paths. BP2 and [Pro recording names](VIATOM-CHECKME-PRO-NAMES.md) are now implemented; remaining family audits start BP2W/LP-BP2W. Unestablished start/stop/query/identity/continuity/alternate-frame controls stay documented gaps requiring protocol evidence. Wellue/Viatom remains active in priority 2; this passive profile does not complete the vendor.
