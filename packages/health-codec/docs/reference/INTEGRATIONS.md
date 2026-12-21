# Repository layout

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

Start with the pipeline that supplies your data. Each device or format has an owned integration folder, and public imports select the route you need.

| Pipeline | Source location | Runtime selection |
| --- | --- | --- |
| Cloud and account APIs | [Device folders](../../src/integrations/) and [shared cloud tools](../../src/cloud/) | Import `health-codec/cloud/<provider>` and configure that provider's credentials or OAuth. |
| BLE, serial and local sensors | [Device folders](../../src/integrations/), [Bluetooth transport](../../src/transports/bluetooth/), [browser serial transport](../../src/transports/serial/) and [local entries](../../src/local/) | Select the device's `health-codec/local/<device>` entry. Use browser transport or supply the selected host or companion bridge. |
| Single-route local device handles | [Heart rate](../../src/api/local-heart-rate.ts), [threaded serial](../../src/api/local-serial.ts), [standard BLE](../../src/api/local-standard-ble.ts), [profile BLE](../../src/api/local-profile-ble.ts) and [profile serial](../../src/api/local-profile-serial.ts) | Select the matching `health-codec/api/local/<route>` entry. Start the common handle from the browser gesture when setup opens a device chooser. |
| Files, clinical formats and replay | [File entries](../../src/files/), [clinical entries](../../src/clinical/) and [Node integration workers](../../../health-codec-node/src/integrations/) | Use the core codec for supplied data. Select a Node worker for owned files, sockets or an explicitly configured backend. |
| Shared Node transport plumbing | [File, network and process transport folders](../../../health-codec-node/src/transports/) | Device-specific setup stays in the integration. File and network transports use Node built-ins, and process routes select their executable explicitly. |
| LSL and BrainFlow acquisition | [Node native pipeline](../../../health-codec-node/src/native/) and separate [LSL](../../../health-codec-node/src/integrations/lsl/) and [BrainFlow](../../../health-codec-node/src/integrations/brainflow/) drivers | Choose one subpath and supply its library and the optional Koffi peer when opening a session. |
| Binary browser streaming | [Node binary gateway](../../../health-codec-node/src/gateway/) and [core browser bridges](../../src/bridges/) | Select `health-codec-node/gateway` and install `ws` on the gateway host. |
| Signal processing | [Block validation](../../src/processing/block.ts), [filter engine](../../src/processing/processor.ts) and [worker client](../../src/workers/client.ts) | Use `health-codec/browser` or `health-codec/node` for worker processing, or `health-codec/processing` for synchronous processing. The worker clients validate blocks before passing them to the filter engine. |
| Common HTTP and WebSocket API | [Node server pipeline](../../../health-codec-node/src/server/) and [shared RPC](../../src/rpc/) | Register the device factories you expose using `health-codec-node/server`. HTTP uses Node built-ins. Socket serving adds the optional `ws` peer. |
| Optional Node dependencies | [Backend inventory and loader](../../../health-codec-node/src/backends/) | Inspect package presence with `health-codec-node/backends`. The selected route loads its backend when needed. |
| Mobile stores, wearables and platform features | [Companion packages](../../../) | Select the package for the required OS and runtime. |

The [integration catalog](../../integration-catalog.json) lists device routes by name. Each device's `integration.json` points to the source and public import. See [backend requirements](../start/BACKENDS.md) for the tools each route needs.

[Airthings](../environment/AIRTHINGS.md) owns local Wave/Atom, [Consumer/Business cloud](../environment/AIRTHINGS-CLOUD.md) and [current Publisher/webhooks](../environment/AIRTHINGS-PUSH.md) in `src/integrations/airthings`. Select the specific local/cloud/push import; no other protocol or backend forced. Selected review 3/3 complete, overall partial/gated for explicit source-contract gaps. Hosted broker retired; physical acceptance last.

[Aranet](../environment/ARANET.md) owns selected Home current/passive, v2, explicit Aranet4/2 v1 notification and native settings/readback contracts in `src/integrations/aranet`. Only `health-codec/local/aranet` is selected; canonical GATT/pull and optional host/Capacitor/server machinery stay independent. Selected review 3/3 complete, overall partial/gated; exact firmware/wider formats/cloud/base/export remain. Next:Airthings.

