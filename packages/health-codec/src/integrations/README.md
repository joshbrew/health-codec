# Driver directory

[Application examples](../../examples/README.md) · [Shared API and driver settings](../../examples/README.md#what-changes-when-you-switch-devices) · [All guides](../../docs/README.md)

Choose a family below or use the [support table](../../docs/reference/SUPPORT.md) to compare validation and access limits. [Recipes](../../docs/start/RECIPES.md) · [Installation](../../docs/start/BACKENDS.md) · [Typed methods](../../docs/reference/DEVICE-ACCESS-COVERAGE.md)

[Watches and rings](#watches-and-rings) · [Health records and fitness services](#health-records-and-fitness-services) · [Bluetooth and sensor boards](#bluetooth-and-sensor-boards) · [EEG and brain interfaces](#eeg-and-brain-interfaces) · [Biosignals and biofeedback](#biosignals-and-biofeedback) · [Optical sensors and NIRS](#optical-sensors-and-nirs) · [Gaze and motion](#gaze-and-motion) · [Home health and sleep](#home-health-and-sleep) · [Clinical and laboratory](#clinical-and-laboratory) · [Imaging and ultrasound](#imaging-and-ultrasound) · [Streams and recordings](#streams-and-recordings) · [Environment and home automation](#environment-and-home-automation) · [Haptics and input devices](#haptics-and-input-devices)

## Watches and rings

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [Bangle.js](banglejs/README.md) | Live Bluetooth | Bluetooth | Core |
| [Biostrap](biostrap/README.md) | Cloud request | Cloud | Core |
| [Circular selected phone-store history](circular/README.md) | Phone health history | Health store | Core |
| [COROS](coros/README.md) | Cloud request | Cloud | Core |
| [Movano Evie / separate EvieMED access audit](evie/README.md) | Evie/EvieMED access inventory | Access notes only | — |
| [Fitbit](fitbit/README.md) | Cloud request | Cloud | Core |
| [Garmin](garmin/README.md) | Cloud request | Cloud | Core |
| [Amazfit Helio Strap](helio-strap/README.md) | Live Bluetooth | Bluetooth | Core |
| [HONOR Health Kit](honor/README.md) | Cloud request | Cloud | Core |
| [Huawei Health Service Kit](huawei/README.md) | Cloud request | Cloud | Core |
| [OnePlus / OHealth](oneplus/README.md) | Phone health history | Health store, Native, Cloud | Core |
| [OPPO / OHealth / HeyTap Health](oppo/README.md) | Phone health history | Health store, Native, Cloud | Core |
| [Oura](oura/README.md) | Cloud request | Cloud | Core |
| [Polar](polar/README.md) | Cloud request, Live Bluetooth | Cloud, Bluetooth | Core |
| [RingConn selected phone-store history](ringconn/README.md) | Phone health history | Native | Core |
| [Samsung Health](samsung/README.md) | Phone health history, Paired watch session | Health store, Native | Core |
| [Suunto](suunto/README.md) | Cloud request | Cloud | Core |
| [Ultrahuman](ultrahuman/README.md) | Cloud request | Cloud | Core |
| [Wear OS](wear-os/README.md) | Paired watch session | Native | Core |
| [Whoop](whoop/README.md) | Cloud request | Cloud | Core |
| [Xiaomi / Redmi](xiaomi/README.md) | Phone health history, Live Bluetooth | Health store, Files, Bluetooth, Native | Core |
| [Zepp / Amazfit](zepp/README.md) | Synced watch snapshot | Native, Cloud | Zepp |

## Health records and fitness services

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [Apple Health / HealthKit](apple-health/README.md) | Phone health history | Native, Files | Core |
| [Concept2](concept2/README.md) | Cloud request | Cloud | Core |
| [Cronometer](cronometer/README.md) | User-authorized CSV/recipe JSON imports | Files | Core |
| [Google Health / Fitbit](google-health/README.md) | Cloud request | Cloud | Core |
| [Android Health Connect](health-connect/README.md) | Phone health history | Native | Core |
| [Intervals](intervals/README.md) | Cloud request | Cloud | Core |
| [Myfitnesspal](myfitnesspal/README.md) | Cloud request | Cloud, Files | Core |
| [Ridewithgps](ridewithgps/README.md) | Cloud request | Cloud | Core |
| [Strava](strava/README.md) | Cloud request | Cloud | Core |
| [Trainingpeaks](trainingpeaks/README.md) | Cloud request | Cloud | Core |
| [Wahoo](wahoo/README.md) | Cloud request | Cloud | Core |
| [Withings](withings/README.md) | Cloud OAuth/REST, raw/history/log records and subscriptions | Cloud | Core |

## Bluetooth and sensor boards

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [TI ADS1299 raw conversion frames](ads1299/README.md) | App-supplied data | Codec | Core |
| [Ads131m08](ads131m08/README.md) | Host frames → conversion decoder | Codec | Core |
| [Arduino-ads](arduino-ads/README.md) | Live serial | Serial | Core |
| [Standard Bluetooth health / fitness sensors](bluetooth-standard/README.md) | Bluetooth session, Live Bluetooth | Bluetooth | Core |
| [Bme280](bme280/README.md) | Firmware packets → decoder | Codec | Core |
| [Espruino](espruino/README.md) | Live Bluetooth | Bluetooth | Core |
| [Max3010x](max3010x/README.md) | Host FIFO bytes → optical sample decoder | Codec | Core |
| [MbientLab MetaWear / MetaMotion](metawear/README.md) | Bluetooth session | Bluetooth, Codec | Core |
| [Movesense](movesense/README.md) | Bluetooth session | Bluetooth, Files | Core |
| [Mpu6050](mpu6050/README.md) | Host register bytes → raw IMU decoder | Codec | Core |
| [Nrf5x](nrf5x/README.md) | Live Bluetooth, Live serial | Bluetooth, Serial, Codec | Core |
| [Nrf5x-singleended](nrf5x-singleended/README.md) | Live Bluetooth, Live serial | Bluetooth, Serial | Core |
| [Phidgets load-cell/analog/motion SDK channels](phidgets/README.md) | Host session | Native, Codec | Core |
| [Vernier Go Direct](vernier/README.md) | App-supplied data | Codec, Bluetooth, Native | Core |

## EEG and brain interfaces

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [AAVAA V3 raw notifications](aavaa/README.md) | App-supplied data | Codec | Core |
| [ANT Neuro EE-series](ant-neuro/README.md) | BrainFlow board session | Native | Node |
| [BrainAccess SDK callback data and Mobile / Kotlin LSL profile](brainaccess/README.md) | LSL feed, App-supplied data, Host session | Codec, Native | Core, Node |
| [BrainAlive BA_FLEX raw notifications](brainalive/README.md) | App-supplied data | Codec | Core |
| [BrainBit](brainbit/README.md) | BrainFlow board session | Native | Node |
| [Brain Products / BrainVision RDA](brainproducts/README.md) | App-supplied data | Codec, Native | Core, Node |
| [Callibri EEG / EMG / ECG](callibri/README.md) | BrainFlow board session | Native | Node |
| [Cognixion-one](cognixion-one/README.md) | Live Bluetooth, Live serial | Bluetooth, Serial, Codec | Core |
| [Cyton](cyton/README.md) | Live serial | Serial, Codec | Core |
| [Cyton-daisy](cyton-daisy/README.md) | Live serial | Serial | Core |
| [Wearable Sensing DSI / LSL and optional direct C SDK](dsi/README.md) | LSL feed, App-supplied data, Host session | Codec, Native | Core, Node |
| [EMOTIV Cortex](emotiv/README.md) | Live Cortex subscription | Native | Core, Node |
| [Enophone EEG headphones](enophone/README.md) | BrainFlow board session | Native | Node |
| [Freeeeg](freeeeg/README.md) | Shared FreeEEG frame decoder | Codec | Core |
| [Freeeeg128](freeeeg128/README.md) | Live serial | Serial | Core |
| [Freeeeg16](freeeeg16/README.md) | Live Bluetooth, Live serial | Bluetooth, Serial | Core |
| [Freeeeg32](freeeeg32/README.md) | Live serial | Serial | Core |
| [Freeeeg32-optical](freeeeg32-optical/README.md) | Live serial | Serial | Core |
| [OpenBCI Galea](galea/README.md) | BrainFlow board session | Native | Node |
| [Ganglion](ganglion/README.md) | Live Bluetooth | Bluetooth, Codec | Core |
| [IronBCI32](ironbci/README.md) | BrainFlow board session | Native | Node |
| [Mentalab Explore](mentalab/README.md) | BrainFlow board session, LSL feed, Live or replayed packets, Recording or file, Live Bluetooth or serial | Native, Codec, Files, Bluetooth, Serial | Node, Core |
| [Muse Bluetooth and Athena native](muse/README.md) | Live Bluetooth, BrainFlow board session | Bluetooth, Codec, Native | Core, Node |
| [Neuroelectrics Enobio / Starstim EASY,NEDF,NIC TCP and LSL](neuroelectrics/README.md) | Recording or file, Network feed, LSL feed | Files, Codec, Native | Core, Node |
| [NeuroPawn Knight / Knight IMU](neuropawn/README.md) | BrainFlow board session | Native | Node |
| [Neurosity Crown / Notion](neurosity/README.md) | Live SDK subscription, BrainFlow board session | Native, Bluetooth | Core, Node |
| [NeuroSky / ThinkGear](neurosky/README.md) | Serial feed | Serial, Native | Core, Node |
| [PiEEG](pieeg/README.md) | BrainFlow board session | Native | Node |
| [MBrainTrain SMARTING host-pinned numeric/marker LSL and canonical recordings](smarting/README.md) | LSL feed | Codec, Native, Files | Core, Node |
| [Synchroni EEG / ECG models](synchroni/README.md) | BrainFlow board session | Native | Node |
| [TMSi SAGA / APEX](tmsi/README.md) | LSL feed, App-supplied data, Host session | Codec, Native | Core, Node |
| [G.tec Unicorn](unicorn/README.md) | BrainFlow board session | Native | Node |

## Biosignals and biofeedback

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [BioListener8](biolistener/README.md) | BrainFlow board session | Native | Node |
| [BIOPAC AcqKnowledge NDT](biopac/README.md) | AcqKnowledge snapshot, Network feed | Codec, Native | Core, Node |
| [BITalino](bitalino/README.md) | Serial feed | Serial, Native | Core, Node |
| [Delsys Trigno](delsys/README.md) | Network feed | Native, Codec | Core, Node |
| [EmotiBit](emotibit/README.md) | BrainFlow board session, Host session, Network feed | Native, Codec, Files | Node, Core |
| [Empatica E4 / EmbracePlus](empatica/README.md) | Recording or file | Files, Cloud | Core |
| [HeartMath emWave selected DB9 native session records](heartmath/README.md) | Recording or file | Codec, Native | Core, Node |
| [Movisens selected BLE attributes](movisens/README.md) | App-supplied data | Codec, Bluetooth, Files | Core, Node |
| [Mind Media NeXus / BioTrace+ EDF exports](nexus/README.md) | Recording or file | Files, Native | Core, Node |
| [Peanut](peanut/README.md) | Live serial | Serial, Codec | Core |
| [PLUX / biosignalsplux / OpenSignals](plux/README.md) | Live or stored data | Native | Node |
| [ADInstruments PowerLab / LabChart8 COM](powerlab/README.md) | LabChart recording | Codec, Native | Core, Node |
| [Thought Technology ProComp / BioGraph selected text exports](procomp/README.md) | Recording or file | Files, Native | Core, Node |
| [Shimmer3/3R SDK interoperability and native Shimmer3](shimmer/README.md) | BrainFlow board session, Host session | Native, Bluetooth, Serial | Node, Core |

## Optical sensors and NIRS

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [Artinis OxySoft / Brite Connect LSL](artinis/README.md) | LSL feed, Recording or file | Native, Files | Core, Node |
| [Blueberry](blueberry/README.md) | Live Bluetooth | Bluetooth, Codec | Core |
| [Blueberry2](blueberry2/README.md) | Live Bluetooth | Bluetooth | Core |
| [Hegduino](hegduino/README.md) | Live Bluetooth, Live serial | Bluetooth, Serial | Core |
| [Hegduino-v1](hegduino-v1/README.md) | Live Bluetooth, Live serial | Bluetooth, Serial | Core |
| [Mendi V4 selected BLE optical,IMU and status access](mendi/README.md) | App-supplied data | Codec, Bluetooth | Core |
| [Moxy Rev A converter codec and owned serial/common route](moxy/README.md) | Live serial | Codec, Serial | Core |
| [Near-infrared / fNIRS LSL](nirs/README.md) | LSL feed | Native | Core, Node |
| [NIRx NIRStar / Aurora LSL](nirx/README.md) | LSL feed, Recording or file | Native, Files | Core, Node |
| [OBELAB NIRSIT optical sources,recordings and numeric task markers](obelab/README.md) | LSL feed, Recording or file | Native, Files | Core, Node |
| [Statechanger](statechanger/README.md) | Live Bluetooth, Live serial | Bluetooth, Serial | Core |

## Gaze and motion

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [AMTI observed NetForce BSF105 recordings](amti/README.md) | Recording or file | Files | Core, Node |
| [Bertec force plates SDK2.57](bertec/README.md) | App-supplied data, Host session | Codec, Native | Core, Node |
| [SR Research EyeLink snapshots and optional owned link](eyelink/README.md) | App-supplied data, Host session | Codec, Native | Core, Node |
| [Gazepoint Open Gaze API](gazepoint/README.md) | Network feed | Codec, Native | Core, Node |
| [Kistler observed single-device BioWare DAT](kistler/README.md) | Recording or file | Files | Core, Node |
| [MediaPipe browser landmark and gesture inference](mediapipe/README.md) | App-supplied frames | Native | Core |
| [Moticon OpenGo exports,desktop UDP and opaque Endpoint framing](moticon/README.md) | Recording or file, Network feed, App-supplied data, Host session | Files, Native, Codec | Core, Node |
| [Pupil Labs Neon](neon/README.md) | Network feed | Native, Codec | Core, Node |
| [Noraxon MR HTTP v1](noraxon/README.md) | App-supplied data | Codec | Core |
| [Novel recorded exports and embd analog application composition](novel/README.md) | App-supplied data | Files, Codec, Native | Core |
| [OptiTrack NatNet4.2](optitrack/README.md) | App-supplied data, Network feed | Codec, Native | Core, Node |
| [Orbbec SDK depth and IMU sensors](orbbec/README.md) | App-supplied data, Host session | Codec, Native | Core, Node |
| [OYMotion gForce armbands](oymotion/README.md) | BrainFlow board session | Native | Node |
| [Pupil Labs Core](pupil-core/README.md) | Live topic subscription | Native, Codec | Core, Node |
| [RealSense direct SDK sensor callbacks](realsense/README.md) | App-supplied data, Host session | Codec, Native | Core, Node |
| [Sensel Morph independent USB CDC](sensel/README.md) | Serial feed | Serial, Codec | Core |
| [Tekscan observed MOVIE ASCII exports](tekscan/README.md) | Recording or file | Files | Core, Node |
| [Tobii Pro Glasses3 network API](tobii-glasses3/README.md) | Network feed | Native | Core |
| [Tobii Pro screen tracker SDK dictionaries](tobii-pro/README.md) | App-supplied data, Host session | Codec, Native | Core, Node |
| [Vicon Tracker OSC](vicon/README.md) | Network feed | Codec, Native | Core, Node |
| [WebGazer browser webcam gaze estimation](webgazer/README.md) | Live camera estimates | Native | Core |
| [Xsens MVN network stream](xsens/README.md) | App-supplied data, Network feed | Codec, Native | Core, Node |

## Home health and sleep

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [Abbott / FreeStyle Libre](abbott-libre/README.md) | Cloud access gate | Access notes only | — |
| [AliveCor / Kardia access inventory](alivecor/README.md) | Kardia cloud, SDK and recording access inventory | Access notes only | — |
| [A&D Medical selected BLE models](and-medical/README.md) | Live Bluetooth | Bluetooth | Core |
| [Dexcom](dexcom/README.md) | Cloud request | Cloud | Core |
| [Eight Sleep](eight-sleep/README.md) | Cloud access gate | Access notes only | — |
| [IHealth cloud and selected native SDK](ihealth/README.md) | Cloud request, Host session | Cloud, Native | Core |
| [Masimo selected Radical-7 service ASCII1](masimo/README.md) | Serial feed | Serial, Health store | Core |
| [Nightscout](nightscout/README.md) | Cloud request | Cloud | Core |
| [Nonin OEM III and7500-family serial](nonin/README.md) | Serial feed | Serial, Native | Core, Node |
| [Omron US Partner API](omron/README.md) | Cloud request | Cloud | Core |
| [Philips PAP PRS1 sessions,events,reports,signals and card files](philips-pap/README.md) | Recording or file | Files | Core |
| [ResMed selected file baseline](resmed/README.md) | Recording or file | Files | Core |
| [Wellue / Viatom health devices](viatom/README.md) | Device session, Recording or file, Stored device records | Bluetooth, Codec, Files, Native | Core, Node |

## Clinical and laboratory

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [Laboratory ASTM link and application records](astm/README.md) | ASTM frames and H/L records over serial/TCP | Codec, Serial, Native | Core, Node |
| [Siemens Atellica Rev12 ASTM laboratory reports](atellica/README.md) | App-supplied data | Codec, Native | Core, Node |
| [Roche/Hitachi cobas c 311 New Mode v1.3 ASTM reports](cobas-c311/README.md) | App-supplied data | Codec, Serial | Core, Node |
| [Dräger Infinity bedside interface audit](draeger-infinity/README.md) | Infinity serial/network/Gateway/WinAccess/FileAccess/SDC inventory | Access notes only | — |
| [Epic standards-facing FHIR R4 route](epic/README.md) | Site-authorized FHIR/SMART and explicit Group Bulk Data | Cloud | Core |
| [FHIR R4 / SMART clinical standards](fhir/README.md) | Clinical server query | Cloud | Core |
| [Clinical FHIR Bulk Data / Epic Group Export](fhir-bulk/README.md) | STU2/Epic Group export jobs and streamed NDJSON | Cloud | Core |
| [GE / Datex native observations and reviewed serial sessions](ge-datex/README.md) | App-supplied data | Codec, Serial | Core |
| [HL7 v2 ER7 / MLLP / explicit ACK](hl7-v2/README.md) | ER7/MLLP with selected encodings and explicit ACK over TCP/TLS | Codec, Native | Core, Node |
| [IHE DEV/PCD-01 observations / WCM integer waveforms](ihe-pcd/README.md) | Network feed | Codec, Native | Core, Node |
| [Mindray bedside interface audit](mindray/README.md) | General bedside/CMS/eGateway/BeneLink access inventory | Access notes only | — |
| [Mindray A-Series native observations,alerts and catalog](mindray-a-series/README.md) | App-supplied data, Host session | Codec, Serial, Native | Core, Node |
| [OpenICE / read-only DDS device gateways](openice/README.md) | Network feed | Codec, Native | Core, Node |
| [Philips IntelliVue read-only Data Export sessions](philips-intellivue/README.md) | Network feed | Codec, Native | Core, Node |
| [IEEE11073 SDC / read-only BICEPS gateway](sdc/README.md) | Network feed | Codec, Native | Core, Node |
| [Sysmex CN-series9.03 typed ASTM reports](sysmex-cn/README.md) | App-supplied data | Codec, Serial, Native | Core, Node |
| [Sysmex CS-2500 US3.01/OUS3.02 typed ASTM reports](sysmex-cs2500/README.md) | App-supplied data | Codec, Serial, Native | Core, Node |

## Imaging and ultrasound

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [ARRUS ultrasound RF/IQ host-output bridge](arrus/README.md) | App-supplied data, Host session | Codec, Native | Core, Node |
| [Cephasonics observed CHCAP12 decoder; CuSDK/US-Server access gated](cephasonics/README.md) | Observed CHCAP12 payload decoder | Codec | Core |
| [Clarius Research playback and Cast13.1 receive/native SDK host](clarius/README.md) | Recording or file, App-supplied data, Host session | Files, Native | Core, Node |
| [DICOMweb / PACS imaging and waveform bytes](dicomweb/README.md) | QIDO/WADO metadata, instances, frames and bulk bytes | Cloud | Core |
| [Interson RF snapshots,owned common source and optional OpenIGTLink receive](interson/README.md) | App-supplied data, Network feed | Codec, Native | Core, Node |
| [ISMRMRD raw MRI and physiology streams](ismrmrd/README.md) | File or network feed, Recording or file, Network feed | Codec, Native, Files | Core, Node |
| [MRD2.2.1 Yardl MRI streams](mrd/README.md) | File or network feed, Recording or file, Network feed | Codec, Native | Core, Node |
| [NIfTI MRI and multidimensional files](nifti/README.md) | Recording or file | Files, Native | Core, Node |
| [OpenIGTLink image/volume/transform streams](openigtlink/README.md) | Read-only IMAGE/TRANSFORM/opaque messages over TCP | Codec, Native | Core, Node |
| [Openwater Open-LIFU UART,read-only serial/common and native exports](openlifu/README.md) | App-supplied data, Recording or file | Codec, Serial, Files | Core |
| [TELEMED native channel/RF/IQ playback and optional DLL file inspection](telemed/README.md) | Recording or file | Files, Native | Core, Node |

## Streams and recordings

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [BIDS dataset metadata and provenance](bids/README.md) | Recording or file | Files | Core |
| [BrainFlow](brainflow/README.md) | BrainFlow board session | Native | Node |
| [Lab Streaming Layer (LSL)](lsl/README.md) | LSL feed | Native | Node |
| [SNIRF optical recordings](snirf/README.md) | Recording or file | Files | Core, Node |
| [TCXv2 finite file replay](tcx/README.md) | Recording or file | Files | Core |
| [Unisens 2.0 recordings](unisens/README.md) | Recording or file | Files, Native | Core, Node |
| [WFDB waveform files / native annotations](wfdb/README.md) | Recording or file | Files, Native | Core, Node |

## Environment and home automation

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [Airthings environmental sensors](airthings/README.md) | Bluetooth session, Cloud request, Cloud push | Bluetooth, Cloud | Core |
| [Aranet environmental sensors](aranet/README.md) | Bluetooth session | Bluetooth | Core |
| [ESPHome](esphome/README.md) | Host query, Live state feed | Native, Codec | Core, Node |
| [Home Assistant](home-assistant/README.md) | Live state feed, Host query | Native, Health store | Core |

## Haptics and input devices

| Driver | Data source | Pathways | Packages |
| --- | --- | --- | --- |
| [Actronika supplied-host device,finite tools and authenticated server](actronika/README.md) | App-supplied data | Codec, Native | Core, Node |
| [Android/Wear Haptics](android-haptics/README.md) | Device status and controls | Native | Core |
| [Apple native haptics / AHAP patterns](apple-haptics/README.md) | Device status and controls | Codec, Native | Core |
| [BHaptics Player](bhaptics/README.md) | Device status and controls | Native | Core |
| [Capacitor Haptics](capacitor-haptics/README.md) | Device status and controls | Native | Core |
| [Force Dimension SDK3.17.7 selected monitoring4/4](force-dimension/README.md) | Host session | Native | Core, Node |
| [Browser Gamepad haptics](gamepad/README.md) | Device status and controls | Native | Core |
| [Haply Inverse3.5 selected monitoring and native protocols](haply/README.md) | App-supplied data | Codec, Native | Core, Node |
| [HaptX research ROS2 codec,common device and optional remote host](haptx/README.md) | App-supplied data | Codec, Native | Core, Node |
| [MANUS glove SDK,common data and optional native owner](manus/README.md) | App-supplied data | Codec, Native | Core, Node |
| [Meta haptic assets and rendering](meta-haptics/README.md) | Device status and controls | Codec, Native | Core |
| [Novint Falcon selected monitoring4/4](novint-falcon/README.md) | Host session | Codec, Native | Core, Node |
| [OpenHaptics selected monitoring4/4](openhaptics/README.md) | Host session | Native | Core, Node |
| [SenseGlove SGCore native gloves](senseglove/README.md) | Host session | Native | Core |
| [Senso DK3 and Data Provider source protocols](senso/README.md) | Host session | Codec, Native | Core, Node |
| [Teslasuit contracts,common handle and estimated native I/O](teslasuit/README.md) | App-supplied data | Codec, Native | Core, Node |
| [Ultraleap HDK-REC192 haptics](ultraleap-haptics/README.md) | Host session | Codec, Native | Core, Node |
| [WEART TouchDIVER](weart/README.md) | Host session | Codec, Native | Core, Node |
| [Browser Web Vibration](web-vibration/README.md) | Device status and controls | Native | Core |
| [WebXR input haptics](webxr/README.md) | Device status and controls | Native | Core |
| [Windows Input Haptics](windows-haptics/README.md) | Device status and controls | Native | Core |
