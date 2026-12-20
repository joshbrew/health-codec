# Health-codec remaining work

Generated from `health-codec-integration-backlog.json`; update that file, then run `node packages/health-codec/scripts/update-worklist.mjs`. Check with `--check`.

Current: **200 integration folders**, **296 inert core imports**, **42 native model profiles**. Folder presence includes source-specific, partial and approval-gated routes;it does not establish physical acceptance.

## Numbered priority plan

Active: **priority 1/10**. Order: 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 1. [Full target checklist](health-codec-priority-queue.md).

| # | Priority | State | Targets implemented | Partial/access-gated targets |
| --- | --- | --- | --- | --- |
| 1 | Real-device and account acceptance | in progress | 0/7 | 0 |
| 2 | Home medical devices | partial gated | 3/6 | 3 |
| 3 | Sleep/PAP recordings | partial gated | 0/2 | 2 |
| 4 | Screen-based eye tracking | implemented | 2/2 | 0 |
| 5 | Depth cameras and browser motion capture | implemented | 4/4 | 0 |
| 6 | More direct EEG/biofeedback access | partial gated | 6/8 | 2 |
| 7 | More NIR/fNIRS and muscle oxygen | partial gated | 0/6 | 6 |
| 8 | Commercial pressure and force systems | partial gated | 0/6 | 6 |
| 9 | More clinical device profiles | partial gated | 2/4 | 2 |
| 10 | Remaining rings, watches, environmental sensors and haptics | partial gated | 6/17 | 11 |

## Execution queue

