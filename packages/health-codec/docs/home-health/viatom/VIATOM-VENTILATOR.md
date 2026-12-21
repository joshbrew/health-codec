# Viatom ventilator read-only data

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Compact use](#compact-use)
- [Frame and query contract](#frame-and-query-contract)
- [Every current telemetry field](#every-current-telemetry-field)
- [Every metadata/settings field](#every-metadatasettings-field)
- [Stored directories, files and statistics](#stored-directories-files-and-statistics)
- [Encrypted-session audit and explicit gate](#encrypted-session-audit-and-explicit-gate)
- [Final selected-baseline reconciliation](#final-selected-baseline-reconciliation)
- [Familiar getters, batches and workers](#familiar-getters-batches-and-workers)
- [Bounds, evidence and remaining work](#bounds-evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

<img src="../../../assets/icons/viatom.svg" width="24" height="24" alt="Viatom respiratory data"> Selected plaintext read-only telemetry **native metadata/settings and stored statistics/files** for R20/107, R21/115, R10/116, R11/117 and LERES/108, profile `ventilator-sdk139-plaintext-readonly`. The five SDK IDs share one reviewed handler. Ventilator branch8 is **Selected plaintext baseline complete:5/5 substeps resolved.** Telemetry, metadata/settings and stored statistics/files are implemented; the encrypted-access audit records an implementation gate, and final per-model reconciliation is complete. Native encrypted sessions remain unimplemented. Group15 now has9/9 branches reconciled,including BS1 live/stored/access and the original127-label inventory. All15 selected Wellue model groups are complete;native BS1/ventilator encryption remains gated and the active queue advances to priority3 ResMed. Physical/current-firmware/mobile acceptance remains priority1,last.

## Compact use

```ts
import { createHealthApi } from 'health-codec/api';
import { viatomVentilatorDevice } from 'health-codec/local/viatom/ventilator';

const vent = createHealthApi({
  vent: viatomVentilatorDevice(
    { respiration: true, events: true, profile: true },
    {
      profile: 'ventilator-sdk139-plaintext-readonly',
      model: 'R21',
      device: selectedDevice,
      expectedDeviceId: selectedDevice.id,
      source: {
        targetUserId: userId,
        connectionId: sessionId,
        deviceId: selectedDevice.id,
        transport: 'ble',
      },
    },
  ),
}).device('vent');
await vent.start({}); // Subscribe only; zero setup protocol writes.
const result = await vent.getRespiration(); // One explicit read-only parameter query.
if (result.status === 'ok') {
  saveNativeParameters(result.data.respiration, result.raw);
}
const state = await vent.api.connection().getRtState();
saveState(state.data, state.frame);
const native = vent.api.connection();
const info = await native.getInfo(); // Explicit request, never automatic at startup.
const system = await native.getSystemSetting();
saveSettings(system.data, info.data, info.frame); // Keep snapshot/source with data.
// Also: getVersionInfo(), getMeasureSetting(), getVentilationSetting(), getWarningSetting().
await vent.disconnect();
```

Choose this profile only for a caller-established **plaintext** source. There is no encryption/key discovery or silent ciphertext fallback. Encrypted sessions are not supported by this increment. Pass exactly one already authorized structural Web Bluetooth/Capacitor device or host `openLink(signal, fail)`. Source identifiers and the selected link are snapshotted; this is not native serial or authenticated physical identity. Model selection does not prove firmware compatibility.

| Role | UUID |
| --- | --- |
| Service | `14839ac4-7d7e-415c-9a42-167340cf2339` |
| Write | `8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3` |
| Notification | `0734594a-a8e7-4b1a-a6b1-cd5243059a57` |

`viatomVentilatorGatt` reuses the canonical frozen classic service constants; this is separate from the E8FB OxyII radio. The source's shared manager may request MTU/PHY improvements when its optional global flag is enabled. This structural adapter leaves transport tuning to the injected platform/host binding; physical MTU/PHY/throughput acceptance is not claimed. Setup does not write a clock, change ventilation, start a feed, change an alarm/setting or perform a doctor-mode/mask-test/reset workflow.

## Frame and query contract

Frames use `A5 command ~command packageType counter lengthLE16 payload CRC8`. Physical size is payload length+8. The CRC is polynomial 0x07, initial 0, over all bytes except the last. The existing canonical A5 container handles fragments, coalesced records, inverse-byte/length/CRC checks and bounded scratch; ventilator-owned field mapping gives `family:'ventilator'`, `packageTypeRaw`, `counterRaw`, `command`, `payload` and full `raw`. Internal container reuse does not select another product or apply its payload policy.

`packageTypeRaw === 1` is the source success condition. Other values are retained as typed `response-error` records with original command/body. Header byte 4 is retained; the inspected dispatcher does not verify a response transaction echo. Only one explicit query is active, with command matching. A same-command unsolicited report cannot be distinguished from a query reply using this contract.

`encodeViatomVentilatorQuery(selector, counter?)` accepts exactly the following eight selectors. Every request body is empty; no generic writer is exposed:

| Selector/native method | Command | Request payload | Successful body |
| --- | --- | --- | --- |
| `info` / `getInfo()` | 0xE1 | Empty | At least 38 bytes, with variable capped serial |
| `version-info` / `getVersionInfo()` | 0x15 | Empty | At least 17 bytes |
| `system-setting` / `getSystemSetting()` | 0x16 | Empty | At least 9 bytes |
| `measure-setting` / `getMeasureSetting()` | 0x18 | Empty | At least 10 bytes |
| `ventilation-setting` / `getVentilationSetting()` | 0x20 | Empty | At least 14 bytes |
| `warning-setting` / `getWarningSetting()` | 0x22 | Empty | At least 10 bytes |
| `rt-state` / `getRtState()` | 0x35 | Empty | At least four bytes |
| `rt-param` / `getRtParam()` | 0x36 | Empty | At least 24 bytes |

No arbitrary command/body writer is exposed. The owned session advances the request counter without claiming that the device echoes it. Native queries return full typed `ViatomVentilatorReading` records. A device failure or malformed query reply throws `ViatomVentilatorQueryError` with its full `response`; the ordinary common/RPC failure path remains sanitized. Query replies go directly to the caller, not a duplicate event queue. Other reports arriving during a query stay queued.

## Every current telemetry field

### 0x36 parameters: twelve unsigned little-endian words

`words` retains the complete `Uint16Array(12)`. `values` has exact JavaScript division; `sdkValues` separately reproduces source float32 division for scaled fields. Values are not masked, clamped, zero-filtered or assigned an invented validity flag.

| Body offset | Field | Source scaling / documented quantity |
| --- | --- | --- |
| 0–1 | `pressure` | /10, device-selected pressure unit |
| 2–3 | `ipap` | /10, device-selected pressure unit |
| 4–5 | `epap` | /10, device-selected pressure unit |
| 6–7 | `vt` | Unscaled tidal volume, mL |
| 8–9 | `mv` | /10, L/min |
| 10–11 | `leak` | /10, L/min |
| 12–13 | `rr` | Unscaled respiratory rate |
| 14–15 | `ti` | /10, seconds |
| 16–17 | `ie` | /10000, source inspiratory/expiratory ratio scalar |
| 18–19 | `spo2` | Full word, percent |
| 20–21 | `pr` | Full pulse-rate word, bpm |
| 22–23 | `hr` | Full heart-rate word, bpm; distinct from `pr` |
| 24 onward | `extensions` | Exact unparsed suffix |

Pressure is explicitly `pressureUnit:'device-setting-required'`; telemetry cannot tell cmH₂O from hPa. Read `getSystemSetting()` explicitly to obtain a current pressure-unit snapshot; it does not rewrite previously received telemetry or automatically attach units to future reports. Do not attach a guessed pressure unit through options. Advertised source ranges do not truncate the original words or imply clinical interpretation. No parameter cadence/native measurement clock is established.

### 0x35 state

Bytes 0–3 are `ventilationModeRaw`, `ventilatedRaw`, `deviceModeRaw` and `standardRaw`. The SDK `ventilated` boolean is true only for exactly 1; other bytes remain available. Documented mode codes are 0 CPAP, 1 APAP, 2 S, 3 S/T, 4 T. Device-mode codes are 0 normal, 1 device doctor, 2 BLE doctor, 3 socket doctor; standard codes are 1 CFDA, 2 CE, 3 FDA. Unknown codes are preserved, not substituted. All bytes after 3 remain `extensions`. Reading state does not enter any mode or change ventilation.

### 0x37 event

| Body offset | Native field |
| --- | --- |
| 0–3 | `deviceTimestampRaw`, unsigned LE32 source seconds |
| 4 | `alarmRaw`; SDK `alarm` is exactly-one boolean |
| 5 | `alarmLevelRaw` |
| 6–7 | `eventIdRaw`, unsigned LE16 |
| 8 onward | `extensions` |

The source SDK subtracts the **host's** timezone offset from the native seconds. This implementation preserves the original word with `clockBasis:'device-seconds-unspecified-epoch-zone'`; it does not apply a laptop timezone or assert UTC. The reading/event envelope uses host receipt time, with native event fields retained under raw data. Alarm level and event IDs are reported codes, not an inferred severity/action or an alarm-control API. The frozen `viatomVentilatorCodes` now exposes the exact52 event IDs, 14 response types and 5 alarm-level names from the audited source. All five alarm-level constants are **zero**, including their companion constants: they cannot establish an ordered severity scale. Native unknown event/response/level codes remain unmodified; this is not a clinical interpretation or alarm-control API.

### 0x39 combined realtime body

Minimum 44 bytes, then count-bounded arrays. The SDK passes its first 40 bytes to the 24-byte parameter parser; the ignored 16 bytes survive under `parameters.extensions`.

| Offset / sequence | Output |
| --- | --- |
| 0–39 | Full `parameters`, including raw words, scaled/SDK values and suffix |
| 40–41 | `waveCountRaw` unsigned LE16 |
| 42–43 | `volumeCountRaw` unsigned LE16 |
| From 44, four bytes per wave point | Signed LE16 `pressureRaw`, followed by signed LE16 `flowRaw` |
| After all wave pairs, two bytes per volume point | Unsigned LE16 `volumeRaw` |
| Any remaining bytes | Exact `extensions` |

`pressureSdk` is the SDK float32 pressure-word/10 view. Flow remains unscaled signed counts. The source labels the count words `wave_rate`/`vt_rate` but uses them to allocate arrays; this is not sufficient evidence of Hz or acquisition timestamps. Accordingly `sampleRateHz:null` and `continuity:'not-established'`. Native signed/unsigned arrays, duplicates and suffix bytes survive. The SDK handler logs this combined data without publishing all arrays in its ordinary parameter DTO; this independent native reader makes the reviewed arrays accessible.

Counts are checked before allocation and the body must contain `44 +4*waveCount +2*volumeCount` bytes. Short known prefixes, incomplete wave bodies and unsupported data commands remain typed `opaque` records with raw bytes and a reason. Only the six reviewed metadata/settings bodies below are decoded; other configuration bodies remain opaque. Blocked access/control commands 0x01, 0x02 and 0xFF reaching the live session fail with `access-required`, clear queued records and erase their copied payload/frame before event retention; no handshake is automatically started.

## Every metadata/settings field

All offsets below are body offsets, not frame offsets. Successful replies retain the complete `raw` body and every unparsed suffix in `extensions`. Read-only settings do not validate or alter therapy. Source advertised ranges and dependencies are documentation, not clamping, synthetic validity flags or treatment guidance. The SDK DTO `type` selector belongs to its outgoing setting writer; it is not an extra leading byte in these read replies.

### 0xE1 INFO

| Offset | Output and source interpretation |
| --- | --- |
| 0 | `hardwareVersionRaw`; `sdkHardwareVersion` reproduces Java signed-byte-to-char, so128 becomes U+FF80, not UTF8 |
| 1–4 / 5–8 | Software / bootloader version, four unsigned bytes rendered in reverse wire order |
| 9–16 | `branchCode`: exact8 UTF8 bytes, **untrimmed**; no automatic enabled-mode inference |
| 17 | Unsigned `fileVersionRaw` |
| 18–19 | First two bytes of `reservedRaw` |
| 20–21 | UnsignedLE16 `deviceTypeRaw`, omitted from the ordinary public DTO |
| 22–23 | Unsigned `protocolVersion`; separate `sdkProtocolVersion` preserves the SDK's signed-byte-to-UInt promotion quirk (255 becomes4294967295) |
| 24–30 | `calendar`: unsignedLE16 year, then month/day/hour/minute/second and independent Gregorian `valid`; original invalid fields remain available, no timezone conversion |
| 31–32 | UnsignedLE16 `protocolMaxLengthRaw`; informational, does not silently enlarge configured bounds |
| 33–36 | Remaining four bytes of `reservedRaw` |
| 37 | Unsigned `serialLengthRaw`; source caps to 18 in `sdkSerialLength`; `serialLengthCapped` records this separately |
| 38 onward | Available capped serial bytes; `serialTruncated` if fewer than capped length, no zero padding; bytes after the capped serial survive as `extensions` |

`serial`, `branchCode` and version reply `hardwareVersion` expose `{raw,value,sdk,replacementBasis}`. `value` is strict UTF8 or null. The source uses UTF8 replacement decoding; `sdk` is the web `TextDecoder` replacement view, explicitly marked `replacementBasis:'web-textdecoder'`. Malformed-byte replacement grouping may differ on vendor Android runtimes; raw bytes remain authoritative. BOM is preserved. Only serial and version reply hardware text trim source Java edge characters U+0000..U+0020; NBSP/BOM are not silently removed. Reported serial/device type/branch does not authenticate a device or establish model compatibility. `metadata().identity` continues to mean selected link, not a serial pin. INFO civil time has `clockBasis:'device-local-civil-unspecified-zone'`; its reading envelope still uses host receipt time.

### 0x15 version-info

Byte 0 is one UTF8 hardware-version byte with Java edge trim. Bytes 1–4, 5–8, 9–12, 13–16 are software, bootloader, Bluetooth and algorithm version respectively, each four reversed unsigned decimal components. Unlike INFO hardware, byte 0 is **not** signed-byte-to-char. Bytes 17 onward remain extensions.

### 0x16 system-setting

| Offset | Output |
| --- | --- |
| 0 | `pressureUnitRaw`; `pressureUnit` is 0→`cmH2O`, 1→`hPa`, otherwise null |
| 1 | `languageRaw`: documented0 English, 1 Chinese |
| 2 | `brightnessRaw`, documented5–100 percent |
| 3 | `autoOffSecondsRaw`:0 always on, documented30/60/90/120 seconds |
| 4–7 | `replacements.filter/mask/tube/tank`, documented0 off or 1–12; no undocumented calendar interval assumed |
| 8 | `volumeRaw`, documented0–100 percent, steps of 5 |

This explicit snapshot can accompany caller-selected data in storage. No cache silently relabels telemetry, and an old snapshot does not prove a later pressure unit.

### 0x18 measure-setting

| Offset | Output |
| --- | --- |
| 0 | `humidificationRaw`: documented0 off, 1–5,255 auto |
| 1–2 | `pressureReduce.eprRaw/iprRaw`; the README omits IPR but the parser reads both bytes |
| 3 | `autoSwitchRaw`; bit0 `autoStart`, bit1 `autoEnd`, all high bits retained in `unknownAutoSwitchBitsRaw` |
| 4 | `preHeatRaw`; `preHeat` is true only for exactly 1 |
| 5 | `rampPressureRaw`, exact /10 `rampPressure` and float32 `sdkRampPressure` |
| 6 | `rampTimeMinutesRaw`; documented255 auto or 0–60 minutes in 5-minute steps; auto is not255 elapsed minutes |
| 7 | `tubeTypeRaw`: documented0 15mm, 1 19mm |
| 8 | `maskTypeRaw`: documented0 full face, 1 nasal, 2 pillow |
| 9 | `maskPressureRaw`, exact /10 `maskPressure` and float32 `sdkMaskPressure`; additional parser field absent from README |

Pressures retain `pressureUnit:'device-setting-required'`. Unknown enums, off/auto sentinels and out-of-advertised-range values are preserved.

### 0x20 ventilation-setting

**Minimum 14 bytes.** The source dispatcher admits10 bytes, but its constructor reads14. Replies of 10–13 bytes are therefore opaque or explicit-query format errors instead of out-of-bounds reads or default-filled settings. `prefixRaw` keeps all 14 bytes, with complete body and suffix separately available.

| Offset | `values` field | Scale |
| --- | --- | --- |
| 0 | `ventilationModeRaw` outside values | Documented0 CPAP, 1 APAP, 2 S, 3 S/T, 4 T |
| 1 | `cpapPressure` | /10 |
| 2–3 | `apapPressureMax`, `apapPressureMin` | Each byte /10 |
| 4–5 | `pressureInhale`, `pressureExhale` | Each byte /10; inhale comes **before** exhale on wire |
| 6 | `inhaleDuration` | /10 seconds |
| 7 | `respiratoryRate` | Unscaled breaths/minute |
| 8–9 | `pressureRaiseDurationMs` | Complete unsignedLE16 milliseconds |
| 10–11 | `inhaleSensitive`, `exhaleSensitive` | Unscaled; documented0 auto, 1–5 |
| 12–13 | `inhaleDurationMax`, `inhaleDurationMin` | Each byte /10 seconds; parsed by SDK but omitted from ordinary public DTO |

`values` uses exact JavaScript division; separate `sdkValues` uses float32 for scaled fields. Pressure unit requires a current explicit system snapshot. No range/inter-field dependency is enforced, and no setters exist.

### 0x22 warning-setting

| Offset | Output / documented quantity |
| --- | --- |
| 0 | `leakSecondsRaw`:0 off, 15/30/45/60 seconds |
| 1 | `minuteVentilationLowRaw`:0 off or 1–25L/min, unscaled |
| 2–3 | `tidalVolumeLowRaw`: unsignedLE16 mL, documented0 off or 200–2000 |
| 4–5 | `respiratoryRateHighRaw/LowRaw`: each unsigned byte, breaths/minute |
| 6 | `oxygenSaturationLowRaw`: source percent |
| 7–8 | `heartRateHighRaw/LowRaw`: each unsigned byte, bpm |
| 9 | `apneaSecondsRaw`: documented0 off, 10/20/30 seconds |

Every threshold remains a raw setting; no automatic clinical alarm interpretation, range correction or write follows a read.

## Stored directories, files and statistics

```ts
const native = vent.api.connection();
const list = await native.getFileList({ startTimeRaw: 0, recordType: 1 });
const { data, download } =
  await native.readStatisticsFile('20261030_day.stat');
saveSummary(data, download); // All15 summary words,12x5 native aggregate words and original file.
```

`startTimeRaw` is explicitly an unsignedLE32 native word, not an implicit `Date`. The source `getFileList` request uses command 0x31 and a10-byte body: start seconds0–3, type4, five zero reserved bytes 5–9. Request type1 selects daily statistics, type2 single statistics (manufacturer documents it as temporarily unused). Response start/type are source fields, not verified request echoes or identity pins. No automatic directory paging is established.

### 0x31 native directory

| Body offset | Output |
| --- | --- |
| 0–3 | `startTimeRaw`, unsignedLE32 original seconds |
| 4 | `recordTypeRaw`, complete unsigned byte including unknown types |
| 5–9 | Complete `reservedRaw` header bytes |
| 10–11 | `countRaw`, unsignedLE16 |
| From 12, 10 bytes per row | `measureTimeRaw` unsignedLE32, `updateTimeRaw` unsignedLE32, two `reservedRaw` bytes; full row `raw` retained |
| After declared rows | Exact `extensions` |

`maxRecords` defaults 4096/hard 6553, checked before entries are allocated. The frame payload bound applies independently (default 8192 bytes). All declared rows must fit: a truncated table remains opaque with `incomplete-record-list`, or causes an explicit query error. Zero rows is a valid directory. Repeated calls create fresh lists rather than accumulating SDK mutable-list state.

The SDK subtracts the **current host timezone** from each timestamp, then formats host dates into `yyyyMMdd_day.stat` or `yyyyMMdd_HHmmss.stat`. This reader keeps the original unsigned words, `clockBasis:'device-seconds-unspecified-epoch-zone'`, and does not generate filenames from a laptop timezone. Filenames are **computed by that SDK, not transmitted in list rows**. Supply an exact caller-established filename; any reconstruction needs an explicit device calendar/timezone policy. A directory entry is not authenticated file identity or a stable snapshot guarantee.

### Source0x32/33/34 transfer

| Stage | Request | Reply |
| --- | --- | --- |
| Start0x32 | 36 bytes: UTF8 filename in 0–31, zero-padded; unsignedLE32 initial offset 32–35 =0 | At least 4 bytes, unsignedLE32 declared file size plus retained source suffix |
| Data0x33 | 4-byte unsignedLE32 absolute byte offset | Raw file bytes, no reviewed echoed offset/header |
| END0x34 | Empty | Success `packageTypeRaw===1`; full native response body retained |

`readFile(name, options?)` returns `{source,family:'ventilator',name,bytes,declaredBytes,chunks,start,end,complete:true}` only after exactly the declared byte count **and successful END**. The same canonical bounded A5 transfer engine used by other families owns allocation, chunk progress, deadlines and cleanup; only the ventilator command triplet/name body differ. `readStatisticsFile` uses that one transfer then returns `{download,data}` from the same canonical statistics decoder. Arbitrary filenames can be downloaded as raw bytes; statistics parsing is explicit and requires the reviewed layout.

Names are 1–32 UTF8 bytes, with no truncation, unpaired-surrogate replacement, NUL, control characters or filesystem path syntax. They are transport identifiers; the library does not write local files. Starting offset is always0. No cache, resume, deletion, file writing, checksum or response-offset echo verification is invented.

Transfer options: `maxBytes` default 4 MiB/hard 64 MiB, `maxChunks` default 8192/hard 65536, total `timeoutMs` default 120000/hard 3600000, caller `signal` and awaited `onChunk`. Progress `done` means all declared data bytes have arrived; it is not an END or transfer-success receipt. Only the returned download has `complete:true` after successful END. Source size is checked before a single file allocation. Each successful data chunk copies once into that allocation; no chunk history or disposable decoded-reading copy is retained. Zero-sized/empty chunks, overrun, count overflow and malformed/error responses fail visibly. On recoverable transfer failure, END is attempted; a timeout/abort/closed link may prevent it. `metadata().fileReadClosed` is null before a transfer and true only after acknowledged END, independently of transport closure. A device error retains its original native response in `ViatomVentilatorQueryError`; no failed END is labeled complete. Source signed-int size projection is available on passive `file-start` data, separately from the unsigned declared size.

### SDK139 fixed314 statistics layout

`decodeViatomVentilatorStatistics(bytes, maxBytes?)` is also available independently for saved bytes. Minimum 314 bytes, default maximum 4 MiB/hard 64 MiB. File-version/type bytes are retained as raw source values; `layout:'sdk139-fixed314'` identifies the explicitly selected reviewed parser, not auto-detected compatibility with arbitrary future files. All suffix bytes survive. No file checksum has been established, so `integrity:'not-established'`.

| Offset | Native field |
| --- | --- |
| 0 /1 | `fileVersionRaw` / `fileTypeRaw` |
| 2–9 | First 8 reserved bytes |
| 10–69 | 15 completeLE32 words: duration, usageDays, moreThan4hDays, meanSecond, spont, ahiCount, aiCount, hiCount, oaiCount, caiCount, rearCount, sniCount, pbCount, takeOffCount, llTime |
| 70–73 | Last 4 reserved bytes |
| 74–313 | 12 metric arrays, each fiveLE32 words, in the order below |
| From 314 | `extensions`, a view of the owned raw suffix; no extra file-sized copy |

`summary` exposes all 15 original unsigned 32-bit values; `sdkSummary` preserves the SDK's signed-int interpretation. Duration/meanSecond/llTime are source seconds, spont is source percent and the other fields are native day/event counts. Source spellings such as `rearCount` are preserved. Counts are **not** per-hour indices; no division by duration, zero substitution, range clamp or treatment interpretation is applied.

| Metric order | Divisor | Manufacturer selected report slot | Documented quantity |
| --- | --- | --- | --- |
| pressure, ipap, epap | 10 each | 4 each | Device-selected pressure unit |
| vt | 1 | 3 | mL |
| mv | 10 | 3 | L/min |
| leak | 10 | 4 | L/min |
| rr | 1 | 3 | Breaths/minute |
| ti | 10 | 3 | Seconds |
| ie | 10000 | 3 | Native ratio scalar |
| spo2 | 1 | 0 | Percent |
| pr, hr | 1 each | 2 each | bpm; separate source arrays |

Every metric exposes all five `raw:Uint32Array`, exact unsigned/divisor `values:Float64Array`, `divisor`, `reportIndex` and separate `sdkValues`. SDK integer metrics use `Int32Array`; scaled metrics use `Float32Array` and reproduce signed-int→float32 rounding **before** division, then float32 output rounding. For large32-bit words this differs from simply rounding the final unsigned division. No unreviewed percentile labels are assigned to the other aggregate slots. Pressure still requires a current explicit system-settings snapshot.

### Compact finite common handle

```ts
import { viatomVentilatorStatisticsDevice } from 'health-codec/local/viatom/ventilator';

const summary = createHealthApi({
  summary: viatomVentilatorStatisticsDevice(
    { respiration: true, heartRate: true, oxygenSaturation: true },
    { native: { ...selectedNativeOptions, fileName: '20261030_day.stat' } },
  ),
}).device('summary');
await summary.start({}); // One transfer, successful END and clean transport close before exposure.
const result = await summary.getRespiration(); // Complete native summary and all12x5 aggregates.
const hr = await summary.getHeartRate(); // One documented HR report slot; no second download.
await summary.disconnect();
```

Saved files use the same factory with `{bytes,source}` instead of `native`; never both. Selected getters only appear in concrete type hints. `.api.connection()` exposes complete `data` and nullable `acquisition` containing native metadata, original download and clean-close receipt. Native startup fails if END, statistics parsing or clean transport closure fails. Bytes and native options/source are snapshotted. No SDK/backend is installed or downloaded.

`getRespiration()` and selected `getProfile()` return the complete statistics object. Common `getHeartRate()` selects the SDK report HR slot2; `getOxygenSaturation()` selects SpO2 slot0. Both label `representation:'aggregate-report-slot'`, `clockBasis:'aggregate-no-timeline'`, keep the entire source metric and expose one exact unsigned value. These are aggregates, not waveform samples, durations or a fabricated sleep timeline. A common handle can be placed directly in the existing authenticated acquisition-worker HTTP/socket server; full typed arrays/source/raw/native values survive wire delivery. Backend imports remain optional.

Native download plus owned parsed raw data retain about 2*file bytes plus fixed aggregate arrays; suffix views share parsed raw storage. Progress observers can retain their own copies outside this bound. Unknown file formats remain available through raw `readFile`; no unreviewed clinical log/waveform parser is implied.

## Encrypted-session audit and explicit gate

**Audit completed; native encrypted-session access is not implemented.** `viatomVentilatorAccess` is the single frozen access descriptor, also available under native `metadata().security` and common live `getProfile().security`. It reports `encryptedSession.status:'requires-session-contract'`, `implemented:false`, `reason:'missing-explicit-bootstrap-contract'`, `nativeHandshake:false` and no encryption autodetection. A native statistics acquisition retains the same descriptor in its metadata. The audit substep is resolved; this is not a new encrypted device/firmware support claim.

```ts
import { viatomVentilatorAccess } from 'health-codec/local/viatom/ventilator';

if (!viatomVentilatorAccess.encryptedSession.implemented) {
  showAccessRequirements(
    viatomVentilatorAccess.encryptedSession.requirements,
  );
}
```

### What the pinned public SDK establishes

| Public protocol/API evidence | Established boundary |
| --- | --- |
| Manufacturer `ventilatorEncrypt(model,id)` plus global `setEncryptKey(key,token)` / `cleanEncryptKey()` APIs | SDK has an explicit bootstrap/configuration path and supports custom key/token configuration; this does not supply a caller's actual contract or material |
| Base public `doa.doa.doac()` call structure | Builds a bootstrap value, XOR-wraps it through `doaj.doaf.doad`, sends command 0xFF through `doad.ifgj.doad`; no bootstrap constants or material are copied |
| `doaj.doaf.doad/doac` public methods | Byte-wise repeating XOR wrapper/unwrapper; this is not evidence that every product's credential/token policy is interchangeable |
| Ventilator0xFF response dispatcher and `doad.ifgd` | XOR-unwrapped response has type byte 0, length byte 1, reserved bytes 2–3, key slice from 4; dispatcher installs that key and enables encrypted mode |
| `doaj.doaf.doab/doa` public crypto calls | Native helper selects `AES/ECB/PKCS5Padding`; padding/mode naming does not establish a ventilator key size, valid reply type or firmware-specific error policy |
| `doad.P` request encoding and ventilator response branches | Requests can encode encrypted payload length/CRC and handlers can decrypt selected payloads after activation; ciphertext framing alone does not declare which firmware/profile the caller has |

The SDK's dispatcher only checks a four-byte minimum before the returned-key DTO; that is **not** a sufficient independent validation policy. It does not by itself establish an expected key type/length, a safe key-length/body consistency rule, cryptographic authentication, a plaintext/error/empty-reply command matrix or session recovery/cleanup guarantees. The existing independent OxyII implementation has its own reviewed pins/auth packing and lifecycle; this ventilator profile does not silently adopt it. No caller/account/device secrets, SDK default bootstrap values, private resources or Android SDK binaries were extracted or bundled.

### Concrete implementation requirements

A future encrypted profile needs an explicit contract for the exact model, branch and firmware; caller-controlled bootstrap key/token/id policy; expected request/reply packing and returned-key validation; per-command ciphertext/plaintext/error/empty-reply behavior; bounded provider ownership/key erasure/close semantics; and independent authorized known-answer vectors. Public SDK support for a custom key/token is a possible route to establishing that contract, not a demand to use embedded defaults. No manufacturer approval requirement is inferred solely from this audit. Keep actual material in trusted host configuration rather than chat, package examples or client setup data.

Core currently accepts only the explicit plaintext profile. Unsupported security fields such as `authentication`, `createCipher`, `fileAccess`, `key`, `token`, `cipher` or `encryptedReplyCommands` are rejected **before link opening**, including own undefined/nonenumerable/symbol options. All unrecognized connection options reject rather than silently disappear. The statistics wrapper consumes only its declared root/native filename/download fields, validates them, and delegates remaining native connection fields to the same canonical validator. No compatibility alias or second option schema is introduced.

Blocked access/control commands0x01, 0x02, 0xFF arriving in a live plaintext session erase their owned copied frame/payload and fail with `access-required` before retention, clear queued events, and cancel pending queries/transfers. Such errors carry no key-bearing native response. No handshake is sent, no END acknowledgement is invented after closure and no cipher provider is invoked. Input arrays owned by the caller are not modified. Normal source error/status replies to reviewed read commands remain fully available on native query errors.

A declaration of plaintext is a caller-selected contract. Arbitrary ciphertext can resemble a valid plaintext body: **the library cannot identify encryption from length, alignment or random bytes**. This audit adds no ciphertext heuristic, silent decryption or fallback. Use this profile only with an established plaintext source; an encrypted device needs the future explicit encrypted contract.

Validation:7 new access-boundary tests +42 existing ventilator telemetry/metadata/stored regressions (49), strict literal gate/type hints and expanded authenticated worker/server checks. Coverage includes all five metadata bindings; rejected unknown/security/undefined/nonenumerable/symbol options through native/live/stored wrappers; 60 protected command/header/body combinations; active query/file cancellation; and absence of auth writers. These are synthetic implementation checks, not encrypted firmware or physical key-exchange acceptance.

Static source audit: `viatom-coverage.json#sourcePins.ventilatorAccessAudit` pins7 public protocol/API class hashes to the verified SDK archive/classes chain. Only public method call structure, layout/opcode facts and the documented cipher algorithm name were examined; arbitrary bootstrap literals/private resources were not copied. [Manufacturer public SDK API](https://github.com/viatom-develop/LepuDemo) documents the configuration entry points; the exact SDK1.3.9 source pin below remains authoritative for this implementation.

## Final selected-baseline reconciliation

The five exact model labels below all dispatch to the same source `doab.dogh` handler (registry target1328) and classic GATT manager. They are explicit SDK selections, not aliases inferred from similar names. The pinned source routing and the independent typed implementations agree:

| Selected model | SDK ID | Plaintext telemetry | Metadata/settings | Directory/files/statistics | Native encryption |
| --- | --- | --- | --- | --- | --- |
| R20 | 107 | Implemented | Implemented | Implemented | Gated; not implemented |
| R21 | 115 | Implemented | Implemented | Implemented | Gated; not implemented |
| R10 | 116 | Implemented | Implemented | Implemented | Gated; not implemented |
| R11 | 117 | Implemented | Implemented | Implemented | Gated; not implemented |
| LERES | 108 | Implemented | Implemented | Implemented | Gated; not implemented |

Final method/data reconciliation:

- Native explicit reads: INFO, version, system, measurement, ventilation, warning, state, parameters, directory, raw known-name files and parsed statistics. Eight empty-body selectors plus the separate directory and bounded start/data/END exchange remain finite; no general command writer.
- Passive native/batch data: full state/parameters/events/combined raw arrays, metadata/settings, directories/file replies, source errors and opaque unknown/truncated bodies. One bounded FIFO/source clock and shared command ownership; no invented sample clock, pressure unit, generic checksum or event severity.
- Common live factory: selected respiration, HR, oxygen, events, profile. Common finite summary factory: saved bytes or one successful-END/clean-close transfer; selected respiration, HR, oxygen, profile, with exact aggregate semantics. `.api.connection()` remains the sole native property.
- Shared transport/container/session/ring/file/worker engines remain canonical. Module imports are inert with no runtime dependency, SDK/native backend download, implicit connection, authentication, clock sync or polling.
- Source access boundary is reconciled rather than guessed: caller-established plaintext only; unknown security options reject; native encrypted sessions require the explicit separate contract above. No firmware/branch/serial authenticity, encrypted compatibility or physical acceptance is inferred from selected model ID.
- WiFi credentials/scanning/configuration, account binding, doctor mode/mask tests, therapy/alarm/settings controls, factory reset, clock writes and private/vendor-only formats remain outside this read-only health-data baseline. No unimplemented control endpoint is advertised as a data getter. Unreviewed known-name files can still be retained as raw downloads.

Closing this finite branch means that the **selected documented plaintext baseline and its explicit gates/limits are reconciled**, not that every current device firmware or encryption variant is supported. The encrypted implementation gate remains in `docs/health-codec-integration-backlog.json#priority_plan.access_followups`; physical/current-firmware/browser/Capacitor/MTU/PHY/throughput/recovery acceptance remains priority 1, last. Original127-label inventory closure remains group 15 branch9. [Current support checklist](VIATOM-SUPPORT.md).

## Familiar getters, batches and workers

| Selected mapping | Common handle | Behavior |
| --- | --- | --- |
| `respiration` | `getRespiration()` | One explicit parameter query; complete correlated native parameters |
| `heartRate` | `getHeartRate()` | One query, `Uint16Array.of(hr)`, `sourceField:'hr'`, bpm and full parameters containing separate `pr` |
| `oxygenSaturation` | `getOxygenSaturation()` | One query, full unsigned SpO₂ word in a `Uint16Array`, percent and full parameters |
| `events` | `getEvents()` | Passive FIFO of complete file/list/metadata/settings/event/state/parameter/combined/error/opaque records |
| `profile` | `getProfile()` | Static literal selected model/SDK ID/profile/limits; no native identity query |

Each data getter performs its own source query; for correlated HR/PR/oxygen/respiration use one complete parameter result. Passive events and native reads share one FIFO; query replies are separate caller-owned results. Concrete type hints expose only selected getters, exact model/SDK literals and complete native I/O.

The sole native handle is `.api.connection()`: `getFileList(request)`, `readFile(name, options?)`, `readStatisticsFile(name, options?)`, `getInfo()`, `getVersionInfo()`, `getSystemSetting()`, `getMeasureSetting()`, `getVentilationSetting()`, `getWarningSetting()`, `getRtParam()`, `getRtState()`, `read()`, `readBatch(limit?)`, `metadata()`, `stats()`, `ready`, `closed`, `close()`. Batches drain 1–256/default 64 already retained records in order, await readiness once and return [] when empty; single reads return null. No full-batch wait, independent poll, hidden prefetch or per-record read promise is introduced. Closing releases transport without asserting a physical stop: `nativeAcquisitionStopped:false`.

Host applications may own an injected link in the opt-in [acquisition-worker server](../../api/SERVER.md), exposing selected getters over authenticated HTTP/socket routes. Browser/Capacitor callers provide their authorized device binding. Raw arrays, source identities, exact/scaled values and native timestamps survive the existing wire codec. No SDK/backend download occurs at import.

## Bounds, evidence and remaining work

Payload default 8192/hard 65535 bytes; at most 64 complete frames and 64 KiB input per decoder push. Standalone data decoding rechecks the frame header/inverse/length/CRC. Per-array sample default 4096/hard 16384; queued frames default 128/hard 4096 and retained arrays default 1 MiB/hard 64 MiB. The ring charges every retained frame/payload/data/nested parameter/word/wave/suffix array; dynamic metadata strings are also charged by 2*UTF16 length (including strict/replacement/version projections). The 24-byte parameter fixture still charges104 bytes. Every metadata field owns its retained byte slice; no discarded metadata copy is allocated on the telemetry path. Fixed scratch and a caller-owned active query are separately bounded. Object overhead is not included. Overflow/framing failure/abort clears retention; close reports discarded records and partial bytes. Shared ownership quarantine prevents reuse of a link whose closure is uncertain.

Pinned [manufacturer example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) and [SDK 1.3.9 archive](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/app/libs/lepu-blepro-1.3.9.aar), SHA256 `a578425905179cf5433aa6c9323b77fe8b809e7ecd5acf91a13c81711f7cf966`. `viatom-coverage.json#sourcePins.ventilatorTelemetry` records13 telemetry class hashes; `sourcePins.ventilatorMetadata` adds 57 public metadata/request/DTO/constants/utility class hashes; `sourcePins.ventilatorRecords` adds 12 public directory/row/statistics/request/utility class hashes and the same verified archive/classes chain. Static javap inspection only; no SDK execution/linking/redistribution or private-resource/key extraction.

Validation for stored records:14 new focused main checks +75 affected framing/metadata/file/native regressions (89), expanded authenticated worker HTTP check +two regressions (3), strict literal-model/aggregate-array hints, 65536 independent statistics rows (4915200 scalar words) +65536 directory rows and 2048 list request vectors. Metadata/settings validation:13 new checks +56 regressions (69), strict public hints, 65536 independent settings rows +65536 INFO rows, 2048 request vectors and 71 public constants. Previous telemetry reference checks cover65536 parameter rows (786432 scalar-word decodes), 65536 signed waveform rows and eight query vectors. These are synthetic/reference checks, not physical device or encrypted-session acceptance.

The selected plaintext ventilator branch is reconciled and checked off. The explicit encrypted-session implementation gate remains open; native encrypted sessions remain unimplemented. Therapy, ventilation/alarm/settings actuation and reset remain outside this data baseline. Current state: [support audit](VIATOM-SUPPORT.md).
