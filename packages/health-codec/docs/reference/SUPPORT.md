# Full support table

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

Reviewed against the repository's owned integration manifests on **2026-11-20**. All **200 integration entries** are listed below. These entries include device families, platform bridges, recording readers, protocol tools and access inventories. The [factory index](DEVICE-ACCESS-COVERAGE.md) lists the exact public handles. Counts describe catalog entries and bindings.

The evidence column describes the implemented scope and remaining acceptance work. Source/fixture checks exercise parsing and software behavior. Native playback or loopback checks exercise the selected local runtime. Public sandbox and limited live preflights have the exact scopes stated in their rows. Real-device, current-firmware, live-account and site acceptance remain explicit in each guide. Access inventories require the missing approved contract before acquisition can run.

Pathways are selected independently. The [backend map](../start/BACKENDS.md) identifies required Node/Python/native libraries, mobile plugins and runtime packages. An application imports its selected device and installs the runtime that pathway requires.

| Integration or device family | Implemented pathway or access gate | Evidence and remaining acceptance |
| --- | --- | --- |
| [AAVAA V3 raw notifications](../../src/integrations/aavaa/README.md) · [guide](../eeg/AAVAA.md) | Host-supplied V3 notification bytes → decoder/common handle | Selected decoder and source contract. Direct radio, setup and hardware acceptance pending. |
| [Abbott / FreeStyle Libre](../../src/integrations/abbott-libre/README.md) · [guide](GATED-INTEGRATIONS.md) | Cloud access gate | Approved Abbott/Libre API contract required. Adapter deferred. |
| [Actronika supplied-host device, finite tools and authenticated server](../../src/integrations/actronika/README.md) · [guide](../haptics/ACTRONIKA.md) | Supplied Skinetic host → common handle and worker server | Simulated-host lifecycle and finite tools checked. Native loader contract and physical output remain gated. |
| [TI ADS1299 raw conversion frames](../../src/integrations/ads1299/README.md) · [guide](../sensors/ADS1299.md) | Host SPI/GPIO frames → signed ADC decoder/common handle | Frame/bulk decoding implemented. Host supplies acquisition and transport. |
| [ads131m08](../../src/integrations/ads131m08/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Host frames → conversion decoder | Decoder only. Hardware framing and acquisition must be supplied. |
| [Airthings environmental sensors](../../src/integrations/airthings/README.md) · [guide](../environment/AIRTHINGS.md) | Wave/Atom BLE, Consumer/Business REST, MQTT/HTTPS push | Selected software review complete with broker, worker and HTTP proofs. Local-history, contract and physical/account limits remain. |
| [AliveCor / Kardia access inventory](../../src/integrations/alivecor/README.md) · [guide](../home-health/ALIVECOR.md) | Kardia cloud, SDK and recording access inventory | Approval and exact data/auth/SDK contracts required. Adapter deferred. |
| [AMTI observed NetForce BSF105 recordings](../../src/integrations/amti/README.md) · [guide](../motion/AMTI.md) | Observed NetForce BSF105 files → common handle/Node HTTP | Selected reader and bounded worker baseline checked. Other formats and physical/vendor acceptance pending. |
| [A&D Medical selected BLE models](../../src/integrations/and-medical/README.md) · [guide](../home-health/AND-MEDICAL.md) | Selected SIG BLE BP, weight and temperature devices | Four selected model profiles and browser/Capacitor paths implemented. Other models and physical acceptance pending. |
| [Android/Wear Haptics](../../src/integrations/android-haptics/README.md) · [guide](../haptics/ANDROID-HAPTICS.md) | Android/Wear UI feedback, Vibrator and VibratorManager hosts | Native source, ownership and framework checks completed. Device output and OEM behavior need acceptance. |
| [ANT Neuro EE-series](../../src/integrations/ant-neuro/README.md) · [guide](../eeg/ANT-NEURO.md) | EE-series → BrainFlow native host | Versioned model descriptors and SDK playback checked. Physical amplifier, driver and controls acceptance pending. |
| [Apple native haptics / AHAP patterns](../../src/integrations/apple-haptics/README.md) · [guide](../haptics/APPLE-HAPTICS.md) | AHAP files, Core Haptics, UIKit, WatchKit, AppKit and controller hosts | Typed JavaScript/Swift host sources and synthetic checks. Apple compilation, pairing and physical output pending. |
| [Apple Health / HealthKit](../../src/integrations/apple-health/README.md) · [guide](../health-services/HEALTH-HISTORY.md) | iOS HealthKit bridge and Apple Health XML export | History, changes and XML implemented. Native Swift/Xcode and iPhone acceptance pending. |
| [Aranet environmental sensors](../../src/integrations/aranet/README.md) · [guide](../environment/ARANET.md) | Selected BLE current/history/settings profiles | Browser/Capacitor/worker and selected v1/v2 software proofs. Wider formats, firmware, cloud/base and physical acceptance remain. |
| [arduino-ads](../../src/integrations/arduino-ads/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Serial line frames → eight-channel decoder | Selected protocol/worker implementation. Firmware, scaling and physical acceptance pending. |
| [ARRUS ultrasound RF/IQ host-output bridge](../../src/integrations/arrus/README.md) · [guide](../imaging/ARRUS.md) | Explicit RF/IQ host envelopes, TCP/TLS, optional Python exporter | Synthetic NumPy, framing and worker proof. Actual ARRUS runtime, GPU and scanner acceptance pending. |
| [Artinis OxySoft / Brite Connect LSL](../../src/integrations/artinis/README.md) · [guide](../optical/ARTINIS-AUDIT.md) | Observed OxySoft/Brite LSL, gateway and scoped standard SNIRF | Actual liblsl/browser path checked. Proprietary formats, direct radio/controls and current models remain gated. |
| [Laboratory ASTM link and application records](../../src/integrations/astm/README.md) · [guide](../clinical/ASTM.md) | ASTM frames and H/L records over serial/TCP | Protocol toolbox and synthetic ACK/NAK/worker proof. Analyzer/site profile must be selected explicitly. |
| [Siemens Atellica Rev12 ASTM laboratory reports](../../src/integrations/atellica/README.md) · [guide](../clinical/ATELLICA.md) | Rev12 ASTM reports over host byte port/TCP | Selected native records and synthetic worker/HTTP checked. Physical analyzer/site acceptance pending. |
| [Bangle.js](../../src/integrations/banglejs/README.md) · [guide](../wearables/BANGLE.md) | Bangle.js foreground app → BLE UART batches | Companion, timestamps and credited transport implemented. Real watch/firmware acceptance pending. |
| [Bertec force plates SDK2.57](../../src/integrations/bertec/README.md) · [guide](../motion/BERTEC-AUDIT.md) | SDK2.57 supplied/native host → force/torque/common/server | Selected ABI, controls and cleanup baseline checked. SDK/device/platform acceptance pending. |
| [bHaptics Player](../../src/integrations/bhaptics/README.md) · [guide](../haptics/BHAPTICS.md) | App-owned initialized bHaptics Player JS/WASM | Typed inventory and selected finite output implemented. Host supplies SDK. Runtime/model/output acceptance pending. |
| [BIDS dataset metadata and provenance](../../src/integrations/bids/README.md) · [guide](../files/BIDS.md) | Explicit BIDS inventory, metadata and sidecars | Bounded typed metadata reader. Full dataset-validator and actual producer acceptance remain. |
| [BioListener8](../../src/integrations/biolistener/README.md) · [guide](../biofeedback/BIOLISTENER.md) | BioListener8 reverse TCP → BrainFlow | Actual simulated-peer/playback proof. Physical device, network and framing acceptance pending. |
| [BIOPAC AcqKnowledge NDT](../../src/integrations/biopac/README.md) · [guide](../biofeedback/BIOPAC.md) | AcqKnowledge NDT XML-RPC and TCP/UDP feeds | 32-method historical contract and mixed-rate socket/worker proofs. Licensed/current runtime and hardware acceptance pending. |
| [biostrap](../../src/integrations/biostrap/README.md) · [guide](../wearables/BIOSTRAP.md) | Biostrap/Sensor Bio REST, OAuth/org access and selected exports | Synthetic/SQLite and actual HTTP/2 loopback evidence. Current account entitlements and newer raw-device exports pending. |
| [BITalino](../../src/integrations/bitalino/README.md) · [guide](../biofeedback/BITALINO.md) | Serial/RFCOMM byte port or explicit TCP bridge | Independent CRC decoder and owned client. Physical board/radio acceptance pending. |
| [blueberry](../../src/integrations/blueberry/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Selected BLE optical notifications | Independent native packet decoder. Physical firmware, radio and optical calibration pending. |
| [blueberry2](../../src/integrations/blueberry2/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Selected long/short BLE optical streams | Independent native packet decoder and profile workflow. Physical firmware/radio acceptance pending. |
| [Standard Bluetooth health / fitness sensors](../../src/integrations/bluetooth-standard/README.md) · [guide](../sensors/STANDARD-BLE.md) | Standard BLE health/fitness GATT characteristics | Selected codecs and shared browser/Capacitor acquisition checked. Product-specific firmware and proprietary extensions need acceptance. |
| [bme280](../../src/integrations/bme280/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Firmware packets → decoder | Decoder only. I2C/SPI and sampling are host supplied. |
| [BrainAccess SDK callback data and Mobile / Kotlin LSL profile](../../src/integrations/brainaccess/README.md) · [guide](../eeg/BRAINACCESS.md) | Mobile/Kotlin LSL plus selected C3.6.1 SDK host | Actual liblsl and synthetic native acquisition/control/worker proofs. Vendor runtime and physical/current models pending. |
| [BrainAlive BA_FLEX raw notifications](../../src/integrations/brainalive/README.md) · [guide](../eeg/BRAINALIVE.md) | Host-supplied BA_FLEX notifications → decoder/common handle | Selected frame/source contract implemented. Direct radio, startup and physical acceptance pending. |
| [BrainBit](../../src/integrations/brainbit/README.md) · [guide](../eeg/BRAINFLOW-PROFILES.md) | BrainBit → BrainFlow native host | Descriptor/preset reads and playback checked. Configuration and physical device acceptance pending. |
| [BrainFlow](../../src/integrations/brainflow/README.md) · [guide](../api/BRIDGES.md) | Selected BoardController library → isolated acquisition | Actual SDK synthetic board/playback checked. Physical board, driver, presets and platform acceptance remain per model. |
| [Brain Products / BrainVision RDA](../../src/integrations/brainproducts/README.md) · [guide](../eeg/BRAINPRODUCTS.md) | BrainVision RDA signed 16/float32 → TCP/worker | Independent framing, markers and worker/HTTP checks. Physical Recorder/amplifier/current release acceptance pending. |
| [Callibri EEG / EMG / ECG](../../src/integrations/callibri/README.md) · [guide](../eeg/BRAINFLOW-PROFILES.md) | Separate EEG, EMG and ECG BrainFlow profiles | Preset mappings and native playback checked. Physical models, configuration and driver acceptance pending. |
| [Capacitor Haptics](../../src/integrations/capacitor-haptics/README.md) · [guide](../haptics/CAPACITOR-HAPTICS.md) | Explicit Capacitor plugin → six audited native APIs | Published SDK/type and synthetic lifecycle checks. Host native build and physical output pending. |
| [Cephasonics observed CHCAP12 decoder; CuSDK/US-Server access gated](../../src/integrations/cephasonics/README.md) · [guide](../imaging/CEPHASONICS.md) | Observed CHCAP12 payload decoder | Selected packed12 decoder checked. Direct CuSDK/US-Server ABI, connection and schema remain access-gated. |
| [Circular selected phone-store history](../../src/integrations/circular/README.md) · [guide](../wearables/CIRCULAR.md) | Observed publisher-scoped Health Connect/HealthKit records | Common history and changes implemented. Direct ring/raw signals and approved business cloud/export contracts remain gated. |
| [Clarius Research playback and Cast13.1 receive/native SDK host](../../src/integrations/clarius/README.md) · [guide](../imaging/CLARIUS-NATIVE.md) | Research recordings, supplied Cast callbacks, optional Cast13.1 native receive | Compiled peer and actual Windows SDK init/destroy checked. Physical probe, endpoint and current firmware acceptance pending. |
| [Roche/Hitachi cobas c 311 New Mode v1.3 ASTM reports](../../src/integrations/cobas-c311/README.md) · [guide](../clinical/COBAS-C311.md) | New Mode v1.3 ASTM upload via selected serial/byte port | Typed records and synthetic worker/HTTP checked. RS-232 cable, firmware and site acceptance pending. |
| [cognixion-one](../../src/integrations/cognixion-one/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Selected BLE and Cyton-layout serial profiles | Independent packet/profile implementation. Device firmware, startup and physical acceptance pending. |
| [concept2](../../src/integrations/concept2/README.md) · [guide](../health-services/CONCEPT2.md) | Logbook REST, personal tokens/OAuth and CSV/FIT/TCX | Public catalogs read live. Private accounts, results, exports and hardware remain fixture-validated. |
| [COROS](../../src/integrations/coros/README.md) · [guide](../wearables/COROS.md) | Authorized COROS MCP read client | Typed read client implemented. Live OAuth, account entitlements and device data acceptance pending. |
| [cronometer](../../src/integrations/cronometer/README.md) · [guide](../health-services/CRONOMETER.md) | User-authorized CSV/recipe JSON imports | Bounded staged import implemented. Partner cloud approval and actual export acceptance pending. |
| [cyton](../../src/integrations/cyton/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | OpenBCI Cyton serial → worker decoder | Native packets, start policy and common EEG implemented. Physical board/firmware acceptance pending. |
| [cyton-daisy](../../src/integrations/cyton-daisy/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Cyton/Daisy serial banks and optional pairing | Selected native packet/worker implementation. Physical bank alignment, firmware and throughput acceptance pending. |
| [Delsys Trigno](../../src/integrations/delsys/README.md) · [guide](../biofeedback/TRIGNO.md) | Trigno multi-port TCP command/EMG/motion feed | Independent packet widths, endian/framing and worker proof. Actual server/model/license acceptance pending. |
| [dexcom](../../src/integrations/dexcom/README.md) · [guide](../home-health/DEXCOM.md) | Official v3 REST with regional OAuth and incremental polling | Six reads and upload-watermark logic fixture-checked. Approved live account, scopes and CGM acceptance pending. |
| [DICOMweb / PACS imaging and waveform bytes](../../src/integrations/dicomweb/README.md) · [guide](../imaging/DICOMWEB.md) | QIDO/WADO metadata, instances, frames and bulk bytes | Read-only protocol client and multipart/VR checks. PACS/site/vendor acceptance pending. |
| [Dräger Infinity bedside interface audit](../../src/integrations/draeger-infinity/README.md) · [guide](../clinical/DRAEGER.md) | Infinity serial/network/Gateway/WinAccess/FileAccess/SDC inventory | Exact approved interface, release and site contracts required. Dräger adapter deferred. |
| [Wearable Sensing DSI / LSL and optional direct C SDK](../../src/integrations/dsi/README.md) · [guide](../eeg/DSI.md) | Selected DSI LSL and optional public C1.13.1 native SDK | Actual liblsl and selected synthetic native acquisition/control proof. Real runtime, model and platform acceptance pending. |
| [Eight Sleep](../../src/integrations/eight-sleep/README.md) · [guide](GATED-INTEGRATIONS.md) | Cloud access gate | Approved integration contract required. Adapter deferred. |
| [EmotiBit](../../src/integrations/emotibit/README.md) · [guide](../biofeedback/EMOTIBIT.md) | BrainFlow plus selected native WiFi/OSC and recordings | Independent tag/packet and worker paths implemented. Physical firmware, radio, timing and controls acceptance pending. |
| [EMOTIV Cortex](../../src/integrations/emotiv/README.md) · [guide](../eeg/EMOTIV.md) | Authorized Cortex WebSocket service | Typed requests/subscriptions/common handles implemented. Host Cortex license, grants and headset acceptance pending. |
| [Empatica E4 / EmbracePlus](../../src/integrations/empatica/README.md) · [guide](../biofeedback/EMPATICA.md) | E4 recording archives and authorized EmbracePlus study-storage imports | Bounded native/common readers and study-object wiring checked. E4 live SDK/server/radio and vendor REST administration are unavailable in this adapter. Actual study/export acceptance pending. |
| [Enophone EEG headphones](../../src/integrations/enophone/README.md) · [guide](../eeg/ENOPHONE.md) | Enophone → BrainFlow native host | Versioned descriptor and actual SDK playback proof. Hardware, runtime and platform acceptance pending. |
| [Epic standards-facing FHIR R4 route](../../src/integrations/epic/README.md) · [guide](../clinical/EPIC.md) | Site-authorized FHIR/SMART and explicit Group Bulk Data | Standards clients and synthetic site workflow. Epic tenant, scopes, resource and live-site acceptance required. |
| [ESPHome](../../src/integrations/esphome/README.md) · [guide](../environment/ESPHOME.md) | Selected HTTP/SSE plus optional native TCP/Noise | Independent codecs, real protocol peers, browser/worker/HTTP and offline package proofs. Actual firmware/device acceptance pending. |
| [espruino](../../src/integrations/espruino/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Nordic UART BLE bytes and explicit UTF-8 commands | Generic byte/profile workflow implemented. App protocol and physical firmware acceptance are host specific. |
| [Movano Evie / separate EvieMED access audit](../../src/integrations/evie/README.md) · [guide](../wearables/EVIE.md) | Evie/EvieMED access inventory | Cloud, BLE, native publisher and export schemas unestablished. Adapter deferred. |
| [SR Research EyeLink snapshots and optional owned link](../../src/integrations/eyelink/README.md) · [guide](../motion/EYELINK.md) | Typed PyLink snapshots and optional isolated SDK link | Selected synthetic acquisition, recording, controls and worker proof. Licensed SDK, physical tracker and platform acceptance pending. |
| [FHIR R4 / SMART clinical standards](../../src/integrations/fhir/README.md) · [guide](../clinical/FHIR.md) | FHIR R4 read/search/history and SMART authorization | Generated resource types and synthetic/local HAPI evidence. Site grants and actual patient/resource acceptance pending. |
| [Clinical FHIR Bulk Data / Epic Group Export](../../src/integrations/fhir-bulk/README.md) · [guide](../clinical/BULK-DATA.md) | STU2/Epic Group export jobs and streamed NDJSON | Bounded job/download parser implemented. Actual site/group/scopes and export acceptance pending. |
| [fitbit](../../src/integrations/fitbit/README.md) · [guide](../health-services/GOOGLE-HEALTH.md) | Google Health REST through the shared Google Health provider | Synthetic OAuth, storage, window and signature checks. Live Google project/user/data acceptance pending. |
| [Force Dimension SDK3.17.7 selected monitoring4/4](../../src/integrations/force-dimension/README.md) · [guide](../haptics/FORCE-DIMENSION-SERVER.md) | Selected DHD native monitoring and HTTP/socket worker | Synthetic ABI/SDK, browser and installed-package proof. Vendor runtime, physical hardware and managed output pending. |
| [freeeeg](../../src/integrations/freeeeg/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Shared FreeEEG frame decoder | Shared-family codec. Select the explicit 16/32/128-channel device profile for acquisition. |
| [freeeeg128](../../src/integrations/freeeeg128/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | 128-channel serial worker | Independent frame/profile implementation. Physical firmware, calibration and throughput pending. |
| [freeeeg16](../../src/integrations/freeeeg16/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | 16-channel BLE or serial worker | Independent frame/profile implementation. Physical transport, firmware and calibration pending. |
| [freeeeg32](../../src/integrations/freeeeg32/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | 32-channel serial worker | Independent frame/profile implementation. Physical firmware, calibration and throughput pending. |
| [freeeeg32-optical](../../src/integrations/freeeeg32-optical/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | 32-channel optical-link serial worker | Selected byte layout implemented. Actual optical transport and voltage calibration acceptance pending. |
| [OpenBCI Galea](../../src/integrations/galea/README.md) · [guide](../eeg/GALEA.md) | OpenBCI Galea → BrainFlow | Versioned multi-metric bindings and actual SDK playback checked. Physical/vendor runtime and direct wire acceptance pending. |
| [Browser Gamepad haptics](../../src/integrations/gamepad/README.md) · [guide](../haptics/GAMEPAD.md) | Explicit browser Gamepad dual/trigger rumble | Window/injected-actuator and native receipt checks. Availability and physical output depend on reported device capabilities. |
| [ganglion](../../src/integrations/ganglion/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Selected Ganglion BLE compression/packet profile | Independent native decoder and GATT workflow. Physical firmware/radio acceptance pending. |
| [garmin](../../src/integrations/garmin/README.md) · [guide](../wearables/GARMIN-PERSONAL.md) | Garmin Personal cloud, Business account controls and FIT files | Live auth/settings/subject preflight and official FIT sample checked. Other live data and Business sensor feeds remain pending/gated. |
| [Gazepoint Open Gaze API](../../src/integrations/gazepoint/README.md) · [guide](../motion/GAZEPOINT.md) | Open Gaze XML/TCP with selected gaze and biometrics | Synthetic command/ACK, timing and worker/HTTP proof. Licensed runtime, tracker identity and physical acceptance pending. |
| [GE / Datex native observations and reviewed serial sessions](../../src/integrations/ge-datex/README.md) · [guide](../clinical/DATEX-AUDIT.md) | Selected earlier DRI serial observation/waveform feed | Independent frames and passive/reviewed active session checked. Exact monitor/firmware/site and physical acceptance pending. |
| [Google Health / Fitbit](../../src/integrations/google-health/README.md) · [guide](../health-services/GOOGLE-HEALTH.md) | Google Health v4 and explicit v4beta selection | Typed reads, OAuth, polling and webhook hints fixture-checked. Live project/user/approval and actual device data pending. |
| [Haply Inverse3.5 selected monitoring and native protocols](../../src/integrations/haply/README.md) · [guide](../haptics/HAPLY-SERVER.md) | Selected Inverse3.5 browser/Node socket monitoring | Native protocol/common/server and offline proofs. Vendor runtime, physical hardware and managed output remain separate. |
| [HaptX research ROS2 codec, common device and optional remote host](../../src/integrations/haptx/README.md) · [guide](../haptics/HAPTX.md) | Selected public research ROS2 messages and optional process/server | Synthetic ROS clients and worker/server checks. Real ROS/driver/glove pending. Proprietary SDK/pneumatic output gated. |
| [Android Health Connect](../../src/integrations/health-connect/README.md) · [guide](../health-services/HEALTH-HISTORY.md) | Android native Health Connect store | History, changes and selected publisher filters native/emulator-tested. Physical grants, device and source coverage pending. |
| [HeartMath emWave selected DB9 native session records](../../src/integrations/heartmath/README.md) · [guide](../biofeedback/HEARTMATH-EMDB.md) | Selected historical emWave DB9 session database | Readonly SQLite/source/browser/common/HTTP baseline checked. Current database variants, live hardware and cloud remain gated. |
| [hegduino](../../src/integrations/hegduino/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Selected HEGduino BLE UART or serial | Independent text/native packet and profile workflow. Physical firmware, timing and optical calibration pending. |
| [hegduino-v1](../../src/integrations/hegduino-v1/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Explicit older HEGduino BLE or serial profile | Selected historical wire layout implemented. Physical firmware/radio/calibration acceptance pending. |
| [Amazfit Helio Strap](../../src/integrations/helio-strap/README.md) · [guide](../wearables/HELIO-STRAP.md) | Amazfit Helio Strap standard HR broadcast | Standard HRS workflow implemented. Actual broadcast/firmware acceptance pending. Private history/raw PPG unresolved. |
| [HL7 v2 ER7 / MLLP / explicit ACK](../../src/integrations/hl7-v2/README.md) · [guide](../clinical/HL7-V2.md) | ER7/MLLP with selected encodings and explicit ACK over TCP/TLS | Independent bounded codecs and socket/worker proof. Vendor/site profiles and semantic conformance require acceptance. |
| [Home Assistant](../../src/integrations/home-assistant/README.md) · [guide](../environment/HOME-ASSISTANT.md) | Selected WebSocket live/current and HTTP history/logbook | Real local HTTP/WebSocket and worker/package proofs. Actual HA server, grants and entities pending. |
| [HONOR Health Kit](../../src/integrations/honor/README.md) · [guide](../wearables/HONOR.md) | Selected signed Health Kit cloud reads and notifications | Public-spec/software baseline checked. Enterprise/region grants, live account and native SDK remain gated. |
| [Huawei Health Service Kit](../../src/integrations/huawei/README.md) · [guide](../wearables/HUAWEI.md) | Health Service Kit REST, OAuth and subscriptions | Public-spec read/poll implementation. Vendor approval, scopes, region and live-account acceptance pending. |
| [IHE DEV/PCD-01 observations / WCM integer waveforms](../../src/integrations/ihe-pcd/README.md) · [guide](../clinical/IHE-PCD.md) | PCD-01 observations/WCM integer waves over HL7 TCP/TLS | Typed hierarchy/timing/ACK and synthetic worker proof. Site device profile and clinical conformance pending. |
| [iHealth cloud and selected native SDK](../../src/integrations/ihealth/README.md) · [guide](../home-health/IHEALTH.md) | OpenAPI v2 cloud and selected supplied mobile SDK | BP3L/BP5S/HS2/PO3 and cloud contracts checked. Host SDK, native platform, device and account acceptance pending. |
| [Interson RF snapshots, owned common source and optional OpenIGTLink receive](../../src/integrations/interson/README.md) · [guide](../imaging/INTERSON.md) | Selected RF callbacks or exact INT16 OpenIGTLink receive | Source/common/socket/worker proofs. Host SDK/managed assemblies and physical scanner remain required. |
| [intervals](../../src/integrations/intervals/README.md) · [guide](../health-services/INTERVALS.md) | Intervals.icu REST, API keys/OAuth and exports | Native read/poll contracts and synthetic storage checks. Actual athlete/account/scopes acceptance pending. |
| [IronBCI32](../../src/integrations/ironbci/README.md) · [guide](../eeg/SERIAL-EEG-PROFILES.md) | IronBCI32 → version-gated BrainFlow serial | Actual SDK playback and descriptor bindings checked. Physical serial, firmware and calibration pending. |
| [ISMRMRD raw MRI and physiology streams](../../src/integrations/ismrmrd/README.md) · [guide](../imaging/ISMRMRD.md) | Established MRI binary/TCP, HDF5 files and experiment XML | Typed raw/finite worker routes and optional Python/HDF5 path checked. Actual scanner/producer and platform acceptance pending. |
| [Kistler observed single-device BioWare DAT](../../src/integrations/kistler/README.md) · [guide](../motion/KISTLER.md) | Observed single-device BioWare DAT files | Bounded selected reader/common/Node HTTP baseline checked. Other formats, vendor files and physical systems pending. |
| [Lab Streaming Layer (LSL)](../../src/integrations/lsl/README.md) · [guide](../api/BRIDGES.md) | liblsl inlet/outlet, binary gateway and typed common handle | Actual native loopback and Windows worker/browser proofs. Physical publishers, cross-host clocks and other platforms need acceptance. |
| [MANUS glove SDK, common data and optional native owner](../../src/integrations/manus/README.md) · [guide](../haptics/MANUS.md) | Selected SDK3.2.1 supplied/native host and process/server | Typed callbacks, finite controls and synthetic SDK/worker proof. Vendor runtime, gloves, licensing and hardware pending. |
| [Masimo selected Radical-7 service ASCII1](../../src/integrations/masimo/README.md) · [guide](../home-health/MASIMO.md) | Selected Radical-7 ASCII1 serial feed and observed HealthKit records | Independent decoder/readonly owner and reference checks. Consumer BLE/cloud, firmware and hardware acceptance unresolved. |
| [max 3010x](../../src/integrations/max3010x/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Host FIFO bytes → optical sample decoder | Decoder only. Host supplies I2C/SPI, FIFO configuration and acquisition. |
| [MediaPipe browser landmark and gesture inference](../../src/integrations/mediapipe/README.md) · [guide](../motion/MEDIAPIPE.md) | Browser Tasks Vision worker for pose/hand/face/gesture | Selected typed inference/worker workflow checked. Explicit task models, runtime/camera permissions and application accuracy acceptance required. |
| [Mendi V4 selected BLE optical, IMU and status access](../../src/integrations/mendi/README.md) · [guide](../optical/MENDI-AUDIT.md) | Selected Mendi V4 BLE optical/IMU/status feed | Six-message source/Capacitor/common/server baseline checked. Community firmware, physical model and optical calibration pending. |
| [Mentalab Explore](../../src/integrations/mentalab/README.md) · [guide](../eeg/MENTALAB.md) | Explore direct BLE/USB, raw files, LSL and BrainFlow | Independent 29-ID packet/control baseline, native liblsl and worker proofs. Actual model/current firmware/radio acceptance pending. |
| [Meta haptic assets and rendering](../../src/integrations/meta-haptics/README.md) · [guide](../haptics/META-HAPTICS.md) | .haptic/ACF files, worker rendering and supplied OpenXR PCM host | Pinned native-C renderer comparison and synthetic host checks. Actual headset/runtime/output acceptance pending. |
| [MbientLab MetaWear / MetaMotion](../../src/integrations/metawear/README.md) · [guide](../sensors/METAWEAR.md) | Selected MetaWear/MetaMotion GATT and fusion/logger codecs | Independent motion/sensor decoding and browser/Capacitor workflow. Physical modules, firmware and logging acceptance pending. |
| [Mindray bedside interface audit](../../src/integrations/mindray/README.md) · [guide](../clinical/MINDRAY.md) | General bedside/CMS/eGateway/BeneLink access inventory | Approved model/release/transport/semantic/export contract required. General Mindray adapter deferred. |
| [Mindray A-Series native observations, alerts and catalog](../../src/integrations/mindray-a-series/README.md) · [guide](../clinical/MINDRAY-A-SERIES.md) | Selected A-Series R01/R40 serial and TCP/TLS observations | Readonly source/common/worker and resource audit checked. Physical model, firmware and clinical/site acceptance pending. |
| [Moticon OpenGo exports, desktop UDP and opaque Endpoint framing](../../src/integrations/moticon/README.md) · [guide](../motion/MOTICON.md) | OpenGo exports, selected desktop UDP and opaque Endpoint TCP | Vendor-reader parity plus synthetic native/browser/HTTP proofs. Direct BLE, opaque payload semantics and actual models remain limited. |
| [Movesense](../../src/integrations/movesense/README.md) · [guide](../sensors/MOVESENSE.md) | GSPv1 BLE plus SBEM/explicit Heatshrink recordings | Independent native controls/download and vendor corpus/worker checks. Physical firmware and MDS acceptance pending. |
| [Movisens selected BLE attributes](../../src/integrations/movisens/README.md) · [guide](../biofeedback/MOVISENS.md) | Selected BLE attribute profiles and Unisens exports | Typed layouts, synthetic GATT/worker and canonical export reader. SDK5 security/plaintext host, model and actual exports need acceptance. |
| [Moxy Rev A converter codec and owned serial/common route](../../src/integrations/moxy/README.md) · [guide](../optical/MOXY-AUDIT.md) | Selected Rev A converter serial feed and host TCP composition | Independent frame/common/browser/Node worker baseline checked. Broader ANT/BLE/runtime and physical acceptance remain. |
| [mpu6050](../../src/integrations/mpu6050/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Host register bytes → raw IMU decoder | Decoder only. Host supplies I2C transport, configuration and sampling. |
| [MRD2.2.1 Yardl MRI streams](../../src/integrations/mrd/README.md) · [guide](../imaging/MRD.md) | MRD2.2.1 Yardl binary/NDJSON and optional file/TCP worker | Pinned typed schema/stream variants and bounded reader checked. Actual MRI producer, model and platform acceptance pending. |
| [Muse Bluetooth and Athena native](../../src/integrations/muse/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Earlier Muse BLE plus Athena BrainFlow native profile | Independent earlier formats and actual Athena SDK playback. Newer direct BLE, firmware and physical/platform acceptance pending. |
| [myfitnesspal](../../src/integrations/myfitnesspal/README.md) · [guide](../health-services/MYFITNESSPAL.md) | Existing-partner cloud plus user CSV/JSON exports | Typed native reads, polling and imports checked. New partner access closed/gated and live account/export acceptance pending. |
| [Pupil Labs Neon](../../src/integrations/neon/README.md) · [guide](../motion/NEON.md) | Pupil Neon HTTP/WS, RTSP UDP/WS, gaze/IMU and media units | Independent packet/parser/gateway and worker workflow. Physical firmware, camera/media timing and throughput acceptance pending. |
| [Neuroelectrics Enobio / Starstim EASY, NEDF, NIC TCP and LSL](../../src/integrations/neuroelectrics/README.md) · [guide](../eeg/NEUROELECTRICS-AUDIT.md) | Enobio/Starstim EASY/NEDF, selected NIC TCP and LSL | Vendor recording references, actual C-outlet/inlet and browser/HTTP proofs. Physical/current NIC and vendor runtime acceptance pending. |
| [NeuroPawn Knight / Knight IMU](../../src/integrations/neuropawn/README.md) · [guide](../eeg/SERIAL-EEG-PROFILES.md) | Knight/Knight IMU → version-gated BrainFlow serial | Actual SDK playback and typed rows checked. Hardware, firmware, serial and calibration acceptance pending. |
| [Neurosity Crown / Notion](../../src/integrations/neurosity/README.md) · [guide](../eeg/NEUROSITY.md) | Crown/Notion official SDK, selected BLE codec and BrainFlow | Owned SDK/native adapter and actual playback proof. Account, transport and physical/current firmware acceptance pending. |
| [NeuroSky / ThinkGear](../../src/integrations/neurosky/README.md) · [guide](../eeg/NEUROSKY.md) | ThinkGear serial packets and Connector JSON service | Independent packets, explicit controls and native/common tools. Physical model/radio and earlier service/OS acceptance pending. |
| [Mind Media NeXus / BioTrace+ EDF exports](../../src/integrations/nexus/README.md) · [guide](../biofeedback/NEXUS.md) | Explicit BioTrace+ EDF/EDF+ exports and Node file host | Standard recording/common/browser/HTTP checks. Vendor export acceptance and live NeXus transport remain separate. |
| [NIfTI MRI and multidimensional files](../../src/integrations/nifti/README.md) · [guide](../imaging/NIFTI.md) | NIfTI1/2 files and optional positioned/gzip Node worker | All 16 native voxel types, metadata and finite reads. Actual producer/platform and clinical imaging acceptance pending. |
| [nightscout](../../src/integrations/nightscout/README.md) · [guide](../home-health/NIGHTSCOUT.md) | User-owned REST plus optional Socket.IO hints | Typed incremental reads and actual local Socket.IO proof. Actual deployment, uploader, CGM and account acceptance pending. |
| [Near-infrared / fNIRS LSL](../../src/integrations/nirs/README.md) · [guide](../optical/NIRS.md) | Explicit optical LSL source and browser gateway | Typed wavelengths/geometry/quality and isolated inlet implemented. Vendor publisher schema, clocks and physical acceptance required. |
| [NIRx NIRStar / Aurora LSL](../../src/integrations/nirx/README.md) · [guide](../optical/NIRX-AUDIT.md) | Observed NIRStar/Aurora LSL and scoped standard SNIRF | Actual native/browser proofs and selected baseline checked. Proprietary folders/.nirs, controls and current hardware remain limited/gated. |
| [Nonin OEM III and 7500-family serial](../../src/integrations/nonin/README.md) · [guide](../home-health/NONIN.md) | OEM III formats 1/2/7, 7500-family serial and explicit TCP bridge | Independent readonly packets/quality and worker/reference checks. Exact hardware, firmware and UART acceptance pending. |
| [Noraxon MR HTTP v1](../../src/integrations/noraxon/README.md) · [guide](../motion/NORAXON.md) | MR HTTP v1 and host-mapped common handles | Independent native scalar/vector/continuity tools and fixture HTTP proof. Licensed runtime and physical acceptance pending. |
| [Novel recorded exports and embd analog application composition](../../src/integrations/novel/README.md) · [guide](../motion/NOVEL.md) | pedar/loadsol exports plus explicit embd-to-Phidget composition | Native file/common and synthetic composition checked. Direct Novel digital protocol and physical calibration acceptance pending. |
| [Novint Falcon selected monitoring4/4](../../src/integrations/novint-falcon/README.md) · [guide](../haptics/NOVINT-FALCON-SERVER.md) | Selected FTD2XX/libusb monitoring and worker HTTP/socket | Reference formatter, synthetic native driver and browser/package proofs. Firmware, real driver/platform and output acceptance pending. |
| [nrf5x](../../src/integrations/nrf5x/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Selected BLE/serial EEG, PPG, IMU and environment packets | Independent frame/profile/worker implementation. Exact custom firmware, radio and calibration acceptance pending. |
| [nrf5x-singleended](../../src/integrations/nrf5x-singleended/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Explicit offset-binary nRF5x BLE/serial profile | Selected older wire contract implemented. Host must select this mode. Physical firmware/calibration acceptance pending. |
| [OBELAB NIRSIT optical sources, recordings and numeric task markers](../../src/integrations/obelab/README.md) · [guide](../optical/OBELAB.md) | Observed NIRSIT LSL, Lite reference and scoped standard SNIRF | Typed common/gateway and selected file baseline checked. Proprietary DB/MAT/CSV formats, current vendor and physical acceptance gated. |
| [Omron US Partner API](../../src/integrations/omron/README.md) · [guide](../home-health/OMRON.md) | US Partner cloud measurement API | OAuth/native/common and notification-triggered reads implemented. Partner/live-account acceptance and direct SDK access pending/gated. |
| [OnePlus / OHealth](../../src/integrations/oneplus/README.md) · [guide](../wearables/ONEPLUS.md) | Observed OHealth Health Connect, selected Wear companion and Strava handoff | Shared software routes checked. Private cloud/BLE/history/export schemas and physical model acceptance unresolved. |
| [OpenHaptics selected monitoring4/4](../../src/integrations/openhaptics/README.md) · [guide](../haptics/OPENHAPTICS-SERVER.md) | Selected HD/HL native monitoring and worker HTTP/socket | Pinned ABI contracts and synthetic SDK/browser/package proofs. Real SDK/platform/hardware and managed output pending. |
| [OpenICE / read-only DDS device gateways](../../src/integrations/openice/README.md) · [guide](../clinical/OPENICE.md) | Pinned read-only DDS topics and optional RTI Connector process | IDL/source/queue and synthetic process/HTTP checks. Actual DDS/vendor/clinical-site acceptance and runtime selection required. |
| [OpenIGTLink image/volume/transform streams](../../src/integrations/openigtlink/README.md) · [guide](../imaging/OPENIGTLINK.md) | Read-only IMAGE/TRANSFORM/opaque messages over TCP | Independent CRC/metadata/scalars and owned worker framing. Actual PLUS/Slicer/scanner and encrypted deployment acceptance pending. |
| [Openwater Open-LIFU UART, read-only serial/common and native exports](../../src/integrations/openlifu/README.md) · [guide](../imaging/OPENLIFU-AUDIT.md) | Selected Openwater UART readonly queries and native JSON exports | Pinned CRC/response layouts, typed finite/common/worker baseline checked. Physical hardware, encrypted variants and actuation remain outside accepted scope. |
| [OPPO / OHealth / HeyTap Health](../../src/integrations/oppo/README.md) · [guide](../wearables/OPPO.md) | Observed OHealth phone stores, selected Wear models and Strava handoff | Shared source/software baseline checked. Region/model differences, private BLE/cloud/export and physical acceptance remain. |
| [OptiTrack NatNet4.2](../../src/integrations/optitrack/README.md) · [guide](../motion/OPTITRACK.md) | Selected NatNet4.2 UDP/multicast frames and model descriptions | Independent full-frame codec and passive worker/HTTP proof. Actual Motive/runtime, other versions and hardware pending. |
| [Orbbec SDK depth and IMU sensors](../../src/integrations/orbbec/README.md) · [guide](../motion/ORBBEC.md) | Selected SDK v1/v2 supplied/native host, recording and playback | Synthetic SDK, full-HD worker and offline package proofs. Vendor runtime/model/ABI and physical acceptance pending. |
| [oura](../../src/integrations/oura/README.md) · [guide](../wearables/OURA.md) | Oura V2 OAuth/REST, logs and explicit subscriptions | All 18 public sandbox collections exercised. Sandbox by-ID failures recorded. Real OAuth/ring/account acceptance pending. |
| [OYMotion gForce armbands](../../src/integrations/oymotion/README.md) · [guide](../motion/OYMOTION.md) | gForce Pro/Dual → BrainFlow | Actual SDK playback and typed EMG bindings checked. Dual helper has limited samples. Physical/vendor runtime acceptance pending. |
| [peanut](../../src/integrations/peanut/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Selected HEG serial protocol3 and native logs | Independent decoder/profile workflow implemented. Physical firmware, timing and optical calibration pending. |
| [Phidgets load-cell/analog/motion SDK channels](../../src/integrations/phidgets/README.md) · [guide](../sensors/PHIDGETS.md) | Nine SDK3.26.1 channel families over selected network/USB | Lazy supplied SDK and bounded callback/common workflow. Actual device/model/platform and analog calibration pending. |
| [Philips IntelliVue read-only Data Export sessions](../../src/integrations/philips-intellivue/README.md) · [guide](../clinical/INTELLIVUE.md) | Selected2015 guide readonly UDP association/poll session | Independent native decoder, capability and worker/reference proof. Other releases, serial framing and physical monitor acceptance pending. |
| [Philips PAP PRS1 sessions, events, reports, signals and card files](../../src/integrations/philips-pap/README.md) · [guide](../home-health/PHILIPS-PAP.md) | Selected plaintext PAP report/event/signal files | Source-backed CRC/EOF/common/worker baseline checked. DreamStation2 decryption, ambiguous semantics and physical/current files remain gated. |
| [PiEEG](../../src/integrations/pieeg/README.md) · [guide](../eeg/PIEEG.md) | PiEEG → versioned BrainFlow | Actual SDK playback and typed channel bindings checked. Pi platform, native runtime and physical acquisition acceptance pending. |
| [PLUX / biosignalsplux / OpenSignals](../../src/integrations/plux/README.md) · [guide](../biofeedback/PLUX.md) | Selected SDK1.10 live/replay and operator-configured LSL | Isolated native/common/control/server path checked. Stimulation, OpenSignals TCP framing and physical/vendor runtime acceptance gated. |
| [polar](../../src/integrations/polar/README.md) · [guide](../wearables/POLAR.md) | Selected PMD BLE streams and AccessLink cloud | Independent local formats and synthetic cloud/polling/export checks. Actual models, firmware, OAuth and scopes acceptance pending. |
| [ADInstruments PowerLab / LabChart 8 COM](../../src/integrations/powerlab/README.md) · [guide](../biofeedback/POWERLAB.md) | Host-mapped LabChart document/ranges and optional Windows COM process | Synthetic Python/COM/worker proof and unavailable-runtime gate. Licensed LabChart, real documents and hardware acceptance pending. |
| [Thought Technology ProComp / BioGraph selected text exports](../../src/integrations/procomp/README.md) · [guide](../biofeedback/PROCOMP-BIOGRAPH.md) | Selected BioGraph text export and Node file host | Bounded selected reader/common/browser/HTTP baseline checked. Other/current exports and live COM/TCP remain gated. |
| [Pupil Labs Core](../../src/integrations/pupil-core/README.md) · [guide](../motion/PUPIL-CORE.md) | Remote/IPC controls, optional ZeroMQ and frame-conversion workers | Independent typed controls, pixels and worker transport. Actual Core hardware, runtime and throughput acceptance pending. |
| [RealSense direct SDK sensor callbacks](../../src/integrations/realsense/README.md) · [guide](../motion/REALSENSE.md) | Selected SDK2.59.1 live callbacks, recording and paused playback | Synthetic SDK, recording receipts, full-HD worker and offline package proof. Vendor runtime/model and physical acceptance pending. |
| [ResMed selected file baseline](../../src/integrations/resmed/README.md) · [guide](../home-health/RESMED.md) | Selected SAD/SA2/TCV/EDF card files and session evidence | Source-backed containers/CRC/EOF/common/worker baseline checked. Unknown checksums, semantics, recovery and actual files remain limited. |
| [ridewithgps](../../src/integrations/ridewithgps/README.md) · [guide](../health-services/RIDEWITHGPS.md) | REST, recorded streams, exports, Basic/OAuth and hints | Typed/polling/storage/signature fixtures checked. Actual user/org account, scopes and device exports pending. |
| [RingConn selected phone-store history](../../src/integrations/ringconn/README.md) · [guide](../wearables/RINGCONN.md) | Observed publisher-scoped Health Connect/HealthKit records | Canonical history, changes and native provenance implemented. Direct ring BLE/cloud/export and physical acceptance unresolved. |
| [Samsung Health](../../src/integrations/samsung/README.md) · [guide](../wearables/SAMSUNG-HISTORY.md) | Samsung phone-store mappings and optional Wear Sensor SDK bridge | Health Connect/emulator and selected 12-tracker software checks. Proprietary AAR/watch and direct phone SDK approval pending. |
| [IEEE11073 SDC / read-only BICEPS gateway](../../src/integrations/sdc/README.md) · [guide](../clinical/SDC.md) | BICEPS/SDC SOAP records and optional sdc11073 process | Typed read/subscription/TLS and synthetic worker checks. Actual device/profile acceptance pending. Upstream clinical-use limitation applies. |
| [SenseGlove SGCore native gloves](../../src/integrations/senseglove/README.md) · [guide](../haptics/SENSEGLOVE.md) | Supplied DK1/Nova/Nova2 SDK transport and native worker | Typed glove/IMU/pose/raw and finite feedback workflow. Host SDK/SenseCom/SGConnect, R1 and physical output acceptance required. |
| [Sensel Morph independent USB CDC](../../src/integrations/sensel/README.md) · [guide](../motion/SENSEL.md) | Selected Morph CDC serial and native contact/force frames | 515 public frames compared with pinned reference. Owned browser/host serial checked. Physical descriptor/platform acceptance pending. |
| [Senso DK3 and Data Provider source protocols](../../src/integrations/senso/README.md) · [guide](../haptics/SENSO.md) | Selected older-driver TCP/DK3 UDP and optional server | Synthetic driver, common/callback/finite-command and offline proof. Direct BLE and DK3 output timing contracts remain gated. |
| [Shimmer3/3R SDK interoperability and native Shimmer3](../../src/integrations/shimmer/README.md) · [guide](../biofeedback/SHIMMER.md) | Shimmer3 BrainFlow or supplied3/3R SDK over Bluetooth/serial | Actual native playback and host adapter checked. Physical3/3R, Verisense, dock and independent wire acceptance remain separate. |
| [mBrainTrain SMARTING host-pinned numeric/marker LSL and canonical recordings](../../src/integrations/smarting/README.md) · [guide](../eeg/SMARTING-AUDIT.md) | Observed numeric/marker LSL plus canonical BDF/XDF playback | Actual liblsl/worker proofs and standard synthetic recordings. Real vendor exports, publisher/quality schema and hardware pending. |
| [SNIRF optical recordings](../../src/integrations/snirf/README.md) · [guide](../files/SNIRF.md) | Standard SNIRF1.0/1.1 files, scoped owner and optional HDF5 worker | Actual HDF5 worker plus typed raw/finite API checked. Producer/vendor files and physical instrument acceptance pending. |
| [statechanger](../../src/integrations/statechanger/README.md) · [guide](../sensors/DEVICE-PROFILES.md) | Selected BLE/serial red/IR/HEG records | Independent native layout/profile workflow. Physical firmware, clocks and optical calibration pending. |
| [strava](../../src/integrations/strava/README.md) · [guide](../health-services/STRAVA.md) | Transient own-account REST/streams and explicit events | Typed native/OAuth/signature fixtures checked. Live app/policy acceptance required. Durable aggregator polling is excluded. |
| [suunto](../../src/integrations/suunto/README.md) · [guide](../wearables/SUUNTO.md) | Cloud REST, sample windows, FIT/GPX and notification hints | Typed read/poll/OAuth/signature fixtures checked. Approved live app, data and hardware acceptance pending. |
| [Synchroni EEG / ECG models](../../src/integrations/synchroni/README.md) · [guide](../eeg/SYNCHRONI.md) | Trio/Octo/OB5000Max/Neo/Uno/OB3000 → BrainFlow | Actual SDK playback and separate native queues checked. Physical synchronization, firmware and runtime acceptance pending. |
| [Sysmex CN-series9.03 typed ASTM reports](../../src/integrations/sysmex-cn/README.md) · [guide](../clinical/SYSMEX-CN.md) | Selected CN9.03 analyzer reports via serial/TCP receiver | Four model labels, native/QC/image fields and worker/HTTP source checks. Actual firmware/region/site acceptance pending. |
| [Sysmex CS-2500 US3.01/OUS3.02 typed ASTM reports](../../src/integrations/sysmex-cs2500/README.md) · [guide](../clinical/SYSMEX-CS2500.md) | Selected US3.01/OUS3.02 reports via serial/TCP | Native fields/regions, ACK/cursor and worker/HTTP source checks. Actual cable, release and site acceptance pending. |
| [TCXv2 finite file replay](../../src/integrations/tcx/README.md) · [guide](../files/TCX.md) | Canonical TCXv2 recording file and finite device replay | Typed raw XML/activity/HR/cadence/power and EOF checks. Actual vendor export acceptance remains per producer. |
| [Tekscan observed MOVIE ASCII exports](../../src/integrations/tekscan/README.md) · [guide](../motion/TEKSCAN-AUDIT.md) | Selected movie-file exports and readonly Node worker/HTTP | Typed matrices, native metadata and selected finite/common recording baseline checked. Direct SDK/COM/live hardware and other vendor editions remain contract-gated. |
| [TELEMED native channel/RF/IQ playback and optional DLL file inspection](../../src/integrations/telemed/README.md) · [guide](../imaging/TELEMED.md) | CH0001 channel-RF and selected RF/IQ recordings plus native-wrapper inspection | Independent file/common/Node inspection baseline checked. Live DLL/COM/Android acquisition requires a separate approved implementation and physical acceptance. |
| [Teslasuit contracts, common handle and estimated native I/O](../../src/integrations/teslasuit/README.md) · [guide](../haptics/TESLASUIT.md) | Supplied host raw/native data, codec/common/server | Synthetic host and bounded lifecycle checks. Approved native SDK ABI/runtime, real suit and output acceptance remain gated. |
| [TMSi SAGA / APEX](../../src/integrations/tmsi/README.md) · [guide](../eeg/TMSI.md) | SAGA/APEX LSL, supplied SampleData, raw C acquisition/controls/cards | Actual liblsl, synthetic C descriptors and worker proofs. SDK/platform, physical models, stored layouts and device acceptance pending. |
| [Tobii Pro Glasses 3 network API](../../src/integrations/tobii-glasses3/README.md) · [guide](../motion/TOBII-GLASSES3.md) | Glasses 3 HTTP/WebSocket g3api | 283 typed native paths and common gaze/pupil/motion/events implemented. Physical/current firmware and media acceptance pending. |
| [Tobii Pro screen tracker SDK dictionaries](../../src/integrations/tobii-pro/README.md) · [guide](../motion/TOBII-PRO.md) | Screen tracker SDK2.1 source and optional isolated Python host | Synthetic acquisition/discovery/control/calibration/worker baseline checked. SDK/license/runtime and physical tracker acceptance pending. |
| [trainingpeaks](../../src/integrations/trainingpeaks/README.md) · [guide](../health-services/TRAININGPEAKS.md) | Approved-partner REST, recorded streams and polling | Typed read/OAuth/export/subscription fixtures checked. Partner onboarding, coach targets and live account acceptance pending. |
| [Ultrahuman](../../src/integrations/ultrahuman/README.md) · [guide](../wearables/ULTRAHUMAN.md) | Authorized cloud connector | Typed adapter and fixtures implemented. Live account, entitlements, ring and data acceptance pending. |
| [Ultraleap HDK-REC192 haptics](../../src/integrations/ultraleap-haptics/README.md) · [guide](../haptics/ULTRALEAP-HAPTICS.md) | Selected HDK-REC192 SDK4.1.1 nonemitting monitoring | Synthetic ABI/native/common/HTTP/socket proofs. Real SDK/device and physical output pending. STRATOS SDK2 gated. |
| [g.tec Unicorn](../../src/integrations/unicorn/README.md) · [guide](../eeg/BRAINFLOW-PROFILES.md) | g.tec Unicorn → BrainFlow | Descriptor/preset and actual native playback evidence. Physical driver/model/configuration acceptance pending. |
| [Unisens 2.0 recordings](../../src/integrations/unisens/README.md) · [guide](../files/UNISENS.md) | Unisens2.0 manifest/binary/CSV/XML and Node directory reader | Typed per-entry finite/common/worker and path checks. Actual exporter/model/calibration and throughput pending. |
| [Vernier Go Direct](../../src/integrations/vernier/README.md) · [guide](../sensors/VERNIER.md) | Selected Go Direct BLE or explicit browser/host HID | Independent commands/numeric layouts and synthetic transport checks. Physical model, HID reports and sensor timing acceptance pending. |
| [Wellue / Viatom health devices](../../src/integrations/viatom/README.md) · [guide](../home-health/viatom/VIATOM.md) | Selected Wellue BLE, host links, plaintext sessions and saved recordings | 126 human source labels plus 38 extra SDK selections mapped. Extensive source/fixture/worker checks. Physical/firmware and encrypted-session gates remain. |
| [Vicon Tracker OSC](../../src/integrations/vicon/README.md) · [guide](../motion/VICON.md) | Selected Tracker4.3 OSC over UDP | Independent frame/model/event codec and passive worker proof. Actual Tracker/model/timecode/network acceptance pending. |
| [wahoo](../../src/integrations/wahoo/README.md) · [guide](../health-services/WAHOO.md) | Cloud REST, recorded files, OAuth and polling | Typed reads, callback/export and storage fixtures checked. Approved app/plan entitlements and physical/live data pending. |
| [Wear OS](../../src/integrations/wear-os/README.md) · [guide](../wearables/WEAR.md) | Foreground watch companion → Android Data Layer/phone bridge | Native/emulator and timestamp/queue checks. Actual watch/sensor/permissions and platform acceptance pending. |
| [WEART TouchDIVER](../../src/integrations/weart/README.md) · [guide](../haptics/WEART.md) | Selected TouchDIVER G1/Pro TCP/native/common/finite roles | Independent framing and synthetic worker/server/lifecycle proof. Vendor runtime/model, physical timing and output acceptance pending. |
| [Browser Web Vibration](../../src/integrations/web-vibration/README.md) · [guide](../haptics/WEB-VIBRATION.md) | Explicit Window navigator.vibrate pattern or cancel | Native boolean and browser/injected-pattern checks. Browser policy, actuator availability and physical output acceptance pending. |
| [WebGazer browser webcam gaze estimation](../../src/integrations/webgazer/README.md) · [guide](../motion/WEBGAZER.md) | Browser webcam and explicit WebGazer3.5.3 host | Typed demand inference, calibration and worker/source checks. Camera/runtime/browser and application accuracy acceptance required. |
| [WebXR input haptics](../../src/integrations/webxr/README.md) · [guide](../haptics/WEBXR.md) | Borrowed XR input source and reported actuator/effect | Typed receipts and owned capability-driven workflow. Exact headset/browser actuator availability and output acceptance pending. |
| [WFDB waveform files / native annotations](../../src/integrations/wfdb/README.md) · [guide](../files/WFDB.md) | Headers, waveform/annotation files, optional Node/FLAC backend | Independent encodings/annotation/source/reference and worker checks. Select FLAC explicitly. Actual dataset/producer acceptance remains. |
| [whoop](../../src/integrations/whoop/README.md) · [guide](../wearables/WHOOP.md) | Consumer OAuth/REST and separate contracted partner reads | Typed read/event/storage fixtures checked. Approved app, account, partner scope and hardware acceptance pending. |
| [Windows Input Haptics](../../src/integrations/windows-haptics/README.md) · [guide](../haptics/WINDOWS-HAPTICS.md) | Selected WinRT/WebView2 native host sources | Published SDK source/demo compilation and synthetic frame/ownership checks. Actual WinRT/runtime/device output acceptance pending. |
| [withings](../../src/integrations/withings/README.md) · [guide](../health-services/WITHINGS.md) | Cloud OAuth/REST, raw/history/log records and subscriptions | Native read/poll/storage fixtures checked. Live account, scopes, subscription and device acceptance pending. |
| [Xiaomi / Redmi](../../src/integrations/xiaomi/README.md) · [guide](../wearables/XIAOMI.md) | Observed phone stores, selected HR broadcast/Wear and TCX route | Shared software/profile checks. Exact model/firmware, private BLE/cloud/export and actual device acceptance remain. |
| [Xsens MVN network stream](../../src/integrations/xsens/README.md) · [guide](../motion/XSENS.md) | Selected MVN MXTP12 UDP stream | Independent fragments, native clocks and passive worker/HTTP proof. Actual MVN/runtime/hardware acceptance pending. |
| [Zepp / Amazfit](../../src/integrations/zepp/README.md) · [guide](../wearables/ZEPP.md) | GTR4 app/foreground/background → phone → host → Drive/Sheets | Watch build, synthetic queues and selected software checks. Physical GTR4, background reliability and live Google acceptance pending. |

### Shared recording and protocol pathways

These reusable pathways complement the device-family rows above. Their data formats, transports and optional backends can be selected independently.

| Pathway or format | Execution and backend | Evidence and remaining limits |
| --- | --- | --- |
| [Garmin FIT](../files/FIT.md) | Browser/worker native file reader | Official Activity sample and worker checks. Producer-specific fields and real device exports retain their native limits. |
| [EDF16 / BDF24 / EDF+ / BDF+](../files/FILES.md) | Browser/range reader and finite common device | Native counts, per-channel rates, calibration and TAL annotations. Exact file/model and timezone interpretation are application choices. |
| [XDF1](../files/FILES.md) | Browser/worker file reader | Seven baseline sample formats, raw XML, clock offsets and missing-timestamp masks. Publisher and clock-repair policy remain explicit. |
| [Apple Health XML, GPX1.1 and TCXv2](../files/FILES.md) | Bounded XML reader and optional worker | Native XML, source date strings and extensions preserved. Vendor archives and time interpretation need source-specific acceptance. |
| [Avro / EmbracePlus](../biofeedback/EMPATICA.md) | Bounded object-container reader and selected study-object sources | Native schemas/records and raw blocks retained. Optional codecs and authorized study access are host selected. |
| [WFDB](../files/WFDB.md) | Browser/range reader, optional Node file and FLAC workers | Headers, waveform encodings, multisegment data and annotations. Select the optional FLAC backend only for compressed data. |
| [SNIRF](../files/SNIRF.md) | Selected HDF5 file reader/worker | Native optical geometry, series, auxiliary signals and stimulus data. Optional HDF5 runtime and vendor-file acceptance remain explicit. |
| [Unisens2.0](../files/UNISENS.md) | XML manifest with binary/CSV/XML entries, optional Node directory host | Native counts/calibration/time and finite per-entry cursors. Actual exporter and file-set consistency require application acceptance. |
| [NIfTI1/2 and BIDS](../imaging/NIFTI.md) | Native file/range readers and optional Node worker | Voxel metadata/arrays and dataset provenance. Reconstruction and clinical interpretation belong to the application. |
| [ISMRMRD and MRD/Yardl](../imaging/ISMRMRD.md) | Explicit binary/NDJSON/TCP and optional Python/HDF5 | Typed MRI acquisition/image/waveform records. Actual scanner/producer and host runtime acceptance pending. |
| [Node acquisition gateway](../api/SERVER.md) | Selected HTTP/socket/acquisition workers | Authenticated fixed-device registration, source ownership and bounded cleanup. Select each native backend separately. |
| [Signal processing](../start/RECIPES.md#filter-set) | Direct processing or browser/Node worker | Dense timed blocks, explicit filters, reset/loss evidence and bounded utilities. Calibration, quality and irregular-time conversion are source specific. |
| [Zepp / wearable Drive and Sheets](../../../health-codec-zepp/SERVICE.md) | Watch/phone receipts, optional persistent Node service, recipient reader and Calendar notices | Sparse native rows, independent checkpoints, rollover and sharing; freshness/soak tools and authorized reminders. Physical collection, deployment and live account acceptance pending. |

### Standard Bluetooth profile coverage

The selected standard health/fitness formats and heart-rate service are individually decoded. Browser GATT and the optional Capacitor adapter share the selected packet contracts. Request only profiles exposed by the actual model and inspect its feature/status fields. Physical brand/model, firmware, pairing and proprietary-service compatibility require acceptance. [Profile definitions and firmware limits](../sensors/STANDARD-BLE.md)

| Profile | Service / characteristic | Data pathway |
| --- | --- | --- |
| Heart rate | 180D / 2A37 | BPM, native RR intervals and sensor/contact fields |
| Blood pressure | 1810 / 2A35 | Native pressure unit, systolic/diastolic/MAP, pulse and optional calendar/status |
| Cuff progress | 1810 / 2A36 | Intermediate cuff pressure and original optional slots |
| Weight | 181D / 2A9D | Weight, optional BMI/height/calendar/user fields |
| PLX spot check | 1822 / 2A5E | SpO2/pulse, status, calendar and optional pulse-amplitude index |
| PLX continuous | 1822 / 2A5F | Native normal/fast/slow SpO2/pulse pairs and status |
| Cycling power | 1818 / 2A63 | Power and native optional cycling fields |
| Cycling speed/cadence | 1816 / 2A5B | Native wheel/crank counters and event times |
| Running speed/cadence | 1814 / 2A53 | Speed, cadence, stride/distance and status |
| Temperature | 1809 / 2A1C | Unit, value and optional calendar/type |
| Intermediate temperature | 1809 / 2A1E | Intermediate native temperature reading |
| Glucose | 1808 / 2A18 | Native concentration/unit, sequence/time and status fields |
| Glucose context | 1808 / 2A34 | Separate meal/medication/exercise/carbohydrate context |
| CGM | 181F / 2AA7 | Feature-bound native glucose records and status |
| Body composition | 181B / 2A9C | Native composition fields with explicit impedance-layout choice |
| Indoor bike | 1826 / 2AD2 | Native FTMS bike measurement record |
| Treadmill | 1826 / 2ACD | Native FTMS treadmill measurement record |
| Cross trainer | 1826 / 2ACE | Native FTMS cross-trainer measurement record |
| Rower | 1826 / 2AD1 | Native FTMS rower measurement record |
| Stair climber | 1826 / 2AD0 | Native FTMS stair-climber measurement record |
| Step climber | 1826 / 2ACF | Native FTMS step-climber measurement record |

### Wellue model inventory

The selected source inventory accounts for **127 original labels**, including **126 human-health labels** with selected code/profile routes and **one veterinary label** in separate scope. A further **38 SDK selections** are listed explicitly. Model names and shared profiles retain their exact source spelling. BLE/host-link routes and saved bytes keep their documented firmware, identity, integrity and encrypted-session limits. Physical acceptance remains pending.

<details>
<summary>All original Wellue labels and additional SDK selections</summary>

The tables below reproduce the model tables from the authoritative [Wellue inventory](../home-health/viatom/VIATOM-MODEL-INVENTORY.md). Its source pins, dispositions and generation check remain there.

#### Original127 source labels

| # | Original label | Original constant → SDK constant / ID | Source handler | Health-codec route | Disposition / additional limits |
| --- | --- | --- | --- | --- | --- |
| 1 | AirBP | `MODEL_AIRBP` / 153 | `doab/doae` | `viatomAirBpDevice`; profile `airbp-sdk139` ([guide](../home-health/viatom/blood-pressure/VIATOM-AIRBP.md)) | implemented-profile |
| 2 | AOJ-20A | `MODEL_AOJ20A` / 18 | `doab/doaf` | `viatomAoj20aDevice`; profile `aoj20a-sdk139-readonly` ([guide](../home-health/viatom/VIATOM-AOJ20A.md)) | implemented-profile |
| 3 | AP-20 | `MODEL_AP20` / 41 | `doab/doah` | `viatomAp20Device`; model `AP-20` ([guide](../home-health/viatom/VIATOM-AP20.md)) | implemented-selection |
| 4 | AP-20-WPS | `MODEL_AP20_WPS` / 100 | `doab/doah` | `viatomAp20Device`; model `AP-20-WPS` ([guide](../home-health/viatom/VIATOM-AP20.md)) | implemented-selection |
| 5 | Bioland-BGM | `MODEL_BIOLAND_BGM` / 82 | `doab/doak` | `viatomBiolandDevice`; profile `bioland-bgm-sdk139` ([guide](../home-health/viatom/VIATOM-BIOLAND.md)) | implemented-profile: Only explicit SDK1001 Bioland write route; README1003 conflict remains documented, without probing/fallback. |
| 6 | BP2 | `MODEL_BP2` / 19 | `doab/doam` | `viatomBp2Device`; profile `bp2-sdk139-rt` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md)) | implemented-profile: Shared manufacturer BP2/BP2A/BP2T API and registry handler; only caller-reviewed bp2-sdk139-rt INFO/serial/branch/firmware/response pins, not arbitrary firmware. Reported INFO deviceType is not assumed to equal SDK model ID. |
| 7 | BP2A | `MODEL_BP2A` / 23 | `doab/doam` | `viatomBp2Device`; profile `bp2-sdk139-rt` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md)) | implemented-profile: Shared manufacturer BP2/BP2A/BP2T API and registry handler; only caller-reviewed bp2-sdk139-rt INFO/serial/branch/firmware/response pins, not arbitrary firmware. Reported INFO deviceType is not assumed to equal SDK model ID. |
| 8 | BP2T | `MODEL_BP2T` / 31 | `doab/doam` | `viatomBp2Device`; profile `bp2-sdk139-rt` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md)) | implemented-profile: Shared manufacturer BP2/BP2A/BP2T API and registry handler; only caller-reviewed bp2-sdk139-rt INFO/serial/branch/firmware/response pins, not arbitrary firmware. Reported INFO deviceType is not assumed to equal SDK model ID. |
| 9 | BP2W | `MODEL_BP2W` / 32 | `doab/dob` | `viatomBp2wDevice`; profile `bp2w-sdk139-rt` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP2W.md)) | implemented-profile |
| 10 | BP3A | `MODEL_BP3A` / 118 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3A` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 11 | BP3B | `MODEL_BP3B` / 119 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3B` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 12 | BP3C | `MODEL_BP3C` / 155 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3C` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 13 | BP3D | `MODEL_BP3D` / 135 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3D` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 14 | BP3E | `MODEL_BP3E` / 156 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3E` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 15 | BP3F | `MODEL_BP3F` / 136 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3F` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 16 | BP3G | `MODEL_BP3G` / 137 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3G` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 17 | BP3H | `MODEL_BP3H` / 157 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3H` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 18 | BP3K | `MODEL_BP3K` / 158 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3K` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 19 | BP3L | `MODEL_BP3L` / 164 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3L` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 20 | BP3Z | `MODEL_BP3Z` / 159 | `doab/doba` | `viatomBp3Device`; profile `bp3-sdk139-rt`, model `BP3Z` ([guide](../home-health/viatom/blood-pressure/VIATOM-BP3.md)) | implemented-profile |
| 21 | BPM-188 | `MODEL_BPM` / 26 | `doab/dobd` | `viatomBpm188Device`; profile `bpm188-sdk139` ([guide](../home-health/viatom/blood-pressure/VIATOM-BPM188.md)) | implemented-profile |
| 22 | Checkme | `MODEL_CHECKME` / 91 | `doab/dobi` | `viatomCheckmeProLogDevice`; profile `checkme-pro-classic-v1` ([guide](../home-health/viatom/monitors/VIATOM-CHECKME-PRO-NATIVE.md)) | implemented-profile |
| 23 | CheckmeLE | `MODEL_CHECKME_LE` / 56 | `doab/dobj` | `viatomCheckmeLeLogDevice`; profile `checkme-le-classic-v1` ([guide](../home-health/viatom/monitors/VIATOM-CHECKME-LE-NATIVE.md)) | implemented-profile |
| 24 | Vetcorder | `MODEL_VETCORDER` / 45 | `doab/dogi` | [Separate veterinary scope](../home-health/viatom/monitors/VIATOM-CHECKME-MONITOR.md) | separate-scope |
| 25 | CheckADV | `MODEL_CHECK_ADV` / 61 | `doab/dogi` | `viatomCheckmeMonitorDevice`; profile `checkme-monitor-a55a43-v1` ([guide](../home-health/viatom/monitors/VIATOM-CHECKME-MONITOR.md)) | implemented-profile |
| 26 | Checkme Pod | `MODEL_CHECK_POD` / 22 | `doab/dobl` | `viatomCheckmePodDevice`; profile `checkme-pod-classic-v1` ([guide](../home-health/viatom/monitors/VIATOM-CHECKME-POD.md)) | implemented-profile: Shared classic Pod data/file profile with exact native INFO pins. WPS label does not implement WiFi/cloud provisioning. |
| 27 | Checkme Pod-WPS | `MODEL_CHECKME_POD_WPS` / 114 | `doab/dobl` | `viatomCheckmePodDevice`; profile `checkme-pod-classic-v1` ([guide](../home-health/viatom/monitors/VIATOM-CHECKME-POD.md)) | implemented-profile: Shared classic Pod data/file profile with exact native INFO pins. WPS label does not implement WiFi/cloud provisioning. |
| 28 | ER1 | `MODEL_ER1` / 7 | `doab/docd` | `viatomEcgModelDevice`; model `ER1` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 29 | VBeat | `MODEL_ER1_N` / 16 | `doab/docd` | `viatomEcgModelDevice`; model `VBeat` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 30 | HHM1 | `MODEL_HHM1` / 73 | `doab/docd` | `viatomEcgModelDevice`; model `HHM1` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 31 | ER1S | `MODEL_ER1S` / 127 | `doab/docd` | `viatomEcgModelDevice`; model `ER1S` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 32 | ER1-S | `MODEL_ER1_S` / 145 | `doab/docd` | `viatomEcgModelDevice`; model `ER1-S` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 33 | ER1-H | `MODEL_ER1_H` / 146 | `doab/docd` | `viatomEcgModelDevice`; model `ER1-H` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 34 | ER1-W | `MODEL_ER1_W` / 147 | `doab/docd` | `viatomEcgModelDevice`; model `ER1-W` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 35 | ER1-L | `MODEL_ER1_L` / 148 | `doab/docd` | `viatomEcgModelDevice`; model `ER1-L` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 36 | ER2 | `MODEL_ER2` / 33 | `doab/docf` | `viatomEcgModelDevice`; model `ER2` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 37 | LP ER2 | `MODEL_LP_ER2` / 77 | `doab/docf` | `viatomEcgModelDevice`; model `LP ER2` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 38 | DuoEK | `MODEL_DUOEK` / 8 | `doab/docf` | `viatomEcgModelDevice`; model `DuoEK` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 39 | HHM2 | `MODEL_HHM2` / 74 | `doab/docf` | `viatomEcgModelDevice`; model `HHM2` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 40 | HHM3 | `MODEL_HHM3` / 75 | `doab/docf` | `viatomEcgModelDevice`; model `HHM3` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 41 | ER2-S | `MODEL_ER2_S` / 149 | `doab/docf` | `viatomEcgModelDevice`; model `ER2-S` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 42 | ER3 | `MODEL_ER3` / 95 | `doab/doch` | `viatomEcgModelDevice`; model `ER3` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 43 | M12 | `MODEL_M12` / 152 | `doab/doch` | `viatomEcgModelDevice`; model `M12` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 44 | Lepod | `MODEL_LEPOD` / 96 | `doab/doef` | `viatomEcgModelDevice`; model `Lepod` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 45 | Lepod Pro | `MODEL_LEPOD_PRO` / 151 | `doab/doef` | `viatomEcgModelDevice`; model `Lepod Pro` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) | implemented-selection |
| 46 | ECN | `MODEL_ECN` / 110 | `doab/doca` | `viatomEcnDevice`; profile `ecn-sdk139-demand` ([guide](../home-health/viatom/VIATOM-ECN.md)) | implemented-profile |
| 47 | FHR-666(BLE) | `MODEL_FHR` / 28 | `doab/docm` | `viatomFhr666Device`; profile `fhr666-sdk139` ([guide](../home-health/viatom/VIATOM-FHR666.md)) | implemented-profile |
| 48 | LEM1 | `MODEL_LEM` / 27 | `doab/doec` | `viatomLemDevice`; profile `lem1-sdk139-readonly` ([guide](../home-health/viatom/VIATOM-LEM.md)) | implemented-profile |
| 49 | LP-BP2W | `MODEL_LP_BP2W` / 52 | `doab/doei` | `viatomLpBp2wDevice`; profile `lpbp2w-sdk139-rt` ([guide](../home-health/viatom/blood-pressure/VIATOM-LP-BP2W.md)) | implemented-profile |
| 50 | LPM311 | `MODEL_LPM311` / 78 | `doab/doek` | `viatomLpm311Device`; profile `lpm311-sdk139` ([guide](../home-health/viatom/VIATOM-LPM311.md)) | implemented-profile |
| 51 | O2Ring | `MODEL_O2RING` / 4 | `doah/doab` | `viatomOxyModelDevice`; model `O2Ring` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 52 | O2M | `MODEL_O2M` / 25 | `doah/doab` | `viatomOxyModelDevice`; model `O2M` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 53 | BabyO2 | `MODEL_BABYO2` / 13 | `doah/doab` | `viatomOxyModelDevice`; model `BabyO2` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 54 | BabyO2N | `MODEL_BABYO2N` / 29 | `doah/doab` | `viatomOxyModelDevice`; model `BabyO2N` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 55 | O2 | `MODEL_CHECKO2` / 1 | `doah/doab` | `viatomOxyModelDevice`; model `O2` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 56 | SleepO2 | `MODEL_SLEEPO2` / 3 | `doah/doab` | `viatomOxyModelDevice`; model `SleepO2` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 57 | O2BAND | `MODEL_SNOREO2` / 2 | `doah/doab` | `viatomOxyModelDevice`; model `O2BAND` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 58 | WearO2 | `MODEL_WEARO2` / 5 | `doah/doab` | `viatomOxyModelDevice`; model `WearO2` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 59 | SleepU | `MODEL_SLEEPU` / 6 | `doah/doab` | `viatomOxyModelDevice`; model `SleepU` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 60 | Oxylink | `MODEL_OXYLINK` / 10 | `doah/doab` | `viatomOxyModelDevice`; model `Oxylink` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 61 | KidsO2 | `MODEL_KIDSO2` / 11 | `doah/doab` | `viatomOxyModelDevice`; model `KidsO2` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 62 | Oxyfit | `MODEL_OXYFIT` / 20 | `doah/doab` | `viatomOxyModelDevice`; model `Oxyfit` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 63 | OxyRing | `MODEL_OXYRING` / 63 | `doah/doab` | `viatomOxyModelDevice`; model `OxyRing` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 64 | BBSM S1 | `MODEL_BBSM_S1` / 64 | `doah/doab` | `viatomOxyModelDevice`; model `BBSM S1` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 65 | BBSM S2 | `MODEL_BBSM_S2` / 65 | `doah/doad` | `viatomS2Device`; profile `oxy-s2-sdk139-plaintext` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-S2.md)) | implemented-profile |
| 66 | OxyU | `MODEL_OXYU` / 69 | `doah/doab` | `viatomOxyModelDevice`; model `OxyU` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 67 | AI S100 | `MODEL_AI_S100` / 72 | `doah/doab` | `viatomOxyModelDevice`; model `AI-S100` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection; Use the explicit selection shown; original manufacturer label is preserved and no runtime alias was added. |
| 68 | O2M-WPS | `MODEL_O2M_WPS` / 101 | `doah/doab` | `viatomOxyModelDevice`; model `O2M-WPS` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 69 | CMRing | `MODEL_CMRING` / 66 | `doah/doab` | `viatomOxyModelDevice`; model `CMRing` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 70 | Oxyfit-WPS | `MODEL_OXYFIT_WPS` / 112 | `doah/doab` | `viatomOxyModelDevice`; model `Oxyfit-WPS` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 71 | KidsO2-WPS | `MODEL_KIDSO2_WPS` / 113 | `doah/doab` | `viatomOxyModelDevice`; model `KidsO2-WPS` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) | implemented-selection |
| 72 | BBSM S3 | `MODEL_BBSM_S3` / 199 | `doah/doaf` | `viatomS3Device`; profile `oxy-s3-sdk139-plaintext` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-S3.md)) | implemented-profile |
| 73 | O2Ring S | `MODEL_O2RING_S` / 124 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2Ring S` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) | implemented-selection: Explicit OxyII model/pins and declared plaintext or reviewed key-reply contract only; HID support is separately restricted to reviewed O2Ring-S HID64/report0. |
| 74 | S8-AW | `MODEL_S8_AW` / 144 | `doab/dof` | `viatomOxy2ModelDevice`; model `S8-AW` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) | implemented-selection: Explicit OxyII model/pins and declared plaintext or reviewed key-reply contract only; HID support is separately restricted to reviewed O2Ring-S HID64/report0. |
| 75 | Band-WU | `MODEL_BAND_WU` / 175 | `doab/dof` | `viatomOxy2ModelDevice`; model `Band-WU` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) | implemented-selection: Explicit OxyII model/pins and declared plaintext or reviewed key-reply contract only; HID support is separately restricted to reviewed O2Ring-S HID64/report0. |
| 76 | SHQO2Pro | `MODEL_SHQO2_PRO` / 180 | `doab/dof` | `viatomOxy2ModelDevice`; model `SHQO2Pro` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) | implemented-selection: Explicit OxyII model/pins and declared plaintext or reviewed key-reply contract only; HID support is separately restricted to reviewed O2Ring-S HID64/report0. |
| 77 | BBSM BS1 | `MODEL_BBSM_BS1` / 185 | `doab/doaj` | `viatomBs1Device`; profile `bbsm-bs1-sdk139-plaintext-readonly` ([guide](../home-health/viatom/VIATOM-BBSM-BS1.md)) | implemented-profile: Explicit caller-established plaintext readonly profile; native encryption requires-session-contract; stored FileContent uninterpreted; no firmware/physical acceptance. |
| 78 | PF-10AW-1 | `MODEL_PF_10AW_1` / 123 | `doab/dofl` | `viatomPf10Aw1Device`; model `PF-10AW-1` ([guide](../home-health/viatom/VIATOM-PF10AW1.md)) | implemented-selection |
| 79 | PF-10BWS | `MODEL_PF_10BWS` / 126 | `doab/dofl` | `viatomPf10Aw1Device`; model `PF-10BWS` ([guide](../home-health/viatom/VIATOM-PF10AW1.md)) | implemented-selection |
| 80 | SA10AW-PU | `MODEL_SA10AW_PU` / 133 | `doab/dofl` | `viatomPf10Aw1Device`; model `SA10AW-PU` ([guide](../home-health/viatom/VIATOM-PF10AW1.md)) | implemented-selection |
| 81 | PF10BW-VE | `MODEL_PF10BW_VE` / 134 | `doab/dofl` | `viatomPf10Aw1Device`; model `PF10BW-VE` ([guide](../home-health/viatom/VIATOM-PF10AW1.md)) | implemented-selection |
| 82 | PC-60FW | `MODEL_PC60FW` / 30 | `doab/dofd` | `viatomPc60Device`; model `PC-60FW` ([guide](../home-health/viatom/oximetry/VIATOM-PC60.md)) | implemented-selection |
| 83 | POD-1 | `MODEL_POD_1W` / 37 | `doab/dofd` | `viatomPfPodDevice`; model `POD-1` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 84 | S5W | `MODEL_S5W` / 70 | `doab/dofd` | `viatomPfPodDevice`; model `S5W` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 85 | S6W | `MODEL_S6W` / 80 | `doab/dofd` | `viatomPfPodDevice`; model `S6W` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 86 | S6W1 | `MODEL_S6W1` / 84 | `doab/dofd` | `viatomPfPodDevice`; model `S6W1` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 87 | S7W | `MODEL_S7W` / 81 | `doab/dofd` | `viatomPfPodDevice`; model `S7W` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 88 | S7BW | `MODEL_S7BW` / 83 | `doab/dofd` | `viatomPfPodDevice`; model `S7BW` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 89 | PF-10 | `MODEL_PF_10` / 57 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 90 | PF-10AW | `MODEL_PF_10AW` / 85 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10AW` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 91 | PF-10AW1 | `MODEL_PF_10AW1` / 86 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10AW1` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 92 | PF-10BW | `MODEL_PF_10BW` / 87 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10BW` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 93 | PF-10BW1 | `MODEL_PF_10BW1` / 88 | `doab/dofd` | `viatomPfPodDevice`; model `PF-10BW1` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 94 | PC-60NW-1 | `MODEL_PC_60NW_1` / 36 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW-1` ([guide](../home-health/viatom/oximetry/VIATOM-PC60.md)) | implemented-selection |
| 95 | POD-2B | `MODEL_POD2B` / 35 | `doab/dofd` | `viatomPfPodDevice`; model `POD-2B` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 96 | PF-20 | `MODEL_PF_20` / 58 | `doab/dofd` | `viatomPfPodDevice`; model `PF-20` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 97 | PF-20B | `MODEL_PF_20B` / 90 | `doab/dofd` | `viatomPfPodDevice`; model `PF-20B` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 98 | PF-20AW | `MODEL_PF_20AW` / 89 | `doab/dofd` | `viatomPfPodDevice`; model `PF-20AW` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) | implemented-selection |
| 99 | OxySmart | `MODEL_OXYSMART` / 14 | `doab/dofd` | `viatomOxySmartDevice`; model `OxySmart` ([guide](../home-health/viatom/oximetry/VIATOM-OXYSMART.md)) | implemented-selection |
| 100 | PC-66B | `MODEL_PC66B` / 42 | `doab/dofd` | `viatomPc66Device`; model `PC-66B` ([guide](../home-health/viatom/oximetry/VIATOM-PC66.md)) | implemented-selection |
| 101 | PC-60NW_SN | `MODEL_PC_60NW` / 60 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW_SN` ([guide](../home-health/viatom/oximetry/VIATOM-PC60.md)) | implemented-selection |
| 102 | PC-60NW | `MODEL_PC_60NW_NO_SN` / 109 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW` ([guide](../home-health/viatom/oximetry/VIATOM-PC60.md)) | implemented-selection |
| 103 | PC-60NW_BLE | `MODEL_PC60NW_BLE` / 97 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW_BLE` ([guide](../home-health/viatom/oximetry/VIATOM-PC60.md)) | implemented-selection |
| 104 | PC-60NW-WPS | `MODEL_PC60NW_WPS` / 98 | `doab/dofd` | `viatomPc60Device`; model `PC-60NW-WPS` ([guide](../home-health/viatom/oximetry/VIATOM-PC60.md)) | implemented-selection |
| 105 | PC-68B | `MODEL_PC68B` → `MODEL_PC_68B` / 54 | `doab/dofg` | `viatomPc68Device`; profile `pc68-sdk139` ([guide](../home-health/viatom/oximetry/VIATOM-PC68.md)) | implemented-profile |
| 106 | PC80B | `MODEL_PC80B` / 43 | `doab/dofj` | `viatomPc80Device`; profile `pc80b-150hz-v1` ([guide](../home-health/viatom/ecg/VIATOM-PC80-NATIVE.md)) | implemented-profile: Shared pinned PC80 native/host-feed profile; source spelling including final colon retained. No ClassicSPP/alternate radio inferred from model label. |
| 107 | PC80B-BLE | `MODEL_PC80B_BLE` / 92 | `doab/dofj` | `viatomPc80Device`; profile `pc80b-150hz-v1` ([guide](../home-health/viatom/ecg/VIATOM-PC80-NATIVE.md)) | implemented-profile: Shared pinned PC80 native/host-feed profile; source spelling including final colon retained. No ClassicSPP/alternate radio inferred from model label. |
| 108 | PC80B_BLE: | `MODEL_PC80B_BLE2` / 102 | `doab/dofj` | `viatomPc80Device`; profile `pc80b-150hz-v1` ([guide](../home-health/viatom/ecg/VIATOM-PC80-NATIVE.md)) | implemented-profile: Shared pinned PC80 native/host-feed profile; source spelling including final colon retained. No ClassicSPP/alternate radio inferred from model label. |
| 109 | PC-100 | `MODEL_PC100` / 17 | `doab/dofa` | `viatomPc100Device`; profile `pc100-sdk139` ([guide](../home-health/viatom/monitors/VIATOM-PC100.md)) | implemented-profile |
| 110 | PC_300SNT | `MODEL_PC300` / 55 | `doab/dofc` | `viatomPc300Device`; model `PC_300SNT` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) | implemented-selection |
| 111 | PC_300SNT-BLE | `MODEL_PC300_BLE` / 94 | `doab/dofc` | `viatomPc300Device`; model `PC_300SNT-BLE` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) | implemented-selection |
| 112 | GM_300SNT | `MODEL_GM_300SNT` / 111 | `doab/dofc` | `viatomPc300Device`; model `GM_300SNT` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) | implemented-selection |
| 113 | PoctorM3102 | `MODEL_POCTOR_M3102` / 79 | `doab/dofn` | `viatomPoctorDevice`; profile `poctor-m3102-sdk139` ([guide](../home-health/viatom/VIATOM-POCTOR.md)) | implemented-profile |
| 114 | Pulsebit | `MODEL_PULSEBITEX` / 9 | `doab/doga` | `viatomPulsebitRecordingDevice`; model `Pulsebit` ([guide](../home-health/viatom/ecg/VIATOM-PULSEBIT-NATIVE.md)) | implemented-selection |
| 115 | HHM4 | `MODEL_HHM4` / 76 | `doab/doga` | `viatomPulsebitRecordingDevice`; model `HHM4` ([guide](../home-health/viatom/ecg/VIATOM-PULSEBIT-NATIVE.md)) | implemented-selection |
| 116 | SP-20 | `MODEL_SP20` / 51 | `doab/dogb` | `viatomSp20Device`; model `SP-20` ([guide](../home-health/viatom/oximetry/VIATOM-SP20.md)) | implemented-selection |
| 117 | SP-20-BLE | `MODEL_SP20_BLE` / 93 | `doab/dogb` | `viatomSp20Device`; model `SP-20-BLE` ([guide](../home-health/viatom/oximetry/VIATOM-SP20.md)) | implemented-selection |
| 118 | SP-20-WPS | `MODEL_SP20_WPS` / 99 | `doab/dogb` | `viatomSp20Device`; model `SP-20-WPS` ([guide](../home-health/viatom/oximetry/VIATOM-SP20.md)) | implemented-selection |
| 119 | R20 | `MODEL_R20` / 107 | `doab/dogh` | `viatomVentilatorDevice`; model `R20` ([guide](../home-health/viatom/VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 120 | R21 | `MODEL_R21` / 115 | `doab/dogh` | `viatomVentilatorDevice`; model `R21` ([guide](../home-health/viatom/VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 121 | R10 | `MODEL_R10` / 116 | `doab/dogh` | `viatomVentilatorDevice`; model `R10` ([guide](../home-health/viatom/VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 122 | R11 | `MODEL_R11` / 117 | `doab/dogh` | `viatomVentilatorDevice`; model `R11` ([guide](../home-health/viatom/VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 123 | LERES | `MODEL_LERES` / 108 | `doab/dogh` | `viatomVentilatorDevice`; model `LERES` ([guide](../home-health/viatom/VIATOM-VENTILATOR.md)) | implemented-selection: Selected plaintext read-only baseline only; native encrypted bootstrap remains requires-session-contract. |
| 124 | VTM 20F | `MODEL_TV221U` / 15 | `doab/dogk` | `viatomVtm20fDevice`; profile `vtm20f-sdk139` ([guide](../home-health/viatom/VIATOM-VTM20F.md)) | implemented-profile |
| 125 | VTM AD5 | `MODEL_VTM_AD5` / 50 | `doab/doa` | `viatomAd5Device`; profile `vtm-ad5-sdk139` ([guide](../home-health/viatom/VIATOM-AD5.md)) | implemented-profile |
| 126 | MD1000AF4 | `MODEL_FETAL` / 12 | `doab/doa` | `viatomMd1000Device`; profile `md1000af4-sdk139` ([guide](../home-health/viatom/VIATOM-MD1000.md)) | implemented-profile |
| 127 | VCOMIN | `MODEL_VCOMIN` / 21 | `doab/dogf` | `viatomVcominDevice`; profile `vcomin-sdk139` ([guide](../home-health/viatom/VIATOM-VCOMIN.md)) | implemented-profile |

#### Additional SDK selections

These existing selections were outside the original127 README heading labels; they do not increase the original source count or imply additional wire protocols.

| Selection | SDK constant / ID | Source handler | Existing route |
| --- | --- | --- | --- |
| O2NCI | `MODEL_RINGO2` / 48 | `doah/doab` | `viatomOxyModelDevice`; model `O2NCI` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| PC-200-BLE | `MODEL_PC200_BLE` / 104 | `doab/dofc` | `viatomPc300Device`; model `PC-200-BLE` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) |
| Si PO6 | `MODEL_SI_PO6` / 120 | `doah/doah` | `viatomSiDevice`; model `Si PO6` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-SI.md)) |
| CMI_PC303 | `MODEL_CMI_PC303` / 122 | `doab/dofc` | `viatomPc300Device`; model `CMI_PC303` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) |
| GM_300SNT-BLE | `MODEL_GM_300SNT_BLE` / 128 | `doab/dofc` | `viatomPc300Device`; model `GM_300SNT-BLE` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) |
| Si PO2 | `MODEL_SI_PO2` / 130 | `doah/doah` | `viatomSiDevice`; model `Si PO2` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-SI.md)) |
| POD-1W-WU | `MODEL_POD_1W_WU` / 140 | `doab/dofd` | `viatomPfPodDevice`; model `POD-1W-WU` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) |
| S5W-VU | `MODEL_S5W_VU` / 141 | `doab/dofd` | `viatomPfPodDevice`; model `S5W-VU` ([guide](../home-health/viatom/VIATOM-PF-POD.md)) |
| PC66B-VE | `MODEL_PC66B_VE` / 162 | `doab/dofd` | `viatomPc66Device`; model `PC66B-VE` ([guide](../home-health/viatom/oximetry/VIATOM-PC66.md)) |
| CMTouch | `MODEL_CM_TOUCH` / 165 | `doab/docf` | `viatomEcgModelDevice`; model `CMTouch` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) |
| LEPU-ER2 | `MODEL_LEPU_ER2` / 168 | `doab/docf` | `viatomEcgModelDevice`; model `LEPU-ER2` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) |
| O2S | `MODEL_O2S` / 170 | `doah/doab` | `viatomOxyModelDevice`; model `O2S` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| Lepu PO6 | `MODEL_LEPU_PO6` / 171 | `doah/doab` | `viatomOxyModelDevice`; model `Lepu PO6` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| Si PO4 | `MODEL_SI_PO4` / 174 | `doah/doah` | `viatomSiDevice`; model `Si PO4` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-SI.md)) |
| M5 | `MODEL_M5` / 176 | `doab/doch` | `viatomEcgModelDevice`; model `M5` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) |
| PF10AW-ME | `MODEL_PF10AW_ME` / 181 | `doab/dofl` | `viatomPf10Aw1Device`; model `PF10AW-ME` ([guide](../home-health/viatom/VIATOM-PF10AW1.md)) |
| BM10 | `MODEL_BM10` / 182 | `doah/doab` | `viatomOxyModelDevice`; model `BM10` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| LEPU ER1 | `MODEL_LEPU_ER1` / 184 | `doab/docd` | `viatomEcgModelDevice`; model `LEPU ER1` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) |
| PC-200 | `MODEL_PC200` / 186 | `doab/dofc` | `viatomPc300Device`; model `PC-200` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) |
| QC-200 | `MODEL_QC200` / 187 | `doab/dofc` | `viatomPc300Device`; model `QC-200` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) |
| DUAL-SPP | `MODEL_DUAL_SPP` / 191 | `doab/dofc` | `viatomPc300Device`; model `DUAL-SPP` ([guide](../home-health/viatom/monitors/VIATOM-PC300-MODELS.md)) |
| JFR1001 | `MODEL_JFR1001` / 193 | `doah/doab` | `viatomOxyModelDevice`; model `JFR1001` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| JFK1001 | `MODEL_JFK1001` / 197 | `doah/doab` | `viatomOxyModelDevice`; model `JFK1001` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| O2RingF | `MODEL_O2RINGF` / 203 | `doah/doab` | `viatomOxyModelDevice`; model `O2RingF` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| OMP | `MODEL_OMP` / 213 | `doah/doab` | `viatomOxyModelDevice`; model `OMP` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| O2Ring-RE | `MODEL_O2RING_RE` / 217 | `doah/doab` | `viatomOxyModelDevice`; model `O2Ring-RE` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| O2Ring SF | `MODEL_O2RING_SF` / 219 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2Ring SF` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) |
| O2MP | `MODEL_O2MP` / 220 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2MP` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) |
| O2Ring SP | `MODEL_O2RING_SP` / 221 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2Ring SP` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) |
| O2R WAVE | `MODEL_O2R_WAVE` / 222 | `doah/doab` | `viatomOxyModelDevice`; model `O2R WAVE` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| OxyU SE | `MODEL_OXYU_SE` / 225 | `doah/doab` | `viatomOxyModelDevice`; model `OxyU SE` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| O2Ring SC | `MODEL_O2RING_SC` / 226 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2Ring SC` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) |
| O2RMed S | `MODEL_O2RMED_S` / 227 | `doab/dof` | `viatomOxy2ModelDevice`; model `O2RMed S` ([guide](../home-health/viatom/oximetry/VIATOM-OXY2-MODELS.md)) |
| EZY-HB-01 | `MODEL_EZY_HB_01` / 229 | `doab/docf` | `viatomEcgModelDevice`; model `EZY-HB-01` ([guide](../home-health/viatom/ecg/VIATOM-ECG-MODELS.md)) |
| SHQFlex | `MODEL_SHQFLEX` / 232 | `doah/doab` | `viatomOxyModelDevice`; model `SHQFlex` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| O2 Intg | `MODEL_O2_INTG` / 233 | `doah/doab` | `viatomOxyModelDevice`; model `O2 Intg` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| MT PO2 | `MODEL_MT_PO2` / 242 | `doah/doab` | `viatomOxyModelDevice`; model `MT PO2` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |
| MT PO4 | `MODEL_MT_PO4` / 243 | `doah/doab` | `viatomOxyModelDevice`; model `MT PO4` ([guide](../home-health/viatom/oximetry/VIATOM-OXY-MODELS.md)) |