| Work | State | Scope |
| --- | --- | --- |
| status reconciliation | completed | Reconcile implemented source routes against the catalog; Remove stale Core/OpenICE/SDC pending claims; Generate one worklist from this backlog |
| emotibit native ingress | implemented passive ingress | Independent native packet decoder; Selected common getters/canonical events; Bounded passive UDP and worker HTTP |
| emotibit session control | implemented synthetic validation | Advertising/TCP-control/data pairing and required keepalive ownership; Bounded RD ACK/explicit TL-TU service, raw TCP logs; Explicit power/SD write receipts, common worker HTTP controls |
| emotibit osc and firmware | implemented source boundary | Independent OSC framing/20 patches/selected UDP/common worker HTTP; Typed14-group firmware sidecar metadata with explicit binding; Observed EM status;shared ownership/JSON coordinator and owned Buffer snapshots |
| plux native sdk | implemented source boundary | Selected SDK1.10 live callbacks, source layout/freshness and typed native metadata; Isolated serialized SDK process, bounded rings, stop/drain/restart and uncertain-cleanup fences; Common typed getters/events and authorized worker HTTP;actual SDK declaration import probe |
| plux stored replay | implemented source boundary | One native replay call, demand-driven batches and finite common streams; Fresh source/calendar/rate/count guard, exact samples and separate live/historical events; Canonical header persistence, worker HTTP, abort/EOF/cancel and aggregate event budgets |
| plux controls | implemented source boundary | Eight explicit SDK controls, return-only native receipts and no automatic retries; Fractional rates, canonical nSessions and explicit wall calendars; Common stop/drain/pinned restart, terminal reset and HTTP allowlists |
| movesense native logs | implemented source boundary | Independent native SBEM file/descriptor iterator with safe scaling, exact64-bit fields and raw bytes; Explicit bounded Heatshrink, actual worker and full public reference output comparison |
| gazepoint biometrics | implemented source boundary | Audited2021 tables:66 REC fields/43 GET/36 SET controls; Typed common biometrics, explicit stream fields, UPDATE events and optional tracker pin; Owned Buffer snapshots and synthetic TCP/worker/HTTP acceptance |
| nonin 7500 ascii | implemented source boundary | 7500/7500FO read-only ASCII pulse/SpO2, opaque headers and native markers; Shared cross-route port leases, owned Buffer snapshots and explicit UART settings; Independent vectors,8N2 simulation and worker HTTP for both models |
| cobas c311 | implemented source boundary | c311 New Mode v1.3,14 record kinds/83 fields, all native reports/calibration/absorbance; Shared ASTM complete-message lifecycle and owned returned frames; Independent Python vectors, strict hints and actual stop-and-wait worker HTTP |
| pupil core images | implemented source boundary | Gray/BGR raw image projection, baseline/progressive/grayscale JPEG and explicit publisher format control; Reusable single-flight browser/Node worker, transfer ownership and resource cleanup; 55focused checks, actual browser module-worker codec and backend-free HTTP proof |
| neon h264 nals | implemented source boundary | Complete H264 NAL reassembly, typed discard records, owned raw clocks/packets and explicit AnnexB; 69focused checks,68 independent Python vectors and actual RTSP/UDP/worker HTTP; Real browser H264 encoder/decoder proves all three packetizations preserve NALs and reference pixels |
| neon h264 access units | implemented source boundary | Independent progressive AVC SPS/PPS/slice prefix parser and syntax-delimited multi-slice access units; Owned native packets/clocks, IDR/parameter recovery and bounded lifecycle; 88focused checks, actual cropped browser H264 pixels without RTP markers and native worker HTTP |
| neon streaming video | implemented source boundary | Explicit host WebCodecs streaming H264 to owned RGBA;preserved raw/UTC and RTP-relative presentation timeline; Bounded prediction, serialized consumer credit, IDR/config recovery, abort/deadline/late cleanup; 107focused checks and shipped module-worker pixel proof on actual cropped H264 |
| neon aac access units | implemented source boundary | Independent non-interleaved AAC-hbr/LCAU and ASC parser;owned raw clocks, exact aggregation offsets and bounded fragments; 68focused checks,93ASC/33packet vectors and actual RTSP/worker HTTP; Independent real8kHz AAC fixture and actual browser decoded-sample equivalence;no production backend dependency |
| neon streaming audio | implemented source boundary | Opt-in host WebCodecs AAC to owned planar Float32 PCM with exact encoded provenance; Split/grouped/primed output ranges, explicit unrepresented input, bounded credit/resources and no per-AU flush; 90focused checks plus shipped browser module-worker9216sample reference equivalence |
| pupil core yuv profiles | implemented source boundary | Explicit source profile for contiguous4-byte-aligned Y/Cb/Cr and all6audited subsampling modes; Optional full-range JPEG/BT.601 nearest RGBA, exact source padding/clocks, existing workers and wire v1; 64focused checks plus real browser42vector proof and source hashes |
| neon websocket stream | implemented source boundary | Native browser/Node WebSocket RTSP source via existing common handle;source/session/channel pins and bounded lifetime; One shared incremental RTSP parser for WebSocket and Node UDP control;no per-fragment concatenation or auto reconnect/auth fallback; 98focused checks plus actual browser module worker and authenticated HTTP/offline archive source proof |
| brainproducts rda float32 | implemented source boundary | Independent RDA float32 Start/Data32/Stop and full native markers;opaque extras preserved; Owned passive TCP/common EEG/events;explicit scaling and block clocks; 25focused checks, independent Python vectors, actual acquisition worker/authenticated HTTP;no SDK runtime |
| brainproducts rda int16 | implemented source boundary | Signed16 Data16 shares the existing bounded RDA parser/session and full marker layout; Explicit runtime format produces exact Int16Array/nativeType2 or Float32Array/nativeType4 hints across common/native tools; 35focused checks, ten independent vectors, all65536 signed16 words, both actual TCP/worker HTTP formats |
| dsi lsl profile | implemented source boundary | Pinned vendor-linked dsi2lsl exact-UID/XML/source profile with owned raw rows and optional canonical triggers; Existing isolated native inlet and concrete .api hints;no direct SDK/TCP or model inference; 19focused checks, actual liblsl, real acquisition worker/HTTP and browser profile proof |
| neuroelectrics easy | implemented source boundary | Explicit EEG/[XYZ]/[AddSensor]/marker/Unix-ms EASY and typed INFO metadata;full raw source columns/text; Finite typed common getters/streams and canonical .api;no SDK or live protocol inference; 18 focused checks, independent 5,000-row/13-column numeric reference, actual browser worker and authenticated HTTP |
| tmsi lsl profile | implemented source boundary | Pinned Python5.3 source/UID/indexed XML, explicit electrical mappings and all raw status/counter/reference rows; One shared DSI/TMSi batch/ownership implementation;original clocks/offset claims and live/replay limitation; 36focused checks including actual liblsl chunk-end reconstruction, real browser workers and authenticated HTTP |
| brainaccess lsl profile | implemented source boundary | Published Mobile1.0/Kotlin2.2 EEG/contact/motion layout, explicit mode/rate pins and original clocks/unknown gap provenance; Canonical shared XML/envelope/readiness snapshot and float32/ownership implementation across three profiles; 54 focused checks including real liblsl implicit-push timing, browser workers and authenticated HTTP |
| biopac xmlrpc | implemented source boundary | All32 audited2009 methods and exact expected types/raw XML; Common latest-value getters, read-only default and explicit native controls; 22 focused checks, real browser worker and actual XML-RPC loopback/acquisition-worker HTTP |
| biopac binary ingress | implemented source boundary | Explicit source order, mixed dividers, six format/endian combinations and native raw bytes; Built-in reverse TCP/per-channel/UDP worker, peer pins, bounded continuous queue, owned transfer and explicit EOF/overload; 25 new checks plus22 XML-RPC regressions;real browser module worker and authenticated waveform HTTP;physical/current licensed-source acceptance remains |
| powerlab labchart8 com | implemented source boundary | Three verified native read methods, five properties and seven callbacks;exact typed data/raw and no time/unit/grid inference; Owned existing-app STA and pinned document/record, finite/follow cursor, canonical events/wire and zero implicit backend installs; 24 focused checks, actual Python helper/authorized HTTP, browser worker and real unavailable-source gate;licensed/current app/physical acceptance remains |
| noraxon mr http v1 | implemented physical acceptance pending | Exact v1 native HTTP tools and common scalar/vector getters, QPC revisions and high-water diagnostics; 19 focused checks, browser fetch/module worker and real synthetic-source HTTP through authenticated worker server; Earlier/native UDP/SDK/file and licensed/current-source physical acceptance remain separate |
| nexus biotrace edf | implemented exporter physical acceptance pending | Shared standard EDF/EDF+ finite cursor, exact signed16 hints, common getters and canonical TAL events; Browser Blob and optional pinned Node range-file/authenticated worker HTTP; Live/direct SDK/BCD/additional variants and real exporter/model acceptance remain |
| procomp native access | awaiting native contract runtime | Selected export baseline3/3 implemented separately:core/browser/Node file/worker HTTP/raw/common access; Historical249raw COM declarations/15events inventoried;local32/64 COM registration absent;current runtime semantics and TCP protocol still required; No guessed live implementation, SDK binary download/activation or hardware claim |
| movisens ble attributes | implemented source boundary | 78 typed native layouts, explicit profiles and fixed buffered subscriptions; Bounded event-driven queue, Web/Capacitor unprotected route and authenticated host boundary; 22 focused checks, browser worker and authorized worker HTTP;no SDK/backend bundled |
| vernier go direct | implemented source boundary | Ten native commands, six numeric layouts and complete32-channel metadata/uint64 periods; Event-driven bounded queue, Web/Capacitor BLE, WebHID and host link;confirmed stop separate from forced cleanup; 31 focused checks, actual browser worker and authenticated worker HTTP;physical/timing/native backend gates remain |
| unisens recordings | implemented source boundary | One Unisens2.0 manifest/block model across binary/CSV/XML;ten types and exact64-bit/source clocks; Finite independent entry readers, explicit calibration/raw events, lazy owned directory handles and existing worker HTTP; 32 focused tests plus19 XML regressions, actual browser worker;real exporter/physical/throughput gates remain |
| mentalab explorepy lsl | implemented source boundary | Checked ExG/motion/string-marker profile, exact publisher XML and source push-time semantics; Shared canonical metadata/batch/ownership, existing native inlet/browser gateway and worker HTTP; 25 new focused tests,46 regressions,36 pinned publisher probes and actual liblsl/browser workers |
| smarting access | pending public contract | Official streamer/LSL/Windows SDK routes documented;complete current stream/control contract not publicly verified; No inferred montage/rate/unit/capture clocks or fabricated vendor adapter;generic explicit LSL/files remain available; Authorized SDK/current outlet metadata and synthetic vectors required for a vendor profile |
| brainflow eeg expansion | implemented source boundary | Four models:IronBCI32, NeuroPawn Knight/KnightIMU and BioListener8, typed exact setup/getter hints; Shared descriptor-field positions, unknown-unit motion, explicit serial/listener policies and full native matrices; 18 new checks plus43 regressions, actual native playback/TCP simulator and authorized workerHTTP;no new backend/server |
| tobii glasses3 websocket | implemented source boundary | Direct browser/Node22 g3api,283 typed native endpoints and selected gaze/pupil/motion/canonical event getters; Explicit serial/native clocks, bounded ownership/async callbacks/5s keepalive, opaque logs and exact int64 firmware metadata; 25 new focused checks,77 sharedJSON regressions, real socket/browser worker and authorized HTTP;no backend/SDK |
| xsens mvn udp | implemented source boundary | Modern MXTP12-layout explicit profile, typed pose/motion/metadata/scaling/canonical events and all raw fragments; Extracted one cross-vendor feed/UDP ownership/deadline/fixed-capacity ring;existing acquisition worker HTTP; 28 new tests,38 independent Python vectors, actual browser/UDP/HTTP and strict public types;no SDK/backend |
| vicon tracker osc | implemented source boundary | All six checked OSC families, typed pose/centroids/device channels, exact frame/timecode and raw numeric/timetag fields; One canonical OSC decoder shared with EmotiBit;existing feed/UDP/pull/acquisition-worker HTTP and browser workers; 25 new tests,77 focused regressions,20 independent Python vectors and strict public types;no SDK/backend |
| optitrack natnet42 | implemented source boundary | Checked4.2 eight frame sections, seven models, exact native clocks/metadata/logs and explicit common sensor bindings; Selected built-in UDP/snapshotted IPv4 membership, shared feed/pull/ring and existing acquisition-worker HTTP/browser parsing; 27 new tests,19 focused shared-transport regressions,18 Python vectors and strict public types;no SDK/backend |
| metawear motion | implemented source boundary | Independent exact20-byte packet codec, BMI160/BMI270/BMM150 raw/packed vectors and seven firmware-fusion outputs; 21 module discovery probes, explicit raw IMU or four fusion plans, configuration readback before interpreted acquisition; Temperature channels, battery, switch, barometer/altitude/light decoding, native logger fragments/UInt32 clocks/calibration and opaque registers; Generic selected getters with typed native API/source ownership, constant-time bounded ring, deadline/abort/close fencing; Shared command GATT transport extracted from Go Direct;existing Capacitor adapter, pure browser workers and existing acquisition-worker HTTP |
| bertec force plates | implemented source boundary | Independent exact2.57 pack8 DeviceInfo/multi-device frame parser, all active channel fields and exact UInt64 clocks/counters/IEEE words; Generic explicit force/torque bindings plus full activity/profile/canonical pin-status events and typed native API; Optional isolated stdlib Python/ctypes SDK host, pinned entire serial set, version/layout/allocator-size checks, consumer-driven native buffer batches and readback; Shared canonical-wire process framing, deadline/kill/idle lease, parent serial fences and existing server native-cleanup registry; Read-only SDK status/rates/metadata/buffer introspection, explicit ZeroNow and autozero startup policy;no implicit tare/clock/filter/calibration writes |
| phidgets sensor channels | implemented source boundary | Lazy host SDK adapter with one canonical common factory, nine exact channel families and concrete inferred native SDK methods/JSDoc; Exact selected serial/hubPort/channel/isHubPortDevice and owned connection, class name/readback/configuration guards; Native scalar/sensor UnitInfo/motion/Spatial/XYZW event tuple snapshots and explicit affine force/weight/torque/physical/electrical projections; Single fixed-capacity event ring, bounded demand batches, abort/deadline/late-open cleanup, ownership fencing and disconnect closure instead of SDK auto-resume; Existing browser-worker/canonical HTTP server routing;no SDK/backend automatic download or package dependency |
| moticon insole desktop | implemented source boundary | Independent incremental UTF8 text export parser with both-foot pressure/force/motion/COP, external columns, ordered metadata, raw rows and event pairs; Independent desktop numeric UDP codec with explicit full ordered host schema and native timestamp unit declaration; Selected typed common pressure/force/accelerometer/gyroscope/activity/events/profile getters, concrete native .api, one exclusive demand cursor; Bounded file ranges/batches/deadlines/abort;passive Node UDP peer filter/fixed ring/shared ownership and existing worker HTTP/browser-worker reuse |
| novel insole recordings | implemented source boundary | Independent full99+99 pedar kPa ASC native pressure/raw/header/mask/time reader; Independent documented loadsol iOS ASCII reader with explicit full host column layout, separate force/phone clocks, force components/totals and retained numeric fields; Typed profile-selected generic pressure/force/accelerometer/activity/profile getters and concrete native .api connection; Shared internal bounded UTF8 random-access lines with Moticon, one reused decoder and zero intermediate byte copy for in-chunk lines; Finite demand batches, range deadlines/abort, raw nonfinite masks, host-owned custom source handles and existing browser-worker/authenticated HTTP reuse |
| sensel morph cdc | implemented source boundary | Independent bounded fixed/variable USB CDC register framing, checksums and original native read/write command builders; All16 frame masks and16 optional contact layouts, low-grid force RLE/labels, int16 acceleration, raw fixed-point fields and SDK-scaled projections; Explicit selected serial port, optional native serial pin, model/capability/configuration readback, owned synchronous demand acquisition, stop/settings restoration receipts; Native clock/counter ambiguity, typed common force/acceleration/activity/events/profile getters and complete host-side .api; Browser module-worker Web Serial/host serial provider and existing authenticated acquisition-worker HTTP;no SDK/backend downloaded |
| existing route depth | priority plan controlled | Active order and named target completion now follow priority_plan;physical/account verification is deferred to priority1 after2..10.; Further analyzer/vendor profiles where public source manuals are retrievable;approval-gated Nonin/BLE/OEM remain explicit; Remaining public-source EEG/biofeedback/biomechanics depth;physical/mobile/throughput acceptance is tracked separately |
| eeg biofeedback | queued source audit | Remaining BrainFlow models and direct controls; SMARTING contract gated;remaining DSI, Neuroelectrics, Brain Products, TMSi direct controls/physical depth; BIOPAC, PowerLab, Noraxon, ProComp, NeXus, Movisens, Vernier, HeartMath |
| optical eye motion | queued source audit | Vendor-specific optical/NIR routes beyond current LSL/SNIRF; Tobii Pro, EyeLink, camera/depth systems; Xsens, MetaMotion, Vicon, OptiTrack, force/pressure/insoles |
| clinical vitals sleep | queued source audit | Vendor BP, oximetry, ECG and glucose routes; PAP/sleep data exports; Approved hospital/device/analyzer profiles |
| cloud expansion | queued access audit | Remaining watch/ring, training, nutrition, clinical APIs; Separate public data access from partner/private endpoints; No endpoint invention or credential retention |
| common api cleanup | implemented selected sweep | Structural typing checked for 335 registered factory bindings; installed consumers verify BLE, serial, LSL, BrainFlow, Oura and EDF setup/getter/raw/native types; Concurrent common disconnects share one cleanup; callback sources fence reopen while native close is pending and retain original close receipts; Standard BLE route mapping keeps its selected profile; LSL and BrainFlow use the selected pull entry and leave unrelated local modules unloaded; Packaged BLE, EDF and selected gateway recipes with an explicit dependency and native-library presence check |
| backend boundaries | ongoing checks | Selected-route lazy loading; The Node native session, child host and watchdog live in src/native; the binary WebSocket gateway lives in src/gateway. The repository layout links pipeline source and runtime requirements, and import tests check that gateway, common server and native routes load independently.; The common Node HTTP and WebSocket server, its host and device workers, and resource leasing policy live in src/server. The public server import resolves through the existing entry. Focused tests verify worker startup, cleanup, native reads, and resource leases.; Optional Node backend requirements, presence checks, and errors live in src/backends/requirements.mjs. Device setup uses src/backends/load.mjs to load the selected peer. Import tests verify that the public inventory omits the loader and every public Node entry imports without resolving an optional peer.; Shared Node transports are grouped in src/transports/files, src/transports/network, and src/transports/process. Integration source and declaration paths point directly to the selected transport.; Shared Python wire framing, native dispatch, and ABI declaration utilities live in src/transports/process/python next to the Node process transport. Device entry scripts and vendor configuration stay in their integration folders.; Browser serial byte ownership, codec configuration, the worker runtime and sample batching live under core src/transports/serial. Public serial imports retain their paths. Raw byte-port users can load just the transport, and the default browser worker uses the same module as custom workers.; Shared Bluetooth GATT contracts, command links and the injected Capacitor adapter live under core src/transports/bluetooth. Public entry paths stay stable. Device-only bundles share one command link and the Capacitor plugin is selected through the mobile add-on.; The Node TCP byte port lives next to the TCP listener and UDP transport under src/transports/network. The public health-codec-node/ports entry and installed types point to the shared TCP owner. Device routes retain their existing transport loading behavior.; LSL and BrainFlow own their session factories and share the isolated Node host. Native session ownership and common device projection live under src/native. The host loads the signal processor only when filtering is configured.; The binary gateway worker lives with the browser bridge client and loads the shared signal processor only when browser filtering is configured. Raw-only and host-filtered streaming use the same worker and transport.; Signal block validation lives separately from filter execution. Browser and Node worker clients, serial, and device projections share the validator. Overlap checks group views by backing buffer and preserve channel order.; The recording worker and direct iterator load the selected public file reader on the first pull. Empatica, EDF/BDF, XDF, health XML and Avro readers stay out of recording client startup.; Single-provider cloud imports and the Node store client use shared request helpers without evaluating the polling engine. The engine and selected routes share the same public CloudError class.; Heart rate, threaded serial, and standard BLE each have a focused common device entry under health-codec/api/local. The grouped entries re-export the same factories, and chooser calls remain available from a browser gesture.; Profile BLE and profile serial have focused common device entries. The BLE client and serial worker client share the profile registry and load independently. The public worker entry still exposes both its client and the configurable worker runtime.; The profile decoder worker imports one allowlisted device profile at initialization. Synchronous main-thread profile lookup is available through the existing API. The inventory check keeps the worker profile list and packaged decoder modules in sync.; No implicit downloads or SDK artifacts; Isolated installed-archive proofs pack and install offline and remove their own staging files on success or failure; The broader core/Node/Zepp package check uses the same staging ownership, includes fixture scratch files, and can save a JSON report to a supplied path; Optional real-browser check runs all four default module workers from an offline core install and observes their closure before the browser shuts down; MediaPipe uses a synthetic runtime; Run the shared offline suite via npm run check:health-codec-offline, including historical audits against the current priority plan, and measure isolated signal/bridge workloads via npm run bench:health-codec-offline |
| access gated mainstays | approval required | Garmin Business sensor feeds; Cronometer cloud; Abbott / FreeStyle Libre direct cloud; Eight Sleep direct cloud |
| physical and account acceptance | external validation required | Physical hardware and model/firmware-specific Bluetooth/serial compatibility; Apple Xcode/native device validation; Samsung direct SDK agreement/compatible physical device; Live provider accounts/entitlements and real Google Drive writes; Non-Windows native ABI/platform validation and sustained throughput |

