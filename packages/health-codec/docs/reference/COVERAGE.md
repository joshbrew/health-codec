# health-codec current coverage

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Native health-store source selection](#native-health-store-source-selection)
- [Pupil Labs Core local network](#pupil-labs-core-local-network)
- [Pupil Labs Neon local network](#pupil-labs-neon-local-network)
- [Empatica study data and archives](#empatica-study-data-and-archives)
- [Cloud accounts](#cloud-accounts)
- [Local Bluetooth and serial](#local-bluetooth-and-serial)
- [Mobile health stores and watch bridges](#mobile-health-stores-and-watch-bridges)
- [Research streams and processing](#research-streams-and-processing)
- [File imports](#file-imports)
- [Validation scope](#validation-scope)
- [Typed common API and expected outputs](#typed-common-api-and-expected-outputs)
- [Zepp / Amazfit Google bypass](#zepp--amazfit-google-bypass)
- [EEG / medical sensor additions](#eeg--medical-sensor-additions)
- [BITalino / PLUX local biosignals](#bitalino--plux-local-biosignals)
- [Movesense local ECG / motion / logs](#movesense-local-ecg--motion--logs)
- [EMOTIV Cortex local EEG / motion / native tools](#emotiv-cortex-local-eeg--motion--native-tools)
- [NeuroSky / ThinkGear serial and connector](#neurosky--thinkgear-serial-and-connector)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/viatom.svg" width="22" height="22" alt="Health waveform"> [Wellue / Viatom](../home-health/viatom/VIATOM-SUPPORT.md):selected Oxy/ER/PC80/Checkme/BP2 live,files and common getters,now with [Pro list-to-recording names](../home-health/viatom/monitors/VIATOM-CHECKME-PRO-NAMES.md). One civil formatter/arithmetic calendar validator;10 new/136 focused checks,types,browser-worker/native/HTTP/reference/isolated packages,no backend. Remaining family audits start BP2W→LP-BP2W;127 manufacturer SDK labels are inventoried,not claimed supported. Priority2 remains in progress.

<img src="../../assets/icons/sensel.svg" width="22" height="22" alt="Tactile force grid"> [Sensel Morph](../motion/SENSEL.md): independent USB CDC,force/label RLE,contacts and raw acceleration;typed common getters,strict native clocks and selected serial ownership/restore.32 new checks,45 regressions,515 captured frames/over5million grid cells,actual browser-worker and HTTP. No SDK/backend bundled;physical/current platforms and other controls remain.

<img src="../../assets/icons/novel.svg" width="22" height="22" alt="Insole sensor grid"> [Novel pedar/loadsol](../motion/NOVEL.md): full198-channel pedar pressure ASC and host-declared loadsol ASCII,independent per-sensor/phone clocks,typed common getters and raw native rows.25 new checks,72 focused regressions,299495 sample cells checked,browser/worker HTTP. Shared bounded file reader with Moticon;no SDK/backend. Physical/current export/native access remain.

<img src="../../assets/icons/moticon.svg" width="22" height="22" alt="Insole pressure"> [Moticon OpenGo](../motion/MOTICON.md): incremental recorded exports and passive desktop UDP,typed both-foot pressure/force/motion/COP/events,raw gaps/units/clocks and selected common getters.30 new checks,45 API regressions,public reader parity,browser-worker and worker HTTP;no SDK/backend bundled. Physical/direct SDK routes remain.

<img src="../../assets/icons/phidgets.svg" width="22" height="22" alt="Bridge and sensor inputs"> [Phidgets](../sensors/PHIDGETS.md): nine typed SDK channel families,explicit load-cell calibration,original native methods/tuples and source clocks. Lazy network-only/explicit USB SDK,bounded batched acquisition and existing worker HTTP;29 new tests,45 API regressions,actual browser and official SDK checks. No SDK/backend bundled;physical/shared multi-channel groups remain.

<img src="../../assets/icons/bertec.svg" width="22" height="22" alt="Force platform"> [Bertec force plates](../motion/BERTEC.md): exact SDK2.57 native fields,typed force/torque/activity/profile/events,UInt64 clocks and explicit channel/unit bindings. Optional isolated stdlib ctypes host with bounded reads and existing server cleanup/HTTP;25 new tests,45 API regressions,actual browser worker. Vendor DLL/driver/hardware and wider controls remain acceptance gates;no vendor runtime bundled.

<img src="../../assets/icons/metawear.svg" width="22" height="22" alt="MetaWear motion sensor"> [MbientLab MetaWear / MetaMotion](../sensors/METAWEAR.md): independent browser/Capacitor BLE,raw and packed BMI160/BMI270/BMM150,four firmware-fusion plans,temperature/battery/events and preserved native log fragments. Shared GATT lifecycle,verified config,existing worker HTTP;32 new checks,30 regressions,30 Python vectors. No vendor SDK/backend;physical,managed logging and wider native controls remain.

<img src="../../assets/icons/optitrack.svg" width="22" height="22" alt="Optical pose/analog stream"> [OptiTrack NatNet4.2](../motion/OPTITRACK.md): eight native frame sections,seven model types,exact clocks/metadata and explicit sensor bindings. Passive selected UDP/multicast,shared bounded transport and existing worker HTTP/browser parsing;27 new tests,18 Python vectors,no SDK/backend. Other profiles/active sessions and physical acceptance remain separate.

<img src="../../assets/icons/vicon.svg" width="22" height="22" alt="Optical motion/device stream"> [Vicon Tracker OSC](../motion/VICON.md): all six checked message families,typed motion/markers/centroids/device samples,explicit sensor bindings and exact frame/timecode/timetags. Shared canonical OSC/feed/UDP,existing worker HTTP and browser parsing;25 new tests,20 independent vectors,no SDK/backend. Physical and full DataStream/control/other formats remain separate.

<img src="../../assets/icons/xsens.svg" width="22" height="22" alt="Body motion stream"> [Xsens MVN](../motion/XSENS.md): independent12-layout MXTP codec,typed pose/motion/profile/events and selected built-in UDP. One canonical feed/UDP implementation shared with EmotiBit,existing worker HTTP and browser parsing;28 new checks,38 independent vectors,no backend/SDK. Physical/current sender,direct XME/MTi/DOT and additional formats remain separate.

<img src="../../assets/icons/tobii-glasses3.svg" width="22" height="22" alt="Wearable gaze and motion"> [Tobii Pro Glasses3](../motion/TOBII-GLASSES3.md): browser-native/Node22 direct WebSocket API,173 typed properties/54 actions/56 signals,selected gaze/pupil/motion/canonical events and preserved raw JSON/device clocks. Existing worker HTTP;25 new checks plus77 JSON regressions,real socket simulator and actual browser worker. No backend/SDK dependency;physical/media/current firmware acceptance remains.

<img src="../../assets/icons/ironbci.svg" width="22" height="22" alt="IronBCI32"> <img src="../../assets/icons/neuropawn.svg" width="22" height="22" alt="NeuroPawn Knight"> [IronBCI32 and NeuroPawn Knight/IMU](../eeg/SERIAL-EEG-PROFILES.md), plus <img src="../../assets/icons/biolistener.svg" width="22" height="22" alt="BioListener"> [BioListener8](../biofeedback/BIOLISTENER.md): four typed BrainFlow profiles,explicit setup policy,full native rows and unknown-unit motion. Existing isolated backend/HTTP only;18 new focused checks plus43 regressions,actual SDK playback and reverse-TCP device simulation. Physical/calibration,independent framing and native controls remain.

<img src="../../assets/icons/mentalab.svg" width="22" height="22" alt="Mentalab ExG and motion"> [Mentalab explorepy LSL](../eeg/MENTALAB.md): typed ExG assignments, motion with native units and9/13-row quaternion contracts, canonical string markers and exact publisher metadata. One shared LSL reader and existing isolated host/HTTP;25 new focused checks plus46 regressions,36 publisher probes and an actual browser worker. No bundled backend;physical/current publisher and direct hardware access remain. [SMARTING access audit](../eeg/SMARTING.md) records its pending public contract.

<img src="../../assets/icons/unisens.svg" width="22" height="22" alt="Multisensor recording files"> [Unisens recordings](../files/UNISENS.md): typed binary/CSV/XML signals, values and events; all ten declared numeric types, exact 64-bit stamps and independent entry clocks. Finite common getters, Blob inputs or optional pinned Node directory/worker HTTP; raw metadata/data and explicit calibration retained. 32 focused checks, 19 XML regressions and a forty-profile browser proof; real exporter acceptance remains.

<img src="../../assets/icons/vernier.svg" width="22" height="22" alt="Educational multisensor instrument"> [Vernier Go Direct](../sensors/VERNIER.md): ten typed native commands, six numeric layouts, complete source metadata and familiar channel-mapped getters. Event-driven Web/Capacitor BLE and WebHID, bounded queues and explicit acquisition/cleanup; raw timing/loss notices retained. 31 focused checks, browser-worker and authenticated HTTP proof; physical models, source clocks and native Node backends remain separate.

<img src="../../assets/icons/movisens.svg" width="22" height="22" alt="Wearable multisignal attributes"> [Movisens BLE attributes](../biofeedback/MOVISENS.md): 78 typed layouts, fixed buffered subscriptions and event-driven reads. Common heart-rate/HRV/EDA/temperature/activity handles retain native bytes, fields and clocks; browser/Capacitor unprotected GATT or an authenticated host link. 22 focused checks plus browser-worker/HTTP proof; pairing/security, Unisens recordings and physical acceptance remain. [HeartMath access audit](../biofeedback/HEARTMATH.md) records its export-only public route and pending format contract.

<img src="../../assets/icons/nexus.svg" width="22" height="22" alt="NeXus multisignal recording"> [NeXus/BioTrace+ EDF exports](../biofeedback/NEXUS.md): shared finite standard-file cursor,typed sensor getters and canonical TAL events;exact digital/raw/calibration data and discontinuous source clocks. Browser Blob or optional Node range-file/worker HTTP;20 new focused checks plus15 shared-pull regressions. No vendor backend;actual BioTrace/physical/live routes remain. [ProComp native access audit](../biofeedback/PROCOMP.md) records its SDK/protocol gate.

<img src="../../assets/icons/noraxon.svg" width="22" height="22" alt="Noraxon muscle and motion acquisition"> [Noraxon MR HTTP v1](../motion/NORAXON.md): typed native HTTP tools and common scalar/vector getters,exact raw JSON/text,QPC timing revisions and gap/backward diagnostics. Caller-driven acquisition through browser or existing worker/server;19 focused checks and browser proof. No vendor backend download;licensed MR/physical/CORS/throughput acceptance and direct UDP/SDK routes remain.

<img src="../../assets/icons/powerlab.svg" width="22" height="22" alt="LabChart document waveform"> [PowerLab data via LabChart8 COM](../biofeedback/POWERLAB.md): typed read-only open-document ranges and optional seven native callbacks, familiar getters, exact native/raw values and canonical comment events. Explicit isolated STA, existing host Python/pywin32 only;24 focused checks and browser/worker HTTP. Real unavailable-source gate verified; licensed app/physical acceptance remains.

<img src="../../assets/icons/biopac.svg" width="22" height="22" alt="BIOPAC acquisition protocol"> [BIOPAC AcqKnowledge NDT](../biofeedback/BIOPAC.md): 32 audited XML-RPC methods plus mixed-rate/endian TCP/UDP waveform codecs and common snapshot/waveform getters. Explicit built-in Node receiver worker, bounded buffering and owned transfers; 47 focused checks plus real browser/worker HTTP. No backend download; physical/licensed/current-source acceptance remains.

<img src="../../assets/icons/brainaccess.svg" width="22" height="22" alt="BrainAccess EEG and contact profile"> [BrainAccess](../eeg/BRAINACCESS.md): documented Mobile1.0/Kotlin2.2 LSL EEG/contact/motion profile, explicit diagnostic-mode selection and preserved source clocks/gap-provenance limits. Existing isolated inlet/worker HTTP;18 new checks plus36 DSI/TMSi regressions. Shared XML/batch/ownership implementation; no SDK/backend bundled. Direct BLE/SDK and physical/current publisher acceptance remain separate.

<img src="../../assets/icons/tmsi.svg" width="22" height="22" alt="TMSi electrical LSL profile"> [TMSi SAGA / APEX](../eeg/TMSI.md): checked Python5.3 LSL source profile, explicit typed electrical getters, full status/counter/reference rows and untouched clocks/offset evidence. Existing isolated native inlet and worker HTTP; 17 new checks plus 19 DSI regressions. One shared float32/ownership implementation; physical/current publisher and direct SDK/file routes remain separate.

<img src="../../assets/icons/neuroelectrics.svg" width="22" height="22" alt="Neuroelectrics EEG recording"> [Neuroelectrics Enobio / Starstim](../eeg/NEUROELECTRICS.md): native EASY/INFO recording import,typed EEG/motion/markers and complete raw columns/metadata. Explicit layout,finite worker-friendly streams and existing authenticated HTTP;19 focused checks plus all 65,000 vendor-demo values against independent Python. No backend;live NIC and physical/current variants remain separate.

<img src="../../assets/icons/dsi.svg" width="22" height="22" alt="DSI LSL EEG profile"> [Wearable Sensing DSI](../eeg/DSI.md): checked vendor-linked dsi2lsl float32 profile,exact UID/reference/channel XML,owned full raw rows and typed EEG/optional trigger events. Existing isolated native inlet and worker HTTP;19focused checks including actual liblsl. Direct TCP/SDK access,current publisher and physical acceptance remain separate.

<img src="../../assets/icons/brainproducts.svg" width="22" height="22" alt="RDA EEG stream"> [Brain Products / BrainVision RDA](../eeg/BRAINPRODUCTS.md): independent selected float32/signed16 TCP EEG,channel resolution,full native markers and block-local clocks through familiar typed getters. Existing worker/authenticated HTTP;no amplifier SDK,LSL or BrainFlow backend required.35focused checks plus ten independent reference vectors;physical/current Recorder acceptance and native impedance/state payloads remain separate.

<img src="../../assets/icons/plux.svg" width="22" height="22" alt="PLUX native acquisition"> [PLUX SDK](../biofeedback/PLUX.md):isolated host-supplied SDK1.10 live acquisition and finite stored replay,raw ADC/sequence batches,mixed-rate freshness masks,typed native events/sensors/session metadata and common worker HTTP. Eight explicit controls now include terminal reset and typed SDK receipts. Actual Win64 declarations verified;physical,parameter/stimulation and OpenSignals TCP gates remain.

<img src="../../assets/icons/emotibit.svg" width="22" height="22" alt="Multisignal Wi-Fi and OSC"> [EmotiBit Wi-Fi/OSC](../biofeedback/EMOTIBIT.md):independent selected pairing/keepalive/explicit controls,passive native/OSC UDP and common worker HTTP. Typed firmware sidecars expose declared units,rates and calibration/setup;23 native signal tags,20 OSC patches and canonical native events. Physical/custom-firmware acceptance pending.

<img src="../../assets/icons/gazepoint.svg" width="22" height="22" alt="Gaze and pupil tracking"> [Gazepoint](../motion/GAZEPOINT.md):independent Open Gaze TCP/XML through2021:66 native fields,43 GET/36 SET controls,typed biometrics/pupil/gaze,UPDATE events and optional tracker pin. Existing worker HTTP;no SDK download;physical/Control/firmware acceptance pending.

<img src="../../assets/icons/astm.svg" width="22" height="22" alt="Laboratory interfaces"> [Laboratory ASTM](../clinical/ASTM.md),[Atellica reports](../clinical/ATELLICA.md) and [cobas c311](../clinical/COBAS-C311.md): shared bounded message acquisition and source-specific typed fields (Atellica73,c31183),including QC/calibration/queries and c311 absorbance. Explicit passive/ACK-policy receivers,owned raw frames and existing worker HTTP;no SDK download;physical/site acceptance pending.

<img src="../../assets/icons/nonin.svg" width="22" height="22" alt="Pulse oximetry"> [Nonin serial](../home-health/NONIN.md): independent OEM III formats1/2/7 plus7500/7500FO ASCII pulse/SpO2,header text and native markers. Typed common handles,shared port ownership and explicit UART settings;existing worker HTTP,no SDK download;physical/cable/firmware acceptance pending.

[WFDB waveform files/native annotations](../files/WFDB.md) cover all ten uncompressed stored formats plus null signals, exact counts/masks/raw bytes, explicit calibration, multirate and segment parts, checksum passes and compact annotation logs. FLAC508/516/524 and both AHA clocks are available through explicit routes; actual export/clinical acceptance remains separate.

Structured compact/AHA writing and byte-exact annotation export use bounded streams; the optional Node sink publishes completed files without replacing existing data. [Export workflow](../files/WFDB.md#annotation-writing-and-byte-exact-export).

[ARRUS ultrasound RF/IQ](../imaging/ARRUS.md) adds an independent browser/worker binary bridge and optional TCP/verified-TLS/Python host-output route. Six dtypes, explicit axes, typed native context/probe/TX/RX hints and bounded copy/release/threading; actual ARRUS hardware/GPU acceptance remains pending.

[IHE PCD-01/WCM](../clinical/IHE-PCD.md) now projects device observation hierarchies, all 20 native OBX fields, 14 waveform attributes, exact counts/rational clocks and report-once metric selection. Built-in TCP/verified TLS, host-approved2.6 ACK and worker HTTP are synthetically tested; full profile/site/device/clinical acceptance remains separate.

[SDC/BICEPS](../clinical/SDC.md) now has 255 generated expected type shapes, 54 message roots, read-only query/subscription gateway, exact lexical/raw data and explicit reset observations. Optional sdc11073 3.0.0 stays outside consumer dependencies; its upstream excludes clinical routine/products/studies. Synthetic TLS/worker HTTP is accepted; physical/profile/SDPi conformance remains.

[OpenICE read-only DDS gateways](../clinical/OPENICE.md) add39 typed IDL definitions/13 topics, per-reader selection and bounded caches, exact sample metadata, Unicode/float32 preservation and an optional native process. Typed common getters and grouped `takeAll` compose with the existing worker server; vendor/site/physical acceptance remains pending.

[BIDS metadata/provenance](../files/BIDS.md) adds 451 schema definitions/441 field hints, explicit dataset inventories, strict bounded JSON, root-to-leaf sidecars, per-key origins and inert linked-dataset descriptors. Image payloads remain in selected readers; full validator and producer acceptance remain pending.

[MRD2.2.1 Yardl streams](../imaging/MRD.md) add all 22 variants, noise covariance, 83 schema definitions, lossless64-bit JSON values, bulk typed arrays and optional file/TCP workers. Independent from earlier ISMRMRD; no Python, YAML, HDF5, reconstruction or backend installation at runtime.

[Typed ISMRMRD XML](../imaging/ISMRMRD-XML.md) covers all 36 pinned experiment types and native image MetaAttributes, plus explicit typed projections and encoding-space selection. Preserves raw bytes and extensions with bounded dependency-free parsing; not a general XSD validation service or clinical interpretation.

[ISMRMRD HDF5 containers](../imaging/ISMRMRD-HDF5.md) add established compound/VLEN records, all 8 image datatypes, arrays, XML/config bytes and fixed-header reads. Optional owned Python/HDF5 process checks actual VLEN allocations and file/chunk/catalog/output budgets; Windows synthetic native acceptance only. Base JS imports stay dependency-free.

[ISMRMRD raw MRI streams](../imaging/ISMRMRD.md) add established fixed headers, raw complex readouts, trajectories, all 8 image/array datatypes, waveforms and native config/XML/text messages. Bounded mixed imaging handles and actual file/TCP workers use only built-ins. The HDF5 route is separately implemented; [typed XML](../imaging/ISMRMRD-XML.md) is separately implemented; [newer Yardl MRD](../imaging/MRD.md) is implemented separately; scanner acceptance remains pending.

[NIfTI native files](../imaging/NIFTI.md) add single/pair NIfTI-1/2, all 16 stored datatypes, exact bigint metadata, explicit scaling/affines and finite typed imaging handles. Plain-file range reads and explicitly bounded built-in gzip run in an optional owned Node worker. Binary128 stays opaque; BIDS/MRD and real scanner-file acceptance remain separate.

[MRI/ultrasound coverage](../imaging/IMAGING.md) now includes an independent [OpenIGTLink](../imaging/OPENIGTLINK.md) IMAGE/TRANSFORM/opaque codec with header1/2, CRC64, protocol3 metadata, 8 pixel types and partial-volume fields. The optional Node reader/demos use existing owned byte ports/workers with zero extra backend dependencies. Independent wire/TCP/worker checks pass; raw k-space/RF/IQ, exact vendor/model access and clinical calibration remain separate.

[DICOMweb](../imaging/DICOMWEB.md) adds read-only native search/metadata/instance/frame/bulk retrieval and all 34 JSON VR shapes. 37 new checks plus 100 selected clinical/common regressions pass, including actual synthetic HTTP/gzip/worker checks. Live PACS, rendering/STOW/DIMSE and pixel/waveform decoding remain separate.

[Clinical Bulk Data](../clinical/BULK-DATA.md) adds a STU2 GET subset and explicit Epic Group profile, typed job/file handles, bounded demand-only polling and raw NDJSON streaming. 34 new checks plus 66 selected clinical/common regressions pass. Actual site/group/scopes and newer-IG/attachment features remain explicit gates.

[HL7 v2 ER7 / MLLP](../clinical/HL7-V2.md) includes lossless parsing/framing, explicit original/enhanced ACK policy, audited v2.5.1 general ACK/native ERR handling and a separate bounded TCP/verified-TLS route. Synthetic socket/mutual-TLS/worker and strict consumer checks pass; site profiles, actual durability and patient/device mapping remain explicit host work.

[Clinical interoperability](../clinical/CLINICAL.md) adds typed [FHIR R4](../clinical/FHIR.md) read/search/history, [SMART](../clinical/SMART.md) authorization/refresh/backend assertions and demand-only token caching, plus an [Epic standards entry](../clinical/EPIC.md). The 146 resource types/680 definitions are expected schema types, not 146 Epic APIs. 33 new checks and 17 focused common regressions pass; actual EHR/site access remains pending.

[BrainAlive](../eeg/BRAINALIVE.md) and [AAVAA V3](../eeg/AAVAA.md) add independent bounded notification codecs and typed common host-source handles without invoking the audited problematic native drivers.28 focused byte/framing/lifecycle/worker checks pass. These are codec/host-bridge routes; direct radio setup and physical/firmware/platform acceptance remain pending.

[OYMotion gForce](../motion/OYMOTION.md), [Enophone](../eeg/ENOPHONE.md) and [Synchroni EEG/ECG](../eeg/SYNCHRONI.md) add nine native model profiles:14 unit checks and nine actual SDK5.23 synthetic playback checks pass. First-device discovery, paired Bluetooth Classic and exact vendor Bluetooth identifiers remain distinct workflows. Known upstream sample/timestamp omissions and physical/runtime acceptance are recorded per guide.

[ADS1299](../sensors/ADS1299.md) adds independent signed raw SPI-frame decoding and a bounded common host-source adapter. 13 checks/24 independent Python vectors pass; live SPI transport and physical calibration remain separate work.

[Galea](../eeg/GALEA.md), [fourteen ANT Neuro models](../eeg/ANT-NEURO.md) and [PiEEG](../eeg/PIEEG.md) add16 exact native profiles.20 unit checks +16 actual SDK playback checks pass; PiEEG original signed ADC access and proprietary/physical/control gates remain explicit.

[Muse S Athena](../eeg/MUSE-ATHENA.md) adds the SDK5.22+ model with all three native presets, raw optics via `getNirs`, and explicit omitted-wire/active-emitter/physical limits.

[Direct Shimmer3/3R SDK adapter](../biofeedback/SHIMMER-SDK.md) adds 19 focused checks, including two actual pinned SDK clients over scripted transports. Host SDK/transport ownership and physical/platform gates remain explicit.

[Shimmer3](../biofeedback/SHIMMER.md) adds six SDK-native metric groups, required SPP selector, version floor, rate provenance and native playback checks. The 5.22 ABI break is handled explicitly. The separate 3/3R SDK adapter is implemented; Verisense/dock and independent wire decoding remain pending.

[Delsys Trigno](../biofeedback/TRIGNO.md) adds all four modern/earlier TCP layouts, both byte orders, 26 typed read-query families and independently streamed common port mappings. 40 new checks +106 selected regressions pass, including actual BrainFlow/liblsl/gateway checks.

[SNIRF](../files/SNIRF.md) adds stable1.0/1.1 optical/auxiliary/stimulus readers and bounded native extension access; 17 main +10 actual HDF5/worker checks pass. Vendor-file/browser acceptance remains explicit.

[NIRS/fNIRS](../optical/NIRS.md) adds exact-UID NIRx/Artinis LSL mappings with explicit optical quantities, units, wavelength/optode geometry and original raw batches. 16 semantic tests and two actual liblsl/browser-gateway tests pass; physical/vendor acceptance remains pending.

[Extended Polar local coverage](../wearables/POLAR.md): typed ECG contact/pacing tags, irregular PPI, gyro/magnetometer, scalar streams and optical/status metadata; 26 new checks plus 33 regressions pass.

[Huawei Health Service Kit](../wearables/HUAWEI.md) now supplies 23 public-spec native cloud reads, 104 data types/454 field names, 14 common getters, scoped OAuth, poll snapshots and enterprise notifications. Live app/account/region/model access remains a gate.

[Popular consumer ecosystem audit](CONSUMER-COVERAGE.md) lists watch/ring/health-store routes, concrete gaps and source-specific limits. Shared platform access is distinguished from direct vendor implementation.

The [short workflow guide](../start/QUICKSTART.md) covers common local/remote `start`, named getters and streams, plus typed source-specific `command` operations. Local native clients remain available through `.api`; remote commands require an explicit host allowlist. The [HTTP/socket server](../api/SERVER.md) preserves original payloads and supports dedicated worker hosting.

Updated **2026-10-23**. This lists implemented API coverage and its actual validation,
not certification of every device/model supported by an underlying protocol/SDK.
The package is independent, private and unpublished. The base JavaScript/TypeScript
package has zero third-party runtime dependencies; optional native packages have
their own dependencies and external SDK requirements.

## Native health-store source selection

[Health origins](../api/HEALTH-ORIGINS.md) adds exact native publisher selection, capability checks, scoped history/changes/deletion checkpoints and bounded observations of actual page provenance.52 focused JS/store/common checks, 16 Android native tests and three actual app bridge checks pass. The official fake lacks filtered change-token behavior; its documented override validates our request/response contract. HealthKit source predicates are implemented but Xcode/Apple-device validation remains pending.

## Pupil Labs Core local network

[Core](../motion/PUPIL-CORE.md): nine native Remote operations, 16 typed notification subjects, annotations/custom forwarding, optional direct publishing and independent MessagePack/IPC contracts for gaze, pupil, fixation, blink, surfaces, frames, logs and notifications. Common getters and actual optional ZeroMQ/Node-worker acquisition plus bounded gray/BGR projection, explicit6mode planar YUV profiles and opt-in JPEG workers pass 64focused checks. Real browser workers verify5raw/JPEG images and 42independent YUV vectors; source profiles are explicit and display color policy is caller selected. Exact native Pupil Time and camera bytes survive. Physical Capture/Service/plugin/recording/clock/throughput acceptance remains pending; direct browser ZeroMQ uses the existing host gateway.

## Pupil Labs Neon local network

[Neon](../motion/NEON.md): all 11 native HTTP methods, status WebSocket, six gaze variants, eye events, IMU protobuf, SDP/RTP/RTCP and exact clocks. Optional Node RTSP/UDP, time echo and workers expose typed getGaze/getPupil/getEvents/motion/encoded video/audio.107focused checks plus shipped streaming decoder/real cropped browser H264 pixels without RTP markers pass. Explicit NAL/progressive AVC access-unit assembly preserves native packets/clocks and loss records with typed SPS/PPS/slices and bounded IDR recovery. AAC-LC/hbr audio units now include negotiated ASC, aggregation and bounded fragments; 68audio-focused checks plus real browser decoded-reference samples/native worker HTTP pass. Opt-in streaming PCM adds 22lifecycle checks, split/grouped output provenance, explicit unrepresented inputs and shipped browser9216 sample equivalence (90focused checks this pass). Browser-native WebSocket RTSP now composes with these handles, with one shared RTSP parser, exact source clocks, bounded queues and confirmed TEARDOWN; 98focused checks plus real browser and authenticated worker HTTP pass. Physical/current firmware and throughput remain separate; RGBA/PCM decoding uses explicit optional host WebCodecs; Core has its own image pipeline.

## Empatica study data and archives

[Empatica](../biofeedback/EMPATICA.md): six E4 archive sensor files, EmbracePlus Avro raw families, all 30 published biomarker schemas, nine report families plus metadata/demographics, finite typed common handles and shared recording workers. Read-only host-authorized study object access includes conditional ranges, an optional AWS SDK host example and bounded checkpoint polling. E4 collection software was retired in 2025; no live E4/BLE or approved EmbracePlus REST/account access is claimed. Independent Avro fixtures, Node workers and storage/wire checks pass; real study recordings/accounts/hardware remain unvalidated.

## Cloud accounts

| Integration | Implemented coverage | Validation/access limits |
| --- | --- | --- |
| [Withings](../health-services/WITHINGS.md) | 25 implemented operations within a 63-operation audit: measurements/objectives, activity/intraday, workouts, sleep, ECG/stethoscope recordings and signals, devices/goals, subscriptions/event logs; optional contracted profile/survey/raw PPG/accelerometer/device-feature reads | Synthetic wire responses and actual SQLite workers; no real OAuth account, device or contracted route tested |
| [Oura](../wearables/OURA.md) | All 75 schema operations implemented: 18 data collections plus identity, all single-document reads, latest HR/battery, subscription CRUD/renew, OAuth, events/deletions and separate public sandbox | All 18 public generated-data collections and both latest queries passed. All 16 sandbox by-ID reads returned upstream HTTP 500. Real OAuth/scopes/subscriptions and rings unverified |
| [WHOOP](../wearables/WHOOP.md) | All 13 consumer/migration/revoke operations: cycles/strain, recoveries, sleep, workouts, body/profile, relationships/mapping; six event types/logs, exact updates/deletions, quota-aware polling. Separate partner token, requisition/service-request/document reads and binary-transport hook | Synthetic OAuth/wire/HMAC and actual SQLite workers. Partner helper/transport fixtures only. Four partner workflow writes explicitly excluded; no real WHOOP OAuth, contract, document download or device tested |
| [Garmin Business account controls](../wearables/GARMIN-BUSINESS.md) | Six public logical operations: PKCE code exchange, rotating tokens, opaque identity, actual user permissions and explicit registration deletion; two account-control snapshots | 20 synthetic/real-SQLite-worker tests. No live Business app/consent or sensor-feed/callback/history/export coverage; approved data reference remains gated |
| [Concept2 Logbook](../health-services/CONCEPT2.md) | All 11 data GETs: profile/results/details/strokes, explicit CSV/FIT/TCX export and six public catalogs; four polling branches, OAuth/personal bearer, incremental GMT updates and authenticated exact-object rechecks. All 23 operations/170 unique sample field paths audited | 32 synthetic/provider/real-SQLite queue checks. Six public catalog URLs read anonymously, including empty current-root and ignored page-size quirks. Private OAuth/PKCE, result/stroke/export data and physical PM unverified; callbacks untrusted |
| [Intervals.icu](../health-services/INTERVALS.md) | 70 read operations: wellness/HRV, activity streams/analysis, calendar/library, settings/routes/gear and explicit exports. 14 default polling branches plus opt-in streams, bounded adaptive date windows, API-key/OAuth/S256 and exact rechecks. All 149 operations / 111 schemas / 2,310 schema field entries audited | 37 focused checks with real encrypted SQLite workers, raw irregular/secondary streams, windows/restarts/quotas and exports. Build/public declarations/offline example pass. Authenticated live access, OAuth, exports, filter serialization and devices unverified |
| [Ride with GPS](../health-services/RIDEWITHGPS.md) | 24 read operations: own raw trips/routes/cues, server-watermark sync, collections/pins/events, explicit org content, task diagnostics and GPX/TCX/FIT/KML exports. Six default/two opt-in organization branches; all 61 schema operations/41 schemas/405 field entries audited | 29 focused real-SQLite/synthetic checks, strict build/consumer types and offline example pass. Authenticated live OAuth/state/S256, tracks/exports, sync/pagination and org entitlements unverified; HMAC hints provide no signed freshness |
| [User-owned Nightscout](../home-health/NIGHTSCOUT.md) | Five health-data collections, 23 concrete v3 read routes, 10 explicit earlier reads, two derived v2 reads, subject-token/JWT sessions, CSV/XML and optional Socket.IO hints; all 29 schema operations/52 schemas audited | 34 focused checks, actual encrypted SQLite and actual Socket.IO 4.8.3 loopback (mounted path, partial grant, forced reconnect). Real Nightscout/MongoDB, uploader/CGM, credentials/proxy/CORS unvalidated; no snapshot/gap-free mirror or treatment/control writes |
| [Google Health / Fitbit](../health-services/GOOGLE-HEALTH.md) | All 12 own-account read templates / 39 stable read types, opt-in beta skin temperature, native ECG/HRV/sleep/nutrition/units/source clocks, rollups/TCX, durable window manifests; separate eight project-admin calls and signed webhook hints. All 27 v4 methods/151 schemas/601 property entries audited | 32 focused synthetic/real-SQLite/ECDSA checks; actual Google public keyset imported. No live OAuth/scopes/server data/TCX/beta or actual Google callback validated. Guide/schema scope discrepancies recorded. Arbitrary callback range jobs require host queue integration |
| [Suunto Cloud](../wearables/SUUNTO.md) | 20 reads (16 JSON/four file routes), 37 workout selectors, 24/7 activity/sleep/recovery/stats, libraries/diagnostics, confidential OAuth and HMAC hints. All 32 operations/10 API groups/110 schema entries/278 fields audited | 34 focused synthetic/real-SQLite/HMAC checks, build/public declarations and offline example pass. Live partner/product/token/extensions/files/watch/callback acceptance pending; public timestamp conflicts and coarse grants documented |
| [TrainingPeaks](../health-services/TRAININGPEAKS.md) | 35 JSON/two upload-log reads, 14 polling branches, 43 documented sensor channel names, strength/wellness/nutrition, selected coach athletes and structured FIT/ERG/MRC/ZWO/JSON; 51 indexed operations/83 wiki pages audited | 36 focused synthetic/real-SQLite checks plus strict build/public declarations and offline example pass. Partner approval/live scopes, Premium behavior, route conflicts and delivery security still need validation |
| [Biostrap / Sensor Bio](../wearables/BIOSTRAP.md) | 21 JSON reads, 14 current polling branches, org keys/coarse OAuth, HTTP/2 transport, SDK token backend bridge and explicit earlier EVO raw export. All 33 current operations/97 schemas/344 fields plus earlier 25 paths/90 schemas audited | 44 focused checks: 35 API/encrypted SQLite and nine actual TLS HTTP/2, plus build/public consumers/offline example. Both vendor hosts negotiate h2 without account requests. Two retired streams default off; newer-device raw data, actual app entitlements/OAuth and physical data remain pending |
| [Dexcom](../home-health/DEXCOM.md) | All six v3 JSON reads and polling branches; confidential rotating OAuth, client-scoped identity, US/EU/JP/sandbox, upload-watermark backfill, raw clocks/status and optional TLS1.3 transport. All eight operations/21 schemas/128 fields audited | 40 focused checks:32 API/actual encrypted SQLite and eight real TLS1.3 loopback, plus build/public consumers/offline example. Actual app approval, OAuth, regional/physical data remain pending |
| [Cronometer exports](../health-services/CRONOMETER.md) | Eight schema-neutral CSV categories, recipe JSON with exact source text, lazy/streamed readers and optional browser/Node worker batches; explicit host ownership/staging | 32 focused parser/stream/policy/actual Node worker checks, build/types/offline example pass. No current real export layout validated; organization partner API contract and native nutrition remain gated/incomplete |
| [MyFitnessPal](../health-services/MYFITNESSPAL.md) | Nine typed JSON reads/five polling branches, 13published models/80 fields, explicit controls and three CSV export categories; all 77indexed pages/19operations audited | 27 focused API/SQLite/worker checks plus 32 changed-CSV regressions and build/types/example pass. Existing approved client only; authenticated/current export compatibility pending |
| [Wahoo Cloud](../health-services/WAHOO.md) | All 11 read-only health/training GETs: profiles, workouts/results, power zones, plans/routes and relationships; six polling branches, explicit FIT/plan files, token lifecycle and shared-token callback hints. 28 REST operations audited | 30 synthetic Wahoo/purge checks with encrypted SQLite workers. No live OAuth/files/hardware or production approval; plan/route access limits and unsigned-freshness callbacks documented |
| [Strava direct app](../health-services/STRAVA.md) | 20 own-account read routes, 11 stream channels, route exports, OAuth/refresh/revocation, explicit subscriptions and signed events; all 31 schema operations/60 models audited | 30 synthetic tests. Transient client without durable engine/polling; production use restrictions and signing-secret provisioning documented; no live app validated |
| [Garmin Personal](../wearables/GARMIN-PERSONAL.md) | 26 documented GETs plus key/token exchange; 23 scheduled data branches, explicit activity-ID details/workouts and bounded original-file hook | 23 synthetic tests with actual SQLite workers. Live token/settings/subject HTTP200; other live data/history/downloads/expiry/quota behavior and Business/native APIs unverified |
| [Polar AccessLink](../wearables/POLAR-ACCESSLINK.md) | 61 schema operations plus OAuth; 17 data branches for exercise/route/samples, physical/activity/continuous HR, sleep/recovery, cardio/SleepWise and biosensing ECG/temperature/contact/SpO₂; exact signed events/logs, explicit registration/admin/earlier consumption and FIT/GPX/TCX host hooks | 21 synthetic tests with actual SQLite workers and full route matrix. PKCE acceptance, real app/consents/retention/events/exports and devices unverified |

Cloud coordination supplies verified owner/participant/subject binding, host
authorization, OAuth S256/state and token rotation, durable pagination/reconciliation,
shared quotas/retries, exact-object event queues/watermarks, diagnostics and a
worker-owned AES-GCM/SQLite store. Data and storage contracts are JSON/object based;
a MongoDB store is not implemented. Partner health workflows remain separately
authorized server services, not consumer-account access.

Garmin Business [account controls](../wearables/GARMIN-BUSINESS.md) are implemented; its sensor feeds remain approved-reference gated. [Strava](../health-services/STRAVA.md) is implemented as a separate transient own-account client, with current use restrictions documented. [Wahoo](../health-services/WAHOO.md) now adds the approved-app cloud provider; [Concept2](../health-services/CONCEPT2.md) now adds Logbook reads and exact-object reconciliation; [Intervals.icu](../health-services/INTERVALS.md) adds own-account training/wellness and recorded streams; [Ride with GPS](../health-services/RIDEWITHGPS.md) adds route/trip sensors and server-watermark sync; [Nightscout](../home-health/NIGHTSCOUT.md) adds user-owned glucose/log/profile acquisition and optional live hints; [Google Health](../health-services/GOOGLE-HEALTH.md) adds current Fitbit cloud migration and typed data/window acquisition; [Suunto](../wearables/SUUNTO.md) adds workouts/37 extension selectors, 24/7 samples and libraries; [TrainingPeaks](../health-services/TRAININGPEAKS.md) adds sensor/strength/wellness/calendar acquisition and explicit coach targets; [Biostrap / Sensor Bio](../wearables/BIOSTRAP.md) adds current-domain biometrics/sleep/activities, selected-member polling and built-in Node HTTP/2; [Dexcom](../home-health/DEXCOM.md) adds all six official glucose/event/device reads, upload-watermark polling and built-in Node TLS1.3; [Cronometer exports](../health-services/CRONOMETER.md) now add permitted file acquisition; its partner API remains gated. [MyFitnessPal](../health-services/MYFITNESSPAL.md) now adds typed existing-partner cloud and file reads. Work is proceeding through the user-requested output-typing/common-device-lexicon pass before the next vendor increment; Personal cloud and independent FIT imports remain implemented. The subsequent backlog is the dated [cloud inventory](../../../../docs/cloud-integration-inventory.json):
Approved nutrition/Libre routes
and other documented candidates. Brands/aggregators in that inventory are a backlog,
not implemented support. Apple Health/Google health stores are native routes below.

## Local Bluetooth and serial

[Common local handles](../api/LOCAL-API.md) now bind standard BLE heart rate, all five
Bangle companion streams and explicitly labelled threaded serial blocks to
`setup`/named getters/`stream`/`disconnect`. A reusable typed callback bridge
retains source-specific connections, native results and ACK credits with count
and byte bounds. Twenty-one local bridge tests plus 27 existing common API/source
regressions pass, including the actual watch companion in a controlled runtime
and actual Node acquisition/filter workers with a synthetic port. Physical
devices and browser/native radio validation remain pending. Other local families
below retain their native APIs; dedicated common-handle bindings remain backlog.

| Branch | Implemented data | Validation/access limits |
| --- | --- | --- |
| Standard heart-rate GATT | UINT8/UINT16 BPM, sensor contact, accumulated energy, every measured RR interval | Synthetic protocol/lifecycle tests; no physical monitor tested. RR is never fabricated from BPM |
| [Standard medical/fitness GATT](../sensors/STANDARD-BLE.md) | Blood pressure, intermediate cuff pressure, weight/BMI/height, spot/continuous SpO₂/PR; indoor bike, treadmill, cross trainer, rower, stair climber and step climber | 11 characteristic formats, features/status/units and explicit current/compatibility layouts; browser simulations passed. Proprietary device services and physical models unverified |
| [Polar PMD](../wearables/POLAR.md) | Raw/tagged ECG, irregular PPI, raw/compressed motion/scalars, wider PPG and separate optical metadata; advertised settings and explicit SDK mode | Synthetic protocol/Capacitor/wire checks and existing browser-worker replay. Location/derived/offline/native-service combinations and physical acceptance remain |
| [Bangle.js companion](../wearables/BANGLE.md) | Raw/firmware-filtered PPG, HR/confidence, accelerometer, magnetometer/heading, pressure/temperature/altitude; explicit foreground watch protocol | Exact companion source exercised on synthetic platforms and browser workers. Raw PPG advertised conservatively for Bangle.js 2; actual Espruino/physical watch/radio/battery unverified |
| Web Serial | Existing raw interleaved/DSP worker plus new vendor framing/packet worker for the declared device profiles below | Actual existing browser simulation and real worker/serial-boundary fixtures. Physical ports, firmware variants and sustained hardware throughput unverified |

Medical BLE output retains original flags/calendar/user slots, errors and special
numeric values. Fitness metrics retain speed/cadence/power/resistance/energy/pulse
and machine-specific fields. No treatment or fitness-machine control is added.
The optional native Capacitor BLE transport below plugs into the same factories;
its emulator bridge evidence remains separate from physical sensor validation.

### Native Capacitor BLE and independent device profiles

The [optional native BLE binding](../sensors/CAPACITOR-BLE.md) now supplies explicit permissions,
chooser scanning, owned connections, reads/writes/notifications, actual service
discovery, negotiated MTU reads, ordered UART fragments, timeouts and late-operation
quarantine. It works with existing HR/medical/Polar/Bangle factories and the new
profile API. Android native/plugin compilation and three actual bridge smoke tests
passed. Physical radio/MTU/sensor behavior and iOS builds remain unverified.

[23 profile selectors](../sensors/DEVICE-PROFILES.md) independently cover nRF5x/single-ended,
ADS131M08/Arduino text, MAX3010x, MPU6050, BME/BMP280, FreeEEG16/32/optical/128,
Cyton/Daisy, Cognixion ONE, HEGduino V1/V2, Statechanger, Peanut, Blueberry/2,
Espruino, Muse and both declared Ganglion firmware families. Browser/native BLE,
bounded decode workers and worker-owned Web Serial share per-session codecs.
Raw counts/counters/status/logs/clocks are retained; DSP calibration/timing is explicit.

The [migration checklist](../../evidence/coverage/device-migration-coverage.json) records every old family,
wire contract and validation limit. Firmware ambiguities are explicit settings;
Peanut's undocumented envelope is not guessed. No old runtime/SDK is imported.
All profiles remain physically unverified, and unsupported firmware/control/flash
operations are documented. BrainFlow/LSL remain separate acquisition routes.

## Mobile health stores and watch bridges

| Branch | Implemented data | Validation/access limits |
| --- | --- | --- |
| HealthKit | HR/resting HR, steps, active energy, body mass, sleep, blood oxygen, respiratory rate, HRV SDNN; history/changes metadata and deletions | Swift bridge source implemented; Xcode and Apple platform validation pending. HealthKit read permission remains intentionally unknown |
| Health Connect | HR/resting HR, steps, active energy, weight, sleep, oxygen, respiratory rate, HRV RMSSD; history/change tokens/deletions | Android emulator bridge/permission checks and official synthetic SDK record tests passed. No physical phone/source-app history validated |
| [Wear OS / Android](../wearables/WEAR.md) | Foreground watch-to-phone bridge; accelerometer, linear acceleration, gyroscope, magnetometer, pressure and HR estimates where available | Native builds, queue/ownership/permission tests and emulator accelerometer passed. Physical watch/paired Data Layer/battery unverified |
| Samsung Health Sensor SDK | Continuous accelerometer, HR with original IBI/status, three-color PPG, EDA, skin/ambient temperature; exclusive on-demand ECG/PPG | Optional adapter/source present, no proprietary AAR bundled. Real Samsung SDK/service/compatible Galaxy Watch/partner approval needed; not emulator-validated Samsung sensors |

These stores expose only implemented record families, not their complete platform
catalogs. SDNN and RMSSD remain distinct. The Samsung sensor SDK is not an
implementation of Samsung Health cloud/history APIs.

## Research streams and processing

| Branch | Implemented coverage | Validation/access limits |
| --- | --- | --- |
| [BrainFlow](../api/BRIDGES.md) | Independent native C-ABI board session/metadata/batch acquisition behind isolated Node processes; SDK-described channels/clocks | Real BrainFlow 5.19 synthetic board tested on Windows x64. Not a claim that every BrainFlow board was physically tested; vendor libraries supplied separately |
| [LSL](../api/BRIDGES.md) | Discovery, inlet/outlet, original timestamps/clock information, all seven channel formats, metadata/XML, exact int64/string transport | Actual liblsl 1.17.7 loopback/native tests. Browser uses a worker-owned local WebSocket gateway; browser JS does not implement native LSL UDP/TCP discovery |
| DSP | Low/high/band-pass, notch/all-pass, peak/shelves, Butterworth cascades, range band-pass, mains harmonics, DC block, moving average/RMS/median, EMA, rectification, affine calibration, FIR; EEG/EMG/PPG/motion presets | Numerical/reference fixtures, actual browser/Node workers and synthetic CPU benchmarks. Filtering is not clinical validation or a complete artifact-rejection/beat-extraction suite |
| Supporting tools | Fixed-capacity sample rings/framing, signed-24-bit decode, clock arithmetic, finite-sample statistics and vector magnitude | Unit/reference fixtures. No claim of FFT/spectral, complete HRV analysis or every tool from the old decoder |
| uplot-webgpu | Optional waveform/chart examples using the actual library | Browser rendering exercised. Example-only dependency; no charting runtime forced into acquisition/cloud APIs |

Native gateways preserve participant/source identity, clocks, units/status and
bounded ownership/backpressure. The optional Node package uses its own ABI/socket
dependencies; the base API remains dependency-free. Non-Windows native runtimes and
physical BCI/EMG hardware still need validation. No prior device-decoder runtime or
vendor binary is bundled under a new blanket license.

## File imports

[FIT](../files/FIT.md): independent bounded wire/worker imports preserve every declared field, exact int64, developer metadata, unknowns and clocks. All 17 base types, CRC, chains and real Node workers tested; official sample read locally. Global FIT Profile semantics/browser-worker/hardware validation pending. [Garmin Personal cloud](../wearables/GARMIN-PERSONAL.md) is implemented with live auth/settings/subject smoke; Business sensor feeds remain gated.

## Validation scope

Last full JavaScript suite run: **553 tests**. Subsequent focused checks added **37 Intervals.icu**, **29 Ride with GPS**, **34 Nightscout**, **32 Google Health**, **34 Suunto**, **36 TrainingPeaks**, **44 Biostrap / Sensor Bio**, **40 Dexcom**, **32 Cronometer** and **27 MyFitnessPal** tests, bringing the registered suite to **898**; this increment ran its **27 new checks** plus **32 changed shared-CSV regressions**, with the full suite not rerun. The earlier checks include **22 WHOOP**, **23 Oura**,
**19 Withings**, **44 cloud-foundation**, **21 Polar AccessLink**, **27 FIT wire/worker**, **23 Garmin Personal**, **20 Garmin Business account-control**, **30 Strava transient-client**, **30 Wahoo/purge** and **32 Concept2/object-queue** checks, plus **53 new device/native-adapter/worker** checks. Strict build/declarations and
public-consumer imports pass. Earlier native/emulator/real-loopback checks are
recorded individually in [progress](../../../../docs/device-api-progress.json) and the
[reference audit](../../evidence/audits/reference-audit.json); they are not physical sensor validation.

This API is not yet wired to automatically collect/share health data in the task
manager. Device/cloud permissions and host ownership/delegation policy must be
explicit. A Google Drive/task share does not authorize raw health data or tokens.

## Typed common API and expected outputs

See [API.md](../api/API.md), [provider-type-coverage.json](../../evidence/coverage/provider-type-coverage.json) and [model-generation-report.json](../../evidence/reports/model-generation-report.json). Concrete source handles preserve setup/native-method/read/stream types; sixteen existing-client/native bindings share the metric vocabulary while preserving source formats. 1272 expected named models from 18 audited schema/example sets are checked in and re-exported through provider entries, alongside the manual MyFitnessPal and local packet models. Model types are attached to callable reads; Withings archive snapshots and credential-redacted outputs remain distinct from upstream wire envelopes. Unknown publisher fields/extensions and the two unresolved Suunto ObjectId references stay explicit. No live account or hardware validation is implied.
# Mainstays completion pass — 2026-10-22

The latest pass adds common local handles for Polar, standard BLE, vendor BLE/serial, Wear, gateway, native LSL and BrainFlow; [pull lifecycle and clocks](../api/LOCAL-API.md) remain explicit. New [standard sensor formats](../sensors/STANDARD-BLE.md) cover cycling power, cycling/running speed/cadence, composition, temperature and glucose/CGM with read-only RACP. [History expansion](../health-services/HEALTH-HISTORY.md) covers 32 Health Connect and 66 cataloged HealthKit families. Android passes 12 native record tests and three app smoke tests; all 32 synthetic SDK fixtures normalize through JavaScript. Apple platform validation and [direct Samsung history](../wearables/SAMSUNG-HISTORY.md) remain gated. The owner explicitly deferred the four [approval-gated cloud mainstays](GATED-INTEGRATIONS.md).

New focused main checks: 18 common local, 17 BLE and 10 history tests. Together with the earlier 946 registrations this brings the registered main suite to **991**; no complete rerun is claimed. Optional native LSL/BrainFlow/gateway checks:31, plus one actual shipped browser worker to native test. Earlier 38 standard BLE, 53 decoder/Capacitor/worker, 19 native-history and 6 common-source regressions also pass. The historical entries below retain their original increment counts. Work remaining is tracked in [mainstays progress](../../../../docs/health-codec-mainstays-progress.json).

# Repository ownership and file imports — 2026-10-22

Implementations are now grouped into [67 integration folders](../../src/integrations/README.md), including dedicated profiles for all 23 registered hardware devices. Each folder records protocol routes, source pointers, public imports and approval gates. Existing public imports remain stable; 78 inert public entries and all catalog pointers pass validation. Provider expected models are colocated with their cloud client; optional Node LSL/BrainFlow native bindings also have separate integration folders.

New [file readers](../files/FILES.md) add EDF/BDF(+), all seven XDF formats, Apple Health XML and GPX/TCX, with bounded range reads and acknowledged browser/Node worker runtime.25 focused tests pass, including independent tool-generated EDF+/BDF+ files and actual Node workers. The registered main suite is now **1,016**, with no full rerun. The reorganization passed195 focused common/file/export/Oura/WHOOP checks and 53 decoder/Capacitor/worker regressions. Current remaining work is recorded in [mainstays progress](../../../../docs/health-codec-mainstays-progress.json).

## Zepp / Amazfit Google bypass

[Zepp native + Google guide](../wearables/ZEPP.md): optional watch/phone package with selected HR/steps/sleep, passive opt-in background collection, bounded outboxes, typed native/summary Drive batches, owner-bound OAuth and named/public sharing. 25 focused tests, strict public types and official watch build pass; real Google/background GTR 4 validation pending. Zepp Cloud models are research only. Simulator work is paused. Main runtime dependencies remain zero.

## EEG / medical sensor additions

[Neurosity](../eeg/NEUROSITY.md) adds typed raw/rawUnfiltered/PSD/band-power, motion and diagnostic streams with owner/device guards, SDK transport context, bounded flow and an independent exact timestamp/marker codec. [Native model profiles](../eeg/BRAINFLOW-PROFILES.md) cover 11 models across Neurosity, EmotiBit, BrainBit, Callibri, Unicorn and Mentalab Explore, deriving rows/rates from actual descriptors. 30 focused checks include actual DSP workers and isolated BrainFlow metadata/playback. Physical sensors, accounts and vendor configuration remain unverified; no cloud/BLE/direct-protocol entitlement is inferred from native SDK support.

## BITalino / PLUX local biosignals

[BITalino](../biofeedback/BITALINO.md) adds model-specific serial/RFCOMM commands, an independent CRC/ADC/digital decoder, typed common getters and an explicit raw-TCP transport hook. All selected native ADC, digital, counter and wire data remain available beside metric projections. 16 focused checks pass, including an actual acquisition/DSP worker and localhost TCP fragmentation; 1,008 synthetic vectors were independently reference-checked. Physical device/firmware/browser-radio validation remains pending. No full-suite rerun.

[PLUX / OpenSignals](../biofeedback/PLUX.md) now adds the isolated native SDK live/common adapter and typed read-only memory metadata. Existing LSL and expected TCP configuration models are separate. Finite stored replay uses one native call and bounded callback credit. Eight native controls and terminal reset are explicit. TCP framing/ownership, BAN/parameter/stimulation APIs and physical acceptance remain deferred. Current layout:132 integration folders, 23 registered hardware profiles, 42 native model profiles, 143 inert core imports; zero main runtime dependencies.

## Movesense local ECG / motion / logs

[Movesense](../sensors/MOVESENSE.md) adds GSPv1 browser/structural Capacitor acquisition, exact serial matching, all 10 native commands, 15 numeric GET resources, ECG counts/mV, 6 motion layouts, explicit-count HR and temperature, plus bounded raw SBEM downloads with offset/end/optional size checks. The independent native-file reader now supports SBEM0103/0112, separate descriptors, variable groups, safe scaling/nulls and explicit bounded Heatshrink, validated against 48,227 public test records and 1,513,399 values. Native MDS/descriptor-fetch and firmware compression settings remain separate acceptance gates. Native packets/clocks and exact64-bit words are retained; no cloud/MDS runtime is bundled. 122 expected DTOs and 180 published method/path request/response contracts cover broader native specifications without claiming all are GSP operations.

23 focused tests pass, including independent official-YAML-driven GET vectors, the actual existing Capacitor adapter with a synthetic plugin, and a real acquisition/filtering worker. Public types and zero-dependency build pass; physical firmware/radio/MTU/rate/log validation remains pending. Current layout: 65 integration folders / 75 inert main imports; existing23 profiles and 11 native models unchanged. No full-suite rerun.

## EMOTIV Cortex local EEG / motion / native tools

[EMOTIV Cortex](../eeg/EMOTIV.md) adds independent secure JSON-RPC, exact Launcher/OS/headset ownership, explicit licensed activation, all nine stream families and all 50 typed native methods. Native descriptors, original samples/messages, nested quality, null estimates, counters/interpolation and marker evidence remain intact. The optional Node transport verifies TLS certificates and hostnames.

24 focused core/common-handle tests and six actual WSS/worker tests pass, including worker-owned acquisition/projection/filtering and transferred buffers. Strict public main/Node declarations pass; no full-suite rerun. Real Launcher, account/license, headset, export and browser/mobile validation remain pending. Current catalog: 66 folders / 76 inert main imports / 23 existing hardware profiles / 11 native models.

## NeuroSky / ThinkGear serial and connector

[NeuroSky](../eeg/NEUROSKY.md) adds exact native serial packets/rows, all documented firmware command-page families and JSON connector telemetry, authorization and eleven scoped recording/history/user methods. Sparse native data, counters/clock absence, raw counts, original bytes/text, unknown codes and explicit earlier authorization remain visible. Shared configurable Web Serial ownership also serves BITalino; Node adds a loopback TCP helper without new dependencies.

26 focused core/codec/common/worker and five optional Node TCP/worker tests pass, plus 16 BITalino regressions. Strict main/Node consumers pass. All 65536 signed 16 words, 1792 single-byte vectors and 174 maximum-frame splits are checked. Physical headsets, actual Connector/TGCD/mobile SDKs, historical binary TGSP and source timing remain separate gates. Current catalog:67 folders/78 inert main imports/23 existing profile registrations/11 native models; zero main runtime dependencies. No full-suite rerun.