</details>

### BrainFlow model profiles

These **42 named profiles** are read from the current exported registry. Select `brainFlowProfileDevice` from `health-codec-node/profiles` for descriptor-bound metric mappings, and supply the correct native library and board transport parameters. Actual SDK synthetic/playback evidence is described by each model guide. Physical model/firmware/platform acceptance remains pending.

<details>
<summary>All named BrainFlow profiles, board IDs and declared metrics</summary>

| Profile ID | Board ID | Declared metric routes | Minimum library version |
| --- | --- | --- | --- |
| `neurosity-crown` | 23 | `eeg` | See selected profile guide |
| `neurosity-notion-1` | 13 | `eeg` | See selected profile guide |
| `neurosity-notion-2` | 14 | `eeg` | See selected profile guide |
| `emotibit` | 47 | `accelerometer`, `gyroscope`, `magnetometer`, `ppg`, `eda`, `temperature` | See selected profile guide |
| `brainbit` | 7 | `eeg` | See selected profile guide |
| `callibri-eeg` | 9 | `eeg` | See selected profile guide |
| `callibri-emg` | 10 | `emg` | See selected profile guide |
| `callibri-ecg` | 11 | `ecg` | See selected profile guide |
| `unicorn` | 8 | `eeg`, `accelerometer`, `gyroscope` | See selected profile guide |
| `mentalab-explore-4` | 44 | `eeg`, `accelerometer`, `gyroscope`, `temperature` | See selected profile guide |
| `mentalab-explore-8` | 45 | `eeg`, `accelerometer`, `gyroscope`, `temperature` | See selected profile guide |
| `shimmer3` | 68 | `accelerometer`, `gyroscope`, `magnetometer`, `ecg`, `eda`, `temperature` | 5.23.0 |
| `muse-s-athena` | 67 | `eeg`, `accelerometer`, `gyroscope`, `nirs` | 5.22.0 |
| `galea` | 3 | `eeg`, `emg`, `eog`, `eda`, `ppg`, `temperature`, `accelerometer`, `gyroscope`, `magnetometer` | 5.23.0 |
| `ant-neuro-ee-410` | 24 | `emg` | 5.23.0 |
| `ant-neuro-ee-411` | 25 | `eeg` | 5.23.0 |
| `ant-neuro-ee-430` | 26 | `eeg` | 5.23.0 |
| `ant-neuro-ee-211` | 27 | `eeg` | 5.23.0 |
| `ant-neuro-ee-212` | 28 | `eeg` | 5.23.0 |
| `ant-neuro-ee-213` | 29 | `eeg` | 5.23.0 |
| `ant-neuro-ee-214` | 30 | `eeg`, `emg` | 5.23.0 |
| `ant-neuro-ee-215` | 31 | `eeg`, `emg` | 5.23.0 |
| `ant-neuro-ee-221` | 32 | `eeg` | 5.23.0 |
| `ant-neuro-ee-222` | 33 | `eeg` | 5.23.0 |
| `ant-neuro-ee-223` | 34 | `eeg`, `emg` | 5.23.0 |
| `ant-neuro-ee-224` | 35 | `eeg` | 5.23.0 |
| `ant-neuro-ee-225` | 36 | `eeg`, `emg` | 5.23.0 |
| `ant-neuro-ee-511` | 51 | `eeg`, `emg` | 5.23.0 |
| `pieeg` | 56 | `eeg` | 5.23.0 |
| `oymotion-gforce-pro` | 16 | `emg` | 5.23.0 |
| `oymotion-gforce-dual` | 19 | `emg` | 5.23.0 |
| `enophone` | 37 | `eeg` | 5.23.0 |
| `synchroni-trio` | 58 | `eeg`, `ecg` | 5.23.0 |
| `synchroni-octo` | 59 | `eeg`, `ecg` | 5.23.0 |
| `synchroni-ob5000max` | 60 | `eeg` | 5.23.0 |
| `synchroni-neo` | 61 | `eeg` | 5.23.0 |
| `synchroni-uno` | 62 | `eeg` | 5.23.0 |
| `synchroni-ob3000` | 63 | `eeg`, `ecg` | 5.23.0 |
| `ironbci-32` | 65 | `eeg`, `emg`, `ecg` | 5.23.0 |
| `neuropawn-knight` | 57 | `eeg` | 5.23.0 |
| `neuropawn-knight-imu` | 66 | `eeg`, `accelerometer`, `gyroscope`, `magnetometer` | 5.23.0 |
| `biolistener` | 64 | `eeg`, `emg`, `ecg`, `eog`, `accelerometer`, `gyroscope`, `temperature` | 5.23.0 |

The loaded descriptors determine rows, presets and rates. A mapped metric retains the guide's native data semantics. [BrainFlow profile contract](../eeg/BRAINFLOW-PROFILES.md) · [Current registry](../../../health-codec-node/src/integrations/brainflow/profiles.mjs)

</details>