## Existing integration gaps

### Neurosity Crown / Notion

SDK read adapter + independent codec + native model profiles implemented; physical/account validation pending

- Physical headset/account/Bluetooth validation
- Host SDK disposal and platform behavior
- Native vendor configuration controls not added; SDK native tools remain available

### EmotiBit

BrainFlow, native packet/Wi-Fi controls, OSC relay and typed external firmware metadata implemented;physical/custom-firmware and deeper log/durability acceptance remain

- Verified live metadata discovery/custom firmware binding
- Additional structured composite/time/marker/log adapters
- Durable recording/counter loss-reset policy
- Physical device/platform/firmware and sustained throughput acceptance

### BITalino / biosignalsplux

SDK1.10 isolated live/finite replay, eight explicit controls, typed native metadata, common terminal-reset lifecycle and authorized worker HTTP;parameter/stimulation/OpenSignals TCP and physical gates remain

- Physical selected model/firmware/transport/platform and sustained/idle acceptance
- Verified OpenSignals stream schema/framing and exclusive global control ownership
- Current generic parameter I/O contract and separate stimulation API
- Approved wearable vendor access and exact SDK contract

### Movesense

GSPv1 acquisition/native controls and bounded raw downloads; independent typed SBEM file/explicit Heatshrink readers; physical/MDS acceptance pending

- Physical device/firmware/MTU and sustained BLE acceptance
- Verify actual generated live frame sizes/variable RR layout and firmware compression parameters
- Native MDS/Whiteboard ABI, ByteStream continuation/descriptor fetching and unsupported custom GATT remain separate routes

### EMOTIV Insight / EPOC family / MN8

Independent typed Cortex RPC, owned sessions, all nine streams and 50 native methods implemented; actual TLS and worker tested; live Launcher/license/headset validation pending

- Cortex installation/app registration/user approval
- License/model-dependent raw EEG and performance access
- TLS trust and authorized localhost/remote policy; no certificate-verification bypass

### BrainFlow model-specific profiles

42 typed descriptor-based profiles implemented;IronBCI32, NeuroPawn Knight/IMU and BioListener8 added with exact serial/listener policies, unknown-unit motion and documented SDK limitations. Physical/runtime/direct-wire acceptance remains explicit