[OPPO/OHealth/HeyTap](../wearables/OPPO.md) owns its conditional Android/Apple native profile, types and source/model gates in `src/integrations/oppo`. Select `health-codec/local/oppo`; existing Wear companion and Strava adapters remain separate. Apple calories read is not calorie write support. Private cloud, radio and archive schemas remain gated.

[OnePlus/OHealth](../wearables/ONEPLUS.md) owns its Health Connect profile/types/source and model/region gates in `src/integrations/oneplus`. Import only `health-codec/local/oneplus` for observed store data; existing `health-codec/local/wear/device` and optional companion remain separate. No brand alias/native backend or direct vendor cloud client is added. Consumer inventory now separates OnePlus from the upcoming OPPO review.

[HONOR selected review 3/3](../wearables/HONOR-FINAL.md) owns its signed cloud reads, 17 typed row contracts, ten common getters and source/native/model/access matrix in `src/integrations/honor`. Existing `health-codec/cloud/honor` now adds observed-collection projectors; `health-codec/cloud/honor/account` stays optional and shares the same native client. Native acquisition/store/archive/push gates remain explicit; OnePlus is next.

[TCX finite replay](../files/TCX.md) owns its common definition/source pointers in `src/integrations/tcx` and exports independently from `health-codec/files/tcx`. It reuses `src/files/health-xml.ts` and the existing bounded XML engine/recording worker; no new vendor record format. [Xiaomi selected review 3/3](../wearables/XIAOMI-FINAL.md) points to that format route rather than duplicating a parser.

<img src="../../assets/icons/bluetooth.svg" width="22" height="22" alt="Bluetooth broadcast"> [Xiaomi step2 local paths](../wearables/XIAOMI-LOCAL.md): selected-model guidance stays in `src/integrations/xiaomi/heart-rate.ts`;canonical HRS/callback ownership stays shared. The isolated `health-codec/local/xiaomi/heart-rate` entry loads no phone history or optional backend. Existing `wearDevice` remains one implementation in `src/integrations/wear-os/device.ts`,with the small `health-codec/local/wear/device` entry. Exact-model OS/sensor/export limits remain explicit in owned metadata.

<img src="../../assets/icons/android.svg" width="22" height="22" alt="Health Connect"> <img src="../../assets/icons/apple.svg" width="22" height="22" alt="HealthKit"> [Xiaomi/Redmi](../wearables/XIAOMI.md) owns source observations,types and its one profile factory in `src/integrations/xiaomi`. The isolated `health-codec/local/xiaomi` entry delegates scoped setup/getters/pages to the existing shared coordinator;host-observed mappings determine concrete hints. Cloud,export and proprietary radio gates stay explicit in [owned metadata](../../src/integrations/xiaomi/integration.json).

<img src="../../assets/icons/zepp.svg" width="22" height="22" alt="Zepp / Amazfit"> Selected review **3/3 complete**, overall partial/gated: [model/setup boundaries](../wearables/ZEPP-MODELS.md) and [final source observations](../../src/integrations/zepp/final-source.json). The one `zeppSnapshotDevice` implementation stays in optional `health-codec-zepp/lib/device.mjs`, sharing the canonical validator for receiver and verified Google records. [Concrete I/O](../../../health-codec-zepp/DEVICE.md). Native watch setup/permission source stays in that package; [owned route pointers](../../src/integrations/zepp/integration.json) identify it. No Google/server/native backend is forced.

<img src="../../assets/icons/bluetooth.svg" width="22" height="22" alt="Standard Bluetooth"> [Helio Strap](../wearables/HELIO-STRAP.md) owns its broadcast-source factory and observations in `src/integrations/helio-strap`. It exports from `health-codec/local/helio-strap` and delegates to the one standard HR decoder/common lifecycle. The optional watch/Google workflow stays separate; [family sources](../../src/integrations/zepp/source.json) distinguish Strap,Ring,Pro and approval-gated cloud. No backend is forced.

