# Wellue/Viatom PF10AW1 A5 branch

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact live workflow](#compact-live-workflow)
- [Native tools and expected I/O](#native-tools-and-expected-io)
- [Live fields and common getters](#live-fields-and-common-getters)
- [Stored recordings and finite common acquisition](#stored-recordings-and-finite-common-acquisition)
- [Bounds,workers and validation](#boundsworkers-and-validation)

</details>
<!-- end guide navigation -->

`health-codec/local/viatom/pf10aw1` implements the selected **SDK1.3.9 plaintext live/query/file/recording data baseline** for PF-10AW-1, PF-10BWS, SA10AW-PU, PF10BW-VE and PF10AW-ME. The aggregate `health-codec/local/viatom` exports the same factories. [Owned sources](../../../src/integrations/viatom/pf10aw1/README.md), [classic PF/POD branch](VIATOM-PF-POD.md), [support queue](VIATOM-SUPPORT.md).

These are five audited SDK model selections, not five physical/current-firmware acceptances. **PF-10AW1(model86) is classic AA55; PF-10AW-1(model123) is this different A5 branch.** No punctuation normalization, advertising-name aliases or shared-UUID model detection selects a decoder.

| Explicit `model` | SDK constant / ID |
| --- | --- |
| PF-10AW-1 | `MODEL_PF_10AW_1` /123 |
| PF-10BWS | `MODEL_PF_10BWS` /126 |
| SA10AW-PU | `MODEL_SA10AW_PU` /133 |
| PF10BW-VE | `MODEL_PF10BW_VE` /134 |
| PF10AW-ME | `MODEL_PF10AW_ME` /181 |

`viatomPf10Aw1Profiles` is the frozen model-ID table. `viatomPf10Aw1Gatt` is service `e8fb0001-a14b-98f9-831b-4e2941d01248`, write0002, notify0003. IDs are SDK registry evidence, not device-reported identity. The selected wire grammar is A5/command/complement/status/u8-counter/LE16-length/body/CRC8 polynomial07.

## Compact live workflow

```js
import { createHealthApi } from 'health-codec/api';
import { viatomPf10Aw1Device } from 'health-codec/local/viatom/pf10aw1';

const options = {
  profile: 'pf10aw1-sdk139',
  model: 'PF-10BWS',
  device: authorizedDevice,
  expectedDeviceId: authorizedDevice.id,
  expectedInfoPayload: knownFullNativeInfo,
  responseCounter: 'echo-request',
  source: {
    targetUserId: 'owner',
    connectionId: 'session',
    deviceId: authorizedDevice.id,
    transport: 'bluetooth',
  },
  streams: { parameters: true, wave: true },
};
const ox = createHealthApi({
  ox: viatomPf10Aw1Device(
    { heartRate: true, ppg: true, events: true, profile: true },
    options,
  ),
}).device('ox');
await ox.start({});

try {
  for await (const packet of ox.stream('events')) await consume(packet.raw);
} finally {
  await ox.disconnect();
}
```

Supply exactly one already authorized browser/Capacitor-compatible `device` or injected `openLink(signal,fail)` from a host BLE provider. Importing starts no scan, chooser, login, SDK install or polling timer. Platform permissions and patient/device authorization stay with the host. `source.targetUserId` associates data with an application account; the sensor does not authenticate that account.

Setup subscribes and reads E1 INFO. The **complete reply body** must match `expectedInfoPayload`, including native serial, reserved and extension bytes, before explicitly selected feed writes. Options snapshot identity/source/feed values before I/O. Wrong link, INFO, model or profile fails. Pins are caller authorization context, not cryptographic attestation.

`responseCounter` is required:use `echo-request` for an accepted echo contract, or `preserve` when retaining a selected non-echo counter. Queries/ACKs require native status 1. Unsolicited04/05/06 packets preserve their status/counter without assigning a status meaning that the SDK does not establish. These counters are not interpreted as acquisition continuity. The library sends no SDK automatic clock sync, config/measurement/reset/factory/auth command or heartbeat.

## Native tools and expected I/O

The common handle exposes `.api.connection()`; `createViatomPf10Aw1(options)` opens the same typed native connection directly. Always await `.ready` and close in `finally`.

| Method | Command and expected output |
| --- | --- |
| `getInfo()` | E1 → `{data,frame}`; full38-byte header fields plus native serial, full-body pin enforced again |
| `getBattery()` | E4 → state byte 0, percent byte 1, LE16 millivolts at 2, complete raw bytes |
| `getConfig()` | 00 → minimum 18-byte native config below, complete raw/extensions |
| `listFiles()` | F1 → count byte 0, then every counted16-byte filename slot, complete raw/extensions and original frame |
| `readFile(name,options)` | F2 name16+zero offset, F3 absolute byte offsets, F4 END; typed complete byte download with source/name/chunk count/start/end frames |
| `setStreaming('parameters'\|'wave',enabled)` |02/03 → boolean byte, typed ACK `{stream,enabled,raw}` plus frame; not evidence that samples arrive |
| `read()` | One queued typed native live reading, or null immediately; no request sent |
| `metadata()` | Selected model/profile, checked identity, INFO response, counter/status policies and explicit automatic-behavior limits; no request |
| `stats()` | Frames, queued/received/delivered push counts, retained waveform samples and partial bytes |
| `close()` | Bounded owned close, forced/link/partial/discarded results and `fileReadClosed`; `nativeAcquisitionStopped:false` |

INFO retains hardware byte, firmware bytes 4/3/2/1, bootloader8/7/6/5, branch9..16, fileVersion17, deviceType LE16 at 20, protocol22/23, raw civil calendar24..30, max packet length 31..32 and serial-length byte 37. Reserved18..19 and 33..36 remain explicit. The selected SDK caps serial to 18 bytes and decodes UTF-8; `serialLengthRaw`, capped original `serialBytes`, decoded text and extensions all survive. A truncated selected serial rejects instead of silently accepting an SDK array truncation. Invalid UTF-8 replacement text never replaces raw bytes or the full INFO pin. Calendar month basis/timezone and packet-size negotiation are not inferred.

Config fields:SpO2-low0, pulse-high1, pulse-low2, alarm3, measurement-mode 4, beep5, language6, BLE switch7, energy-saving mode 8, reserved9..16 and UTC byte 17. Booleans mean exactly native code 1; unknown codes stay raw. `utcRaw` is unsigned and `sdkUtcSigned` is the SDK signed-byte view; its unit/timezone meaning is unestablished. Byte 18 onward remains extensions. The guide exposes reads only; documented alarm thresholds are not silently written or range-clipped.

File-list entries retain `index`, `rawName` and complete-slot `utf8`. `requestName` is a complete safe ASCII name with only zero padding, or null. UTF-8, embedded-control/nonzero padding and unsupported names stay visible without a lossy request. The current canonical F2 request path accepts1..16 ASCII `[A-Za-z0-9_.-]` names except `.`/`..`; it does not invent extensions, truncate names or accept paths. Native filename encodings outside that selected path remain a stated limit.

## Live fields and common getters

| Passive command | Complete selected payload |
| --- | --- |
| 04 parameters | Minimum 5 bytes:SpO2 u8 at 0, pulse **u8** at 1, PI byte 2/10, flags3 with probe-off bit1, battery flags4 with quarter bits 6–7; all raw/extensions |
| 05 waveform | Minimum 5 bytes:first 5 full source bytes, low7-bit SDK samples, high bits separately, and SDK alternate `127-(source&127)` display projection; all raw/extensions |
| 06 working status | Minimum 4 bytes:mode, step, parameter1-low, parameter2; parameter1 is LE16 for modes2/3 and byte 2 otherwise; all source bytes/extensions |

Known modes are 1 spot-check, 2 continuous, 3 menu; the public SDK section says spot-check is unsupported. Steps0..3 mean prepare/measuring/saved/short-not-saved; other codes stay null with original values. The documented duration meaning is mode-dependent; there is no inferred clock or diagnosis.

`viatomPf10Aw1Device(mapping,options)` selects familiar handles:

- `oxygenSaturation:true` → `getOxygenSaturation()`:one-point `Uint8Array`, percent unit, and the complete correlated parameters.
- `heartRate:true` → `getHeartRate()`:one-point **Uint8Array**, bpm unit, and the same parameter shape. The classic branch's16-bit pulse policy does not apply here.
- `ppg:true` → `getPpg()`:full-source/low7-bit/inverted samples, high bits, extensions and host-retained start index.
- `events:true` → `getEvents()`:canonical event batch plus the full native reading/frame; code system `viatom/pf10aw1-command`.
- `profile:true` → `getProfile()`:selected typed model/identity/behavior metadata without consuming a sample.

All live getters consume one shared FIFO; different SpO2/HR calls consume different packets. Read one correlated `parameters` object or native events when values must share a source packet. No per-getter replay/cache is created. Nonmatching reads count visibly with the 4096-reading bound.

The PF section does not establish cadence or invalid-value semantics. `sampleRateHz:null`, `validity:'not-specified'`, `cadenceVerified:false` remain explicit. All 0..255 scalar values survive; classic zero-invalid/range masks are not borrowed. Raw acquisition uses host-receipt UTC milliseconds. Wave indexes count host-retained samples, with `continuity:'not-established'`. No implicit filtering, resampling, HRV or calibration changes data.

## Stored recordings and finite common acquisition

`openViatomPf10Aw1Recording(bytes,policy)` reads an explicit **10-byte header + unsigned SpO2/pulse byte pairs +48-byte trailer**. Required policy:

```js
const policy = {
  profile: 'pf10aw1-sdk139-oxy10-48',
  expectedVersion: knownFileVersion,
  expectedFileType: knownFileType,
  expectedDeviceModel: knownFileModelWord,
  expectedMagic: knownTrailerMagic,
  checksum: 'preserve',
};
```

These are authorized file-context pins, not guessed default values. The file's LE16 model word is not assumed equal to the SDK registry ID. The pure reader exposes `profile()`, `readBlock(records=512)`, `bytes()` and `close()`. Blocks contain both correlated unsigned channels, original byte pairs, start/count/done. Reads are finite; EOF returns zero records with done true. Input/output ownership prevents caller mutation from changing the reader.

| Section | Preserved fields |
| --- | --- |
| Header10 | FileVersion0, fileType1, reserved2..7, deviceModel LE16 at 8, original header |
| Body | All original interleaved SpO2 u8/pulse u8 pairs; actual count from complete file length |
| Trailer48 | Checksum LE32 at 0, magic LE32 at 4, start seconds LE32 at 8, declared size LE32 at 12, interval byte 16, channel type17, channel bytes 18, reserved19..47, original trailer |

`checksum:'preserve'` retains the source u32; no reviewed checksum algorithm is claimed. Frame CRC validates framing, not whole-file integrity. `declaredSizeRaw`, `sdkDeclaredSizeSigned`, `records` and `declaredSizeMatchesRecords` remain separate because the source does not prove the size field equals pair count. Unknown channel codes remain raw.

Start seconds are retained **without the SDK's subtraction of the current host timezone**. Stored common data uses record indexes, unknown cadence and unspecified validity; interval/channel fields do not silently become UTC timestamps or verified rates. No device-authored display correction or clinical interpretation alters stored bytes.

```js
import { viatomPf10Aw1RecordingDevice } from 'health-codec/local/viatom/pf10aw1';

const recording = createHealthApi({
  rec: viatomPf10Aw1RecordingDevice(
    { oxygenSaturation: true, heartRate: true, profile: true },
    {
      ...policy,
      source: options.source,
      native: {
        ...options,
        streams: undefined,
        fileName: 'known-native-name',
      },
      // Alternatively supply bytes:downloadedBytes and omit native.
    },
  ),
}).device('rec');
await recording.start({});

try {
  for await (const block of recording.stream('oxygenSaturation'))
    await consume(block);
} finally {
  await recording.disconnect();
}
```

One native download, required F4 END and clean link close complete before exposing the reader. `.api.connection().acquisition()` returns metadata/download/close receipts, or null for provided files. Complete bytes alone do not override a missing END or forced close. Native finite acquisition uses the existing canonical file-acquisition composition. SpO2 and HR share one finite pair cursor; raw blocks include both channels. Use streams for normal EOF; single getters retain the common API's terminal-read behavior. No PPG getter is invented for these stored files.

## Bounds,workers and validation

Passive retention uses one O(1) ring, default 128/hard 4096 frames; overflow fails visibly. Decoder payload default 8192, selected minimum 38/hard 65535; push max 65536 bytes/64 frames; corruption is terminal. Writes obey min(20, link capacity), without claiming an MTU negotiation. Request timeout defaults 5s/hard 300s; cleanup2s/hard 30s. Downloads default 4 MiB/hard 64 MiB, 8192/hard 65536 chunks, 120s/hard 1h total and awaited observers. Recording reads default 512/hard 16384 pairs and allocate channel arrays per block, not per complete recording.

Canonical shared pieces now include fixed 38-byte INFO extraction, five-byte wave projection and finite byte-pair cursor; device folders own field/cadence/header policies. Existing command ownership, deadlines, cancellation, late-provider cleanup, forced-close quarantine, F2/F3/F4 and finite clean-close acquisition stay canonical. No second native backend or wire format is introduced.

Register `device:viatomPf10Aw1Device(...)` or `device:viatomPf10Aw1RecordingDevice(...)` with `setup:{}` in a [demo-server worker module](../../api/SERVER.md). The same definition works through authenticated HTTP/socket handles with canonical typed-array/raw-frame serialization. Browser/Capacitor permissions remain on-platform; Node injects a provider. Import is inert; no SDK/backend is downloaded or executed.

Evidence:the pinned [manufacturer PF10AW1 section](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md), public SDK types and statically inspected SDK1.3.9 registry `doa.doac`, dispatcher `doab.dofl`, GATT `doab.dofm`, requests `doad.m/ifgj`, frame `doad.ifgc`, INFO `doae.dofa`, config `doae.dofl`, parameters/wave/status `doad.p/q/r`, list `doad.o` and file `doad.n`. All five model IDs map to the same selected dispatcher; PF10AW-ME181 is explicitly confirmed separately from the four-model README section. Class/source/archive hashes are recorded in `viatom-coverage.json#sourcePins.pf10Aw1`. No vendor SDK execution, installation or redistribution.

Validation:18 focused new checks, 159 affected regressions, strict public hints, and one new actual separate-worker/authenticated HTTP check plus three worker/HTTP regressions. Checks cover all five structural GATT selections, 1280 independent request vectors, all 256 scalar/config/flag/wave bytes, all 65536 status words in four modes, all 65536 stored byte pairs, every frame split, raw/normalized data, interleaved pushes during files, awaited observers, END/close failures, identity/counter/status policies, bounds, cancellation, deadlines and shared ownership.

**The selected PF/POD baseline is now complete across 17 classic plus 5 A5 model policies; OxySmart selected live data is implemented; SP20 selected sensor/query data is implemented; ring/overnight variants are next.** Whole-file checksum verification, non-ASCII native requests, other/encrypted firmware, write controls, clock/timezone/cadence/validity/continuity interpretation, physical mobile-driver acceptance and sustained recovery remain explicit limits. Physical acceptance remains priority 1, last.