- Original11 metadata audits remain5.19;new models have actual5.23 metadata/playback and explicit version floors
- Remaining SDK models require exact selectors, mode/firmware/output and platform/vendor-runtime audits before new typed model factories
- Physical acceptance and complete direct wire/control/log access remain per-model work
- BioListener independent buffered TCP/authentication/controls;NeuroPawn physical gain/unit/firmware verification remains

### NeuroSky MindWave / ThinkGear

Independent serial packet/native-command and JSON connector acquisition/common APIs implemented; actual synthetic TCP/worker tests pass. Physical/current vendor services/native SDKs/binary TGSP remain unverified or unimplemented.

- Current installed connector/OS/device support audit

### Empatica E4 / EmbracePlus family

E4 archives, EmbracePlus raw/biomarker/report readers, finite common handles, workers and host-authorized object polling implemented; approved study/current REST and actual files/devices pending

- Approved study credentials and actual schema/codec/file validation
- Current approved REST reference for study/account controls
- Independent EmbraceMini/EpiMonitor/Embrace2 model/entitlement audit

### Pupil Labs Neon / Core

Separate Core/Neon native protocols, owned media and explicit browser WebSocket RTSP acquisition implemented;physical/current firmware acceptance remains

- Physical Neon/Core, Companion firmware, clock and throughput acceptance
- Physical/current Companion WebSocket query variants, TLS/mobile permissions and source throughput;other unverified Core YUV layouts remain

### Pupil Labs Core

Native Core + bounded raw/JPEG and explicit6mode YUV source profiles implemented;64focused checks and real browser workers;physical/throughput pending

- Physical Core/current vendor software/native transport platform acceptance
- Sustained throughput, other unverified YUV source layouts, additional JPEG backends and physical camera colorimetry

### Nonin OEM III and7500-family serial

OEM III Rev J binary1/2/7 plus7500/7500FO ASCII native reading/header/marker routes implemented;synthetic/reference/worker checks, physical/cable/firmware acceptance pending

- Physical OEM III/7500/7500FO, UART adapter, firmware/platform acceptance
- Newer OEM III/HRPO fractional output and250Hz hardware PPG pin
- Onyx II9560, WristOx23150,9650 and other model-specific serial/control behavior
- Nonin BLE GATT/cloud routes and model-specific mobile acceptance
- Other vendor oximeter/bedside protocols with exact approved specifications

### Laboratory ASTM and Siemens Atellica Rev12

Receive-only analyzer-to-LIS Rev12 ASTM source profile implemented;synthetic/reference/worker acceptance only

- Physical analyzer/adapter, site profile and normative conformance
- Sender/order/worklist/query engine and contention bidder
- Host durable journal/recovery, idempotence and clinical acceptance
- Additional vendor application profiles and approved specifications
- Physical Atellica Solution/CI, firmware/settings and site/clinical acceptance
- Actual direct receiver response budgets and durability/recovery policy
- Vendor-specific HL7/IHE-LAW profile and approved control/order workflows
- Other analyzer/vendor profiles;no blanket laboratory model compatibility

### Gazepoint Open Gaze API

Owned demand-driven TCP/ACK interleaving, typed gaze/pupil/heart-rate/skin-resistance getters, explicit extra fields and optional tracker identity pin;synthetic worker/HTTP validated;physical Control/firmware gates remain

- Physical tracker/biometrics module and Control/firmware/platform acceptance
- Actual UPDATE self-closing framing and multi-client/global control semantics
- Post2021/new model capabilities;no automatic API_ID negotiation
- Native counter wrap/reset and external clock synchronization
- Sustained throughput, durable logging and physical marker/TTL/electrode behavior
- Clinical/site acceptance where applicable

### Roche/Hitachi cobas c 311 New Mode v1.3 ASTM reports

Independent receive-only New Mode v1.3 analyzer profile;synthetic/reference/worker acceptance only

- Physical c311/cable/serial adapter/firmware/site and clinical acceptance
- Other cobas models, protocol modes and revised host manuals require independent audits
- Incoming orders/result queries and control workflows outside read-only scope

### Brain Products / BrainVision RDA

Independent selected float32/signed16 source protocol and common typed handles implemented;physical/current-version and native impedance/state payload acceptance remain

- Native INFO/NEWSTATE/impedance/keepalive body interpretation
- Direct amplifier USB/vendor SDK or Recorder remote-control commands
- RDA embedded UTC/authenticated physical wearer identity; protocol does not supply these
- Physical/current Recorder1/2/amplifier/encoding/platform/sustained-throughput acceptance

### Wearable Sensing DSI / dsi2lsl profile

Independent checked publisher profile/common handles implemented;direct SDK/TCP and physical/current publisher acceptance remain

- Physical DSI headset/model/firmware, pairing, actual publisher version and non-Windows runtime acceptance
- Direct vendor SDK/device controls, impedance/status/debug logs and password-gated TCP framing need approved exact contracts
- Newer DSI-Streamer or other outlet profiles with different metadata/type/unit semantics
- Native optical/fNIRS/other sensor interpretation beyond explicitly selected electrical rows
- Sustained throughput, end-to-end clock/latency and study/clinical acceptance

### Neuroelectrics Enobio / Starstim EASY, NEDF, NIC TCP and LSL

Selected direct data baseline implemented3/3:EASY/INFO, NIC TCP, exact NIC LSL offerings and selected NEDF;final SDK/NIC-control/export/model/resource audit complete. Missing SDK/MatNIC/SDEEG and excluded variants explicit;physical acceptance priority1, last.

- native-sdk:Authorized exact header/library version/architecture, callback/ownership/error/cleanup documentation and permitted runtime for explicit optional isolated binding.
- matnic-wire:Versioned usable wire specification and fixtures or authorized exact MATLAB toolkit sources;separate data/control port, explicit capabilities and honest observed-state/acknowledgement contracts before admission.
- sdk-logs-and-management:Exact named methods/output schemas and error/cleanup semantics from authorized SDK or versioned public control contract.
- nedf-stimulation-only:Review independent non-EEG capability/group clock contract and add exact original word/layout/mode fixtures before extending reader.
- nedf-other-variants:Exact variant byte contract and fixtures followed by typed parser/lifecycle/reference validation.
- sdeeg:Versioned SDEEG byte schema and fixtures or authorized exact decoder/SDK.
- native-writers-and-conversion:Exact writer/export/control contracts and accepted fixtures;no new application wire or renamed native format.
- model-and-runtime-acceptance:Exact authorized product/runtime/layout/OS/firmware and physical sustained-device/calibration/clock checks in priority1, last.

### TMSi SAGA / APEX LSL publisher profile

Independent checked publisher/common handles implemented;direct SDK/status interpretation/file routes and physical/current publisher acceptance remain

- Physical SAGA/APEX, current publisher/SDK/firmware and non-Windows platform acceptance
- Direct amplifier SDK controls, impedance, configuration/channel-divider/filter logs and SD workflows
- Exact model/firmware status bits and trigger/event interpretation beyond raw float32 rows
- Poly5/XDF/native file routes beyond the checked LSL source profile
- Sustained throughput, hardware capture-clock/latency and clinical acceptance

### BrainAccess Mobile / Kotlin LSL profile

Independent checked EEG/contact/motion publisher/common handles implemented;direct BLE/SDK and physical/current publisher acceptance remain

- Physical HALO/MINI/MIDI/MAXI/EXG8, current mobile/SDK/firmware/platform and sustained throughput acceptance
- Direct BLE wire/config/state/OTA contract and golden vectors in customer SDK were not available;no decoder or firmware commands guessed
- Direct C/Python SDK lifecycle/controls, impedance, battery/log/device-time/sample-index/gap provenance
- Other desktop publisher schemas, recording imports and clinical/hardware-capture-clock acceptance

### BIOPAC AcqKnowledge NDT

All32 audited2009 methods, core binary codecs, common snapshot/waveform getters and owned receiver worker implemented;physical/licensed/current publisher acceptance remains

- Physical/licensed current AcqKnowledge, model/firmware/platform, sustained throughput and capture-clock acceptance
- Verified current publisher multiple-mode UDP index convention, append/repeat graph counters and hardware capture vectors
- Automatic discovery, multicast membership, IPv6/TLS data ingress and direct MP hardware SDK
- Vendor native file decoding, durable recorder, reorder/interpolation/clock-repair policies

### ADInstruments PowerLab / LabChart8 COM

Verified public method/callback boundary implemented with isolated STA and common handles;licensed/physical/current-type-library acceptance remains

- Licensed/current LabChart8/PowerLab model/platform, source clock/return-grid and sustained throughput acceptance
- Actual registered type-library contracts for additional metadata, units, names, record dates, data modes, advanced event/log enumeration and controls
- Direct PowerLab USB/hardware SDK and raw ADC/filter provenance
- Native ADICHT/Simple File SDK, additional export readers and separately verified Lightning output route