<img src="../../assets/icons/android.svg" width="22" height="22" alt="Health Connect and optional Wear SDK"> Samsung selected software reviewed3/3:[history](../wearables/SAMSUNG-SOURCE.md),[live profiles](../wearables/SAMSUNG-LIVE.md) and [running/final result](../wearables/SAMSUNG-RUNNING.md). Device-specific factories/sources stay in `src/integrations/samsung`;Wear protocol and replay coordinator stay in `src/integrations/wear-os`. Optional Kotlin acquisition stays in `health-codec-wear`. The isolated `health-codec/local/samsung/running` entry adds no other device/backend. Direct phone SDK and physical/proprietary runtime gates remain;next is Zepp/Amazfit/Helio.

<img src="../../assets/icons/apple.svg" width="22" height="22" alt="Native store access unverified"> <img src="../../assets/icons/bluetooth.svg" width="22" height="22" alt="BLE protocol unverified"> [Movano Evie / EvieMED audit](../wearables/EVIE.md):access-gated. Source/app/medical-label distinctions and exact cloud/store/export/BLE/clinical contract requirements recorded;no adapter,runtime export or supported-device claim.

<img src="../../assets/icons/android.svg" width="22" height="22" alt="Health Connect"> <img src="../../assets/icons/apple.svg" width="22" height="22" alt="HealthKit"> [Circular](../wearables/CIRCULAR.md):selected phone-store workflow3/3. Native HRV statistics,sessions and scoped pages;temperature needs an explicit observed native type. Shared coordinator with RingConn,full .api;76 JS checks,browser/HTTP/offline packages pass. Direct business API/CSV/BLE remain separate;no forced backend.

<img src="../../assets/icons/android.svg" width="22" height="22" alt="Health Connect"> <img src="../../assets/icons/apple.svg" width="22" height="22" alt="HealthKit"> [RingConn](../wearables/RINGCONN.md):selected phone-store workflow3/3. Explicit publisher scope,familiar typed getters and native .api;Android skin deltas/optional baseline stay distinct from body temperature.64 JS+5 native/bridge checks,browser-worker/HTTP/offline core-only proofs pass. No direct BLE/cloud or forced backend;physical/iOS acceptance remains separate.

<img src="../../assets/icons/serial.svg" width="22" height="22" alt="Native callback and OpenIGTLink"> [Interson](../imaging/INTERSON-SOURCE.md):selected RF/source/gateway scope3/3 audited. Typed imaging/events/profile,full native wire/metadata/clocks and bounded owned cleanup;optional receive-only Node TCP.122 focused/affected checks and753664 independent gateway samples pass. Direct USB/.NET SDK remains access-gated;no backend forced.

<img src="../../assets/icons/serial.svg" width="22" height="22" alt="Native channel/RF/IQ recording protocol"> [TELEMED](../imaging/TELEMED.md):selected recording/inspection baseline3/3 complete;overall partial. Native CH0001 and RF/IQ playback plus [optional Node DLL file inspection/audit](../imaging/TELEMED-NATIVE-AUDIT.md).29 recording checks/301885978 RF reference values and9 inspector checks/63 independently matched exports. No backend forced;live wrapper/COM/Android access remains unimplemented. Next:Interson.

<img src="../../assets/icons/serial.svg" width="22" height="22" alt="Native packed ultrasound capture protocol"> [Cephasonics](../imaging/CEPHASONICS.md):source/selected decoder audit3/3 complete;direct CuSDK/US-Server access remains gated. Independent observed64-channel signed12 CHCAP decode,exact raw bytes,physical channel order and reusable output;all4096patterns,312896reference values,browser/offline core-only checks. No SDK/CUDA forced. TELEMED source review next.

<img src="../../assets/icons/serial.svg" width="22" height="22" alt="Native recording and SDK receive protocol"> [Clarius](../imaging/CLARIUS-NATIVE.md):selected baseline3/3 complete. Native raw/metadata/IMU/TGC playback plus full Cast13.1 callbacks and optional stdlib SDK child;generic event/imaging/axis handles,typed native tools,real SDK init/destroy and compiled C-thread/ABI proof. No SDK/backend forced;physical acceptance priority1,last. Cephasonics source/access audit next.

