# Device access coverage

[All guides](../README.md) · [Browse by category](../../src/integrations/README.md) · [API reference](../api/API.md)

Find a driver by its ID. Click its name for the install command, setup, external links and examples. A factory is the function you import to create the driver.

Of 200 entries, 180 use the shared device API, with 335 different factory imports. The remaining entries cover file readers, protocols, related models and access requirements. Check [support and testing limits](SUPPORT.md) before choosing a device.

[A](#a) · [B](#b) · [C](#c) · [D](#d) · [E](#e) · [F](#f) · [G](#g) · [H](#h) · [I](#i) · [K](#k) · [L](#l) · [M](#m) · [N](#n) · [O](#o) · [P](#p) · [R](#r) · [S](#s) · [T](#t) · [U](#u) · [V](#v) · [W](#w) · [X](#x) · [Z](#z)

## A

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [AAVAA V3 raw notifications](../../src/integrations/aavaa/README.md) | device | `aavaaV3Device` from `health-codec/local/aavaa` | [setup](../eeg/AAVAA.md) |
| [Abbott / FreeStyle Libre](../../src/integrations/abbott-libre/README.md) | access-gated | Cloud approval and its documented contract are required; no adapter or common handle is implied. | [setup](GATED-INTEGRATIONS.md) |
| [Actronika supplied-host device, finite tools and authenticated server](../../src/integrations/actronika/README.md) | device | `actronikaDevice` from `health-codec/local/actronika` | [setup](../haptics/ACTRONIKA.md) |
| [TI ADS1299 raw conversion frames](../../src/integrations/ads1299/README.md) | device | `ads1299Device` from `health-codec/local/ads1299` | [setup](../sensors/ADS1299.md) |
| [ads131m08](../../src/integrations/ads131m08/README.md) | decoder | Conversion-frame decoder only; supply the real hardware framing/transport in a callbackDevice or pullDevice. | [setup](../sensors/DEVICE-PROFILES.md) |
| [Airthings environmental sensors](../../src/integrations/airthings/README.md) | device | `airthingsDevice` from `health-codec/local/airthings`<br>`airthingsAtomDevice` from `health-codec/local/airthings/atom`<br>`airthingsConsumerDevice` from `health-codec/cloud/airthings-consumer`<br>`airthingsBusinessDevice` from `health-codec/cloud/airthings-business`<br>`airthingsPublisherDevice` from `health-codec/cloud/airthings-push` | [setup](../environment/AIRTHINGS.md) |
| [AliveCor / Kardia access inventory](../../src/integrations/alivecor/README.md) | access-gated | Obtain the selected cloud/SDK/recording contract before implementing a device handle. | [setup](../home-health/ALIVECOR.md) |
| [AMTI observed NetForce BSF105 recordings](../../src/integrations/amti/README.md) | device | `amtiBsfDevice` from `health-codec/files/amti`<br>`amtiBsfDevice` from `health-codec-node/amti` | [setup](../motion/AMTI.md) |
| [A&D Medical selected BLE models](../../src/integrations/and-medical/README.md) | device | `andMedicalDevice` from `health-codec/local/and-medical` | [setup](../home-health/AND-MEDICAL.md) |
| [Android/Wear Haptics](../../src/integrations/android-haptics/README.md) | device | `androidViewFeedbackDevice` from `health-codec/local/android-view-feedback`<br>`androidVibratorDevice` from `health-codec/local/android-vibrator`<br>`androidVibratorManagerDevice` from `health-codec/local/android-vibrator-manager` | [setup](../haptics/ANDROID-HAPTICS.md) |
| [ANT Neuro EE-series](../../src/integrations/ant-neuro/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/ANT-NEURO.md) |
| [Apple native haptics / AHAP patterns](../../src/integrations/apple-haptics/README.md) | device | `appleHapticsDevice` from `health-codec/local/apple-haptics`<br>`uikitFeedbackDevice` from `health-codec/local/apple-uikit`<br>`watchKitFeedbackDevice` from `health-codec/local/apple-watchkit`<br>`appKitFeedbackDevice` from `health-codec/local/apple-appkit`<br>`gameControllerHapticsDevice` from `health-codec/local/apple-gamecontroller` | [setup](../haptics/APPLE-HAPTICS.md) |
| [Apple Health / HealthKit](../../src/integrations/apple-health/README.md) | device | `nativeHealthDevice` from `health-codec/api/sources/native-health` | [setup](../health-services/HEALTH-HISTORY.md) |
| [Aranet environmental sensors](../../src/integrations/aranet/README.md) | device | `aranetDevice` from `health-codec/local/aranet` | [setup](../environment/ARANET.md) |
| [arduino-ads](../../src/integrations/arduino-ads/README.md) | device | `profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [ARRUS ultrasound RF/IQ host-output bridge](../../src/integrations/arrus/README.md) | device | `arrusDevice` from `health-codec/clinical/arrus`<br>`arrusDevice` from `health-codec-node/arrus` | [setup](../imaging/ARRUS.md) |
| [Artinis OxySoft / Brite Connect LSL](../../src/integrations/artinis/README.md) | device | `artinisDevice` from `health-codec/local/artinis`<br>`artinisGatewayDevice` from `health-codec/local/artinis`<br>`artinisDevice` from `health-codec-node/artinis`<br>`artinisSnirfDevice` from `health-codec/files/artinis`<br>`artinisSnirfDevice` from `health-codec-node/artinis/snirf` | [setup](../optical/ARTINIS-AUDIT.md) |
| [Laboratory ASTM link and application records](../../src/integrations/astm/README.md) | protocol | Use the typed link/application session for reports and ACK/NAK; bind a selected analyzer profile such as Atellica/cobas for common getters. | [setup](../clinical/ASTM.md) |
| [Siemens Atellica Rev12 ASTM laboratory reports](../../src/integrations/atellica/README.md) | device | `atellicaDevice` from `health-codec/clinical/atellica` | [setup](../clinical/ATELLICA.md) |

[Back to index](#device-access-coverage)

## B

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Bangle.js](../../src/integrations/banglejs/README.md) | device | `bangleDevice` from `health-codec/api/local/banglejs` | [setup](../wearables/BANGLE.md) |
| [Bertec force plates SDK2.57](../../src/integrations/bertec/README.md) | device | `bertecSourceDevice` from `health-codec/local/bertec`<br>`bertecDevice` from `health-codec-node/bertec` | [setup](../motion/BERTEC-AUDIT.md) |
| [bHaptics Player](../../src/integrations/bhaptics/README.md) | device | `bhapticsDevice` from `health-codec/local/bhaptics` | [setup](../haptics/BHAPTICS.md) |
| [BIDS dataset metadata and provenance](../../src/integrations/bids/README.md) | device | `bidsDevice` from `health-codec/files/bids` | [setup](../files/BIDS.md) |
| [BioListener8](../../src/integrations/biolistener/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../biofeedback/BIOLISTENER.md) |
| [BIOPAC AcqKnowledge NDT](../../src/integrations/biopac/README.md) | device | `biopacSnapshotDevice` from `health-codec/local/biopac`<br>`biopacStreamDevice` from `health-codec/local/biopac`<br>`biopacDevice` from `health-codec-node/biopac` | [setup](../biofeedback/BIOPAC.md) |
| [biostrap](../../src/integrations/biostrap/README.md) | device | `biostrapDevice` from `health-codec/api/sources/biostrap` | [setup](../wearables/BIOSTRAP.md) |
| [BITalino](../../src/integrations/bitalino/README.md) | device | `bitalinoDevice` from `health-codec/local/bitalino` | [setup](../biofeedback/BITALINO.md) |
| [blueberry](../../src/integrations/blueberry/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble` | [setup](../sensors/DEVICE-PROFILES.md) |
| [blueberry2](../../src/integrations/blueberry2/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble` | [setup](../sensors/DEVICE-PROFILES.md) |
| [Standard Bluetooth health / fitness sensors](../../src/integrations/bluetooth-standard/README.md) | device | `standardBleDevice` from `health-codec/api/local/standard-ble`<br>`heartRateDevice` from `health-codec/api/local/heart-rate` | [setup](../sensors/STANDARD-BLE.md) |
| [bme280](../../src/integrations/bme280/README.md) | decoder | Read the sensor in firmware and supply complete packets in the expected format. The decoder reads integer and fraction pairs from the firmware. | [setup](../sensors/DEVICE-PROFILES.md) |
| [BrainAccess SDK callback data and Mobile / Kotlin LSL profile](../../src/integrations/brainaccess/README.md) | device | `brainAccessLslDevice` from `health-codec/local/brainaccess`<br>`brainAccessDevice` from `health-codec-node/brainaccess`<br>`brainAccessSdkSourceDevice` from `health-codec/local/brainaccess/sdk`<br>`brainAccessSdkDevice` from `health-codec-node/brainaccess/sdk` | [setup](../eeg/BRAINACCESS.md) |
| [BrainAlive BA_FLEX raw notifications](../../src/integrations/brainalive/README.md) | device | `brainAliveDevice` from `health-codec/local/brainalive` | [setup](../eeg/BRAINALIVE.md) |
| [BrainBit](../../src/integrations/brainbit/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/BRAINFLOW-PROFILES.md) |
| [BrainFlow](../../src/integrations/brainflow/README.md) | device | `brainFlowDevice` from `health-codec-node/brainflow` | [setup](../api/BRIDGES.md) |
| [Brain Products / BrainVision RDA](../../src/integrations/brainproducts/README.md) | device | `brainProductsDevice` from `health-codec/local/brainproducts` | [setup](../eeg/BRAINPRODUCTS.md) |

[Back to index](#device-access-coverage)

## C

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Callibri EEG / EMG / ECG](../../src/integrations/callibri/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/BRAINFLOW-PROFILES.md) |
| [Capacitor Haptics](../../src/integrations/capacitor-haptics/README.md) | device | `capacitorHapticsDevice` from `health-codec/local/capacitor-haptics` | [setup](../haptics/CAPACITOR-HAPTICS.md) |
| [Cephasonics observed CHCAP12 decoder; CuSDK/US-Server access gated](../../src/integrations/cephasonics/README.md) | decoder | Pure pinned SUPRA-observed64-channel CHCAP12 payload decode only. Direct CuSDK/US-Server connection requires exact approved SDK headers/server schema; no device lifecycle or network ABI is guessed. | [setup](../imaging/CEPHASONICS.md) |
| [Circular selected phone-store history](../../src/integrations/circular/README.md) | device | `circularDevice` from `health-codec/local/circular` | [setup](../wearables/CIRCULAR.md) |
| [Clarius Research playback and Cast13.1 receive/native SDK host](../../src/integrations/clarius/README.md) | device | `clariusRawDevice` from `health-codec/files/clarius`<br>`clariusSidecarDevice` from `health-codec/files/clarius`<br>`clariusCastDevice` from `health-codec/local/clarius`<br>`clariusCastSourceDevice` from `health-codec/local/clarius`<br>`clariusCastNativeDevice` from `health-codec-node/clarius` | [setup](../imaging/CLARIUS-NATIVE.md) |
| [Roche/Hitachi cobas c 311 New Mode v1.3 ASTM reports](../../src/integrations/cobas-c311/README.md) | device | `cobasC311Device` from `health-codec/clinical/cobas-c311` | [setup](../clinical/COBAS-C311.md) |
| [cognixion-one](../../src/integrations/cognixion-one/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble`<br>`profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [concept2](../../src/integrations/concept2/README.md) | device | `concept2Device` from `health-codec/api/sources/concept2` | [setup](../health-services/CONCEPT2.md) |
| [COROS](../../src/integrations/coros/README.md) | device | `corosDevice` from `health-codec/api/sources/coros` | [setup](../wearables/COROS.md) |
| [cronometer](../../src/integrations/cronometer/README.md) | pipeline | Use createCronometerImportClient with awaited onBatch/authorization and publish only after complete; cloud access is approval-gated. | [setup](../health-services/CRONOMETER.md) |
| [cyton](../../src/integrations/cyton/README.md) | device | `profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [cyton-daisy](../../src/integrations/cyton-daisy/README.md) | device | `profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |

[Back to index](#device-access-coverage)

## D

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Delsys Trigno](../../src/integrations/delsys/README.md) | device | `trignoDevice` from `health-codec/local/trigno` | [setup](../biofeedback/TRIGNO.md) |
| [dexcom](../../src/integrations/dexcom/README.md) | device | `dexcomDevice` from `health-codec/api/sources/dexcom` | [setup](../home-health/DEXCOM.md) |
| [DICOMweb / PACS imaging and waveform bytes](../../src/integrations/dicomweb/README.md) | protocol | Use the typed QIDO/WADO client for searches, metadata and byte streams; select explicit image/waveform projections rather than treating every PACS result as one sensor batch. | [setup](../imaging/DICOMWEB.md) |
| [Dräger Infinity bedside interface audit](../../src/integrations/draeger-infinity/README.md) | access-gated | Source/interface audit only. Matching approved vendor/site specifications and any licensed SDK/runtime are required; no Dräger device factory or native protocol implementation is implied. | [setup](../clinical/DRAEGER.md) |
| [Wearable Sensing DSI / LSL and optional direct C SDK](../../src/integrations/dsi/README.md) | device | `dsiLslDevice` from `health-codec/local/dsi`<br>`dsiDevice` from `health-codec-node/dsi`<br>`dsiSdkSourceDevice` from `health-codec/local/dsi/sdk`<br>`dsiSdkDevice` from `health-codec-node/dsi/sdk` | [setup](../eeg/DSI.md) |

[Back to index](#device-access-coverage)

## E

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Eight Sleep](../../src/integrations/eight-sleep/README.md) | access-gated | Cloud approval and its documented contract are required; no adapter or common handle is implied. | [setup](GATED-INTEGRATIONS.md) |
| [EmotiBit](../../src/integrations/emotibit/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles`<br>`emotiBitDevice` from `health-codec/local/emotibit`<br>`emotiBitWifiDevice` from `health-codec-node/emotibit`<br>`emotiBitOscDevice` from `health-codec/local/emotibit`<br>`emotiBitOscUdpDevice` from `health-codec-node/emotibit` | [setup](../biofeedback/EMOTIBIT.md) |
| [EMOTIV Cortex](../../src/integrations/emotiv/README.md) | device | `emotivDevice` from `health-codec/local/emotiv` | [setup](../eeg/EMOTIV.md) |
| [Empatica E4 / EmbracePlus](../../src/integrations/empatica/README.md) | device | `empaticaE4Device` from `health-codec/files/empatica`<br>`empaticaBiomarkerDevice` from `health-codec/files/empatica`<br>`empaticaRawDevice` from `health-codec/files/empatica` | [setup](../biofeedback/EMPATICA.md) |
| [Enophone EEG headphones](../../src/integrations/enophone/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/ENOPHONE.md) |
| [Epic standards-facing FHIR R4 route](../../src/integrations/epic/README.md) | protocol | Use the canonical FHIR client/fhirDevice with explicit patient/code mapping; Epic registration and site scopes remain host-owned. | [setup](../clinical/EPIC.md) |
| [ESPHome](../../src/integrations/esphome/README.md) | device | `esphomeWebDevice` from `health-codec/local/esphome/web`<br>`esphomeEventDevice` from `health-codec/local/esphome/events`<br>`esphomeNativeDevice` from `health-codec-node/esphome/device` | [setup](../environment/ESPHOME.md) |
| [espruino](../../src/integrations/espruino/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble` | [setup](../sensors/DEVICE-PROFILES.md) |
| [Movano Evie / separate EvieMED access audit](../../src/integrations/evie/README.md) | access-gated | Source/access review complete; no Evie factory, metric getter, SDK, export reader or radio/cloud connection is implemented. | [setup](../wearables/EVIE.md) |
| [SR Research EyeLink snapshots and optional owned link](../../src/integrations/eyelink/README.md) | device | `eyeLinkSourceDevice` from `health-codec/local/eyelink`<br>`eyeLinkDevice` from `health-codec-node/eyelink` | [setup](../motion/EYELINK.md) |

[Back to index](#device-access-coverage)

## F

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [FHIR R4 / SMART clinical standards](../../src/integrations/fhir/README.md) | device | `fhirDevice` from `health-codec/clinical/fhir` | [setup](../clinical/FHIR.md) |
| [Clinical FHIR Bulk Data / Epic Group Export](../../src/integrations/fhir-bulk/README.md) | protocol | A bulk export is an asynchronous job and typed NDJSON stream; preserve job/cancellation/paging APIs instead of pretending it is a live sensor. | [setup](../clinical/BULK-DATA.md) |
| [fitbit](../../src/integrations/fitbit/README.md) | device | `googleHealthDevice` from `health-codec/api/sources/google-health` | [setup](../health-services/GOOGLE-HEALTH.md) |
| [Force Dimension SDK3.17.7 selected monitoring4/4](../../src/integrations/force-dimension/README.md) | device | `forceDimensionDevice` from `health-codec-node/force-dimension/device` | [setup](../haptics/FORCE-DIMENSION-SERVER.md) |
| [freeeeg](../../src/integrations/freeeeg/README.md) | shared-family | Shared family codec; choose the concrete FreeEEG16/32/128 profile and its serial/BLE common factory. | [setup](../sensors/DEVICE-PROFILES.md) |
| [freeeeg128](../../src/integrations/freeeeg128/README.md) | device | `profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [freeeeg16](../../src/integrations/freeeeg16/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble`<br>`profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [freeeeg32](../../src/integrations/freeeeg32/README.md) | device | `profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [freeeeg32-optical](../../src/integrations/freeeeg32-optical/README.md) | device | `profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |

[Back to index](#device-access-coverage)

## G

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [OpenBCI Galea](../../src/integrations/galea/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/GALEA.md) |
| [Browser Gamepad haptics](../../src/integrations/gamepad/README.md) | device | `gamepadHapticsDevice` from `health-codec/local/gamepad` | [setup](../haptics/GAMEPAD.md) |
| [ganglion](../../src/integrations/ganglion/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble` | [setup](../sensors/DEVICE-PROFILES.md) |
| [garmin](../../src/integrations/garmin/README.md) | device | `garminPersonalDevice` from `health-codec/api/sources/garmin` | [setup](../wearables/GARMIN-PERSONAL.md) |
| [Gazepoint Open Gaze API](../../src/integrations/gazepoint/README.md) | device | `gazepointDevice` from `health-codec/local/gazepoint` | [setup](../motion/GAZEPOINT.md) |
| [GE / Datex native observations and reviewed serial sessions](../../src/integrations/ge-datex/README.md) | device | `datexDevice` from `health-codec/clinical/datex` | [setup](../clinical/DATEX-AUDIT.md) |
| [Google Health / Fitbit](../../src/integrations/google-health/README.md) | device | `googleHealthDevice` from `health-codec/api/sources/google-health` | [setup](../health-services/GOOGLE-HEALTH.md) |

[Back to index](#device-access-coverage)

## H

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Haply Inverse3.5 selected monitoring and native protocols](../../src/integrations/haply/README.md) | device | `haplyDevice` from `health-codec/local/haply/device`<br>`haplyEventsDevice` from `health-codec/local/haply/device` | [setup](../haptics/HAPLY-SERVER.md) |
| [HaptX research ROS2 codec, common device and optional remote host](../../src/integrations/haptx/README.md) | device | `haptxRosDevice` from `health-codec/local/haptx` | [setup](../haptics/HAPTX.md) |
| [Android Health Connect](../../src/integrations/health-connect/README.md) | device | `nativeHealthDevice` from `health-codec/api/sources/native-health` | [setup](../health-services/HEALTH-HISTORY.md) |
| [HeartMath emWave selected DB9 native session records](../../src/integrations/heartmath/README.md) | device | `emWaveSessionDevice` from `health-codec/files/heartmath-emdb`<br>`emWaveDatabaseDevice` from `health-codec-node/heartmath/emdb` | [setup](../biofeedback/HEARTMATH-EMDB.md) |
| [hegduino](../../src/integrations/hegduino/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble`<br>`profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [hegduino-v1](../../src/integrations/hegduino-v1/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble`<br>`profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [Amazfit Helio Strap](../../src/integrations/helio-strap/README.md) | device | `helioStrapDevice` from `health-codec/local/helio-strap` | [setup](../wearables/HELIO-STRAP.md) |
| [HL7 v2 ER7 / MLLP / explicit ACK](../../src/integrations/hl7-v2/README.md) | protocol | Use native messages and explicit ACK/site policies; IHE PCD supplies observation-specific common handles. | [setup](../clinical/HL7-V2.md) |
| [Home Assistant](../../src/integrations/home-assistant/README.md) | device | `homeAssistantDevice` from `health-codec/local/home-assistant`<br>`homeAssistantRestDevice` from `health-codec/local/home-assistant/rest` | [setup](../environment/HOME-ASSISTANT.md) |
| [HONOR Health Kit](../../src/integrations/honor/README.md) | device | `honorDevice` from `health-codec/cloud/honor` | [setup](../wearables/HONOR.md) |
| [Huawei Health Service Kit](../../src/integrations/huawei/README.md) | device | `huaweiDevice` from `health-codec/api/sources/huawei` | [setup](../wearables/HUAWEI.md) |

[Back to index](#device-access-coverage)

## I

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [IHE DEV/PCD-01 observations / WCM integer waveforms](../../src/integrations/ihe-pcd/README.md) | device | `pcdDevice` from `health-codec/clinical/ihe-pcd`<br>`pcdDevice` from `health-codec-node/ihe-pcd` | [setup](../clinical/IHE-PCD.md) |
| [iHealth cloud and selected native SDK](../../src/integrations/ihealth/README.md) | device | `iHealthDevice` from `health-codec/api/sources/ihealth`<br>`iHealthSdkDevice` from `health-codec/local/ihealth` | [setup](../home-health/IHEALTH.md) |
| [Interson RF snapshots, owned common source and optional OpenIGTLink receive](../../src/integrations/interson/README.md) | device | `intersonRfDevice` from `health-codec/local/interson`<br>`intersonOpenIgtLinkDevice` from `health-codec-node/interson` | [setup](../imaging/INTERSON.md) |
| [intervals](../../src/integrations/intervals/README.md) | device | `intervalsDevice` from `health-codec/api/sources/intervals` | [setup](../health-services/INTERVALS.md) |
| [IronBCI32](../../src/integrations/ironbci/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/SERIAL-EEG-PROFILES.md) |
| [ISMRMRD raw MRI and physiology streams](../../src/integrations/ismrmrd/README.md) | device | `ismrmrdDevice` from `health-codec/clinical/ismrmrd`<br>`ismrmrdFileDevice` from `health-codec-node/ismrmrd`<br>`ismrmrdTcpDevice` from `health-codec-node/ismrmrd`<br>`ismrmrdHdf5Device` from `health-codec/files/ismrmrd-hdf5` | [setup](../imaging/ISMRMRD.md) |

[Back to index](#device-access-coverage)

## K

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Kistler observed single-device BioWare DAT](../../src/integrations/kistler/README.md) | device | `kistlerDatDevice` from `health-codec/files/kistler`<br>`kistlerDatDevice` from `health-codec-node/kistler` | [setup](../motion/KISTLER.md) |

[Back to index](#device-access-coverage)

## L

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Lab Streaming Layer (LSL)](../../src/integrations/lsl/README.md) | device | `lslDevice` from `health-codec-node/lsl` | [setup](../api/BRIDGES.md) |

[Back to index](#device-access-coverage)

## M

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [MANUS glove SDK, common data and optional native owner](../../src/integrations/manus/README.md) | device | `manusDevice` from `health-codec/local/manus` | [setup](../haptics/MANUS.md) |
| [Masimo selected Radical-7 service ASCII1](../../src/integrations/masimo/README.md) | device | `masimoAscii1Device` from `health-codec/local/masimo` | [setup](../home-health/MASIMO.md) |
| [max3010x](../../src/integrations/max3010x/README.md) | decoder | FIFO decoder only; host firmware must supply actual register setup and transport. | [setup](../sensors/DEVICE-PROFILES.md) |
| [MediaPipe browser landmark and gesture inference](../../src/integrations/mediapipe/README.md) | device | `mediaPipeDevice` from `health-codec/local/mediapipe` | [setup](../motion/MEDIAPIPE.md) |
| [Mendi V4 selected BLE optical, IMU and status access](../../src/integrations/mendi/README.md) | device | `mendiDevice` from `health-codec/local/mendi` | [setup](../optical/MENDI-AUDIT.md) |
| [Mentalab Explore](../../src/integrations/mentalab/README.md) | device | [6 setups and imports](../../src/integrations/mentalab/README.md#quick-start) | [setup](../eeg/MENTALAB.md) |
| [Meta haptic assets and rendering](../../src/integrations/meta-haptics/README.md) | device | `openXrPcmDevice` from `health-codec/local/openxr-pcm` | [setup](../haptics/META-HAPTICS.md) |
| [MbientLab MetaWear / MetaMotion](../../src/integrations/metawear/README.md) | device | `metaWearDevice` from `health-codec/local/metawear` | [setup](../sensors/METAWEAR.md) |
| [Mindray bedside interface audit](../../src/integrations/mindray/README.md) | access-gated | Source audit plus shared exact HL7 ISO-8859-1 support. Matching deployed vendor/site schemas and native contracts remain required; no Mindray-specific device factory or waveform compatibility is implied. | [setup](../clinical/MINDRAY.md) |
| [Mindray A-Series native observations, alerts and catalog](../../src/integrations/mindray-a-series/README.md) | device | `mindrayAseriesDevice` from `health-codec/clinical/mindray-a-series`<br>`mindrayAseriesDevice` from `health-codec-node/mindray-a-series`<br>`mindrayAseriesSerialDevice` from `health-codec/clinical/mindray-a-series` | [setup](../clinical/MINDRAY-A-SERIES.md) |
| [Moticon OpenGo exports, desktop UDP and opaque Endpoint framing](../../src/integrations/moticon/README.md) | device | `moticonTextDevice` from `health-codec/local/moticon`<br>`moticonUdpDevice` from `health-codec/local/moticon`<br>`moticonUdpDeviceNode` from `health-codec-node/moticon`<br>`moticonEndpointDevice` from `health-codec/local/moticon-endpoint`<br>`moticonEndpointDeviceNode` from `health-codec-node/moticon/endpoint` | [setup](../motion/MOTICON.md) |
| [Movesense](../../src/integrations/movesense/README.md) | device | `movesenseDevice` from `health-codec/local/movesense` | [setup](../sensors/MOVESENSE.md) |
| [Movisens selected BLE attributes](../../src/integrations/movisens/README.md) | device | `movisensDevice` from `health-codec/local/movisens` | [setup](../biofeedback/MOVISENS.md) |
| [Moxy Rev A converter codec and owned serial/common route](../../src/integrations/moxy/README.md) | device | `moxyDevice` from `health-codec/local/moxy` | [setup](../optical/MOXY-AUDIT.md) |
| [mpu6050](../../src/integrations/mpu6050/README.md) | decoder | Sample decoder only; host firmware must supply actual register setup and transport. | [setup](../sensors/DEVICE-PROFILES.md) |
| [MRD2.2.1 Yardl MRI streams](../../src/integrations/mrd/README.md) | device | `mrdDevice` from `health-codec/clinical/mrd`<br>`mrdFileDevice` from `health-codec-node/mrd`<br>`mrdTcpDevice` from `health-codec-node/mrd` | [setup](../imaging/MRD.md) |
| [Muse Bluetooth and Athena native](../../src/integrations/muse/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble`<br>`brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../sensors/DEVICE-PROFILES.md) |
| [myfitnesspal](../../src/integrations/myfitnesspal/README.md) | device | `myFitnessPalDevice` from `health-codec/api/sources/myfitnesspal` | [setup](../health-services/MYFITNESSPAL.md) |

[Back to index](#device-access-coverage)

## N

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Pupil Labs Neon](../../src/integrations/neon/README.md) | device | `neonDevice` from `health-codec/local/neon` | [setup](../motion/NEON.md) |
| [Neuroelectrics Enobio / Starstim EASY, NEDF, NIC TCP and LSL](../../src/integrations/neuroelectrics/README.md) | device | [7 setups and imports](../../src/integrations/neuroelectrics/README.md#quick-start) | [setup](../eeg/NEUROELECTRICS-AUDIT.md) |
| [NeuroPawn Knight / Knight IMU](../../src/integrations/neuropawn/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/SERIAL-EEG-PROFILES.md) |
| [Neurosity Crown / Notion](../../src/integrations/neurosity/README.md) | device | `neurosityDevice` from `health-codec/local/neurosity`<br>`brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/NEUROSITY.md) |
| [NeuroSky / ThinkGear](../../src/integrations/neurosky/README.md) | device | `neuroskyDevice` from `health-codec/local/neurosky` | [setup](../eeg/NEUROSKY.md) |
| [Mind Media NeXus / BioTrace+ EDF exports](../../src/integrations/nexus/README.md) | device | `nexusEdfDevice` from `health-codec/local/nexus`<br>`nexusFileDevice` from `health-codec-node/nexus` | [setup](../biofeedback/NEXUS.md) |
| [NIfTI MRI and multidimensional files](../../src/integrations/nifti/README.md) | device | `niftiDevice` from `health-codec/files/nifti` | [setup](../imaging/NIFTI.md) |
| [nightscout](../../src/integrations/nightscout/README.md) | device | `nightscoutDevice` from `health-codec/api/sources/nightscout` | [setup](../home-health/NIGHTSCOUT.md) |
| [Near-infrared / fNIRS LSL](../../src/integrations/nirs/README.md) | device | `nirsDevice` from `health-codec/local/nirs` | [setup](../optical/NIRS.md) |
| [NIRx NIRStar / Aurora LSL](../../src/integrations/nirx/README.md) | device | `nirxDevice` from `health-codec/local/nirx`<br>`nirxGatewayDevice` from `health-codec/local/nirx`<br>`nirxDevice` from `health-codec-node/nirx`<br>`nirxSnirfDevice` from `health-codec/files/nirx`<br>`nirxSnirfDevice` from `health-codec-node/nirx/snirf` | [setup](../optical/NIRX-AUDIT.md) |
| [Nonin OEM III and7500-family serial](../../src/integrations/nonin/README.md) | device | `noninDevice` from `health-codec/local/nonin`<br>`nonin7500Device` from `health-codec/local/nonin` | [setup](../home-health/NONIN.md) |
| [Noraxon MR HTTP v1](../../src/integrations/noraxon/README.md) | device | `noraxonDevice` from `health-codec/local/noraxon` | [setup](../motion/NORAXON.md) |
| [Novel recorded exports and embd analog application composition](../../src/integrations/novel/README.md) | device | `novelAsciiDevice` from `health-codec/local/novel` | [setup](../motion/NOVEL.md) |
| [Novint Falcon selected monitoring4/4](../../src/integrations/novint-falcon/README.md) | device | `novintFalconDevice` from `health-codec-node/novint-falcon/device` | [setup](../haptics/NOVINT-FALCON-SERVER.md) |
| [nrf5x](../../src/integrations/nrf5x/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble`<br>`profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [nrf5x-singleended](../../src/integrations/nrf5x-singleended/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble`<br>`profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |

[Back to index](#device-access-coverage)

## O

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [OBELAB NIRSIT optical sources, recordings and numeric task markers](../../src/integrations/obelab/README.md) | device | `nirsitDevice` from `health-codec/local/obelab`<br>`nirsitGatewayDevice` from `health-codec/local/obelab`<br>`nirsitDevice` from `health-codec-node/obelab`<br>`nirsitSnirfDevice` from `health-codec/files/obelab`<br>`nirsitSnirfDevice` from `health-codec-node/obelab/snirf` | [setup](../optical/OBELAB.md) |
| [Omron US Partner API](../../src/integrations/omron/README.md) | device | `omronUsDevice` from `health-codec/api/sources/omron` | [setup](../home-health/OMRON.md) |
| [OnePlus / OHealth](../../src/integrations/oneplus/README.md) | device | `oneplusHealthDevice` from `health-codec/local/oneplus` | [setup](../wearables/ONEPLUS.md) |
| [OpenHaptics selected monitoring4/4](../../src/integrations/openhaptics/README.md) | device | `openHapticsDevice` from `health-codec-node/openhaptics/device` | [setup](../haptics/OPENHAPTICS-SERVER.md) |
| [OpenICE / read-only DDS device gateways](../../src/integrations/openice/README.md) | device | `openIceDevice` from `health-codec/clinical/openice`<br>`openIceDevice` from `health-codec-node/openice` | [setup](../clinical/OPENICE.md) |
| [OpenIGTLink image/volume/transform streams](../../src/integrations/openigtlink/README.md) | protocol | Use the native demand-driven message session for image/transform/unknown messages; supply an explicit pullDevice projection when a semantic getter is needed. | [setup](../imaging/OPENIGTLINK.md) |
| [Openwater Open-LIFU UART, read-only serial/common and native exports](../../src/integrations/openlifu/README.md) | device | `openLifuDevice` from `health-codec/local/openlifu`<br>`openLifuExportDevice` from `health-codec/files/openlifu` | [setup](../imaging/OPENLIFU-AUDIT.md) |
| [OPPO / OHealth / HeyTap Health](../../src/integrations/oppo/README.md) | device | `oppoHealthDevice` from `health-codec/local/oppo` | [setup](../wearables/OPPO.md) |
| [OptiTrack NatNet4.2](../../src/integrations/optitrack/README.md) | device | `natNetDevice` from `health-codec/local/optitrack`<br>`natNetUdpDevice` from `health-codec-node/optitrack` | [setup](../motion/OPTITRACK.md) |
| [Orbbec SDK depth and IMU sensors](../../src/integrations/orbbec/README.md) | device | `orbbecSourceDevice` from `health-codec/local/orbbec`<br>`orbbecDevice` from `health-codec-node/orbbec` | [setup](../motion/ORBBEC.md) |
| [oura](../../src/integrations/oura/README.md) | device | `ouraDevice` from `health-codec/api/sources/oura` | [setup](../wearables/OURA.md) |
| [OYMotion gForce armbands](../../src/integrations/oymotion/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../motion/OYMOTION.md) |

[Back to index](#device-access-coverage)

## P

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [peanut](../../src/integrations/peanut/README.md) | device | `profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [Phidgets load-cell/analog/motion SDK channels](../../src/integrations/phidgets/README.md) | device | `phidgetDevice` from `health-codec/local/phidgets` | [setup](../sensors/PHIDGETS.md) |
| [Philips IntelliVue read-only Data Export sessions](../../src/integrations/philips-intellivue/README.md) | device | `intellivueDevice` from `health-codec/clinical/intellivue`<br>`intellivueUdpDevice` from `health-codec-node/intellivue` | [setup](../clinical/INTELLIVUE.md) |
| [Philips PAP PRS1 sessions, events, reports, signals and card files](../../src/integrations/philips-pap/README.md) | device | [6 setups and imports](../../src/integrations/philips-pap/README.md#quick-start) | [setup](../home-health/PHILIPS-PAP.md) |
| [PiEEG](../../src/integrations/pieeg/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/PIEEG.md) |
| [PLUX / biosignalsplux / OpenSignals](../../src/integrations/plux/README.md) | device | `pluxDevice` from `health-codec-node/plux` | [setup](../biofeedback/PLUX.md) |
| [polar](../../src/integrations/polar/README.md) | device | `polarAccessLinkDevice` from `health-codec/api/sources/polar`<br>`polarDevice` from `health-codec/api/local/polar`<br>`polarPpiDevice` from `health-codec/api/local/polar` | [setup](../wearables/POLAR.md) |
| [ADInstruments PowerLab / LabChart8 COM](../../src/integrations/powerlab/README.md) | device | `labChartSourceDevice` from `health-codec/local/powerlab`<br>`labChartDevice` from `health-codec-node/powerlab` | [setup](../biofeedback/POWERLAB.md) |
| [Thought Technology ProComp / BioGraph selected text exports](../../src/integrations/procomp/README.md) | device | `bioGraphDevice` from `health-codec/files/biograph`<br>`bioGraphFileDevice` from `health-codec-node/procomp/biograph` | [setup](../biofeedback/PROCOMP-BIOGRAPH.md) |
| [Pupil Labs Core](../../src/integrations/pupil-core/README.md) | device | `pupilCoreDevice` from `health-codec/local/pupil-core` | [setup](../motion/PUPIL-CORE.md) |

[Back to index](#device-access-coverage)

## R

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [RealSense direct SDK sensor callbacks](../../src/integrations/realsense/README.md) | device | `realSenseSourceDevice` from `health-codec/local/realsense`<br>`realSenseDevice` from `health-codec-node/realsense` | [setup](../motion/REALSENSE.md) |
| [ResMed selected file baseline](../../src/integrations/resmed/README.md) | device | `resmedEdfDevice` from `health-codec/files/resmed`<br>`resmedIdentificationDevice` from `health-codec/files/resmed`<br>`resmedStrDevice` from `health-codec/files/resmed`<br>`resmedSessionsDevice` from `health-codec/files/resmed` | [setup](../home-health/RESMED.md) |
| [ridewithgps](../../src/integrations/ridewithgps/README.md) | device | `rideWithGpsDevice` from `health-codec/api/sources/ridewithgps` | [setup](../health-services/RIDEWITHGPS.md) |
| [RingConn selected phone-store history](../../src/integrations/ringconn/README.md) | device | `ringConnDevice` from `health-codec/local/ringconn` | [setup](../wearables/RINGCONN.md) |

[Back to index](#device-access-coverage)

## S

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Samsung Health](../../src/integrations/samsung/README.md) | device | `samsungHealthDevice` from `health-codec/local/samsung`<br>`samsungRunningDevice` from `health-codec/local/samsung/running` | [setup](../wearables/SAMSUNG-HISTORY.md) |
| [IEEE11073 SDC / read-only BICEPS gateway](../../src/integrations/sdc/README.md) | device | `sdcDevice` from `health-codec/clinical/sdc`<br>`sdcDevice` from `health-codec-node/sdc` | [setup](../clinical/SDC.md) |
| [SenseGlove SGCore native gloves](../../src/integrations/senseglove/README.md) | device | `senseGloveDevice` from `health-codec/local/senseglove` | [setup](../haptics/SENSEGLOVE.md) |
| [Sensel Morph independent USB CDC](../../src/integrations/sensel/README.md) | device | `senselDevice` from `health-codec/local/sensel` | [setup](../motion/SENSEL.md) |
| [Senso DK3 and Data Provider source protocols](../../src/integrations/senso/README.md) | device | `sensoDevice` from `health-codec-node/senso/device` | [setup](../haptics/SENSO.md) |
| [Shimmer3/3R SDK interoperability and native Shimmer3](../../src/integrations/shimmer/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles`<br>`shimmerDevice` from `health-codec/local/shimmer` | [setup](../biofeedback/SHIMMER.md) |
| [mBrainTrain SMARTING host-pinned numeric/marker LSL and canonical recordings](../../src/integrations/smarting/README.md) | device | `smartingLslSourceDevice` from `health-codec/local/smarting`<br>`smartingLslDevice` from `health-codec-node/smarting`<br>`smartingLslMarkerSourceDevice` from `health-codec/local/smarting`<br>`smartingLslMarkerDevice` from `health-codec-node/smarting` | [setup](../eeg/SMARTING-AUDIT.md) |
| [SNIRF optical recordings](../../src/integrations/snirf/README.md) | device | `snirfDevice` from `health-codec/files/snirf` | [setup](../files/SNIRF.md) |
| [statechanger](../../src/integrations/statechanger/README.md) | device | `profileBleDevice` from `health-codec/api/local/profile-ble`<br>`profileSerialDevice` from `health-codec/api/local/profile-serial` | [setup](../sensors/DEVICE-PROFILES.md) |
| [strava](../../src/integrations/strava/README.md) | device | `stravaDevice` from `health-codec/api/sources/strava` | [setup](../health-services/STRAVA.md) |
| [suunto](../../src/integrations/suunto/README.md) | device | `suuntoDevice` from `health-codec/api/sources/suunto` | [setup](../wearables/SUUNTO.md) |
| [Synchroni EEG / ECG models](../../src/integrations/synchroni/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/SYNCHRONI.md) |
| [Sysmex CN-series9.03 typed ASTM reports](../../src/integrations/sysmex-cn/README.md) | device | `sysmexCnDevice` from `health-codec/clinical/sysmex-cn` | [setup](../clinical/SYSMEX-CN.md) |
| [Sysmex CS-2500 US3.01/OUS3.02 typed ASTM reports](../../src/integrations/sysmex-cs2500/README.md) | device | `sysmexCs2500Device` from `health-codec/clinical/sysmex-cs2500` | [setup](../clinical/SYSMEX-CS2500.md) |

[Back to index](#device-access-coverage)

## T

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [TCXv2 finite file replay](../../src/integrations/tcx/README.md) | device | `tcxDevice` from `health-codec/files/tcx` | [setup](../files/TCX.md) |
| [Tekscan observed MOVIE ASCII exports](../../src/integrations/tekscan/README.md) | device | `tekscanMovieDevice` from `health-codec/files/tekscan`<br>`tekscanMovieDevice` from `health-codec-node/tekscan` | [setup](../motion/TEKSCAN-AUDIT.md) |
| [TELEMED native channel/RF/IQ playback and optional DLL file inspection](../../src/integrations/telemed/README.md) | device | `telemedChannelDevice` from `health-codec/files/telemed`<br>`telemedRfDevice` from `health-codec/files/telemed` | [setup](../imaging/TELEMED.md) |
| [Teslasuit contracts, common handle and estimated native I/O](../../src/integrations/teslasuit/README.md) | device | `teslasuitDevice` from `health-codec/local/teslasuit` | [setup](../haptics/TESLASUIT.md) |
| [TMSi SAGA / APEX](../../src/integrations/tmsi/README.md) | device | [7 setups and imports](../../src/integrations/tmsi/README.md#quick-start) | [setup](../eeg/TMSI.md) |
| [Tobii Pro Glasses3 network API](../../src/integrations/tobii-glasses3/README.md) | device | `glasses3Device` from `health-codec/local/tobii-glasses3` | [setup](../motion/TOBII-GLASSES3.md) |
| [Tobii Pro screen tracker SDK dictionaries](../../src/integrations/tobii-pro/README.md) | device | `tobiiProSourceDevice` from `health-codec/local/tobii-pro`<br>`tobiiProDevice` from `health-codec-node/tobii-pro` | [setup](../motion/TOBII-PRO.md) |
| [trainingpeaks](../../src/integrations/trainingpeaks/README.md) | device | `trainingPeaksDevice` from `health-codec/api/sources/trainingpeaks` | [setup](../health-services/TRAININGPEAKS.md) |

[Back to index](#device-access-coverage)

## U

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Ultrahuman](../../src/integrations/ultrahuman/README.md) | device | `ultrahumanDevice` from `health-codec/api/sources/ultrahuman` | [setup](../wearables/ULTRAHUMAN.md) |
| [Ultraleap HDK-REC192 haptics](../../src/integrations/ultraleap-haptics/README.md) | device | `ultraleapHapticsDevice` from `health-codec-node/ultraleap-haptics/device` | [setup](../haptics/ULTRALEAP-HAPTICS.md) |
| [g.tec Unicorn](../../src/integrations/unicorn/README.md) | device | `brainFlowProfileDevice` from `health-codec-node/profiles` | [setup](../eeg/BRAINFLOW-PROFILES.md) |
| [Unisens 2.0 recordings](../../src/integrations/unisens/README.md) | device | `unisensDevice` from `health-codec/files/unisens`<br>`unisensDirectoryDevice` from `health-codec-node/unisens` | [setup](../files/UNISENS.md) |

[Back to index](#device-access-coverage)

## V

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Vernier Go Direct](../../src/integrations/vernier/README.md) | device | `goDirectDevice` from `health-codec/local/vernier` | [setup](../sensors/VERNIER.md) |
| [Wellue / Viatom health devices](../../src/integrations/viatom/README.md) | device | [73 setups and imports](../../src/integrations/viatom/README.md#quick-start) | [setup](../home-health/viatom/VIATOM.md) |
| [Vicon Tracker OSC](../../src/integrations/vicon/README.md) | device | `viconOscDevice` from `health-codec/local/vicon`<br>`viconOscUdpDevice` from `health-codec-node/vicon` | [setup](../motion/VICON.md) |

[Back to index](#device-access-coverage)

## W

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [wahoo](../../src/integrations/wahoo/README.md) | device | `wahooDevice` from `health-codec/api/sources/wahoo` | [setup](../health-services/WAHOO.md) |
| [Wear OS](../../src/integrations/wear-os/README.md) | device | `wearDevice` from `health-codec/local/wear/device` | [setup](../wearables/WEAR.md) |
| [WEART TouchDIVER](../../src/integrations/weart/README.md) | device | `weartDevice` from `health-codec-node/weart/device` | [setup](../haptics/WEART.md) |
| [Browser Web Vibration](../../src/integrations/web-vibration/README.md) | device | `webVibrationDevice` from `health-codec/local/web-vibration` | [setup](../haptics/WEB-VIBRATION.md) |
| [WebGazer browser webcam gaze estimation](../../src/integrations/webgazer/README.md) | device | `webGazerDevice` from `health-codec/local/webgazer` | [setup](../motion/WEBGAZER.md) |
| [WebXR input haptics](../../src/integrations/webxr/README.md) | device | `webXrHapticsDevice` from `health-codec/local/webxr` | [setup](../haptics/WEBXR.md) |
| [WFDB waveform files / native annotations](../../src/integrations/wfdb/README.md) | device | `wfdbDevice` from `health-codec/files/wfdb`<br>`wfdbDevice` from `health-codec-node/wfdb` | [setup](../files/WFDB.md) |
| [whoop](../../src/integrations/whoop/README.md) | device | `whoopDevice` from `health-codec/api/sources/whoop` | [setup](../wearables/WHOOP.md) |
| [Windows Input Haptics](../../src/integrations/windows-haptics/README.md) | device | `windowsInputHapticsDevice` from `health-codec/local/windows-input-haptics` | [setup](../haptics/WINDOWS-HAPTICS.md) |
| [withings](../../src/integrations/withings/README.md) | pipeline | Register createWithingsProvider in CloudEngine with host authorization, credentials/store and scheduling; consume typed provider records. No configured-client common factory exists for this ingestion-only route. | [setup](../health-services/WITHINGS.md) |

[Back to index](#device-access-coverage)

## X

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Xiaomi / Redmi](../../src/integrations/xiaomi/README.md) | device | `xiaomiHealthDevice` from `health-codec/local/xiaomi`<br>`xiaomiHeartRateDevice` from `health-codec/local/xiaomi/heart-rate` | [setup](../wearables/XIAOMI.md) |
| [Xsens MVN network stream](../../src/integrations/xsens/README.md) | device | `mvnDevice` from `health-codec/local/xsens`<br>`mvnUdpDevice` from `health-codec-node/xsens` | [setup](../motion/XSENS.md) |

[Back to index](#device-access-coverage)

## Z

| Integration | Access | Import or setup | Guide |
| --- | --- | --- | --- |
| [Zepp / Amazfit](../../src/integrations/zepp/README.md) | device | `zeppSnapshotDevice` from `health-codec-zepp/device` | [setup](../wearables/ZEPP.md) |

[Back to index](#device-access-coverage)