### Noraxon MR HTTP v1

Independent typed v1 tools/common scalar-vector getters, QPC model revisions and continuity diagnostics implemented;licensed/current source/physical/CORS/throughput acceptance remains

- Physical/licensed MR, current firmware, actual CORS/local-network policy, clock/source-buffer/sustained-throughput acceptance
- Earlier/unversioned and future HTTP versions;additional per-channel controls need native specification
- Complete UDP/landmark/frame/counter format;Acquire SDK/direct USB/radio routes
- Native MR/C3D/CSV imports, offline recovery and dedicated Noraxon LSL metadata/profile acceptance

### Mind Media NeXus / BioTrace+ EDF exports

Shared finite record cursor, typed exact EDF counts/common getters and canonical TAL events implemented;actual BioTrace/current-exporter/live/physical acceptance remains

- Actual BioTrace/current-exporter settings, physical device/models, throughput and raw acquisition provenance acceptance
- Direct live SDK/Bluetooth/USB, loss/counter/clock/control contracts and model-specific metadata
- DataChan.bin complete binary layout/atomicity/version/capture-clock evidence before claiming lossless live streaming
- Native BCD database, ASCII/MATLAB/QEEG variants and vendor-specific processing/log formats

### Thought Technology ProComp / BioGraph

Access audited;no native adapter claim or binary download

- Approved current TTLAPI/type-library/native method or Connection Server protocol contracts
- Authorized matching runtime/platform/model/firmware and raw clock/buffer/status/control semantics
- Verified exporter formats/samples before adding any BioGraph-specific file parser

### Movisens selected BLE attributes

78 layouts, typed native fields/common handles, fixed buffered subscriptions and event-driven bounded queue implemented;security/recording/physical gates remain

- Actual selected model/firmware/radio pairing, phone/native platform, MTU and sustained throughput acceptance
- PAKE/encryption/seal/unseal and authorization implementation;SDK5 requires authorized host plaintext link
- Shared Unisens2.0 reader implemented;real Movisens logged sensor/model/calibration/current-exporter and proprietary-format acceptance remain;not blanket live BLE
- Verified timeZoneId mapping, activated-buffered bitset interpretation, native marker clock and vendor command correlation
- Capture replay/duplicate/clock reset recovery and durable storage policies;no automatic reconnect

### HeartMath sensors / emWave exports

Official access audited;no public SDK/API and no guessed native adapter

- Exact export schemas/current samples and clock/event/raw IBI provenance before implementing a reader
- Authorized platform/application/export and physical acceptance;no direct radio contract verified

### Vernier Go Direct

Ten commands, six numeric layouts, full native metadata and channel-mapped common handles implemented;physical/timing/model/native Node backend acceptance remains

- Actual model/firmware/transport/platform, real USB descriptors, phone/radio pairing and sustained throughput acceptance
- Verified complete start-time/dropped/period contracts, effective sampling intervals and packet/clock continuity
- Incoming integrity/checksum semantics, current firmware metadata/status extensions and native replay ambiguity
- Additional logs, calibration/configuration/recording operations and physical raw acquisition provenance
- Separately selected native Node HID/BLE backends and verified model/channel presets;no implicit download
- Spectrometers, LabQuest and other Vernier protocols remain separate routes

### Unisens2.0 recordings

Ten numeric types, signal-values-events, exact source clocks/calibration/raw data and finite common handles implemented;real exporter/physical/throughput acceptance remains

- Actual Movisens/current exporter/model/firmware recordings and source acquisition/calibration provenance
- Sustained large-dataset/platform and adversarial filesystem race acceptance;no atomic multi-file snapshot guarantee
- Proprietary/custom log decoding, archives/encryption, auxiliary context/schema data and live tailing require separate contracts
- No dataset writing, clock repair/resampling, implicit UTC mapping or guessed earlier writer compatibility

### Mentalab Explore explorepy LSL profile

Checked publisher profile implemented;physical/current publisher/direct hardware acceptance pending

- Physical Explore family, current publisher/firmware/platform and sustained throughput acceptance
- Direct BLE/serial/USB wire, pairing, configuration, impedance, battery, logs, raw ADC/status and publisher launch/stop
- Device capture clock/packet counters/loss reconstruction, automatic UTC mapping, clock correction, resampling or cross-outlet fusion
- Model-specific entitlement/clinical validation;existing BrainFlow4/8 profiles remain a separate route

### mBrainTrain SMARTING public access audit

pending-public-contract

- Authorized current SDK/outlet XML, units/timing/markers and independent source vectors;physical validation

### Tobii Pro Glasses3 direct network API

implemented-source-boundary

- Physical Glasses3, current firmware/network/CORS/TLS/platform and sustained throughput acceptance
- Calibrated units, firmware-frame transforms, capture-time/UTC/drift/loss/synchronization reconstruction
- RTSP/WebRTC video/audio/eye-image media decoding, large streaming downloads and SD-card recording import
- Device-specific control/readback/rollback workflows, screen-based Tobii Pro SDK and consumer Stream Engine routes
- Unsafe integer sensor counters remain visibly rejected;only descriptive metadata has the explicit lossless integer representation

### Xsens MVN network stream

implemented-source-boundary

- Physical suits, current sender/network/firmware versions, licensed live/playback behavior and sustained/mobile/platform acceptance
- Direct XME suit SDK, MTi serial, DOT BLE and TCP framing routes
- Pre-2019 headers, older44-byte tracker records, extended center-of-mass and undocumented scale sentinels
- Complete skeleton/topology, fragment assembly, unit/frame conversion, sample-rate/counter loss or UTC reconstruction
- MVNX/MVNB files, device controls, calibration and additional native logs

### Vicon Tracker OSC

implemented-source-boundary

- Physical Tracker/cameras/device samples, current vendor output/bitness/platform and sustained acquisition acceptance
- Full DataStream SDK, Tracker remote-control API, VRPN, binary UDP Object Stream, file exports and video
- Complete frame assembly, skeleton/anatomical transforms, units/calibration, device sample-rate or UTC/loss reconstruction
- Non-ASCII address extensions and general OSC command dispatch/scheduling/other argument projections

### OptiTrack NatNet4.2

implemented-source-boundary

- Physical cameras/current Motive/profile/firmware/bitness and sustained/platform acceptance
- Other NatNet profiles including4.5, active unicast registration/version/keepalive/commands and discovery
- Large/fragmented packet variants, video, file exports, full native SDK and control APIs
- Automatic models-to-frame binding, anatomical transforms, calibration/unit application, analog alignment/sampling rate and UTC/loss reconstruction

### MbientLab MetaWear / MetaMotion

implemented-source-boundary

- Physical MMS/MMRL/current firmware, radio throughput, mobile permissions/platform acceptance
- Managed logger creation/download/page ACK/signal reconstruction/epoch/NAND durability
- Typed on-board processors, GPIO/features/events/timers/macros and serial passthrough
- Automatic barometer/light acquisition, MMS USB transport and historical sensor variants

### Bertec force plates SDK2.57

implemented-source-boundary

- Physical vendor DLL/USB-driver/plate/firmware acceptance and sustained acquisition/hotplug/platform tests
- Wider native sync/clock/pin/frequency/aggregation/blending/computed-channel setup, calibration writes and vendor file-log tools
- Other SDK versions/architectures/ABIs, independent USB protocol and force-plate vendors/pressure mats

### Phidgets load-cell/analog/motion SDK channels

implemented-source-boundary

- Physical sensor/model/firmware/driver/Network Server/WebUSB/mobile acceptance and sustained-rate tests
- Shared multi-channel USB/network ownership groups, synchronized hardware clocks and model-specific calibration/quality workflows
- Other Phidget classes/actuators and independent native USB/network protocol
- Commercial dynamometer, pressure-mat and instrumented-insole device contracts beyond host transducer assignments

### Moticon OpenGo insole desktop exports

implemented-source-boundary

- Physical/current insole/desktop/firmware/platform acceptance, sustained throughput/loss behavior and installed UDP timestamp-unit verification
- Direct Bluetooth/Endpoint SDK/protobuf/calibration/control access;requires vendor-supplied SDK material
- Native pairing/recording controls and report-specific gait/clinical analysis
- Other vendor instrumented insoles/pressure mats and translated/other text export profiles

### Novel pedar/loadsol recorded sensor exports

implemented-source-boundary

- Physical/current pedar/loadsol/loadapp/Studio export acceptance and a real loadsol recording
- Native Bluetooth/WiFi/USB/vendor SDK, calibration/geometry/control and licensed/client-only material
- Studio/plidar/PDO/SOL/COL binary files, partial/reordered masks, other units and other text formats
- FGT/COP/gait reports, geometry/area integration or clinical interpretation
- Other pressure-mat/insole vendors and live streams