<img src="../../assets/icons/serial.svg" width="22" height="22" alt="Serial protocol"> [Openwater Open-LIFU](../imaging/OPENLIFU-AUDIT.md): selected observational baseline 3/3 complete. Native UART/read-only serial/common access and ten native JSON kinds,146 typed model fields,opaque logs and explicit binary references.50 focused checks,97 JSON regressions,256 Run reference vectors,strict hints,browser/worker HTTP and offline core-only install. No SDK/planning/backend required;physical acceptance deferred. Ultrasound continues with Clarius access review.

<img src="../../assets/icons/astm.svg" width="22" height="22" alt="ASTM laboratory protocol"> [Sysmex CN-series](../clinical/SYSMEX-CN-AUDIT.md):selected CN9.03 receive-only software3/3 complete. Typed native/common serial/TCP,130fields,146assay references and final model/resource audit;181focused checks,strict hints,browser/worker HTTP,offline core-only/core+Node installs and8,193reports/98,316frames. Startup cancellation/source-label fixes;zero scratch after close,no optional SDKs. Laboratory-analyzer selected model groups complete;priority9 ultrasound exporters next.

<img src="../../assets/icons/astm.svg" width="22" height="22" alt="ASTM laboratory protocol"> [Sysmex CS-2500](../clinical/SYSMEX-CS2500.md):US3.01 and [explicit OUS3.02](../clinical/SYSMEX-CS2500-OUS.md) selected software profiles3/3 complete. Shared125typed fields,native/common serial and accepted TCP,11platelet evaluations,29default references and raw image paths.141focused checks,strict hints,browser worker,independent source-table proof and offline installs;no SDK downloads. CN9.03 application codec1/3 is now implemented;common feed/references are next.

<img src="../../assets/icons/mindray.svg" width="22" height="22" alt="Anesthesia export protocol"> [Mindray A-Series selected software baseline](../clinical/MINDRAY-A-SERIES.md):3/3complete. Typed Ethernet R01/R40 plus opaque source-owned serial/common events;bounded cursor/read/socket cleanup with original evidence,65,537-record demand window and307focused checks. Browser protocol bundles and offline installs need no SDKs. Physical/site acceptance deferred;no all-model or clinical-delivery claim.
<img src="../../assets/icons/mindray.svg" width="22" height="22" alt="Monitor export interfaces"> [Mindray source audit](../clinical/MINDRAY.md):1/3 reviewed;5vendor routes access-gated. Shared exact ISO8859-1 HL7/ACK/Node/PCD support added;137focused checks,browser and isolated packages. No vendor device factory;ventilator/anesthesia source review next.
<img src="../../assets/icons/draeger-infinity.svg" width="22" height="22" alt="Patient monitor gateway interfaces"> [Dräger Infinity source audit](../clinical/DRAEGER.md):1/3 reviewed;6distinct bedside export/gateway routes remain access-gated. Exact contracts/SDKs unavailable;no vendor device handle or backend added. Existing generic HL7 tools are documented. Mindray also reviewed/gated;ventilator source review active.
<img src="../../assets/icons/ge-datex.svg" width="22" height="22" alt="Datex record protocol"> [GE / Datex selected baseline](../clinical/DATEX-AUDIT.md):3/3 complete. Typed passive/active common/native observations,final model/resource audit,65537-record wrap window,late-open cleanup and cross-user leases;308focused/related checks,browser and isolated packages. Dräger access-gated;physical/current-firmware acceptance remains priority1,last.
<img src="../../assets/icons/philips-intellivue.svg" width="22" height="22" alt="Patient monitor protocol"> [IntelliVue selected baseline](../clinical/INTELLIVUE-AUDIT.md):3/3 complete,including model/resource audit. Typed common/native UDP,150focused checks,counter wrap/late replies,configurable confirmed worker cleanup,browser and isolated packages. GE selected earlier baseline also complete;Dräger/Mindray remain;physical/current firmware acceptance remains priority1,last.

