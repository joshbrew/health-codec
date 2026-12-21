# Wellue/Viatom support audit

<!-- guide navigation -->
[All guides](../../README.md) · [Drivers](../../../src/integrations/README.md) · [Examples](../../../examples/README.md) · [API reference](../../api/API.md)

<details>
<summary>On this page</summary>

- [Implemented routes](#implemented-routes)
- [Remaining relevant model queue](#remaining-relevant-model-queue)
- [Contract and acceptance limits](#contract-and-acceptance-limits)
- [Earlier implementation notes](#earlier-implementation-notes)

</details>
<!-- end guide navigation -->

This audit distinguishes implemented selected protocols from manufacturer model labels. The pinned [manufacturer SDK example](https://github.com/viatom-develop/LepuDemo/blob/c6b54051b44bf4cbc106d03477f252e7964a0b5c/README.md) documents127 model labels. That is an inventory of SDK API labels, not127 independently implemented or physically accepted health-codec integrations. The exact source labels/constants are recorded in `viatom-coverage.json#supportAudit` for subsequent audits.

**All 15 selected Wellue model-group baselines are reconciled.** Group 15 has 9/9 branches and its original-inventory branch4/4 substeps resolved. [Original127 labels](VIATOM-MODEL-INVENTORY.md):84 named selections+42 explicit profiles=126 human source bindings, 1 separate veterinary label, 0 remaining original human implementations.38 additional SDK selections are counted separately. [BS1](VIATOM-BBSM-BS1.md) live/native/stored/source-FileContent/access scope is complete for explicit plaintext read-only operation; native BS1/ventilator encryption remains requires-session-contract, not implemented, and stored BS1 sensor decoding is unspecified. This is selected protocol coverage, not all-firmware or physical acceptance. Priority 2 retains other vendor access gates and advances to priority 3 Sleep/PAP, ResMed; physical/account acceptance stays priority 1, last.

## Implemented routes

All entries below have independent implementations, typed public I/O, raw/native fields, documented clocks/units and focused checks. They refer to explicit reviewed profiles and caller-selected/pinned devices, not every product sharing a marketing name or GATT UUID.

| Route family | Concrete current coverage | Public entry/guide |
| --- | --- | --- |
| BBSM BS1 /185 | Selected plaintext live/config/INFO/battery plus F1/F2-F4 directory/raw FileContent/native-saved finite access; source stored sensor schema unspecified; access/inventory audit complete, native encryption gated, physical acceptance deferred | [BS1](VIATOM-BBSM-BS1.md) |
| R20/R21/R10/R11/LERES plaintext telemetry+metadata/settings+stored files | Five SDK bindings, complete telemetry/metadata/directory/native transfers/fixed 314statistics, finite common aggregate getters; 5/5 resolved; selected plaintext baseline reconciled, native encryption gated | [Ventilator](VIATOM-VENTILATOR.md) |
| LPM311 | SDK78 fixed 44-byte complete lipid/raw/civil-date records, separate reported and SDK-calculated values, typed getLipids and explicit no-ACK source request | [LPM311](VIATOM-LPM311.md) |
| LEM1 | SDK27 explicit readonly battery/status queries, complete raw heat/massage settings and observed reports; no sensor-waveform/actuation claim | [LEM1](VIATOM-LEM.md) |
| VTM 20F | SDK15 passive oxygen/fullBE16 pulse/PI and full-byte one-point PPG/status, raw trailer/opaque records, typed common/native getters and bounded batches | [VTM 20F](VIATOM-VTM20F.md) |
| VCOMIN | SDK21 passive5-byte 55AA reports, correct SDK HR2 publication plus full HR1/command/raw data, typed common/native getters and bounded shared framing/lifetime | [VCOMIN](VIATOM-VCOMIN.md) |
| FHR-666(BLE) | SDK28 passive status/raw audio, exact12 bit length 15 quirk, complete native fields and typed HR/audio/events/profile; encoding/rate/channels unestablished | [FHR666](VIATOM-FHR666.md) |
| MD1000AF4 | Own SDK12 fixed profile/5500-5501duplex BLE, complete shared raw HR/serial/tail, typed common/native tools and explicit source controls over one bounded AD5 engine | [MD1000](VIATOM-MD1000.md) |
| VTM AD5 | Selected SDK50, full two HR bytes/native serial/tail, passive BLE or explicit delayed source stream controls, stable serial pins; unknown channel roles/units retained | [AD5](VIATOM-AD5.md) |
| PoctorM3102 | Selected SDK79 passive BLE, glucose/ketone/uric-acid CRLF records, Lo/Hi, full raw/minute-civil and separate SDK fallback/overflow; zero native writers | [Poctor](VIATOM-POCTOR.md) |
| PC-200-BLE / CMI_PC303 / PC-200 / QC-200 / DUAL-SPP | Explicit SDK104/122/186/187/191 BLE selections over the canonical PC300 engine; complete common/native data and selected literal model/ID hints; DUAL-SPP does not infer ClassicSPP | [Additional PC300 models](monitors/VIATOM-PC300-MODELS.md) |
| PC_300SNT / PC_300SNT-BLE / GM_300SNT / GM_300SNT-BLE | Selected SDK55/94/111/128, pinned INFOedition/identity, ECG/BP/OXY/PPG/glucose/temperature/native analytes, statuses and explicit finite controls; unknown units/invalidBCD retained | [PC300](monitors/VIATOM-PC300.md) |
| PC-100 | Selected SDK17 pinned identity/ID/INFO, BP/OXY/variable PPG/native auxiliary data, read-only BPunit and explicit cuff controls; unknown units preserved | [PC100](monitors/VIATOM-PC100.md) |
| Bioland-BGM | Selected SDK82 glucose/INFO/countdown/no-data, 55/sum-plus 2 frame, passive default and explicit clock-bearing requests; SDK1001/README1003 conflict documented | [Bioland](VIATOM-BIOLAND.md) |
| AP-20 / AP-20-WPS | Selected SDK41/100 FFB0/FFB2 duplex, all four oxygen/nasal feeds, read-only configs/battery/serial/INFO and explicit feed ACK controls, typed common/native access and bounded shared lifecycle | [AP20](VIATOM-AP20.md) |
| AOJ-20A | Selected model18 temperature/error/INFO/native history, own AA01/XOR, typed common/native data and bounded shared lifecycle; no automatic clock/deletion | [AOJ-20A](VIATOM-AOJ20A.md) |
| S2/Si native files and recordings | S2 classic/modern and three Si classic model policies, normal file identity, raw Oxy40/shared sleep data, typed finite/native tools and clean-END acquisition | [S2/Si files](oximetry/VIATOM-OXY-S2-SI-FILES.md) |
| Si hybrid automatic | Selected Si PO6/PO2/PO4 dual-service classic1D INFO38+A5 automatic typed parameters/sleep/wave/optical/XYZ; one lease, separate channel decoders/provenance and native/common tools | [Si](oximetry/VIATOM-OXY-SI.md) |
| Automatic S2 | Selected model65 E8FB/A5 plaintext parameters/native sleep, wave, optical and XYZ; one canonical engine with separate S3 policy and exact own native/common hints | [S2](oximetry/VIATOM-OXY-S2.md) |
| S3 stored sleep/files | Explicit80-header/88-trailer four-byte rows, full native summary/codes/clocks, finite sleep/HR/SpO2/activity/profile and readonly clean-END classic/A5 file acquisition | [S3 stored](oximetry/VIATOM-OXY-S3-RECORDINGS.md) |
| Automatic S3 | Selected BBSM S3/model199 A5/E8FB plaintext parameters/native sleep, wave, paired optical and XYZ; stable INFO/explicit feed mask/typed common/native tools with independent frame+byte bounds | [S3](oximetry/VIATOM-OXY-S3.md) |
| OxyII declared key-reply encrypted automatic | Explicit existing XOR key-reply/ECB-PKCS7 contract, stable INFO re-pin, full typed sensor/security/raw data, bounded serialized crypto and owned cleanup; not every firmware/key scheme | [Encrypted automatic](oximetry/VIATOM-OXY2-ENCRYPTED.md) |
| OxyII plaintext automatic | Exact nine-model OxyII feed11..14, full mask control, typed parameter/sleep/wave/raw optical/XYZ and shared bounded lifecycle; declared key-reply encrypted workflow is separate | [Automatic](oximetry/VIATOM-OXY2-AUTOMATIC.md) |
| Selected newer OxyII models | Nine exact pinned OxyII E8FB policies, stable binary INFO, raw05 IR/red/motion, typed common/native files and explicit cipher workflows; plaintext automatic feeds now implemented separately | [OxyII](oximetry/VIATOM-OXY2-MODELS.md) |
| Classic FE60 transport | Explicit classic FE60/61/62 session, 35 shared model selections, stable pins, full typed/raw/common/native optical and canonical file engine; other A5/encrypted editions remain separate | [FE60](oximetry/VIATOM-OXY-FE60.md) |
| Classic ring/overnight model selections | 35 explicit classic policies, stable scalar native INFO pins, concrete model/SDK-ID hints and canonical live/native file/common data plus explicit raw optical1C IR/red/motion demand; selected S3 baseline now separate; selected group 12 baseline complete; other firmware/radio/physical limits explicit | [Classic models](oximetry/VIATOM-OXY-MODELS.md) |
| Pulsebit/HHM4 native files | Selected pinned INFO14/list1dlc.dat/03..05, typed file/recording/manual-clock tools and compact finite acquisition with clean END/close receipts; no live claim | [Pulsebit native](ecg/VIATOM-PULSEBIT-NATIVE.md) |
| Pulsebit/HHM4 stored files | Strict17-byte index/44-byte ECG bodies, typed finite source/display/HR/profile getters; raw data, clock/provenance and native reader tools. Selected native acquisition now separate | [Pulsebit files](ecg/VIATOM-PULSEBIT-FILES.md) |
| ECN110 | Selected demand state/live/diagnosis/files plus explicit acknowledged realtime/collection controls and bounded 06/08 push/common handles; standalone status 4+extensions distinct from waveform state10 | [ECN](VIATOM-ECN.md) |
| ER/monitor typed configuration | All 23 selected policies, exact source presence/signed settings/branding/raw frames and 5 distinct monitor filter-mode policies; finite group 13 readonly audit complete | [Typed config](ecg/VIATOM-ECG-CONFIG.md) |
| ER1 axis/extra ECG selections | Six exact labels expand ECG table17->23; ER1 typed flat signed axis getAxis/getAccelerometer with raw rate/header/count and shared demand lifecycle; separate ECN demand baseline now implemented | [ER1 axis](ecg/VIATOM-ECG-AXIS.md) |
| ECG/monitor model selections | 23 exact ER1/ER2/ER3/Lepod policies including 12 additional named variants, identity pins, literal model/ID/native/common hints and shared bounded demand/file pipeline; Pulsebit/HHM4 separate | [ECG models](ecg/VIATOM-ECG-MODELS.md) |
| Oxy/OxyII | Native live SpO2/pulse/PPG/activity/status/INFO, selected file list/download/finalized readers, BLE preparation and explicit optional key-reply cipher contracts | `health-codec/local/viatom`; [overview](VIATOM.md), [cipher](VIATOM-CIPHER.md) |
| O2Ring-S HID | Selected64-byte report0 USB link, descriptor/identity/ownership/trace and reviewed USB preparation; shares payload/file machinery | [HID](VIATOM-HID.md) |
| ER1/ER2 | Selected demand ECG/HR/native metadata/config and opaque downloads, reviewed stored ECG and HR/analysis log readers/common getters | [ECG](ecg/VIATOM-ECG.md), [recordings](ecg/VIATOM-ECG-RECORDINGS.md), [logs](ecg/VIATOM-ECG-LOGS.md) |
| ER3/Lepod | Selected native demand ECG/vitals/metadata/config, explicit delta/scale policies and known-name opaque file transfers | [monitors](monitors/VIATOM-MONITOR.md), [codecs](monitors/VIATOM-MONITOR-CODECS.md) |
| PC80 | Selected native continuous/host feed, ACK/optional heartbeat/explicit clock, raw12/16-bit signals and fixed 9796-byte SCP reader/native transfer | [PC80](ecg/VIATOM-PC80.md), [native](ecg/VIATOM-PC80-NATIVE.md), [SCP](ecg/VIATOM-PC80-RECORDINGS.md) |
| Checkme LE | Four selected list types and stored500 Hz ECG/HR readers; selected INFO/native list/known-file downloads/manual clock | [LE](monitors/VIATOM-CHECKME-LE.md), [native](monitors/VIATOM-CHECKME-LE-NATIVE.md) |
| Checkme Pod | Selected pinned live/query/list profiles, raw vitals/pulse and compact native/finite source workflows | [Pod](monitors/VIATOM-CHECKME-POD.md) |
| Checkme Monitor/CheckADV and Pro live | Separate selected43-byte streams, raw ECG/pulse/vitals, explicit rates/scales and bounded native/common ownership; Pro passive profile has no invented start/stop/query control | [Monitor](monitors/VIATOM-CHECKME-MONITOR.md), [Pro live](monitors/VIATOM-CHECKME-PRO-LIVE.md) |
| Checkme Pro lists/files | Nine selected list kinds, device-user scope, INFO/native files/manual clock, stored500 Hz ECG/HR and two-second sleep points; list-derived recording names for ECG/daily-check/sleep | [lists](monitors/VIATOM-CHECKME-PRO.md), [native](monitors/VIATOM-CHECKME-PRO-NATIVE.md), [recordings](monitors/VIATOM-CHECKME-PRO-RECORDINGS.md), [names](monitors/VIATOM-CHECKME-PRO-NAMES.md) |
| LP-BP2W | Selected plaintext live/status/config-read including volume; native user/BP/ECG indexes, explicit UID-selected finite BP/HR and LP56/125 Hz ECG; raw data, typed tools and isolated import | [LP-BP2W](blood-pressure/VIATOM-LP-BP2W.md) |
| BP3 family | Selected grouped SDK plaintext native/live125 Hz+combined BP/ECG, config/status/battery, user/BP38/ECG46 indexes, ECG10/pressure138 and typed common/native/finite tools | [BP3](blood-pressure/VIATOM-BP3.md) |
| SP20 | Three selected FFF model policies, full serial+hex INFO pins, complete oximetry/wave/check/status/battery/BE16 temperature, read-only config queries and typed common/native tools | [SP20](oximetry/VIATOM-SP20.md) |
| OxySmart | Explicit model14 NUS/F0 serial+INFO, complete live SpO2/LE16 pulse/PI/PPG/status/battery/optical and typed common/native tools over canonical PC engine | [OxySmart](oximetry/VIATOM-OXYSMART.md) |
| PF10AW1 A5 branch | Five explicit E8FB/full INFO policies, typed live/config/battery/list/file access and complete finite10-header/48-trailer recording/common workflow | [A5 PF/POD](VIATOM-PF10AW1.md) |
| Classic PF/POD | 17 explicit NUS/F0 serial+INFO policies, full typed live/common/native data via canonical PC engine; separate five-model A5 branch now implemented | [PF/POD](VIATOM-PF-POD.md) |
| PC68 family | Selected PC-68B duplex FFB2 live probe/voltage/oximetry/wave, config/time, complete native directory/indexed file transfer and typed finite byte-pair/common/native handles | [PC68](oximetry/VIATOM-PC68.md) |
| PC66 family | Selected PC-66B/PC66B-VE FFF0/F0 serial+INFO policies, full raw oximetry/pulse/wave/status/optical and typed common/native tools; one canonical shared PC engine | [PC66](oximetry/VIATOM-PC66.md) |
| PC60 family | Selected plaintext six-model routing, two GATT/INFO layouts, pinned identity, full oximetry/pulse/PI/wave/status/battery/optical data, typed common/native tools and explicit stream/optional heartbeat | [PC60](oximetry/VIATOM-PC60.md) |
| BPM-188 | Selected distinct GATT/XOR read-only live pressure/state/BP/error and bounded complete two-bank history; typed selected-user common/raw tools, firmware-only identity | [BPM-188](blood-pressure/VIATOM-BPM188.md) |
| AirBP | Selected plaintext INFO/config/battery and passive pressure/state/result, strict separate frame codec and typed common/native tools; read-only setup and bounded push queue | [AirBP](blood-pressure/VIATOM-AIRBP.md) |
| BP2W | Selected plaintext live/status/config-read, F1/F2-F4 native files, BP19/ECG48 stored/common handles; isolated import shares native ownership and binary engines | [BP2W](blood-pressure/VIATOM-BP2W.md) |
| BP2 | Selected pinned INFO/live/status/raw config, F1 list/F2-F4 download, stored BP19/ECG48 readers, live/finite common getters and compact acquisition | [native](blood-pressure/VIATOM-BP2-NATIVE.md), [recordings](blood-pressure/VIATOM-BP2-RECORDINGS.md) |

The shared pieces are canonical:one protocol-parameterized command/push lifecycle for AirBP, BPM188, PC60 and strict BP2/ER request facades, one reviewed A5 file-transfer loop, one classic Checkme file/acquisition engine, one43-byte Monitor/Pro stream core, one LE/Pro21-byte ECG engine and one civil-calendar validator. Cuff user/base rows and finite native acquisition now also share canonical primitives across LP-BP2W/BP3. The PC oximetry engine now owns one reviewed AA55/data/type/native/common implementation shared by explicit PC60/PC66 and 17 classic PF/POD policies. PC68 reuses canonical AA55/scalar/wave primitives but owns its distinct query/transfer payloads. Native O(1) retention and optional owned heartbeat now share parent primitives across PC60/PC66/PC68. Vendor/device folders own family selection and public hints; unshared payloads stay local. Backends remain injected/lazy; none of these routes installs an SDK or starts background polling implicitly.

## Remaining relevant model queue

| Order | Family | Current selected scope |
| --- | --- | --- |
| 1 | BP2W | Selected baseline implemented; [guide](blood-pressure/VIATOM-BP2W.md); other firmware/control/physical limits explicit |
| 2 | LP-BP2W | Selected baseline implemented; [guide](blood-pressure/VIATOM-LP-BP2W.md); other firmware/control/physical limits explicit |
| 3 | AirBP | Selected baseline implemented; [guide](blood-pressure/VIATOM-AIRBP.md); other firmware/control/physical limits explicit |
| 4 | BP3 family | Selected baseline implemented; [guide](blood-pressure/VIATOM-BP3.md); other firmware/control/physical limits explicit |
| 5 | BPM-188 | Selected baseline implemented; [guide](blood-pressure/VIATOM-BPM188.md); other firmware/control/physical limits explicit |
| 6 | PC60 family | Selected baseline implemented; [guide](oximetry/VIATOM-PC60.md); other firmware/control/physical limits explicit |
| 7 | PC66 family | Selected baseline implemented; [guide](oximetry/VIATOM-PC66.md); other firmware/control/physical limits explicit |
| 8 | PC68 family | Selected baseline implemented; [guide](oximetry/VIATOM-PC68.md); other firmware/control/physical limits explicit |
| 9 | PF/POD oximeters | Selected baseline implemented; [guide](VIATOM-PF-POD.md); other firmware/control/physical limits explicit |
| 10 | OxySmart | Selected baseline implemented; [guide](oximetry/VIATOM-OXYSMART.md); other firmware/control/physical limits explicit |
| 11 | SP20 | Selected baseline implemented; [guide](oximetry/VIATOM-SP20.md); other firmware/control/physical limits explicit |
| 12 | Additional human ring/overnight oximeter variants | Selected baseline implemented across explicit classic/FE60/S2/S3/Si/OxyII live/file/stored/radio/key contracts; other firmware/physical limits explicit |
| 13 | Additional human ECG/monitor variants | Selected baseline implemented, including 23 model policies, ER1 axis, Pulsebit native files, ECN demand/push and typed readonly configs |
| 14 | Additional human thermometer/glucose/multiparameter candidates | All 10 original labels implemented, plus GM_300SNT-BLE; [AD5](VIATOM-AD5.md) completes this group |
| 15 | Other relevant human measurement/monitor SDK labels | Implemented selected baseline:9/9 branches, PC300 extra BLE/MD1000AF4/FHR666/VCOMIN/VTM20F/LEM1 readonly/LPM311/ventilator/BS1+original inventory; BS1 branch9 4/4 substeps resolved, native encryption gated; [inventory](VIATOM-MODEL-INVENTORY.md) |

The finite group 15 branches are tracked only in `docs/health-codec-integration-backlog.json#priority_plan`:additional PC300 BLE models (implemented), MD1000AF4 (implemented), FHR-666(BLE) (implemented), VCOMIN (implemented), VTM20F (implemented), LEM1 readonly status (implemented), LPM311 lipid data (implemented), read-only R20/R21/R10/R11/LERES selected plaintext branch (implemented, reconciled5/5; native encryption is a separate gated follow-up), and original127-label inventory closure (implemented:BS1 live/stored/access, 126 human bindings and 38 separate SDK selections). Exact typed data/routes, source rights and native lifecycle are reviewed before each branch is counted. Veterinary relevance and unavailable/unrouted/private formats remain explicit rather than becoming automatic aliases. The 38 existing SDK selections outside original127 labels, including those five PC300 additions, are enumerated separately in the [inventory](VIATOM-MODEL-INVENTORY.md). BS1/185 is not S1/64; its live and stored-source steps are complete, and final access/inventory audit are complete; native encryption is a separate requires-session-contract followup.

## Contract and acceptance limits

Exact selected firmware/branch/serial pins, permissions, transport behavior and source ownership remain part of device setup. Shared service UUIDs/model labels do not select a decoder. Native clocks, unknown fields, raw responses and device-authored diagnostics survive; no unestablished measurement validity, clinical diagnosis or UTC conversion is invented.

Whole-file integrity algorithms, additional compression/SCP/recording editions, alternate auth/handshakes/filename encodings, unestablished live-control/identity/continuity fields and undocumented payloads remain profile-specific limits. Generic opaque native file access is not a claim that an unknown body is decoded. These boundaries are retained in `viatom-coverage.json#notImplemented`.

Real hardware, current firmware, mobile/Capacitor permissions, USB drivers/native providers and sustained-throughput/recovery acceptance remain deferred to priority 1. Code/type/reference/browser-worker/server/archive checks run during implementation. The numbered ten-priority plan stays authoritative in the repository worklist; this document audits the current vendor target rather than replacing that plan.

## Earlier implementation notes

These notes describe prior increments; the current queue and table above are authoritative for present status.

Group 12 increment:the [selected OxyII stored PPG138 reader](oximetry/VIATOM-OXY2-PPG-FILES.md) and typed finite getPpg/getProfile are implemented. Native 1/2/3/4-byte words and full header/source time survive; one scalar decoder is shared with BP3 pressure. Common Oxy four-feed automatic was audited as an inherited no-op, no compatibility alias added. Common A5 demand and S3 stored sleep remain explicit next work; 11/15 groups remain complete.

Group 12 increment:[common Oxy A5 demand](oximetry/VIATOM-OXY-A5.md) is implemented across the shared35 model policies, with correct SDK12 config, typed02 parameters/native sleep, 04/05 sensor reads and native files whose finalized body stays OxyFile40. One source-specific binding uses the canonical owned demand/file engine. The inherited automatic no-op stays explicit; S3-specific stored sleep remains next.11/15 groups complete.

Group 12 increment:[S3 stored sleep/oximetry and files](oximetry/VIATOM-OXY-S3-RECORDINGS.md) are implemented with explicit80-header/88-trailer layouts, complete raw four-byte rows/summary/clocks, finite common/native tools and acknowledged clean classic/A5 acquisition. No file checksum/stage/timezone semantics are guessed. Bounded S2/Si own file bindings remain next over already known body parsers; 11/15 groups remain complete.

Group 12 selected ring/overnight baseline is now complete with [S2/Si own file and recording bindings](oximetry/VIATOM-OXY-S2-SI-FILES.md).12/15 relevant Wellue groups are implemented. Group 13 additional human ECG/monitor variants is next, followed by groups14â€“15. Unknown private authentication, other firmware/body/clock/checksum and physical acceptance remain explicit limits; the overall vendor target is still active.