### Sensel Morph independent USB CDC

implemented-source-boundary

- Physical/current device/firmware/USB/platform/driver and sustained-rate acceptance
- Other compression grids/unknown firmware/stale-grid recovery, optional explicit full-sensor interpolation and physical acceleration/pressure calibration
- LED/control/calibration/threshold/firmware writes, async/buffered acquisition, raw Bluetooth/HID
- Optional Node USB serial backend;host must explicitly provide selected compatible transport
- Other pressure-mat vendors and clinical interpretations

### Wellue / Viatom Oxy and OxyII oximetry

pro-recording-names-scope-audit-vendor-in-progress

- Exact encrypted product/firmware acceptance, alternative auth/key/ack policies, additional BLE/USB branch/handshake profiles and actual platform transport negotiation
- Additional ER3/Lepod firmware/INFO/config/compression/listing and native recording/integrity contracts;other PC80 SCP sizes/directories/editions/Huffman/differential/bimodal/multilead and handshake/version/time/ACK/recovery dialects;Other Checkme LE size/counter/auth/encryption/clock-before-INFO/startup/firmware dialects;Checkme Pro unestablished start/stop/query/live identity/checksum/continuity controls and alternate live frames;additional Pro ECG/sleep recording editions and whole-file integrity contracts;other Pro/Plus/Lite list/firmware profiles and additional BP2 file versions/filename encodings/whole-file integrity/timezone/clock contracts, BP2W/LeBP2W/encrypted/control variants;other Monitor frame/identity/checksum/startup/clock/calibration/continuity profiles;additional Pod/WPS branch/parameter/wave/list/firmware profiles;other push/encrypted/USB ECG profiles
- Additional product-specific file transfer dialects outside the explicit Checkme LE counter policies, other filename encodings or padded replies only against exact specifications
- Other HID VID/PID/report/firmware profiles;actual browser/native USB drivers, permissions and sustained throughput/recovery acceptance remain explicit (priority1)
- Physical device, current firmware, actual mobile/Capacitor/native BLE providers and other platform acceptance (priority1)
- Remaining mainstay family audits:BP2W, LP-BP2W, AirBP/remaining home cuffs and fingertip/handheld oximetry;see VIATOM-SUPPORT.md. SDK model labels/aliases are not implemented profile claims.

### mBrainTrain SMARTING numeric/marker LSL and canonical recording subset

Selected direct baseline3/3:numeric/opaque-marker LSL and canonical BDF/XDF access;final model/source/resource audit and native name metadata fix complete. Exact SDK/radio/UDP/status requirements and physical acceptance explicit.

- native-sdk:Authorized exact versioned declarations/runtime and permitted use before optional isolated direct binding.
- radio-frames:Exact selected model/radio frame/control/lifecycle schema and reference vectors.
- udp-ttl-utc:Versioned usable command/payload/timing contracts with fixtures and explicit owned transport setup.
- stored-vendor-status:Exact vendor version/schema/deidentified fixture before interpreting status/loss/clock fields.
- vendor-management:Exact SDK/control schemas and accepted fixtures;no automatic storage formatting or hardware control.
- loss-processing-clock:Preserve original values/times and require explicit source evidence for additional interpretation.
- model-acceptance:Actual chosen model/firmware/runtime/OS/metadata/units/calibration/processing/clock/loss/sustained throughput checks priority1, last.

## Remaining market candidates

These are research/model targets. Existing references below identify only implemented subsets or platform routes, not blanket brand coverage.

### Native health stores and platform bridges

- Samsung Health Data SDK: Approval-required direct-history route; [samsung](../packages/health-codec/integration-catalog.json).
- Samsung Health Sensor SDK: Adapter scaffold;proprietary SDK/device validation required; [samsung](../packages/health-codec/integration-catalog.json).
- Huawei Health Kit: Existing authorized cloud route; [huawei](../packages/health-codec/integration-catalog.json).
- Zepp OS: Watch companion/Google bypass;physical/account acceptance remains; [zepp](../packages/health-codec/integration-catalog.json).

### Consumer watches and bands to test

Unmapped candidates: Xiaomi / Redmi bands and watches; Honor watches and bands; OnePlus watches; OPPO watches; Nothing / CMF watches.

- Apple Watch: HealthKit/store route;watch/source/platform acceptance remains; [apple-health](../packages/health-codec/integration-catalog.json).
- Samsung Galaxy Watch: Existing platform/native bridge subsets;direct SDK approval/model acceptance remains; [samsung, wear-os, health-connect](../packages/health-codec/integration-catalog.json).
- Google Pixel Watch: Platform route;model acceptance remains; [wear-os, health-connect](../packages/health-codec/integration-catalog.json).
- Garmin watches: Existing personal/business-account subsets;business sensor feeds gated; [garmin](../packages/health-codec/integration-catalog.json).
- Fitbit watches and bands: Existing authorized cloud route;device/account acceptance remains; [fitbit, google-health](../packages/health-codec/integration-catalog.json).
- Polar watches: Cloud route and selected direct sensor protocols;not every model; [polar](../packages/health-codec/integration-catalog.json).
- Suunto watches: Cloud route;device/account acceptance remains; [suunto](../packages/health-codec/integration-catalog.json).
- COROS watches: Cloud adapter;approved account/model acceptance remains; [coros](../packages/health-codec/integration-catalog.json).
- Amazfit / Zepp: Watch app/Google bypass route;physical watch/account acceptance remains; [zepp](../packages/health-codec/integration-catalog.json).
- Huawei watches and bands: Health Kit route;account/region/model acceptance remains; [huawei](../packages/health-codec/integration-catalog.json).

### Smart rings to test

Unmapped candidates: Samsung Galaxy Ring; Movano Evie; Amazfit Helio.

- Oura Ring: Cloud route;device/account acceptance remains; [oura](../packages/health-codec/integration-catalog.json).
- Ultrahuman Ring: Cloud route;device/account acceptance remains; [ultrahuman](../packages/health-codec/integration-catalog.json).
- RingConn: Selected publisher-scoped phone-store software workflow implemented;dedicated cloud/BLE/export contracts and physical acceptance remain separate.; [ringconn](../packages/health-codec/integration-catalog.json).
- Circular: Selected publisher-scoped phone-store software workflow implemented;dedicated cloud/BLE/export contracts and physical acceptance remain separate.; [circular](../packages/health-codec/integration-catalog.json).
- Evie: Source/access audit only;cloud/store/export/BLE/clinical SDK contracts remain gated. No supported-device adapter.; [evie](../packages/health-codec/integration-catalog.json).

### Live heart-rate and interval sensors

Unmapped candidates: Garmin HRM family; Wahoo TRACKR / TICKR family; Suunto Smart Heart Rate Belt; COROS Heart Rate Monitor; Scosche Rhythm family; Myzone; COOSPO; Magene.

- Polar H10 / H9: Selected direct BLE protocols;model/firmware acceptance remains; [polar](../packages/health-codec/integration-catalog.json).
- Polar Verity Sense / OH1: Selected direct BLE protocols;model/firmware acceptance remains; [polar](../packages/health-codec/integration-catalog.json).
- Bangle.js / Espruino: Existing device protocols;physical/model acceptance remains; [banglejs, espruino](../packages/health-codec/integration-catalog.json).

### BCI and electrophysiology expansion targets

Unmapped candidates: mBrainTrain SMARTING; IronBCI.