<img src="../../assets/icons/moticon.svg" width="22" height="22" alt="Insole protocol"> [Moticon selected baseline3/3](../motion/MOTICON-ENDPOINT-AUDIT.md):opaque Endpoint/native/common/optional TCP and worker HTTP/browser routes audited. Fixed failed-bind close acknowledgment;92focused checks,4096synthetic frames/499592bytes,IPv6,12abort/reopens,actual worker shutdown/rebind,strict hints,browser and isolated packages. Overall partial/gated:SDK schemas,direct BLE/models and longer server cleanup budgets remain. Priority9/bedside monitors next.

<img src="../../assets/icons/novel.svg" width="22" height="22" alt="Insole sensor"> [Novel live review3/3](../motion/NOVEL-LIVE.md):digital interfaces remain contract-gated;tested embd analog recipe reuses canonical Phidget/HTTP/native tools with required host calibration.5new+53related tests,strict hints,actual browser and isolated packages use synthetic SDK,no hardware claim. No new factory,backend or dependency. Priority8/Moticon direct audit next.

<img src="../../assets/icons/kistler.svg" width="22" height="22" alt="Force recording protocol"> [Kistler selected baseline3/3](../motion/KISTLER-AUDIT.md):final bounded-identity/source/model/resource audit complete.38focused tests,4096structural batches,8192worker rows/65536values,strict hints,independent reference,actual browser and isolated packages. Overall partial/gated:COM,Ethernet,other exports/calibration and server budgets tracked. Priority8/Novel live source audit next;physical acceptance last.

<img src="../../assets/icons/amti.svg" width="22" height="22" alt="Force recording protocol"> [AMTI selected baseline3/3](../motion/AMTI-AUDIT.md):complete raw-backed metadata and bounded-buffer audit;39focused AMTI+10Tekscan checks,strict hints,independent reference,actual browsers and isolated packages. Overall partial/gated:SDK,additional exports/calibration and server supervision tracked. Remaining AMTI contracts tracked;physical acceptance last.

<img src="../../assets/icons/tobii-pro.svg" width="22" height="22" alt="Screen eye tracker"> [Tobii Pro selected SDK2.1 baseline3/3 audited](../motion/TOBII-PRO.md):full public acquisition/discovery/controls/calibration surface,correct __version__,typed stream/subscription data,strict arrays/bounds and owned cleanup.73focused checks/strict full public types/pinned source facts,real offline core+Node install with no optional SDK backend. [Audit](../../evidence/audits/tobii-pro-audit.json) records model/platform/runtime/feature limits and synthetic performance. Real acceptance stays priority1;priority4 next EyeLink.

<img src="../../assets/icons/viatom.svg" width="22" height="22" alt="Wellue selected baseline"> [Wellue selected baseline reconciled](../home-health/viatom/VIATOM-BBSM-BS1.md):15/15 model groups,group15 9/9 branches,original126 human bindings+1 separate veterinary label and38 additional SDK selections audited. BS1 live/stored/access complete for explicit plaintext scope;native BS1/ventilator encryption remains requires-session-contract,not implemented;stored BS1 content opaque.9 new+112 regression+3 worker HTTP checks (124),strict hints/registry/export/archive boundaries. Priority2 retains other vendor access gates;selected priority3 PAP baseline complete with gates;active priority4 screen eye tracking.186 inert imports,no SDK/backend dependency.

<img src="../../assets/icons/philips-pap.svg" width="22" height="22" alt="Philips selected session evidence"> [Philips selected plaintext6/6 audited](../home-health/PHILIPS-PAP.md):explicit card session evidence with all native IDs/clock candidates/raw chunks,strict CRC/EOF/clean-close gating,bounded conflicts and familiar getProfile/native/worker HTTP handles.21new+205focused core regressions+12worker HTTP (238),25independent vectors,strict hints and9source hashes. [Final audit](../../evidence/audits/philips-format-audit.json) retains DS2decryption/format/semantic/real-acceptance gates. Priority3 baseline complete with gates;next priority4 Tobii Pro,then EyeLink.

