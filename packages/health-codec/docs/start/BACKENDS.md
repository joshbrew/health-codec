# Install only what you need

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Start with Core](#start-with-core)
- [Add a host only if you need one](#add-a-host-only-if-you-need-one)
- [Discover requirements without starting anything](#discover-requirements-without-starting-anything)
- [Installation by device](#installation-by-device)
- [HTTP first; sockets explicitly enabled](#http-first-sockets-explicitly-enabled)
- [Download size versus execution](#download-size-versus-execution)
- [Repeating the checks](#repeating-the-checks)

</details>
<!-- end guide navigation -->

[Find your driver](../../src/integrations/README.md) first. Its **What to install** section gives you the exact command for your device. A backend is extra software that connects your app to a device, file or service.

## Start with Core

Use [Node.js](https://nodejs.org/en/download) 22.18 or newer. [Build the local archives](QUICKSTART.md#build-the-local-packages) if needed. Copy `release/` into your app. Run the command from your app folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

That is enough for the [offline quick start](QUICKSTART.md), browser Bluetooth and serial, and many file formats. Import a specific driver to keep unrelated drivers out of your running app.

## Add a host only if you need one

For a device using a native library on a computer, install both packages in the Node app that will open the device.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

| I need… | Next step |
| --- | --- |
| An HTTP server | [Run the demo](../api/SERVER.md#run-the-included-demo). HTTP needs no socket package. |
| WebSocket | Install [`ws@8.22.0`](https://github.com/websockets/ws) in the host app. |
| BrainFlow or LSL | Install [`koffi@3.3.3`](https://koffi.dev/) and supply the [native library path](../api/BRIDGES.md). |
| A phone or watch | Check the [mobile packages](#phones-and-watches) and the driver’s permission steps. |

[Capacitor installation](https://capacitorjs.com/docs/getting-started) · [Capacitor Bluetooth plugin](https://github.com/capacitor-community/bluetooth-le) · [Zepp OS tools](https://docs.zepp.com/)

Optional software is never downloaded when you import a driver. These archives are local builds. You do not need to install the whole repository in your app.

[Check installed packages](#discover-requirements-without-starting-anything) · [Package size](#download-size-versus-execution) · [Full installation table](#installation-by-device)

## Discover requirements without starting anything

```js
import {
  nodeBackendRequirements,
  nodeBackendStatus,
} from 'health-codec-node/backends';

const status = nodeBackendStatus('native-ffi');
if (!status.installed) console.info(status.requirement.install);
```

Choose `websocket`, `native-ffi`, `pupil-zmq`, `snirf-hdf5` or `ros2`. The check looks for the package without loading it or connecting to hardware. It cannot tell you whether an SDK or the hardware will work.

A missing package produces `BACKEND_MISSING`. A package that fails to load produces `BACKEND_LOAD_FAILED`. The isolated HaptX host reports `backend-missing`.

## Installation by device

### Core and server options

| Package / selected route | Additional installation only when selected | Load boundary |
| --- | --- | --- |
| `health-codec` | None at runtime | Independent ESM subpaths; workers start explicitly |
| `health-codec-node` HTTP server, TCP/UDP adapters, HL7 TCP/verified TLS | Core `health-codec` only | No WebSocket, FFI, HDF5 or ZeroMQ import; HL7 selects built-in net/TLS on connection |
| Node socket server/gateway, Cortex secure socket, Neon status socket | `npm install ws@8.22.0` | Explicit socket startup/open |
| Node BrainFlow or LSL acquisition | `npm install koffi@3.3.3`; separately supply the selected official native SDK | Selected native driver loads FFI in its owned child process |
| Node Pupil Core | `npm install zeromq@6.8.0` | Opening its transport; injected transports can bypass this peer |
| Node SNIRF files | `npm install h5wasm@0.10.3` | Opening a file in its HDF5 worker |

### Phones and watches

| Package / selected route | Additional installation only when selected | Load boundary |
| --- | --- | --- |
| `health-codec/local/oppo` observed OHealth/HeyTap history | Core only; host supplies chosen canonical Health Connect/HealthKit bridge | Explicit native setup and optional prompt; no cloud, Wear, radio, Capacitor runtime or other device profile forced |
| `health-codec/local/oneplus` observed OHealth history | Core only; host supplies its chosen canonical native bridge | Explicit native setup/optional permission, then scoped reads; no cloud, radio, Wear/Capacitor runtime or other profile forced |
| `health-codec/cloud/honor/account` account/polling | Core only; host supplies its selected encrypted store and authorization/rate policy | Explicit existing-engine login/schedule/start; no Node store, HTTP gateway, native SDK or other device forced |
| `health-codec/cloud/honor` signed reads | Core only; privileged host supplies approved account context and bounded transport | Explicit read only; lazy WebCrypto key, host-only app secret, no login/poller/native SDK/backend/other device forced |
| `health-codec/local/xiaomi/heart-rate` selected broadcast | None for browser/injected transport; mobile supplies its chosen existing Bluetooth facade | Explicit model/setting guidance and standard HRS connection; no phone-history, cloud, Wear or Capacitor runtime forced |
| `health-codec/local/wear/device` common handle | Host supplies the existing Wear client; native acquisition only through explicitly installed `health-codec-wear` companion | Isolated entry reuses the same common pull coordinator; no aggregate device profile or native SDK import |
| `health-codec/local/xiaomi` observed phone-store profile | Core:none; host supplies its selected existing HealthKit/Health Connect bridge | Inert import/registration; explicit native setup and optional permissions, then bounded reads. No vendor cloud, radio, Capacitor/native SDK or other profile is forced |
| `health-codec-zepp` data, queues, Drive REST archive and local receiver | None at runtime | Independent modules; host/server imports are inert |
| `health-codec-zepp/device` common watch/archive getters | Explicit `health-codec` optional peer | Only common coordinator and canonical data validator; no server, Google SDK, watch runtime or other profile. Data/Drive entries install without core |
| Zepp Google OAuth host | `npm install google-auth-library@11.3.1` | First login/refresh requiring the official OAuth client; injected clients remain supported |
| Zepp watch app development | Explicit development install of its pinned Zeus, device types and ZML | Watch build tooling; excluded from consumer runtime dependencies |
| `health-codec-native`, `health-codec-capacitor-ble`, `health-codec-wear` | Install only the chosen sibling package and its declared Capacitor/platform peers | Explicit native app build and platform configuration |

### Sensors and research hardware

| Package / selected route | Additional installation only when selected | Load boundary |
| --- | --- | --- |
| Passive HaptX research ROS2 | Explicit `npm install rclnodejs@2.2.0`, sourced ROS2 and generated pinned `haptx_interfaces` in the host | `health-codec-node/haptx` starts a dedicated native process only at open/explicit inspection; no ROS/driver/SDK download and no browser dependency |
| Airthings current Publisher/webhooks | Core only; explicitly injected MQTT.js-compatible connected client or bounded HTTPS webhook handler | No MQTT package/broker/server/REST/radio backend forced; host owns TLS/ACL/client shutdown, canonical callback/coordinator owns selected flow |
| Airthings Consumer/Business cloud | Core only; host-bounded HTTPS or existing cloud engine | Separate REST entries; Node encrypted store/server and future MQTT host remain explicitly selected, no BLE/Atom/backend forced |
| `health-codec/local/airthings` and optional `/atom` | Core only; browser radio or explicitly injected host/Capacitor adapter | Selected Wave current/opt-in diagnostics or separate Atom latest/connectivity; demand-only, no Python/cloud/plugin or other protocol forced |
| `health-codec/local/aranet` Home current/v1/v2/passive/readback | Core only; browser radio or explicitly selected injected host/Capacitor adapter | No implicit read/write/notification/polling; no Python, cloud, other profile or native backend forced |
| `health-codec/local/mentalab` / `health-codec-node/mentalab` | Core/gateway:none; native:existing optional Koffi 3.3.3 and explicit host liblsl; publisher installed separately | Inert registration; existing isolated inlet on setup. No Python/vendor SDK/backend downloads or publisher launch; no new server/wire |
| `health-codec/local/powerlab` / `health-codec-node/powerlab` | Core: none; native: existing Windows Python 3.10–3.15, pywin32==312 and licensed/running LabChart 8 | Inert imports; explicit owned STA helper on setup, canonical existing wire. No vendor SDK, Python, pywin32, driver or application install/download; no app launch/control calls |
| `health-codec/local/biopac` / `health-codec-node/biopac` | None; licensed configured AcqKnowledge stays external | Inert core codecs/client; explicit built-in receiver worker for reverse TCP/per-channel/UDP, bounded queue/owned transfers. No vendor SDK, driver, FFI or backend download |
| `health-codec/local/brainaccess` / `health-codec-node/brainaccess` | None for core/gateway profile; native inlet:host liblsl and optional Koffi | Existing isolated inlet on setup only; no BrainAccess SDK, Android, BLE, driver or publisher download/start. Shared XML/ownership/batch tools serve DSI/TMSi too |
| `health-codec/local/tmsi` / `health-codec-node/tmsi` | None for core/gateway profile; native inlet:host liblsl and optional Koffi | Existing isolated inlet only on setup; no Python, TMSi SDK, publisher or driver install/download. Shared profile ownership/batch checks also serve DSI |
| `health-codec/local/neuroelectrics` | None | Native EASY/INFO recording reader in browser/Node/existing worker; host supplies fresh bytes or stream. No NIC SDK, LSL, TCP or backend download |
| `health-codec/local/dsi` / `health-codec-node/dsi` | None for core/HTTP profile; native inlet only:host-installed liblsl and optional Koffi | Source acquisition app stays separate; exact UID/XML and owned batches; no direct DSI SDK/TCP runtime or publisher download |
| `health-codec/local/brainproducts` RDA float32/signed 16 | None for codec; existing licensed/configured Recorder is the external data source | Browser-compatible decoder/common handles; explicit Node built-in TCP source in existing worker/HTTP host. No BrainFlow, LSL, amplifier SDK or vendor binary download |
| `health-codec/local/nonin` OEM III Rev J UART | None at runtime | Pure typed decoder/common handles; host-selected Web Serial or owned native bytes. Existing optional Node TCP/HTTP worker uses only built-ins; no serial/vendor SDK download |
| `health-codec-node/plux` live/stored SDK and explicit controls | Explicit existing Python>=3.10 and ABI/platform-matched PLUX Python extension/companion libraries | Inert import; owned isolated process on connect, one SDK thread, bounded live ring/replay credit and canonical wire; no vendor/Python download or mandatory npm backend |
| `health-codec-node/emotibit` direct Wi-Fi/passive native or OSC UDP | Core `health-codec` only | Built-in UDP/reverse TCP only on explicit open/start; independent native/OSC codec and firmware sidecars, common worker/HTTP, no vendor SDK or implicit backend |
| `health-codec/local/neon` WebSocket data source | Native browser/Node 22 WebSocket, or explicit compatible host socket factory | Lazy selected source start; no ws peer, SDK, token fallback or implicit reconnect |

### Files, clinical systems and imaging

| Package / selected route | Additional installation only when selected | Load boundary |
| --- | --- | --- |
| `health-codec/files/tcx` native reader/common finite replay | None at runtime | Existing canonical XML/TCX parser, explicit caller input, no DOM/XSD/worker/native backend import. The existing recording worker is a separately selected route |
| `health-codec/clinical/astm` and `/atellica` | None at runtime | Independent typed browser codecs, owned byte source and explicit passive/ACK-policy modes; optional Node TCP/HTTP worker uses built-ins only |
| `health-codec/files/bids` metadata/provenance | None at runtime | Explicit caller-owned inventory; no image decoder, filesystem walker or external-link retrieval; host may run it in its existing worker |
| `health-codec-node/wfdb` waveform files/annotations | Core `health-codec`; FLAC only:host-installed Python/SoundFile/NumPy/libsndfile | Node file worker; opt-in persistent FLAC process, binary ranges, 16-handle LRUs and owned cleanup; no implicit runtime download |
| `health-codec-node/arrus` RF/IQ receive bridge | Core `health-codec` only for JS receive | Python/NumPy already supplied by the host only when explicitly importing the sender; no ARRUS/GPU/SDK install or scanner commands |
| `health-codec-node/ihe-pcd` PCD/WCM device feeds | Core `health-codec` only | Existing demand-driven MLLP/net/verified TLS; no SDK or optional runtime package; core report codec is browser-compatible |
| `health-codec-node/sdc` read-only SDC | Explicit existing Python>=3.10,<3.15 + sdc11073==3.0.0 and its Python dependencies; upstream excludes clinical use | Owned isolated process on connect only; no discovery/download/mandatory npm peer; typed browser codec is separate |
| `health-codec-node/openice` read-only DDS | Explicit existing Python>=3.11 + RTI Connector1.2.4 (deprecated upstream compatibility backend; RTI licensing/platform conditions apply) | Isolated hidden process only on connect; no RTI/Python binaries, FFI npm peer or automatic installation |
| `health-codec-node/openigtlink` imaging stream | Core `health-codec` only | Existing owned TCP port loads on connection; no PLUS, Slicer, Python, viewer or reconstruction backend |
| `health-codec-node/nifti` native file/range reader | Core `health-codec` only | Owned worker on open; built-in zlib only for explicitly selected gzip; no imaging/reconstruction SDK |
| `health-codec-node/ismrmrd` binary file/TCP workers | Core `health-codec` only | Owned worker on explicit open; file/TCP built-ins selected inside it; no HDF5, Python or reconstruction SDK |
| `health-codec-node/mrd` newer Yardl binary/NDJSON | Core `health-codec` only | Owned file/TCP worker on explicit open; no Python, YAML, HDF5 or reconstruction runtime; native Map/bigint/typed samples also compose with the generic server |
| `health-codec-node/ismrmrd/hdf5` containers | Explicit existing Python>=3.11 + `h5py==3.15.1` (NumPy/HDF5 supplied by that installation) | Owned isolated process on open; native VLEN allocation callbacks; not the h5wasm SNIRF backend; no interpreter/package/plugin auto-install |

## HTTP first; sockets explicitly enabled

```js
import { startHealthDemoWorker } from 'health-codec-node/server';

const host = await startHealthDemoWorker({
  moduleUrl: new URL('./devices.mjs', import.meta.url),
  deviceIds: ['your-device'],
  ownerId: authorizedOwner,
}); // HTTP only; no ws or native SDK needed merely to serve a registry.
```

After explicitly installing `ws`, add `sockets: true` to enable the demo's WebSocket endpoint. `attachHealthSockets()` and the binary native gateway are themselves explicit socket choices and require that peer.

HTTP can still read and stream through consumer-controlled requests without a persistent socket. See [server workflows](../api/SERVER.md).

## Download size versus execution

The core tarball currently contains the small JavaScript adapters together with their types, guides and examples (including the compiled GPU chart example). An npm install downloads that complete archive; separate exports do not make individual files download on demand.

Backend runtimes, vendor SDK binaries, device build caches and private configuration are excluded. Browser imports load their selected module graph; bundler behavior depends on the application's configuration. Loading a BrainFlow host does not import the LSL driver, or vice versa.

BrainFlow and LSL intentionally share the separately installed FFI runtime.

## Repeating the checks

<details>
<summary>Package and worker tests for maintainers</summary>

From the workspace:

```sh
npm --prefix packages/health-codec-node run test:boundaries
npm --prefix packages/health-codec-node run test:package-boundaries
```

The package check packs and installs core, Node and Zepp offline in a fresh temporary consumer. It starts with an empty npm cache and disables install scripts, optional dependencies and global Node module search.

A test-only resolution hook excludes ancestor packages from the consumer and its workers and child processes. The check imports the public entries, exercises local HTTP acquisition with synthetic data, and verifies the missing socket, FFI and OAuth dependency paths.

It prints the JSON report and cleans up its staging directory.

To refresh the [workspace report](../../evidence/reports/package-boundary-evidence.json), run `npm --prefix packages/health-codec-node run test:package-boundaries -- ../health-codec/package-boundary-evidence.json` from the workspace root.

Coverage entries link to this shared verification, while their original counts and route-specific observations describe their own runs.

The report records one export fingerprint per installed package. The offline suite compares those fingerprints with the workspace manifests, so a renamed subpath, changed target, or changed condition order requires refreshing the report.

Formatting and the order of distinct subpaths do not affect the fingerprints.

The archive check also verifies every declared JavaScript and TypeScript target in the packed file list and in the temporary installation. That includes worker files, which are counted separately from the entries imported by the Node smoke test.

The check compiles a strict TypeScript consumer that imports all public declarations in both `NodeNext` and `Bundler` mode. It checks the declarations themselves and confirms the compiler loaded them from the installed packages.

The compiler comes from the core package's development dependencies, or an explicit `HEALTH_CODEC_TYPESCRIPT_PATH`. It stays outside the temporary consumer.

The installed browser clients run their default worker URLs in Node worker threads using a browser messaging adapter. The check exercises signal buffer transfer, both nutrition CSV readers, MediaPipe inference, and serial acquisition with split frames, filtering and worker shutdown.

MediaPipe and serial use synthetic inputs.

To check the signal, nutrition CSV and MediaPipe workers in a browser, build core and set `HEALTH_CODEC_PLAYWRIGHT_PATH` to the entry point of an existing Playwright or playwright-core installation. The check runs headless Edge by default.

Set `HEALTH_CODEC_BROWSER_CHANNEL` to select another installed Chromium channel.

```sh
npm --prefix packages/health-codec run build
node packages/health-codec-node/scripts/check-browser-worker-package.mjs
```

This optional check serves a freshly installed core tarball over loopback. It resolves all four public clients through the installed manifest and verifies the default module workers start and close, signal and frame buffers transfer, and both CSV readers emit one record per batch.

MediaPipe uses a synthetic runtime. See [MediaPipe](../motion/MEDIAPIPE.md) for the separate SDK and model check.

Backend-specific development tests require explicit fixture installs. In the Node add-on, install only the tested routes, or install `ws@8.22.0 koffi@3.3.3 zeromq@6.8.0 h5wasm@0.10.3` for its socket/ZMQ/HDF5 tests.

Actual native tests additionally need official liblsl / BoardController libraries; the existing BrainFlow fixture fallback requires explicitly installing `brainflow@5.19.0` in that development package. The runtime does not use that wrapper.

Plain `npm install` no longer fetches these test backends. Missing SDKs/skipped tests never establish native validation.

Noraxon MR HTTP v1 uses the core dependency-free fetch adapter and existing acquisition/server worker. No Noraxon/Python/LSL/Unity backend is installed or imported. The optional vendor MR-to-LSL route requires separately selected host LSL tooling; see [NORAXON.md](../motion/NORAXON.md).

</details>

<details>
<summary>Installation notes for individual drivers</summary>

[NeXus EDF exports](../biofeedback/NEXUS.md) uses the shared core EDF decoder. Optional `health-codec-node/nexus` uses built-in read-only filesystem ranges and the existing acquisition/server worker. No vendor SDK, Python, Bluetooth backend or automatic download.

ProComp is a specification/runtime access gate, not an implicitly downloaded backend.

[Movisens](../biofeedback/MOVISENS.md) adds no backend dependency. Direct structural Web/Capacitor GATT is restricted to the explicit unprotected documentation profile; SDK5 requires an authorized host to provide an authenticated/decrypted link.

Existing worker/HTTP registration accepts that host module only on explicit setup; no SDK, PAKE runtime or automatic download is included.

[Vernier Go Direct](../sensors/VERNIER.md) has dependency-free protocol/BLE/WebHID paths. USB uses the shared HID port with explicit report IDs; optional host links open only during setup. Existing acquisition/server workers provide HTTP hosting.

No Vernier SDK, Python runtime, HID binding, Bluetooth native backend or automatic download is added.

[Unisens](../files/UNISENS.md) uses dependency-free range/XML/CSV readers. Optional `health-codec-node/unisens` uses only built-in read-only filesystem handles and the existing acquisition/server worker.

No Java, Python, archive, SDK or database backend is downloaded; custom formats/context schemas are not automatically fetched.

[IronBCI32, NeuroPawn Knight/IMU](../eeg/SERIAL-EEG-PROFILES.md) and [BioListener8](../biofeedback/BIOLISTENER.md) reuse `health-codec-node/profiles` and its optional Koffi/explicit BoardController only. No serial, network or vendor backend package is added.

BioListener native setup explicitly opens a reverse TCP listener and resets/starts its connected source; imports remain inert.

[Tobii Pro Glasses 3](../motion/TOBII-GLASSES3.md) uses standard WebSocket/fetch in browser workers or Node 22; no vendor SDK, Python, FFI or third-party socket client. Existing optional server workers can host the same core factory.

Its development-only simulator uses a host socket server tool, which is absent from runtime packages.

[Xsens MVN](../motion/XSENS.md) uses an independent browser-safe codec and optional Node built-in UDP. No vendor SDK, ROS or transport backend is installed. The existing server/acquisition worker owns threading; direct suit/MTi/DOT access remains separate.

[Vicon Tracker OSC](../motion/VICON.md) uses a shared browser-safe OSC codec and optional built-in Node UDP; no SDK/backend. Reuse existing acquisition-worker/server handles. Physical/full DataStream/control/other formats remain separate.

[OptiTrack NatNet4.2](../motion/OPTITRACK.md) uses an independent browser-safe packet codec and built-in selected Node UDP/explicit IPv4 multicast. No SDK/backend or automatic negotiation.

Existing workers/server provide authorized access; other versions/active sessions and physical acceptance remain separate.

[MetaWear / MetaMotion](../sensors/METAWEAR.md) is a dependency-free direct Web Bluetooth/Capacitor byte protocol. Node radio support is explicitly host-provided; pure decoder/session workers and the existing server add no vendor SDK/backend.

[Bertec force plates](../motion/BERTEC.md) keeps the pure codec in core and loads explicit Python 3/Windows-x64 SDK2.57 only in a killable optional host. Shared canonical wire/native cleanup; no Python, vendor DLL or USB driver downloaded or bundled.

[Phidgets](../sensors/PHIDGETS.md) uses a lazy host SDK loader. Network-only `phidget22-net@3.26.1` avoids the full Node SDK's eager usb import; USB uses the explicit full SDK/host permissions. Core imports no SDK, USB module or driver and downloads nothing.

[Moticon OpenGo](../motion/MOTICON.md) recorded-file/host-feed codecs have no backend. Optional `health-codec-node/moticon` uses built-in passive UDP only. Direct BLE/Endpoint SDK schemas/calibration/control remain vendor-gated and are not downloaded or bundled.

[Novel recorded exports](../motion/NOVEL.md) use only core UTF8/range parsing and the shared Moticon/Novel bounded reader. No vendor, R, Python or native backend is required. Current radio/SDK/client-only specifications remain separate approval-dependent work.

[Sensel Morph](../motion/SENSEL.md) uses independent JS USB CDC framing/force-label decoding and an explicitly granted Web Serial or host-supplied SerialBytePort. No vendor/decompression SDK, Python/native binary or Node USB serial package is installed. Node USB transport remains host-provided.

[Wellue / Viatom](../home-health/viatom/VIATOM.md) includes original [O2Ring-S HID](../home-health/viatom/VIATOM-HID.md) report coding over the shared native port. Browser granted HID or explicit host wrapper only; no node-hid/libusb/driver/SDK download.

Passive reads wait for native events while open/write/trace deadlines and bounded queues remain active.

[Viatom key-reply sessions](../home-health/viatom/VIATOM-CIPHER.md) inject a cipher into the existing BLE/HID pipeline. Core stays crypto-free; optional `health-codec-node/viatom` lazily uses Node builtin AES128ECB/PKCS7, with no package or download. Browser providers remain explicit.

[Viatom ER1/ER2 ECG](../home-health/viatom/ecg/VIATOM-ECG.md) reuses the canonical A5/CRC/GATT/pull/RPC pipeline with no native ECG/clinical SDK or new backend. The host supplies any native radio provider; opaque ECG files are not decoded speculatively.

[Modern Viatom monitor codecs](../home-health/viatom/monitors/VIATOM-MONITOR-CODECS.md) add original bounded JS delta decoding and exact ER3/Lepod payloads. A public SDK was inspected only in an excluded development audit; no SDK/runtime dependency, installed backend or binary is bundled.

[Direct monitor sessions](../home-health/viatom/monitors/VIATOM-MONITOR.md) now reuse the existing canonical ECG transport/lifecycle without a new backend.

[ER1/ER2 native recording decoding](../home-health/viatom/ecg/VIATOM-ECG-RECORDINGS.md) reuses the existing scalar codec and worker/HTTP facilities. No file backend, SDK or automatic downloads are added.

[Viatom native HR/analysis logs](../home-health/viatom/ecg/VIATOM-ECG-LOGS.md) add no backend or public import entry. Fixed rows parse on demand in existing workers; no SDK, diagnostic engine or file access runs implicitly.

[PC80 packet/host-feed support](../home-health/viatom/ecg/VIATOM-PC80.md) adds no backend or public entry. Existing browser/Node workers can decode authorized chunks; host-feed mode keeps provider-owned radio/ACKs.

[Native continuous mode](../home-health/viatom/ecg/VIATOM-PC80-NATIVE.md) uses the existing granted GATT/host link with no SDK/backend; heartbeat and clock writes require explicit options/calls.

[PC80 fixed SCP recordings](../home-health/viatom/ecg/VIATOM-PC80-RECORDINGS.md) use the same core import, scalar helper and owned native link. Device-led file transfer and offline finite ECG/profile run in browser/Node/existing workers with no SDK/backend or implicit downloads.

[Checkme LE file readers](../home-health/viatom/monitors/VIATOM-CHECKME-LE.md) use caller-supplied bytes and the existing worker/server. No vendor SDK, backend or automatic download.

The same factories now accept [explicit native Checkme LE acquisition](../home-health/viatom/monitors/VIATOM-CHECKME-LE-NATIVE.md) through existing granted GATT/host providers, with pinned INFO and acknowledged download/close. No extra backend.

[Checkme Pod](../home-health/viatom/monitors/VIATOM-CHECKME-POD.md) uses only core JS codecs plus the existing granted GATT/host link or file provider. LE and Pod share classic session/acquisition/calendar code. No SDK, backend installation or implicit scan/poll/clock.

[Checkme Monitor](../home-health/viatom/monitors/VIATOM-CHECKME-MONITOR.md) uses pure fixed framing and the existing selected GATT/host byte-link, ownership/pull/wire/worker infrastructure. No SDK, backend or implicit scan/clock/measurement control; default passive startup writes nothing.

[Checkme Pro list codecs](../home-health/viatom/monitors/VIATOM-CHECKME-PRO.md) are pure browser/worker/Node code with a host-owned byte loader. No backend, SDK, filesystem/network access or implicit download.

They reuse canonical calendars, pull handles and worker/wire/server; native Pro acquisition is not implied.

[Pro native files](../home-health/viatom/monitors/VIATOM-CHECKME-PRO-NATIVE.md) reuse the canonical selected GATT/host byte-link/classic engine and compact acquisition. No SDK/new backend/server/worker protocol or implicit download; physical provider acceptance and live/recording bodies remain open.

[Pro passive live](../home-health/viatom/monitors/VIATOM-CHECKME-PRO-LIVE.md) reuses the canonical neutral Monitor/Pro43-byte stream engine, pull projection and existing selected-device/worker/server infrastructure. No SDK/backend/implicit download; zero native control writes.

Controls/physical acceptance remain explicit gaps.

[Pro recording bodies](../home-health/viatom/monitors/VIATOM-CHECKME-PRO-RECORDINGS.md) are pure browser/worker/Node readers; loader or existing canonical classic native acquisition supplies bytes.

Shared LE/Pro ECG decoder, existing pull/wire/server, no SDK/backend/new worker protocol or implicit downloads.

[BP2 realtime/status codec](../home-health/viatom/blood-pressure/VIATOM-BP2.md) is pure browser/worker/Node code on existing A5 framing. No SDK/backend/worker protocol/download.

Pure decode expects an authorized prepared feed; [native/common access](../home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md) now supplies the selected connection/identity workflow.

[Selected BP2 stored files](../home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) now use the same connection plus finite pure readers.

[BP2 native/common access](../home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md) uses the existing selected GATT facade/host byte-link and canonical A5 demand/pull/wire/worker/server layers. No SDK/dependency/download, new server protocol or runtime worker is required.

Browser/Capacitor permission selection remains host-owned.

[BP2 stored recordings](../home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) run in existing browser/Node workers and HTTP/socket hosts, with loader or known-file native acquisition. Canonical ER/BP2 transfer, no SDK/dependency/download, new server or data protocol.

[Pro recording-name derivation](../home-health/viatom/monitors/VIATOM-CHECKME-PRO-NAMES.md) is pure civil formatting/shared Gregorian arithmetic.

No Date/Intl allocation per list row, SDK/backend/new workflow or implicit download; existing recording source/worker/server paths consume the same explicit fileName.

</details>