- Neurosity Crown / Notion: SDK/BLE/BrainFlow subsets;physical/account acceptance remains; [neurosity](../packages/health-codec/integration-catalog.json).
- EMOTIV Insight / EPOC / MN8: Cortex route;licensed model/headset acceptance remains; [emotiv](../packages/health-codec/integration-catalog.json).
- BrainBit: Native profile;physical/SDK acceptance remains; [brainbit](../packages/health-codec/integration-catalog.json).
- Callibri EEG / EMG / ECG: Native profile;physical/SDK acceptance remains; [callibri](../packages/health-codec/integration-catalog.json).
- g.tec Unicorn: Native profile;physical/SDK acceptance remains; [unicorn](../packages/health-codec/integration-catalog.json).
- OpenBCI Galea: Native profile;physical/SDK acceptance remains; [galea](../packages/health-codec/integration-catalog.json).
- Mentalab Explore family: Existing BrainFlow4/8 plus checked explorepy ExG/motion/string-marker LSL profile;direct wire, current publisher and physical acceptance remain; [mentalab](../packages/health-codec/integration-catalog.json).
- ANT Neuro eego: EE-series native profiles;exact models remain explicit; [ant-neuro](../packages/health-codec/integration-catalog.json).
- NeuroSky MindWave: Direct protocol/connector subset;vendor/device acceptance remains; [neurosky](../packages/health-codec/integration-catalog.json).
- PiEEG: Existing native route;hardware/driver acceptance remains; [pieeg](../packages/health-codec/integration-catalog.json).
- Brain Products amplifiers: Recorder RDA float32/signed16 subset;direct drivers, native impedance/state, current model/platform and physical acceptance remain; [brainproducts](../packages/health-codec/integration-catalog.json).
- Wearable Sensing DSI: Vendor-linked dsi2lsl profile and existing native inlet;direct SDK/TCP, current publisher/model/physical acceptance remain; [dsi](../packages/health-codec/integration-catalog.json).
- Neuroelectrics Enobio / Starstim: Native EASY/INFO recording import only;live TCP/LSL, other formats and physical/current NIC acceptance remain; [neuroelectrics](../packages/health-codec/integration-catalog.json).
- SAGA / TMSi: Checked Python5.3 LSL publisher and existing native inlet;not direct SDK/status/file or blanket physical/current publisher acceptance; [tmsi](../packages/health-codec/integration-catalog.json).
- BrainAccess HALO / MINI / MIDI / MAXI / EXG8: Documented mobile/Kotlin LSL profile only;direct BLE/SDK and blanket physical/current publisher acceptance remain; [brainaccess](../packages/health-codec/integration-catalog.json).
- IronBCI32: Explicit SDK5.23 profile and actual synthetic playback;physical/direct-wire/calibration/control acceptance remains;BioListener also has actual SDK reverseTCP simulation; [ironbci](../packages/health-codec/integration-catalog.json).
- NeuroPawn Knight / Knight IMU: Explicit SDK5.23 profile and actual synthetic playback;physical/direct-wire/calibration/control acceptance remains;BioListener also has actual SDK reverseTCP simulation; [neuropawn](../packages/health-codec/integration-catalog.json).
- BioListener8: Explicit SDK5.23 profile and actual synthetic playback;physical/direct-wire/calibration/control acceptance remains;BioListener also has actual SDK reverseTCP simulation; [biolistener](../packages/health-codec/integration-catalog.json).

### Biofeedback and research wearables

Unmapped candidates: Thought Technology ProComp / BioGraph; HeartMath sensors.

- EmotiBit: BrainFlow, direct Wi-Fi/control, passive native/OSC and firmware sidecars implemented;physical/custom-firmware and remaining log/durability depth separate; [emotibit](../packages/health-codec/integration-catalog.json).
- BITalino: Direct byte route;physical acceptance remains; [bitalino](../packages/health-codec/integration-catalog.json).
- biosignalsplux: LSL/platform subset;direct TCP/native SDK remain; [plux](../packages/health-codec/integration-catalog.json).
- Shimmer3 / Shimmer3R: Direct/SDK subsets;exact model/firmware acceptance remains; [shimmer](../packages/health-codec/integration-catalog.json).
- Empatica EmbracePlus / EmbraceMini: EmbracePlus exports/study subsets;Mini/model/API access remains; [empatica](../packages/health-codec/integration-catalog.json).
- Delsys Trigno: Existing native route;vendor/software/model acceptance remains; [delsys](../packages/health-codec/integration-catalog.json).
- BIOPAC: Audited2009 NDT XML-RPC plus mixed-rate TCP/UDP and continuous receiver worker;physical/licensed/current publisher and direct hardware/file/discovery routes remain; [biopac](../packages/health-codec/integration-catalog.json).
- ADInstruments PowerLab: LabChart8 existing-document COM read/basic-callback subset;direct hardware, additional native/file/Lightning contracts and licensed/physical acceptance remain; [powerlab](../packages/health-codec/integration-catalog.json).
- Noraxon Ultium: MR HTTP v1 selected scalar/vector channels, QPC/raw model and common worker HTTP;licensed/model/physical and complete UDP/SDK/file/LSL-profile acceptance separate; [noraxon](../packages/health-codec/integration-catalog.json).
- Mind Media NeXus: BioTrace EDF/EDF+ export subset only;standard counts/calibration/TAL events with finite common cursor;actual exporter/live/model/physical acceptance separate; [nexus](../packages/health-codec/integration-catalog.json).
- Movisens: Selected plaintext BLE attributes plus shared Unisens2.0 recording format;security, actual model/radio/current-exporter/calibration and physical acceptance remain separate; [movisens, unisens](../packages/health-codec/integration-catalog.json).
- Vernier Go Direct: Independent source-profile native protocol and Web/Capacitor BLE/WebHID common handles;physical/model/clocks/native Node backend acceptance separate;not spectrometers or LabQuest; [vernier](../packages/health-codec/integration-catalog.json).

### Optical and fNIRS research hardware

Unmapped candidates: OBELAB NIRSIT; Hamamatsu optical systems; Mendi; Additional custom HEG / fNIRS devices.

- Artinis: Documented LSL subset;direct vendor protocols remain; [artinis](../packages/health-codec/integration-catalog.json).
- NIRx: Documented LSL subset;other vendor routes remain; [nirx](../packages/health-codec/integration-catalog.json).

### Eye tracking, cameras and optical motion

Unmapped candidates: Tobii Pro; SR Research EyeLink; Webgazer / browser webcam; MediaPipe camera landmarks; RealSense depth cameras; Orbbec depth cameras.

- Pupil Labs Neon / Core: Separate native protocols implemented;physical/media acceptance remains; [neon, pupil-core](../packages/health-codec/integration-catalog.json).
- Gazepoint: Audited2021 TCP/biometrics/control protocol;physical Control/firmware acceptance remains; [gazepoint](../packages/health-codec/integration-catalog.json).
- Tobii Pro Glasses3 wearable network API: Checked direct2.2.4 g3api data/control signatures and common sensor handles;physical/current firmware/media/recordings acceptance remain. Screen-based Tobii Pro and consumer Stream Engine are separate unimplemented routes.; [tobii-glasses3](../packages/health-codec/integration-catalog.json).

### Home health measurements

Unmapped candidates: Beurer connected devices; Qardio devices; RENPHO scales; Eufy smart scales; InBody analyzers.

- Withings scales / BP / thermometers: Cloud subsets;model/raw/platform acceptance remains; [withings](../packages/health-codec/integration-catalog.json).
- Nonin pulse oximeters: OEM III RevJ formats1/2/7 only;other models remain; [nonin](../packages/health-codec/integration-catalog.json).
- Movesense sensors: GSPv1 subset;broader native logs/firmware acceptance remains; [movesense](../packages/health-codec/integration-catalog.json).
- Omron BP monitors: Implemented US Partner API BP/activity/weight only;registered account required, direct SDK and regional routes remain; [omron](../packages/health-codec/integration-catalog.json).
- Wellue / Viatom / Checkme / O2Ring: Selected Oxy/ER/PC80/Checkme/BP2 baseline plus BP2W native/stored;remaining relevant human cuff/oximeter/model groups in progress, not blanket vendor coverage; [viatom](../packages/health-codec/integration-catalog.json).
- A&D Medical BP / scales: Selected UA-651BLE/UA-656BLE/UC-352BLE/UT-201BLE-A SIG measurement profiles only;proprietary/other model routes and physical acceptance remain; [and-medical](../packages/health-codec/integration-catalog.json).
- iHealth BP / scales / oximeters: Global user cloud routes plus selected current native SDK BP3L/BP5S/HS2/PO3;single-manager workflow limits, other models/direct GATT and physical/platform acceptance remain; [ihealth](../packages/health-codec/integration-catalog.json).
- Masimo devices: Selected Radical-7 service ASCII1 only;existing authorized HealthKit history recipe. MightySat direct BLE/CSV schema and SafetyNet/Root partner contracts remain unresolved or gated.; [masimo](../packages/health-codec/integration-catalog.json).
- AliveCor Kardia: Access audit only;no proprietary acquisition implemented; [alivecor](../packages/health-codec/integration-catalog.json).

### Glucose and metabolic data

Unmapped candidates: Abbott FreeStyle Libre; Medtronic CGM / CareLink; Ascensia / Senseonics Eversense; Accu-Chek meters; OneTouch meters; Contour meters.


### Sleep, respiration and recovery equipment

Unmapped candidates: Eight Sleep; Sleep Number; O2Ring / overnight oximetry; Spire / respiratory wearables; Sleep trackers exporting to HealthKit / Health Connect.

- Withings Sleep: Cloud route;model/account acceptance remains; [withings](../packages/health-codec/integration-catalog.json).
- ResMed AirSense / AirCurve: Selected file baseline6/6 audited, including SAD/SA2, TCV, expanded exact signals, gzip/integrity/opaque sidecars and session evidence;undocumented vendor/recovery and physical contracts remain explicit.; [resmed](../packages/health-codec/integration-catalog.json).
- Philips DreamStation: Selected plaintext PRS1 V2/V3 envelope/integrity/native-common profiles implemented;not yet physiological body/model/DS2/session acceptance.; [philips-pap](../packages/health-codec/integration-catalog.json).