<img src="../../assets/icons/resmed.svg" width="22" height="22" alt="PAP file baseline"> [ResMed selected baseline6/6 audited](../home-health/RESMED.md):SAD/SA2,stock-source TCV,expanded exact ASCII signals,bounded gzip CRC32/ISIZE/wrapper provenance and opaque vendor checksum access;existing STR/identity/session evidence preserved.25 new+136 focused regressions+4 worker HTTP (165),strict hints/independent Python/source pins. Vendor CRC/header/recovery/model gates remain explicit;selected priority3 PAP baseline now complete with gates. <img src="../../assets/icons/alivecor.svg" width="22" height="22" alt="ECG contacts"> [AliveCor audit](../home-health/ALIVECOR.md):API/SDK/EHR contracts required;no proprietary adapter claimed. Priority4 screen eye tracking is active;selected Wellue baseline reconciled with explicit access/firmware limits retained.

<img src="../../assets/icons/masimo.svg" width="22" height="22" alt="Pulse monitor"> [Masimo selected serial](../home-health/MASIMO.md):Radical-7 service ASCII1,typed oxygen/pulse getters and exact native quantities/status/calendar. Shared bounded read-only ownership,21 focused+1 worker HTTP checks,70 focused+1 worker HTTP regressions and strict hints. MightySat HealthKit uses the existing platform route;direct consumer BLE/export schema and SafetyNet/partner contracts remain explicit gaps. Selected Masimo serial subset complete;consumer routes remain partial.

<img src="../../assets/icons/ihealth.svg" width="22" height="22" alt="Connected health"> [iHealth local SDK](../home-health/IHEALTH-NATIVE.md):selected BP3L/BP5S/HS2/PO3,typed raw wave/result/history/metadata and common getters. Lazy native binding,explicit clock effects and bounded ownership/late cleanup;25 native+43 shared checks and strict hints. [Cloud route](../home-health/IHEALTH.md) remains separate. Selected iHealth baseline complete.

Current implementation priorities are tracked in the [numbered queue](../../../../docs/health-codec-priority-queue.md), generated from the existing backlog. Work proceeds through priorities2â€“10 before priority 1 physical/account acceptance. Each reply repeats the ten-item checklist; partial and access-gated targets remain explicit.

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

[Noraxon MR HTTP v1](../../src/integrations/noraxon/README.md) owns its typed protocol, client and common factory; the existing optional server worker supplies isolation without a vendor backend. See [NORAXON.md](../motion/NORAXON.md).

<img src="../../assets/icons/plux.svg" width="22" height="22" alt="PLUX native acquisition"> [PLUX SDK](../biofeedback/PLUX.md):isolated host-supplied SDK1.10 live acquisition and finite stored replay,raw ADC/sequence batches,mixed-rate freshness masks,typed native events/sensors/session metadata and common worker HTTP. Eight explicit controls now include terminal reset and typed SDK receipts. Actual Win64 declarations verified;physical,parameter/stimulation and OpenSignals TCP gates remain.

<img src="../../assets/icons/emotibit.svg" width="22" height="22" alt="Multisignal Wi-Fi and OSC"> [EmotiBit Wi-Fi/OSC](../biofeedback/EMOTIBIT.md):independent selected pairing/keepalive/explicit controls,passive native/OSC UDP and common worker HTTP. Typed firmware sidecars expose declared units,rates and calibration/setup;23 native signal tags,20 OSC patches and canonical native events. Physical/custom-firmware acceptance pending.

<img src="../../assets/icons/gazepoint.svg" width="22" height="22" alt="Gaze and pupil tracking"> [Gazepoint](../motion/GAZEPOINT.md):independent Open Gaze TCP/XML through2021:66 native fields,43 GET/36 SET controls,typed biometrics/pupil/gaze,UPDATE events and optional tracker pin. Existing worker HTTP;no SDK download;physical/Control/firmware acceptance pending.

<img src="../../assets/icons/astm.svg" width="22" height="22" alt="Laboratory interfaces"> [Laboratory ASTM](../clinical/ASTM.md),[Atellica reports](../clinical/ATELLICA.md) and [cobas c311](../clinical/COBAS-C311.md): shared bounded message acquisition and source-specific typed fields (Atellica73,c31183),including QC/calibration/queries and c311 absorbance. Explicit passive/ACK-policy receivers,owned raw frames and existing worker HTTP;no SDK download;physical/site acceptance pending.

