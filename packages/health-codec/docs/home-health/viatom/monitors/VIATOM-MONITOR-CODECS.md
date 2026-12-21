# ER3 / Lepod monitor payload and delta codecs

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [One payload,typed native data](#one-payloadtyped-native-data)
- [Exact parameter layouts](#exact-parameter-layouts)
- [Wave headers,native lanes and scale](#wave-headersnative-lanes-and-scale)
- [Streaming delta grammar and bounds](#streaming-delta-grammar-and-bounds)
- [Worker/server integration and exact scope](#workerserver-integration-and-exact-scope)
- [Provenance and checks](#provenance-and-checks)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom` exports `decodeViatomMonitorLive` for modern ER3/M12 and Lepod payloads, plus `createViatomDeltaDecoder` for a declared predictor stream. These pure functions do no I/O. For acquisition, use the existing canonical `viatomEcgDevice` / `createViatomEcg` with the [direct monitor session guide](VIATOM-MONITOR.md). No SDK/backend is required.

## One payload,typed native data

```js
import { decodeViatomMonitorLive } from 'health-codec/local/viatom';

// Payload supplied by your explicitly selected transport/parser. Family must be known.
const er3 = decodeViatomMonitorLive('er3', payload);
// er3.parameters: native vitals,flags,lead state,local calendar,raw48-byte block.
// er3.wave.compressed/raw remain exact;decoded is null by default.

const decoded = decodeViatomMonitorLive('er3', payload, {
  wave: { codec: 'delta8-mask16-v1', calibration: 'native-counts' },
});
const counts = decoded.wave.decoded.values; // Int16Array,sample-interleaved
const unavailable = decoded.wave.decoded.invalid; // native0x7fff mask
```

Lepod uses a different40-byte parameter block and 10-byte wave header. Decoding requires an explicit expected compression nibble from the exact firmware contract:

```js
const lepod = decodeViatomMonitorLive('lepod', payload, {
  wave: {
    codec: 'delta8-mask16-v1',
    expectedCompressionType: reviewedCompressionType, // exact0..15,not inferred here
    maxFrames: 4096,
    calibration: 'native-counts',
  },
});
```

Type hints require that Lepod field when waveform decoding is requested. An absent/mismatched declaration fails rather than interpreting an unknown compression mode. ER3 has no such nibble and rejects a supplied compression-type assertion. Omit `wave` or select `wave:'preserve'` to read all status/header fields while retaining unsupported/unknown waveform bytes. Unknown lead types survive preservation and reject explicit waveform decoding.

## Exact parameter layouts

All integers are unsigned native bytes or little-endian words unless stated. Values and reserved bytes are retained without physiological clamping, missing-value guesses or unit changes beyond the declared source scales.

| Field | Modern ER3, 48 bytes | Lepod, 40 bytes |
| --- | --- | --- |
| Heart rate | u16 at 0 | u16 at 24 |
| Temperature | u16 at 2, divide100 for Celsius | u16 at 37, divide100 |
| SpO2 | byte 4 | byte 29 |
| Perfusion index | byte 5, divide10 for percent | byte 32, divide10 |
| Pulse rate | u16 at 6 | u16 at 30 |
| Respiratory rate | u16 at 8 | byte 27 |
| Battery state | byte 10 bits 0..1 | byte 12 |
| Battery percent | byte 12 | byte 13 |
| ECG lead inserted | byte 10 bit2 | byte 20 equals1 |
| Oxygen state | byte 10 bits 3..4 | byte 28 |
| Temperature inserted | byte 10 bits 5..6 equal1 | byte 36 equals1 |
| Measurement state | byte 10 bit7 + byte 11 bit0 shifted1 | byte 0 |
| Recording-time word | u32 at 13 | u32 at 8 |
| Local calendar | u16 year17, month/day/hour/minute/second19..23 | u16 year1, month/day/hour/minute/second3..7 |
| Lead type | byte 24 | byte 21 |
| Lead-off flags | byte 40:LA, LL, V1, V2, V3, V4, V5, V6 | bytes 22..23:RA, LA, LL, RL, V1, V2, V3, V4, V5, V6 |
| ECG/Oxygen R flags | uninterpreted/null | byte 26/33 bit0 |
| Lead serial | exact bytes 25..39 | not declared by this payload profile |

ER3's unavailable RA/RL lead interpretations and R flags are typed null. Lepod lead/R flags are concrete booleans. ER3 preserves `flags10`, `flags11`, `leadOffByte40` and `leadSerialBytes`; Lepod preserves `leadOffBytes22To23`, `ecgFlags26` and `oxygenFlags33`. `parameters.raw` contains the complete original parameter block, including unused native flags and every reserved byte. No identifier is trimmed or silently re-encoded.

Measurement states retain their family-specific numeric meanings. Calendars are labeled `device-local-unvalidated`:zero, invalid or unknown date fields remain exact, with no UTC assertion or constructed JavaScript Date. Recording time and native waveform index are separate source words, not an inferred synchronization model.

Older public ER3 code exposes a20-byte/four-channel layout. It is **not** accepted as this modern48-byte profile. Payloads are selected explicitly; no layout is guessed from a product advertisement. Other current SDK/firmware versions remain separate acceptance work.

## Wave headers,native lanes and scale

ER3 has a6-byte wave header:u32 index at 0, u16 declared length at 4. Lepod has a10-byte header:rate code in byte 0 low nibble, compression type in its high nibble, reserved bytes 1..3, u32 index4, u16 length 8. `wave.raw`, `wave.compressed`, `firstIndexRaw`, `declaredLengthRaw`, `samplingRateCode` and `compressionType` remain exact. The SDK's use of the length word does not establish its unit; the codec does not equate it to compressed bytes or decoded frames. Explicit decode rejects zero-length/nonempty-body contradictions and incomplete compression groups instead of ignoring tails.

The source guide states nominal 250 Hz; this is `documentedNominalRateHz`, not a mapping from an undocumented Lepod rate nibble or a measured clock. The native index word is unsigned and is not converted into a continuous sample clock, packet-loss estimate or UTC timestamps. Each payload is decoded with a fresh predictor, matching the audited per-payload decoder construction; cross-payload predictor continuity is not assumed.

Lead type0 declares eight predictors. Types1..7 declare four. Other types are preserved with `predictorChannels:null`. Predictor lanes are the compressed source channels, not twelve rendered leads.

- Eight lanes keep `[V6,I,II,V1,V2,V3,V4,V5]` in source order.
- Four lanes keep `[native0,I,II,native3]`. Auxiliary lane meanings/units vary with the lead arrangement; they are not automatically labeled as ECG or respiration.
- No zero-filled channel expansion, derived limb leads, display baseline correction, invalid-to-zero rendering or filtering is performed.

Explicit calibration choices are `native-counts` (default), `documented-0.00244` and `sdk-0.00244140625`. The latter reflects the audited float gain, which differs from the rounded guide. Original `values` and `invalid` remain unchanged. Calibrated `millivolts` is a Float64Array with NaN for native 0x7fff and any lane lacking a voltage scale. `channelMillivoltsPerCount` distinguishes unavailable scale from invalid data; the two four-lane auxiliary positions retain null scales. Calibration choice does not prove a physical instrument's calibration.

## Streaming delta grammar and bounds

```js
import { createViatomDeltaDecoder } from 'health-codec/local/viatom';

const decoder = createViatomDeltaDecoder({
  channels: 8,
  maxFramesPerPush: 4096,
});
for (const chunk of compressedChunks) {
  const block = decoder.push(chunk); // complete frames only;no padded partial output
  consume(block.values, block.invalid, block.channels, block.layout);
}
decoder.finish(); // rejects a truncated escape/frame
```

The declared `delta8-mask16-v1` grammar has independent zero-initialized signed 16 predictors:

- Four/eight lanes:ordinary groups contain one signed 8 delta per lane. Marker80 at a group boundary introduces an8-bit absolute mask; each selected lane supplies absolute signed 16 little-endian, other lanes supply signed 8 deltas. Masked deltas may contain80. A marker inside an ordinary incomplete group is rejected rather than restarting/discarding it.
- One lane:ordinary deltas are-126..126. Byte 7F adds 127 plus the following unsigned byte; 81 subtracts127 plus the following unsigned byte; 80 supplies an absolute signed 16 little-endian value.
- Source signed 16 wrapping and the exact0x7fff invalid count survive. The decoder does not substitute zeros or synthesize a waveform.

`push` snapshots at most 65536 input bytes. Default output cap is 4096 complete frames per push, hard 65536; the cap counts frames rather than individual lane samples. Allocation is bounded by input length, the declared lane count and the output cap. Processing is linear in input/output with fixed predictor state and no per-byte arrays. There are no timers or threads. Partial masks/absolute words/groups stay as bounded state across chunks. Capacity/format failures poison the stream; no truncated success or silent eviction occurs.

Each block contains only its input chunk and emitted counts/mask. Previous block mutation cannot affect predictors. `stats()` exposes input bytes, emitted frame count, pending state, failure and end state without returning mutable predictors. `finish()` is stable after success and rejects incomplete state; further push fails. `reset()` explicitly starts a new independent stream and clears counters/predictors. Never reset between normal chunks of one stream.

## Worker/server integration and exact scope

These dependency-free codecs run in existing browser/Node workers. The [direct monitor session guide](VIATOM-MONITOR.md) documents the canonical device factory, exact E1/06-or 03/00/09 commands, mandatory firmware pins, typed common vitals and known-name opaque file downloads. Pure codecs remain useful for an already authorized external payload feed. The browser-worker and authenticated HTTP proofs now exercise synthetic native sessions as well as codec data; they do not establish physical hardware. No SDK is installed/downloaded at import or setup.

Other firmware compression policies, monitor file-list specifications, modern monitor/other recording decoding and physical acceptance remain open. Unknown compression/lead/rate codes are never guessed.

## Provenance and checks

Primary source:[manufacturer LepuDemo](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), [ER3 activity](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/Er3Activity.kt), [Lepod activity](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/LepodActivity.kt), [channel rendering notes](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/src/main/java/com/example/lpdemo/utils/Er3DataController.kt). Protocol layouts were inspected with `javap` in its publicly supplied `lepu-blepro-1.3.9.aar`, SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. The archive was inspected only in an excluded audit folder, not installed, executed or redistributed. Original codec implementation; no vendor bytecode/source, SDK, native binary, patient recording or diagnostic engine is included in the package.

Fifteen new targeted tests cover every chunk boundary, absolute/extended/masked deltas, signed wrapping, invalid markers, buffer isolation, caps/truncation, exact modern parameter fields, compression policy and calibration. Independent Python encoding checks all 65536 signed values for 1/4/8 lanes, mixed masks/escapes and 30 chunk executions with 1, 7,113, 4096 and 65536-byte input widths, covering1,002,540 decoded values. The SDK was not executed as a reference oracle. Strict public types, actual browser module worker and synthetic native-session HTTP proofs pass. Physical/current firmware acceptance remains unverified. The separate15 session tests and previous full313 focused total are recorded in [coverage](../../../../evidence/coverage/viatom-coverage.json).