### Fitness machines and sports sensors

Unmapped candidates: Concept2 RowErg / SkiErg / BikeErg PM5; Wahoo KICKR; Garmin Tacx; Elite trainers; Saris trainers; Zwift hardware; Stages equipment; Technogym; Life Fitness; Matrix Fitness; Peloton; NordicTrack / iFIT; Bluetooth FTMS treadmills / bikes / rowers; Cycling power meters; Cycling speed / cadence sensors; Running footpods / Stryd; CORE body temperature; Moxy muscle oxygen.


### Motion, rehabilitation and biomechanics

- Shimmer IMUs: Selected native/SDK models only; [shimmer](../packages/health-codec/integration-catalog.json).
- Noraxon IMUs: MR HTTP v1 selected scalar/vector channels, QPC/raw model and common worker HTTP;licensed/model/physical and complete UDP/SDK/file/LSL-profile acceptance separate; [noraxon](../packages/health-codec/integration-catalog.json).
- Xsens / Movella: Modern MVN MXTP12-layout network profile and selected UDP/common pose/motion/metadata/events. Direct XME/MTi/DOT, TCP, other layouts/files and physical/current source acceptance remain separate.; [xsens](../packages/health-codec/integration-catalog.json).
- Vicon: Tracker4.3 six-family OSC native pose/markers/centroids/device data and selected UDP/common handles. Full DataStream SDK, Tracker controls, VRPN, binary UDP/files and physical/current source acceptance remain separate.; [vicon](../packages/health-codec/integration-catalog.json).
- OptiTrack: Explicit4.2 packet profile, eight frame/seven model types and passive UDP/IPv4 multicast/common handles. Other profiles/active unicast/SDK/video/files and physical/current sender acceptance remain separate.; [optitrack](../packages/health-codec/integration-catalog.json).
- MbientLab MetaMotion: Selected BMI160/BMI270/BMM150 and four fusion plans, temperature/battery/switch, packet/log decoding, BLE/Capacitor and explicit native host link. Physical/managed logging/resources/USB and other historical variants remain.; [metawear](../packages/health-codec/integration-catalog.json).
- Force plates / pressure mats: Bertec SDK2.57 exact frame/metadata/clock subset and optional isolated ctypes/basic stream/common force/torque. Vendor DLL/driver/plate acceptance, wider controls, other force-plate manufacturers and all pressure mats remain separate.; [bertec](../packages/health-codec/integration-catalog.json).
- Load cells / smart dynamometers: Phidget SDK bridge/analog inputs with explicit calibration and raw native values;also selected motion/temperature/pressure classes. Physical/model/platform/shared groups and commercial dynamometers remain separate.; [phidgets](../packages/health-codec/integration-catalog.json).
- Instrumented insoles: Moticon desktop text/passive UDP and Novel full99+99 pedar ASC/declared loadsoliOS ASCII. Native clocks/raw retained;physical/current format/native SDK and other insole brands remain separate.; [moticon, novel](../packages/health-codec/integration-catalog.json).
- Tactile force surfaces: Independent Morph USB CDC/native source force/label grid and contacts, raw acceleration. Physical/current/platform/other controls remain;this is force in SDK grams, not a calibrated pressure mat or all commercial pressure devices.; [sensel](../packages/health-codec/integration-catalog.json).

### Environmental context

Unmapped candidates: Qingping sensors; Govee sensors; Sensirion sensors; Home Assistant / ESPHome devices.

- BME280 / BME680 boards: BME280 subset only;BME680 remains; [bme280](../packages/health-codec/integration-catalog.json).
- Aranet CO2 sensors: Selected public Home BLE review3/3 complete, overall partial/gated:five current/passive layouts, v2, bounded Aranet4/2 v1 and reviewed readbacks. Exact firmware/physical/wider-v1 and independent cloud/base/export routes remain.; [aranet](../packages/health-codec/integration-catalog.json).
- Airthings: Selected review3/3 complete:Wave/Atom, Consumer/Business REST and current Publisher/webhooks. Overall partial/gated for explicit source-contract gaps;physical/live acceptance last.; [airthings](../packages/health-codec/integration-catalog.json).

### Custom hardware and transport families

Unmapped candidates: ESP32; Nordic nRF52 / nRF53; Arduino; Raspberry Pi / Pico; Adafruit sensor boards; SparkFun sensor boards; Generic IMUs; Custom serial / BLE sensor firmware.

- ADS129x / ADS131M0x frontends: Selected raw conversion formats;hardware/other chips remain; [ads1299, ads131m08](../packages/health-codec/integration-catalog.json).

### Nutrition, symptom and wellness accounts

Unmapped candidates: FatSecret; NutraCheck; Lose It!; Lifesum; MacroFactor.

- Cronometer: File exports;partner cloud API remains gated; [cronometer](../packages/health-codec/integration-catalog.json).

### Installed-base / earlier support

Unmapped candidates: Zephyr BioHarness / HxM; Earlier Google Fit integrations; Existing proprietary EEG headsets no longer sold.

- Empatica E4: Archive ingestion;live/retired software route not claimed; [empatica](../packages/health-codec/integration-catalog.json).

## Extended cloud/API candidates

- **watches-and-rings:** Xiaomi / Mi Fitness / Zepp Life; Honor Health; OnePlus / OHealth; RingConn; Circular; Movano Evie. Audit each official cloud/partner API and native health-store/export fallback. A device brand is not automatically a cloud endpoint; exact models, regions, metrics and data provenance must be confirmed.
  - COROS: existing subset in coros;see its catalog route/guide for account-history and access limits.
  - Huawei Health Kit: existing subset in huawei;see its catalog route/guide for account-history and access limits.
  - Amazfit / Zepp / Helio: existing subset in zepp;see its catalog route/guide for account-history and access limits.
  - Ultrahuman: existing subset in ultrahuman;see its catalog route/guide for account-history and access limits.
- **training-and-routes:** Komoot; Zwift; Peloton; TrainerRoad; ROUVY; Stryd; Runalyze; HRV4Training. Public, partner and private app endpoints must be distinguished. First consider authorized FIT/TCX/GPX exports or already-connected source accounts to avoid duplicate workouts.
- **nutrition:** FatSecret Platform; Lose It!; Lifesum; MacroFactor; NutraCheck; YAZIO; MyNetDiary. Food databases, user diary APIs and platform nutrition exports are separate capabilities. Verify read permissions rather than treating a food-database key as access to a person's log.
- **glucose-and-diabetes:** Medtronic CareLink; Senseonics / Ascensia Eversense; Glooko; Roche Accu-Chek; OneTouch Reveal; Contour Diabetes. Official partner access, approved data exports and user-authorized platform routes require individual review. Region, availability delays and participant consent apply; ingestion only, no therapy controls.
- **sleep-and-respiration:** Sleep Number; ResMed myAir / AirView; Philips DreamMapper / DreamStation; Sleep Cycle; Sleep as Android; Somnofy. Consumer sleep summaries and clinical PAP telemetry are different access routes. Do not infer a public cloud API from an app or a device's Wi-Fi connection.
- **research-and-biosignals:** Muse partner/cloud records. Evaluate documented account-history/research export separately from local SDK streaming and BrainFlow/LSL. Licensing, lifecycle and cloud raw-data availability remain unverified.
  - Empatica E4 / EmbracePlus: existing subset in empatica;see its catalog route/guide for account-history and access limits.
  - Neurosity: existing subset in neurosity;see its catalog route/guide for account-history and access limits.
  - EMOTIV cloud session data: existing subset in emotiv;see its catalog route/guide for account-history and access limits.
- **connected-vitals:** OMRON connect; Aktiia / Hilo; Biobeat; Qardio. Start with official partner APIs or permitted health-store exports. Standard BLE ingestion, where present, is independent from cloud access.

## Approval-gated mainstays

- Garmin Business sensor feeds
- Cronometer cloud
- Abbott / FreeStyle Libre direct cloud
- Eight Sleep direct cloud

## Optional aggregators

Terra; Spike; ROOK; Junction / Vital; Validic; Human API / comparable contracted aggregators. Each requires its own access/terms audit.

## Acceptance work

- Physical hardware and model/firmware-specific Bluetooth/serial compatibility
- Apple Xcode/native device validation
- Samsung direct SDK agreement/compatible physical device
- Live provider accounts/entitlements and real Google Drive writes
- Non-Windows native ABI/platform validation and sustained throughput