<img src="../../assets/icons/nonin.svg" width="22" height="22" alt="Pulse oximetry"> [Nonin serial](../home-health/NONIN.md): independent OEM III formats1/2/7 plus7500/7500FO ASCII pulse/SpO2,header text and native markers. Typed common handles,shared port ownership and explicit UART settings;existing worker HTTP,no SDK download;physical/cable/firmware acceptance pending.

One authoritative [typed data/raw model](../api/API.md#one-authoritative-data-model) serves applications and the existing wire codec serves persistence. WFDB annotations now share one event batch across browser/Node; source file formats remain boundary codecs.

[WFDB native file bundles](../files/WFDB.md) add a shared events/range workflow with precise signal/annotation hints and optional file worker and opt-in FLAC process. Every source path/binding is explicit.

Structured compact/AHA writing and byte-exact annotation export use bounded streams; the optional Node sink publishes completed files without replacing existing data. [Export workflow](../files/WFDB.md#annotation-writing-and-byte-exact-export).

[ARRUS RF/IQ](../imaging/ARRUS.md) provides source-audited host-output metadata and an explicit bounded CPU binary bridge. It does not bundle the research SDK or grant scanner access.

[IHE DEV/PCD-01 and WCM](../clinical/IHE-PCD.md):dependency-free typed report/waveform codec, common events handle and existing built-in TCP/verified TLS. No implicit ACK, polling, device/patient association or backend installation.

[SDC/BICEPS](../clinical/SDC.md):dependency-free typed codec and generic handles, optional isolated read-only Python consumer. See the guide for exact model/clock/context/report boundaries and external-backend requirements.

The [integration directory](../../src/integrations/README.md) describes the per-device README and `integration.json` conventions. Registered hardware profiles have a `profile.ts` in their integration folder.

The [existing integration sweep](INTEGRATION-AUDIT.md) records common handle coverage and remaining gates for every entry. Each integration's `commonHandles` metadata points to its canonical factory and public import. Source-specific handle factories now live beside their device/provider; `.api` is the single native-tools property.

```text
src/integrations/
  polar/
    cloud/                 AccessLink client and expected response models
    bluetooth/             Polar PMD client, packet decoding and settings
    device.ts              AccessLink common handle
    bluetooth-device.ts    PMD common handle
    README.md
    integration.json
  oura/cloud/              Cloud client and its expected response models
  muse/
    profile.ts             BLE service/characteristics, commands and stream routing
    decoder.ts             Muse wire formats and control responses
    profile-factory.ts     Device-specific UUID helpers
  cyton/profile.ts         Serial settings and commands
  cyton/decoder.ts         Cyton/Daisy packet decoding and bank pairing
  cyton-daisy/profile.ts   Variant setup; points to its shared family decoder
  cronometer/files/        Vendor export readers and worker runtime
  apple-health/            Pointers to shared store bridge, Swift host and XML import
  brainflow/               Pointers to isolated native implementation and common API
```

Shared modules stay organized by mechanism:

| Location | Responsibility |
| --- | --- |
| `src/api` | Common setup/getters/stream lifecycle, shared transport bindings and factory exports |
| `src/cloud` | Shared authentication, scheduling, paging, storage/worker contracts and thin compatibility entries |
| `src/local` | Shared Bluetooth/Capacitor clients, serial ownership, standard BLE profiles, native-store bridge, framing and packet primitives |
| `src/files` | Shared FIT, EDF/BDF, XDF, XML and CSV formats; vendor file compatibility entries |
| `src/processing`, `src/workers`, `src/bridges` | DSP, worker protocols and browser/native gateway |
| `src/models` | Type-only compatibility entries; provider models live beside the cloud implementations |

The optional [Node package](../../../health-codec-node/README.md) keeps per-device drivers in `src/integrations/`, shared byte, file and process transports in `src/transports/`, and isolated LSL/BrainFlow session infrastructure in `src/native/`. The binary gateway lives in `src/gateway/`. Native mobile code lives in the Capacitor and Wear packages, linked from the corresponding integration metadata.

Bluetooth entries mean BLE GATT, not Bluetooth Classic. Serial entries name baud/framing; decode-only chips are marked explicitly. Shared families such as FreeEEG retain one decoder, with separate variant profile folders. Cloud routes describe implemented clients rather than proving live entitlement or raw-sensor availability. [Approval-gated mainstays](GATED-INTEGRATIONS.md) have documented placeholders with no fake functioning client.

Public `health-codec/cloud/*`, `health-codec/local/*` and `health-codec/files/*` import paths stay stable. Compatibility files contain forwarding exports only. Builds preserve the existing runtime entry locations, shared error identities and worker URLs; the source move introduces no runtime SDK dependencies or automatic collection.

When adding an integration, create its folder and protocol implementation first, add a README and `integration.json`, then update the catalog. Put device-specific expected models beside that implementation. Keep reusable framing/authentication/worker machinery shared. `npm run check:integrations` verifies the pointers, registered profile endpoints, public imports and catalog so the directory cannot silently drift from the implementation.

The optional Node model profiles have device-owned metadata folders for Neurosity, EmotiBit, BrainBit, Callibri, Unicorn and Mentalab. A shared descriptor coordinator maps native semantic fields; [profile guide](../eeg/BRAINFLOW-PROFILES.md). The separate [Neurosity SDK/Bluetooth entry](../eeg/NEUROSITY.md) imports no vendor runtime into the main package.

[BITalino](../biofeedback/BITALINO.md) owns its independent duplex serial/RFCOMM command coordinator, CRC decoder and common factory in `src/integrations/bitalino`. [PLUX](../biofeedback/PLUX.md) owns its isolated native SDK client/common factory in the optional Node package and separately points to the existing LSL gateway. OpenSignals TCP configuration models remain research contracts.

[Movesense](../sensors/MOVESENSE.md) owns its GSPv1 protocol, typed GET/SBEM decoders, BLE connection, native commands/log transport, independent SBEM file/explicit Heatshrink readers, common factory and expected broader resource contracts in `src/integrations/movesense`. It reuses the existing structural browser/Capacitor boundary rather than bundling another BLE runtime or the native MDS SDK.

[EMOTIV Cortex](../eeg/EMOTIV.md) owns its secure RPC/session coordinator, nine native stream layouts, all 50 expected method contracts, record/subject/marker/query models and common factory in `src/integrations/emotiv`. The optional Node integration folder supplies verified TLS using its existing `ws` dependency; no vendor runtime is bundled.

[NeuroSky / ThinkGear](../eeg/NEUROSKY.md) owns independent serial/JSON codecs, firmware-specific controls, native connector contracts and common mapped factories in `src/integrations/neurosky`. The [shared Web Serial byte port](../../src/transports/serial/byte-port.ts) owns the configurable serial lifecycle and BITalino port lease. The optional Node NeuroSky folder points to the bounded loopback TCP transport.

[NeXus EDF exports](../../src/integrations/nexus/README.md) owns its exact EDF format pin and points to the shared `files/edf-device.ts` finite cursor and standard reader. Node file access stays in the optional package. [ProComp](../biofeedback/PROCOMP.md) remains a documented access gate without a guessed adapter.

[Movisens](../../src/integrations/movisens/README.md) owns its explicit attribute profiles, codec, bounded event-driven session and common handles. Structural Web/Capacitor GATT and authenticated plaintext host links share that session; neither a security implementation nor a recorder backend is bundled.

[Vernier Go Direct](../../src/integrations/vernier/README.md) owns its independent native codec, typed metadata, live session and common channel map. Web/Capacitor Bluetooth and length-prefixed WebHID share that session; the existing HID port and common cursor supply shared lifecycle mechanisms. No vendor SDK or native Node backend is bundled.

[Unisens](../../src/integrations/unisens/README.md) owns one canonical recording model and binary/CSV/XML entry readers. Movisens points to that shared format; there is no duplicate vendor recording decoder. Existing XML/CSV/range helpers and independent common reader keys are reused; filesystem access stays in the optional Node package.
