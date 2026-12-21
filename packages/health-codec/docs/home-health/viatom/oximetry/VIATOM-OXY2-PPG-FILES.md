# OxyII stored PPG / native138-byte header

<!-- guide navigation -->
[All guides](../../../README.md) · [Drivers](../../../../src/integrations/README.md) · [Examples](../../../../examples/README.md) · [API reference](../../../api/API.md)

<details>
<summary>On this page</summary>

- [Complete source header](#complete-source-header)
- [Body and output](#body-and-output)
- [Native transfer and workers](#native-transfer-and-workers)
- [Audit and remaining scope](#audit-and-remaining-scope)

</details>
<!-- end guide navigation -->

Public import: `health-codec/local/viatom/oxy2-models` (also the aggregate `health-codec/local/viatom`). Profile: **`oxy2-sdk139-ppg138`**. This is the selected SDK1.3.9 `com.lepu.blepro.ext.oxy2.PpgFile` / `doae.dofn` body contract, independent of the existing finalized SpO2 file reader and live05 optical decoder. Explicit source version/type pins are required. A model, filename, service UUID or claimed sample size does not select a decoder.

```js
import { createHealthApi } from 'health-codec/api';
import { viatomOxy2PpgRecordingDevice } from 'health-codec/local/viatom/oxy2-models';

const ring = createHealthApi({
  ring: viatomOxy2PpgRecordingDevice(
    { ppg: true, profile: true },
    {
      profile: 'oxy2-sdk139-ppg138',
      expectedVersion: 3,
      expectedType: 7,
      source: {
        targetUserId: 'owner',
        connectionId: 'recording',
        deviceId: 'selected',
        transport: 'file',
      },
      open: (signal) => loadAuthorizedNativeFile(signal),
      batchWords: 256,
    },
  ),
}).device('ring');
await ring.start({});

try {
  const header = (await ring.getProfile()).data.profile;
  for await (const reading of ring.stream('ppg'))
    consume(reading.data.ppg, reading.raw);
} finally {
  await ring.disconnect();
}
```

The literal3/7 above is an explicitly selected example, not automatic compatibility detection. `open` may read an app-owned file or return a complete native download. It runs only at start, receives cancellation, and must enforce the app's ownership/permissions. No SDK, filesystem, radio, cloud account or optional backend loads at import/definition time.

## Complete source header

| Offset | Native field | Returned shape |
| --- | --- | --- |
| 0, 1 | Version, file type | `version`, `fileType`, checked against required pins |
| 2..9 | Reserved/opaque | Full `header` retained |
| 10..11 | Config size LE16 | `config.configSizeRaw`; does not move the body |
| 12..15 | Source seconds LE32 | `timeRawSeconds`, unadjusted; `clockBasis:'native-seconds-unresolved'` |
| 16..17 | Rate LE16 | `config.sampleRateRaw` |
| 18..21 | Declared sample-size LE32 | `config.sampleSizeRaw`, unsigned; does not override actual word width |
| 22 | Lead size u8 | `config.leadSizeRaw` |
| 23..26 | Four lead config bytes | `config.leadConfig` |
| 27..34 | Four LE16 wave-config words | `config.waveConfig` |
| 35..46 (v3) | Accuracy, max value, baseline LE32 | `config.accuracyRaw/maxValueRaw/baselineRaw` |
| 47 /48..79 (v3) | Device type /32 serial bytes | `config.deviceTypeRaw/serial` |
| 35..40 (other pinned version) | Accuracy, max value, baseline LE16 | Same fields; `layout:'sdk139-u16'` |
| 41 /42..73 (other pinned version) | Device type /32 serial bytes | Same fields |
| Remaining bytes through137 | Reserved/opaque | Full138-byte `header` retained |

Serial decoding removes trailing NULs; invalid UTF-8 yields `null`. Original bytes remain available, including reserved bytes. Native serial/time are metadata, not an independently authenticated recording-to-person or link association. The SDK's host-timezone subtraction is deliberately not reproduced.

## Body and output

The body always begins at 138. Version 3 accuracy mask `0xffffffff` selects4-byte LE words, `0x00ffffff` selects3, `0x0000ffff` selects2, and any other mask selects1. Other explicitly pinned versions use2-byte LE words. These branches reflect the source parser, not inferred support for every device/version/type. Unlike the SDK's integer truncation, an incomplete final word fails the whole read.

`openViatomOxy2PpgRecording(bytes,options)` snapshots the bounded file and returns `metadata()`, `bytes()`, `readBlock(words=256)` and idempotent `close()`. Headers/bytes/blocks are defensive snapshots. One advancing cursor returns `{start,count,done,ppg}`; EOF returns zero words with `done:true`. Every operation other than close fails after close.

`ppg` contains `values:Uint32Array`, `sdkSignedValues:Int32Array|null`, `raw:Uint8Array`, `unit:'native-count'`, `startWord`, `clockBasis:'flat-word-index'` and `validity:'not-specified'`. Four-byte signed values are a zero-copy view of the unsigned array; shorter words have no invented sign extension. No clipping, baseline subtraction, calibration, filtering or interpolation is applied. `words` counts flat native words, not multichannel sample frames. Rate, lead and wave declarations are retained without assigning IR/red/channels or asserting interleaving; `sampleRateHz` and `durationSeconds` stay null until a specific channel/timing contract is established. `integrity:'unverified'` is explicit; no checksum is supplied by this parser contract.

The familiar common factory exposes only selected `getPpg/getProfile` and streams. `.raw` retains source identity, complete metadata and the original block. `.api.connection()` exposes the same native cursor/tools; mixing native/common reads advances that single cursor. There is no second prefetch queue. Normal iterator return leaves the reader available until disconnect; cancel/fault closes the owned reader through the canonical pull lifecycle. An uncooperative async loader cannot be forcibly stopped; late bytes are rejected after cancellation.

Defaults:4 MiB file, 2M flat words, 256 output words per pull. Hard limits:64 MiB, 8M words, 4096 words per block. Zero-word files may be selected with `maxWords:0`. Byte/word/alignment/pin limits are checked before retaining the body; SharedArrayBuffer input rejects. In-memory supplied bytes are copied at reader open, not at device definition; applications own earlier file retention/mutation.

## Native transfer and workers

Use the existing selected `createViatomOxy2Model(options)` native connection when radio acquisition is needed. Await `ready`, then `readFile(exactKnownName,{signal,...limits})`; the canonical file engine requires F2 START/bounded increasing F3 offsets/F4 END. In `finally`, await `close()` and require `!forced && linkClosed && fileReadClosed===true` before returning bytes from `open`. Retain the native download/close receipt in your app if acquisition provenance is needed. The generic loader does not manufacture a receipt or claim to validate a callback's cleanup. [Native identity, preparation, encryption and file I/O](VIATOM-OXY2-MODELS.md) remain authoritative; no implicit preparation or filename extension is invented.

Place this definition and the app-owned loader inside the existing [server worker](../../../api/SERVER.md) to keep file decoding and native/backend work off the UI thread. Common getters, typed arrays, raw headers and source ownership use the existing authenticated HTTP/socket wire representation. No separate backend or dependency is required for the pure reader. Granted browser/plugin objects are not assumed transferable.

## Audit and remaining scope

The pinned [manufacturer example](https://github.com/viatom-develop/LepuDemo/tree/c6b54051b44bf4cbc106d03477f252e7964a0b5c), SDK1.3.9 AAR SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`, supplies `PpgFile`/`doae.dofn` public getter/header/body evidence. Static audit hashes are in `viatom-coverage.json#sourcePins.oxy2PpgFiles`. The same source parser underlies BP3 pressure files, so `native-word-file.ts` now owns both header/scalar implementations. Device policies and common workflows remain local. The cached pinned artifact was inspected only; SDK code was not executed, installed or redistributed. The attempted pinned page refresh was unavailable.

The bounded radio audit also establishes that common-Oxy dispatcher `doah.doab` inherits base `doab.doen.doa(boolean,boolean,boolean,boolean)` as a no-op, without an override. Its `doed()` flag selects classic versus A5 **demand** reads; shared A5/E8FB/FE60 transports do not prove17..20 automatic compatibility. No extra automatic alias was added. The [common-Oxy A5 demand edition](VIATOM-OXY-A5.md) is implemented; S3-specific stored sleep remains explicit group 12 work. Unknown private app-key authentication, other stored editions, channel calibration/cadence, whole-file integrity and physical/current-firmware/mobile acceptance are not claimed.

Validation:12 new main tests plus 79 affected BP3/OxyII demand/native file/auth/HID regressions; one new authenticated separate-worker HTTP test and one BP3 worker regression. All 65536 u16 values are exercised in 2/3/4-byte containers, with separate signed 32 edges/nonstandard accuracy masks, both header layouts, offset views, metadata isolation, UTF-8 failure, strict pin/budget/alignment/EOF/cancel behavior and native END/clean-close composition. Strict positive/negative public consumer hints and package/import checks accompany the increment. Physical acceptance remains priority 1, last.
