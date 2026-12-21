# health-codec-node

[All packages](../README.md) · [Device API](../health-codec/docs/api/API.md) · [Native examples](#native-use) · [Test coverage](#verified-scope)

[Install](#install-and-native-libraries) · [LSL](../health-codec/src/integrations/lsl/README.md) · [BrainFlow](../health-codec/src/integrations/brainflow/README.md) · [Browser gateway](#browser-lab) · [Server API](../health-codec/docs/api/SERVER.md) · [Native drivers](src/integrations/README.md)

## Install and native libraries

Use [Node.js 22.18 or newer](https://nodejs.org/en/download). In this folder, run `npm install`. For a separate app, follow [Install Core and Node](../health-codec/docs/start/BACKENDS.md#add-a-host-only-if-you-need-one).

Choose the row that matches your connection. The package leaves optional drivers and test libraries out of the default install.

| I want to | Install in my project | Next step |
| --- | --- | --- |
| Try the HTTP server | No extra packages | [Run the demo](../health-codec/docs/api/SERVER.md#run-the-included-demo) |
| Read an LSL stream | `npm install koffi@3.3.3` | Download [liblsl 1.17.7](https://github.com/sccn/liblsl/releases/tag/v1.17.7) and set `libraryPath` to the shared library. |
| Read a BrainFlow board | `npm install koffi@3.3.3` | [Find your board](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html) and install [BoardController and its dependencies](https://github.com/brainflow-dev/brainflow/releases/tag/5.23.0). |
| Add WebSockets to a gateway | `npm install ws@8.22.0` | See [Browser lab](#browser-lab) and the [ws examples](https://github.com/websockets/ws). |

[Koffi](https://koffi.dev/) lets Node call the native libraries directly. Supply the library for your operating system and processor. The host never downloads it at runtime.

**More connections** · [Optical sensors](#optical--fnirs) · [Saved sessions](#saved-optical-sessions) · [EMG](#surface-emg-and-biomechanics) · [Shimmer](#brainflow-versions-and-shimmer) · [Mindray](#mindray-a-series-authorized-ethernet-feed) · [WEART](#weart-passive-tcp-stream) · [MANUS](#optional-manus-gateway)

<details>
<summary>Test dependencies and the Windows library used here</summary>

Some tests use `npm install brainflow@5.19.0` as a fallback. The production host calls BoardController directly. See [test setup](../health-codec/docs/start/BACKENDS.md#repeating-the-checks) for sockets, ZeroMQ and HDF5. The package boundary checks run without these extras.

The tested archive was `liblsl-1.17.7-Win_amd64.zip`. Its SHA-256 matched the release asset before extraction.

```text
1285c4846f705108d417f5b7e57727f7e864941692d936fa18f8e7ab9b7112e1
```

The local copy is in the ignored `.temp/health-codec-native-sdks` directory. Linux, macOS and other architectures remain untested here.

</details>

Set these paths on Windows to run the native tests.

```powershell
$env:HEALTH_CODEC_LSL_LIBRARY = 'C:/your-sdk/liblsl/bin/lsl.dll'
$env:HEALTH_CODEC_BRAINFLOW_LIBRARY = 'C:/your-sdk/brainflow/BoardController.dll'
npm test
npm run test:native
```

The native suite falls back to the current workspace's ignored liblsl fixture path and the development BrainFlow package when those variables are unset. Missing liblsl files are skipped explicitly; do not treat a skipped suite as native validation. A development checkout with both SDKs exercised all 13 native tests without skips.

## EEG and research preflight

From this package directory, run the route you intend to use. Set the absolute library path for that route and install the optional native FFI peer as described above.

```sh
node examples/research-preflight.mjs lsl
node examples/research-preflight.mjs brainflow
```

You can pass both names in one invocation. The command exits with a failure if the selected route cannot deliver and close a synthetic session. LSL discovers a generated outlet, pins its UID, checks exact sample timestamps and values, and reports the native clock correction separately. BrainFlow uses its synthetic board to verify native rows, a software marker, the common EEG getter and shutdown. It prints a JSON report without recording samples. `droppedSamples: null` means the backend did not report a drop count.

For physical acceptance, use the selected device’s setup guide and record the exact model, firmware, operating system and native SDK version. Verify channel order, units, observed sampling rate, timestamps and markers from that device. Interrupt the source, verify loss handling and cleanup, then explicitly reopen the intended device or outlet. If your workflow spans hosts, repeat the timing check across those hosts. [BrainFlow synthetic board](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#synthetic-board) · [LSL time correction](https://labstreaminglayer.readthedocs.io/projects/liblsl/ref/inlet.html)

## Native use

```js
import { createBrainFlowSession } from 'health-codec-node';

const board = createBrainFlowSession({
  libraryPath: absoluteBoardControllerPath,
  boardId: -1,
  params: {},
  source: {
    targetUserId: authorizedParticipantId,
    connectionId: crypto.randomUUID(),
    deviceId: explicitlySelectedDeviceId,
    transport: 'brainflow',
  },
});
await board.ready;

try {
  const batch = await board.read(0);
  if (batch) await consume(batch);
} finally {
  await board.close();
}
```

Native calls run in the connection's child process; its native library manages actual acquisition threads. Frames cross standard pipes as bounded binary data, with one pending request. `close()` attempts native stop/release and reports when that could not be confirmed. Do not load this package inside a browser bundle. No general board configuration commands, `release_all_sessions`, automatic reconnection, file streamers or uploads are exposed.

## Browser lab

The included lab uses a synthetic two-channel native LSL outlet. Its channels are identical so the browser can show an original reference against worker filtering. It does not connect to physical hardware or save/upload health data.

```powershell
# Main package must already have been built. Serve the workspace over http://127.0.0.1:4174.
$env:HEALTH_CODEC_LSL_LIBRARY = 'C:/your-sdk/liblsl/bin/lsl.dll'
$env:HEALTH_CODEC_GATEWAY_CONFIG = 'C:/your-workspace/.temp/health-codec-gateway-lab.json'
node examples/lsl-lab.mjs
```

The example prints its loopback gateway URL, writes its temporary token/stream ID only to the named config file, and permits the exact browser origin `http://127.0.0.1:4174`. Read that local config and enter its URL/token in `packages/health-codec/examples/native.html`; choose **Find configured streams**, then **Start session**. Credentials are held in memory, never localStorage or query parameters. The optional URL-fragment convenience is removed immediately after initialization. Keep the config file private to your local test workflow; it is not part of a package artifact. Stop the browser session, then press Ctrl+C in the lab terminal (or enter `stop` on an interactive stdin) to close the gateway/outlet.

The native SDK paths, stream factories, participant routing and permitted operations are configured in Node. Browser callers cannot supply arbitrary paths or board configurations. The gateway is loopback-only, enforces an Origin allowlist and first-message token, and defaults to read-only access to explicitly configured stream IDs. Extra outlet/marker operations require an explicit allowlist.

## Verified scope

Six gateway tests cover allowed origins, authentication, resource ownership, operation access and disconnects during native startup. Thirteen integration tests cover actual BrainFlow synthetic acquisition, liblsl numeric/string formats, XML metadata, streams without channel metadata, time correction, native DSP, request deadlines, idle leases and owned buffers. Main health-codec has 171 passing tests and strict ESM/declaration builds. The actual browser lab processed 61,312 samples in 1,916 worker batches with zero invalid values, clock gaps or console warnings; uplot-webgpu rendered the result. No physical device, multi-host clock, maximum throughput or non-Windows SDK validation is claimed.

## Optical / fNIRS

The [native model registry](../health-codec/docs/eeg/BRAINFLOW-PROFILES.md) now contains29
typed profiles, including [Muse S Athena optics](../health-codec/docs/eeg/MUSE-ATHENA.md),
[Shimmer3](../health-codec/docs/biofeedback/SHIMMER.md), [Galea](../health-codec/docs/eeg/GALEA.md),
[fourteen ANT Neuro models](../health-codec/docs/eeg/ANT-NEURO.md) and
[PiEEG](../health-codec/docs/eeg/PIEEG.md). Each guide records its exact SDK transformations,
native selectors, platform/runtime requirements, complete matrix and omitted
wire/control fields. All model-specific native playback checks pass; these
are not physical device or vendor-runtime acceptance claims.

`health-codec-node/nirs` supplies the typed `nirsDevice()` factory over one owned native LSL inlet. Exact observed UID, channel/units and optode mapping are required; full XML/native clocks are preserved. [Setup and browser gateway guide](../health-codec/docs/optical/NIRS.md). Two actual liblsl/native/browser-worker tests pass with synthetic optical streams; physical vendor acceptance remains pending.

## Saved optical sessions

`health-codec-node/snirf` provides `openSnirfFile` and the finite common `snirfDevice` handle. Install the optional `h5wasm@0.10.3` peer. One owned file worker reads HDF5 hyperslabs, transfers sample/time buffers and reuses metadata; no full-file buffering or vendor SDK is required. [Complete native shapes, limits and setup](../health-codec/docs/files/SNIRF.md).

## Surface EMG and biomechanics

`health-codec-node/trigno` supplies one worker-owned TCP controller with independent data ports, typed native read queries and common metric/port mappings. No vendor package is loaded; an installed compatible Trigno SDK Server and explicit whole-base acquisition ownership are required. [Setup, native data and stop diagnostics](../health-codec/docs/biofeedback/TRIGNO.md).

## BrainFlow versions and Shimmer

The independent ABI binding admits header-audited SDK 5.19–5.23 families. The SDK 5.22 ABI adds a board-description buffer argument and supports integer session-rate readback; unknown versions fail before description/preparation. Actual Windows 5.19 and 5.23 checks pass. `brainFlowProfileDevice('shimmer3')` requires5.23 and a paired SPP serial port; it does not cover3R or complete original wire data. [Detailed data/protocol gates](../health-codec/docs/biofeedback/SHIMMER.md).

[Gazepoint biometrics registration](examples/gazepoint-biometrics-devices.mjs) uses the built-in TCP port and existing worker/HTTP host with native heart rate, skin resistance, pupil and explicit extra fields. Its optional tracker-index pin is a read-only check; Gazepoint Control/hardware are installed and owned separately. See the [audited API guide](../health-codec/docs/motion/GAZEPOINT.md).

[Nonin7500-family registration](examples/nonin-7500-devices.mjs) exposes explicit7500/7500FO ASCII pulse/SpO2 and marker getters using the existing built-in TCP/worker HTTP host. Configure the external serial bridge with the actual model/cable/UART settings; no vendor runtime or nVISION software is installed.

[cobas c311 registration](examples/cobas-c311-devices.mjs) uses the existing worker HTTP server with a host-configured serial bridge/mirror, one typed report cursor and preserved assay/QC/calibration/absorbance fields. Direct receivers require an explicit frame acceptance policy; the example is passive. See [the exact New Mode v1.3 boundary](../health-codec/docs/clinical/COBAS-C311.md). No vendor backend is installed.

[Core image handling](../health-codec/docs/motion/PUPIL-CORE.md#explicit-image-pipeline) can run inside an existing acquisition worker using the dependency-free gray/BGR→RGBA helper, or in an explicit reusable image worker. Explicit TurboJPEG planar YUV source profiles cover6subsampling modes and optional full-range JPEG/BT.601 nearest display conversion in the same worker, without a native backend. The browser JPEG path uses WebCodecs; Node JPEG requires a host-supplied decoder. Native multipart bytes, padding and Pupil clocks remain available.

[Neon H264 NAL handling](../health-codec/docs/motion/NEON.md#explicit-h264-nal-pipeline) composes with the existing RTSP/UDP acquisition and worker HTTP server. It reconstructs NALs and progressive AVC pictures with typed SPS/PPS/slice headers, exact source packets/clocks, IDR recovery and bounded buffers; no media backend is installed. Native worker HTTP also exercises multi-slice boundaries. Explicit optional host WebCodecs pixel decoding is available through `createNeonVideoDecoder`; Node must supply compatible constructors. AAC-LC/hbr access-unit handling also composes with the native audio stream and authenticated worker HTTP, with no decoder backend. `createNeonAudioDecoder` provides explicit optional streaming PCM with exact sample-range provenance and bounded credit/lifecycle; Node supplies compatible host constructors. Native acquisition stays encoded. `createNeonWebSocketStreamFactory` from core also supplies native Node 22/browser WebSocket RTSP acquisition without an optional backend, and uses the same framing parser as UDP control. The authenticated HTTP worker proof covers this route. Physical/current firmware acceptance remains separate.

[Noraxon MR HTTP v1](../health-codec/docs/motion/NORAXON.md) runs through the existing acquisition/server worker with [trusted registration](examples/noraxon-devices.mjs). No new native package, SDK or backend is required.

[NeXus/BioTrace+ EDF](../health-codec/docs/biofeedback/NEXUS.md): `health-codec-node/nexus` supplies `nexusFileDevice(mapping,{path,source,...})`; [trusted registration](examples/nexus-devices.mjs) runs in the existing acquisition/server worker. Built-in filesystem only, no SDK download.

[Movisens BLE attributes](../health-codec/docs/biofeedback/MOVISENS.md): the [trusted host registration](examples/movisens-devices.mjs) exposes a selected authenticated/decrypted link through the existing acquisition/server worker. The codec and common handle stay in `health-codec/local/movisens`; no additional Node entry, SDK or radio backend is required by the package.

[Vernier Go Direct](../health-codec/docs/sensors/VERNIER.md): [trusted host example](examples/vernier-devices.mjs) supplies a selected native link to the existing acquisition/server worker. The codec and common handle live in `health-codec/local/vernier`; no extra Node entry or HID/BLE backend is downloaded. Browser WebHID/Web Bluetooth and Capacitor routes are separate from native Node backend acceptance.

[Unisens recordings](../health-codec/docs/files/UNISENS.md): `health-codec-node/unisens` provides a selected read-only directory source and typed common factory. [Trusted registration](examples/unisens-devices.mjs) uses existing worker/HTTP hosting; raw files remain bounded, pinned and lazy. No backend dependency or download.

[Xsens MVN](../health-codec/docs/motion/XSENS.md): `health-codec-node/xsens` supplies a minimal selected passive UDP factory over the core12-layout parser. No SDK or backend; shares one bounded feed/UDP implementation with EmotiBit and reuses existing acquisition-worker HTTP. Physical/direct XME/MTi/DOT acceptance remains.

[Vicon Tracker OSC](../health-codec/docs/motion/VICON.md): `health-codec-node/vicon` supplies a minimal selected passive UDP factory over the six-family core parser. No SDK/backend; existing workers and shared bounded OSC/feed/UDP. Physical/full DataStream/control/other routes remain separate.

[OptiTrack NatNet4.2](../health-codec/docs/motion/OPTITRACK.md): `health-codec-node/optitrack` provides a selected passive UDP/IPv4 multicast factory over the checked frame/model codec. One shared snapshotted UDP/feed lifecycle, existing acquisition-worker HTTP, no vendor SDK/backend. Other versions/active sessions and physical acceptance remain.

[MetaWear / MetaMotion](../health-codec/docs/sensors/METAWEAR.md) uses `health-codec/local/metawear` in the existing acquisition-worker server with an explicit native byte link. No Node BLE stack or vendor SDK is bundled.

[Bertec force plates](../health-codec/docs/motion/BERTEC.md): `health-codec-node/bertec` provides an explicit isolated stdlib ctypes host with native buffering, status/metadata and common force/torque handles. SDK 2.57 DLL/driver are host requirements; synthetic ABI/server checks are not physical acceptance.

[Phidgets](../health-codec/docs/sensors/PHIDGETS.md): `health-codec/local/phidgets` runs with an explicit host SDK inside the existing acquisition-worker server. Native channel types remain inferred, calibration stays separate from raw data, and no Phidget/USB backend is added to this package.

[Moticon OpenGo](../health-codec/docs/motion/MOTICON.md): `health-codec-node/moticon` adds selected passive UDP with host-pinned preview schema; recorded-file/core feeds use `health-codec/local/moticon`. Both reuse the existing acquisition-worker server, with no optional backend installed.

[Novel pedar/loadsol](../health-codec/docs/motion/NOVEL.md): register `health-codec/local/novel` definitions directly in the existing acquisition-worker server. Pressure/force/phone clocks and original native text remain typed; no extra Node export or optional backend is needed.

[Sensel Morph](../health-codec/docs/motion/SENSEL.md): register `health-codec/local/sensel` with a selected host SerialBytePort in the existing acquisition-worker server. Complete native force/labels/contacts/counts and cleanup receipts require no Sensel SDK or implicit backend; physical Node USB serial provider remains explicit.

[Wellue / Viatom](../health-codec/docs/home-health/viatom/VIATOM.md) supports [O2Ring-S HID](../health-codec/docs/home-health/viatom/VIATOM-HID.md) through the existing factories/acquisition worker. A host wraps its explicitly installed HID library as the structural granted-device contract; USB setup, raw PPG, downloads and typed common getters survive HTTP. No native HID SDK/backend is bundled.

[Viatom key-reply sessions](../health-codec/docs/home-health/viatom/VIATOM-CIPHER.md): `health-codec-node/viatom` exports `createViatomNodeCipher`, a lazy builtin provider for the existing BLE/HID/common factories and worker HTTP. No native HID/crypto SDK or optional dependency is installed. Exact firmware/model acceptance remains separate.

[Viatom ER1/ER2 ECG](../health-codec/docs/home-health/viatom/ecg/VIATOM-ECG.md): import `viatomEcgDevice` directly from `health-codec/local/viatom` in existing trusted worker registrations. Native counts, status and explicit calibrated arrays/NaN cross authenticated HTTP. No new Node export/backend; native recording file operations remain explicitly host-authorized.

[ER3/Lepod direct monitor sessions](../health-codec/docs/home-health/viatom/monitors/VIATOM-MONITOR.md) use the canonical core ECG factory in browser/Node workers. Authenticated HTTP proof covers synthetic native sessions, typed vitals/raw compressed waves and a trusted test-only opaque download route. Firmware/decode/user pins stay in host registration. No new Node export/backend is added; physical hardware and recording decoding remain open.

[Explicit ER1/ER2 recordings](../health-codec/docs/home-health/viatom/ecg/VIATOM-ECG-RECORDINGS.md) use the same core import with finite typed ECG/profile handles. Acquisition-worker HTTP preserves raw unsigned headers, signed sentinel counts and calibrated NaN. File CRC remains unverified; the host owns source/pins/access. No Node export/backend is added.

[Viatom HR/analysis logs](../health-codec/docs/home-health/viatom/ecg/VIATOM-ECG-LOGS.md) use the canonical core log factory in acquisition workers. Authenticated HTTP preserves row-index events, unsigned results/special flags, signed ST and typed HR bytes/words. Trusted host registration owns file source/profile/pins; integrity remains unverified and no new backend is installed.

[PC80 packets and host feeds](../health-codec/docs/home-health/viatom/ecg/VIATOM-PC80.md) use the canonical core import in acquisition workers. Authenticated HTTP preserves full unsigned waveform words, low12 counts, Float64 scale, source statuses and raw BCD results. Host registration pins provider/identity/mode; [native continuous sessions](../health-codec/docs/home-health/viatom/ecg/VIATOM-PC80-NATIVE.md) now use the same factory with exact native pin/ACK/optional heartbeat/clock hints; [fixed SCP recordings](../health-codec/docs/home-health/viatom/ecg/VIATOM-PC80-RECORDINGS.md) compose native download with finite ECG/profile through the same worker/HTTP host; other dialects remain open.

[Checkme LE file profiles](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-LE.md):host-selected fixed lists and signed ECG/u16 HR files use core factories in existing acquisition-worker/HTTP registrations. Four row kinds, IEEE temperature bits and independent finite ECG/HR cursors survive typed wire. [Explicit native Checkme LE acquisition](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-LE-NATIVE.md) pins/downloads/closes before the same finite getters, with host-owned receipts and options. No Node backend/export or implicit scan/clock; other Checkme workflows remain open.

[Checkme Pod](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-POD.md):core live and finite log factories register directly in existing acquisition workers. Pinned native 0x20 queries and oxi_T download/END/close preserve full unsigned vitals, signed pulse words, byte stored rates and native dates/statuses through HTTP/socket wire. Shared LE/Pod lifecycle; no extra Node backend/export or implicit polling.

[Checkme Monitor](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-MONITOR.md):selected raw A55A43 native stream and common getters use existing worker/HTTP/socket registration. Mixed signed ECG, unsigned pulse/HR, raw statuses and explicit optional scales survive typed wire. Passive startup writes nothing; explicit01 is transport-only. No backend/SDK or checksum/serial claim.

[Checkme Pro lists](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO.md):nine typed finite file kinds register with existing acquisition-worker/HTTP/socket handles. Explicit device-local user scope stays host-owned; raw arrays, reserved bytes, civil calendars and source identity survive typed wire. [Selected native file acquisition](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NATIVE.md) is implemented without an SDK/backend; live/recording bodies remain separate work.

[Pro native file access](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NATIVE.md):host-owned device/branch/user configuration downloads/closes before the same finite list getters. All nine native list kinds cross existing acquisition-worker/HTTP/wire; no backend install. Native control/END/close evidence remains local, not remote arbitrary RPC.

[Pro passive live](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-LIVE.md):raw signed ECG125 Hz, unsigned pulse with unknown independent rate, native vitals/events and explicit Float64 scale cross existing acquisition-worker/HTTP/wire. Zero control writes; no native INFO/start/stop/file RPC or backend. Uses the same bounded stream core as Monitor.

[Pro stored ECG/sleep](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-RECORDINGS.md):host-file/native acquisition feeds typed500 Hz ECG/unknown-cadence HR and paired2s oxygen/pulse streams over existing worker/HTTP/socket handles. Source/filename/END/close evidence stays host-owned; no backend or display interpolation.

[BP2 native/common handles](../health-codec/docs/home-health/viatom/blood-pressure/VIATOM-BP2-NATIVE.md) run through the existing acquisition worker and authenticated HTTP/socket server:typed raw ECG markers/HR origin/BP result fields, host-owned source/identity pins and explicit reply policy. Same definition, zero backend installation. [Selected stored BP/ECG](../health-codec/docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) now uses finite typed getters after loader or acknowledged native acquisition.

[BP2 stored API](../health-codec/docs/home-health/viatom/blood-pressure/VIATOM-BP2-RECORDINGS.md) preserves native 125 Hz counts, device-local seconds/BP fields and independent summary HR over existing acquisition-worker HTTP/socket routes. Native END/nonforced close precedes finite readers; no backend installation.

[Pro list-derived names](../health-codec/docs/home-health/viatom/monitors/VIATOM-CHECKME-PRO-NAMES.md) now select native ECG/sleep bodies through the same compact source and authenticated worker-server paths. Raw invalid dates remain nullable, with no host timezone/automatic selection. [Vendor scope audit](../health-codec/docs/home-health/viatom/VIATOM-SUPPORT.md) records remaining families.

## Mindray A-Series authorized Ethernet feed

Import `health-codec-node/mindray-a-series` for bounded TCP/verified TLS connect or
authorized socket adoption, common events/respiration/pressure/weight and the exact
native `.api`. It loads no optional SDK, LSL/BrainFlow or cloud backend.
[Setup, callbacks, EOF, ownership and raw-data contracts](../health-codec/docs/clinical/MINDRAY-A-SERIES.md).
The core source-owned raw serial feed/common events are implemented; the selected software audit is 3/3complete; physical/site acceptance is deferred.

## WEART passive TCP stream

Import health-codec-node/weart for connectWeartTcp:one optional builtin Node worker owns the native Middleware/WEART App socket, framing and deadlines. Await records with for-await and customize callbacks in your own loop. Only three explicit status queries can write; no auto-start/feed switch/calibration/actuator output or arbitrary byte writer. No SDK, Python, C++, cloud or addon installation.
[Setup, types, budgets, raw clocks and lifecycle](../health-codec/docs/haptics/WEART.md). health-codec-node/weart/session provides selected native callbacks/cache; health-codec-node/weart/device provides the common weartDevice factory, getters, credit streams and typed finite/global commands. Host controls roles/limits are required; worker hold/stop, non-starvable keepalive, status guards and incident-specific recovery remain independent of parent callbacks. Read-only mode has no control/polling permission. Local TCP receipts are not physical acknowledgement. Final source/server/package review completes stages1–4. Typed cleanup uncertainty survives native/session-worker exit into whole-endpoint server quarantine. Runnable passive/read/HTTP examples:examples/weart.mjs, examples/weart-device.mjs and examples/weart-server.mjs. The HTTP demo needs no optional backend; commands require a separate host allowlist. Source labels are not physical ownership proof or per-hand raw privacy.

### Optional MANUS gateway

`createManusProcessHost` from `health-codec-node/manus` adapts the separately built native executable to the canonical `manusDevice` factory. Imports/host creation are inert; the explicit native process starts at open/start. No SDK, FFI, other device or network listener is installed. See [the gateway guide](../health-codec/docs/haptics/MANUS-GATEWAY.md).

The typed [server module](examples/manus-server-devices.mjs) pins setup in host code and exposes only explicitly allowed commands. It uses the existing worker HTTP/RPC adapters and keeps uncertain native cleanup in endpoint quarantine after process/worker exit. The [guide](../health-codec/docs/haptics/MANUS-GATEWAY.md#server-and-application-hooks) covers setup, remote type hints and application callbacks. Local and remote stops have bounded reserved admission across the coordinator, HTTP/socket clients, listener and service. MANUS source stages1–4 are complete; vendor runtime/hardware acceptance remains separate.

## Implementation history

<details>
<summary>Earlier implementation notes and test results</summary>

[Ultraleap server monitoring](../health-codec/docs/haptics/ULTRALEAP-HAPTICS-SERVER.md) completes the selected HDK-REC192 software route. Remote clients get authenticated peek reads, typed streams, status and service-local cleanup quarantine.

![Ultraleap common workflow](../health-codec/assets/icons/ultraleap-haptics.svg) [Ultraleap common monitoring stage 3/4](../health-codec/docs/haptics/ULTRALEAP-HAPTICS-DEVICE.md):inert selected factory, start/getActivity/getProfile/stream, awaited batch callbacks and full typed native .api.35 focused checks, two actual Node workers and strict offline core+Node consumers cover peek/consume, explicit empty history, cancellation and original cleanup. No prefetch, SDK download or physical/output acceptance; the separate server entry now handles authenticated monitoring.

![Ultraleap haptics](../health-codec/assets/icons/ultraleap-haptics.svg) [Ultraleap native monitoring stage 2/4](ULTRALEAP-HAPTICS.md):explicit SDK 4.1.1 Windows-x64 HDK-REC192 candidate and byte identity, optional isolated stdlib owner, 20 typed native methods and bounded demand-only render history.53 synthetic C ABI checks, actual Node module worker and strict offline core+Node consumer pass. SDK inactivity, handle/list/context cleanup and actual exit remain separate receipts; no vendor DLL/device/emission executed. Common handles are available through the separate /device entry; STRATOS SDK 2 stays access-gated.

![Novint Falcon server workflow](../health-codec/assets/icons/novint-falcon.svg) [Novint Falcon selected monitoring4/4](../health-codec/docs/haptics/NOVINT-FALCON-SERVER.md):authenticated HTTP/socket workers over selected FTD2XX/libusb, typed raw packets and status-only commands. Required registry resource metadata survives omitted alias maps and rejects overrides; uncertain cleanup remains quarantined after process exit.32 server+12 shared+45 common checks, real browser worker and offline HTTP packages use synthetic drivers; no automatic backend setup or hardware/actuation acceptance.

![Novint Falcon common workflow](../health-codec/assets/icons/novint-falcon.svg) [Novint Falcon common monitoring3/4](../health-codec/docs/haptics/NOVINT-FALCON-DEVICE.md):choose the device/backend with one inert factory, then start/getActivity/getProfile/stream/disconnect.45 focused common checks, actual Node workers and strict offline core+Node consumer validate both backends, awaited callbacks, cancellation and cleanup. Full typed native .api and raw packets remain available; authenticated server ownership is now available through the separate /server entry.

![Novint Falcon](../health-codec/assets/icons/novint-falcon.svg) [Novint Falcon native monitoring2/4](NOVINT-FALCON.md):explicit FTD2XX/libusb identity and preloaded firmware, isolated stdlib native owner, demand-only fixed-zero exchanges and full raw replies/USB status prefixes.83 synthetic-driver checks, 18 official libusb signature checks, actual Node workers and strict offline core+Node install. Actual-exit ownership with separate release/void-close/zero-write receipts; no physical stop acknowledgement or automatic backend/firmware setup. Common handles are now available through the separate /device entry.

![OpenHaptics](../health-codec/assets/icons/openhaptics.svg) [OpenHaptics selected monitoring4/4](../health-codec/docs/haptics/OPENHAPTICS-SERVER.md):independently select native/common/server entries. Authenticated HTTP/socket registry pins exact audience, SDK/config/byte-serial/read policy and mandatory service-local ownership; failed cleanup retains quarantine after process death.61 focused checks, actual Edge worker and offline HTTP packages use our compiled synthetic SDK. No automatic backend installs, vendor/physical/Linux-runtime acceptance or managed output; Novint/libnifalcon next.

<img src="../health-codec/assets/icons/teslasuit.svg" width="22" height="22" alt="Teslasuit"> [Experimental Teslasuit stages1–3/4 software](src/integrations/teslasuit/README.md): independent `/teslasuit/sdk`, `/teslasuit/streams`, `/teslasuit/host` and `/teslasuit/output` entries cover138 native methods,nine-family copying,SDK/common-handle ownership and finite named touch/asset/force profiles.42 output+36 owner+33 callback+8 binding synthetic cases cover deadlines,identity,late calls,scoped stops,parent loss and teardown. Optional Koffi stays lazy. Vendor ABI/quiescence/hardware remain unverified;stage4 source/server review is next.

<img src="../health-codec/assets/icons/actronika.svg" width="22" height="22" alt="Actronika Skinetic"> [Actronika supplied-host server](../health-codec/docs/haptics/ACTRONIKA.md#worker-server-and-terminal-diagnostics):`health-codec-node/actronika/server` pins a trusted provider,device selection,SDK-global log audience and service resource lease. Profile/events plus read-only reserved status preserve terminal data and concrete provider hints;native tools/output stay local. HTTP-only needs no optional backend. [Owned integration folder](src/integrations/actronika/README.md). The automatic native SDK loader remains documentation-gated;all current checks use simulated providers.

<img src="../health-codec/assets/icons/haptx.svg" width="22" height="22" alt="HaptX ROS2"> [HaptX selected public ROS baseline4/4](../health-codec/docs/haptics/HAPTX.md):`health-codec-node/haptx` owns the optional rclnodejs process;`health-codec-node/haptx/server` independently selects a host-pinned remote registry with typed browser/HTTP reads,domain ownership,coordinated cleanup and parent-loss handling. [Owned protocol folder](src/integrations/haptx/README.md),[loopback demo](examples/haptx-ros-server.mjs).39 focused checks plus actual Edge workers and offline packages use synthetic ROS API clients. ROS/driver/SDK installation is explicit;actual runtime/glove acceptance and proprietary SDK contracts remain deferred/gated.

[Selected ESPHome native devices](../health-codec/docs/environment/ESPHOME-DEVICE.md) use `health-codec-node/esphome/device` for createHealthApi/getters/streams, or `health-codec-node/esphome/session` for an owner without the common bridge. The full native transport stays at `health-codec-node/esphome`. [Final4/4 review](../health-codec/docs/environment/ESPHOME-FINAL.md) covers explicit camera renewal, native log crash-diagnostic effects, callback filters and deployment limits.

[ESPHome native TCP/Noise](../health-codec/docs/environment/ESPHOME-TRANSPORT.md) is independently selected through `health-codec-node/esphome`; inert imports open nothing, and crypto loads only for an encrypted connection. Full typed native messages and .api.port remain available without installing another backend.

[Interson receive-only RF](../health-codec/docs/imaging/INTERSON-SOURCE.md): `health-codec-node/interson` wraps an explicitly configured OpenIGTLink channel in imaging/events/profile handles; full native messages and raw wire clocks stay available. No scanner SDK/PLUS install or control writes.

[TELEMED wrapper inspection](../health-codec/docs/imaging/TELEMED-NATIVE-AUDIT.md): `health-codec-node/telemed-inspect` checks explicit local DLL bytes, architecture, exports and hash pins without loading a native backend. Live scanner access is not implemented by this tool.

<img src="../health-codec/assets/icons/serial.svg" width="22" height="22" alt="Native SDK receive protocol"> [Clarius native host](../health-codec/docs/imaging/CLARIUS-NATIVE.md):optional hash-pinned Cast13.1 C runtime in a stdlib Python child;bounded callback queue,on-demand generic getters,native probe/status tools and forced cleanup. Real SDK init/destroy without endpoint and compiled C-thread/ABI tests pass. No SDK/vendor Python/FFI dependency is bundled;physical acceptance remains last.

<img src="../health-codec/assets/icons/astm.svg" width="22" height="22" alt="ASTM laboratory protocol"> [CS-2500 owned feed](../health-codec/docs/clinical/SYSMEX-CS2500.md):the core typed device uses optional raw TCP `acceptTcpPort`/`adoptTcpPort` for IPU-client/host-server routes. Exact native socket hints,worker HTTP and offline installs are tested;no SDK is installed. The caller owns the listening server and frame acceptance policy.

<img src="../health-codec/assets/icons/lsl.svg" width="22" height="22" alt="LSL"> <img src="../health-codec/assets/icons/brainflow.svg" width="22" height="22" alt="BrainFlow"> [Selected-device bootstrap and customization](../health-codec/docs/api/DEVICE-ACCESS.md): import `health-codec-node/lsl` or `health-codec-node/brainflow` for one backend; native libraries and optional peers stay host-selected and unloaded until used. [All-profile access index](../health-codec/docs/reference/DEVICE-ACCESS-COVERAGE.md).

<img src="../health-codec/assets/icons/philips-intellivue.svg" width="22" height="22" alt="Patient monitor protocol"> [IntelliVue selected baseline](../health-codec/docs/clinical/INTELLIVUE-AUDIT.md):3/3 complete,including model/resource audit. Typed common/native UDP,150focused checks,counter wrap/late replies,configurable confirmed worker cleanup,browser and isolated packages. GE,Dräger,Mindray next;physical/current firmware acceptance remains priority1,last.

<img src="../health-codec/assets/icons/moticon.svg" width="22" height="22" alt="Insole protocol"> [Moticon selected baseline3/3](../health-codec/docs/motion/MOTICON-ENDPOINT-AUDIT.md):opaque Endpoint/native/common/optional TCP and worker HTTP/browser routes audited. Fixed failed-bind close acknowledgment;92focused checks,4096synthetic frames/499592bytes,IPv6,12abort/reopens,actual worker shutdown/rebind,strict hints,browser and isolated packages. Overall partial/gated:SDK schemas,direct BLE/models and longer server cleanup budgets remain. Priority9/bedside monitors next.

<img src="../health-codec/assets/icons/novel.svg" width="22" height="22" alt="Insole sensor"> [Novel live review3/3](../health-codec/docs/motion/NOVEL-LIVE.md):digital interfaces remain contract-gated;tested embd analog recipe reuses canonical Phidget/HTTP/native tools with required host calibration.5new+53related tests,strict hints,actual browser and isolated packages use synthetic SDK,no hardware claim. No new factory,backend or dependency. Priority8/Moticon direct audit next.

<img src="../health-codec/assets/icons/kistler.svg" width="22" height="22" alt="Force recording protocol"> [Kistler selected baseline3/3](../health-codec/docs/motion/KISTLER-AUDIT.md):final bounded-identity/source/model/resource audit complete.38focused tests,4096structural batches,8192worker rows/65536values,strict hints,independent reference,actual browser and isolated packages. Overall partial/gated:COM,Ethernet,other exports/calibration and server budgets tracked. Priority8/Novel live source audit next;physical acceptance last.

<img src="../health-codec/assets/icons/amti.svg" width="22" height="22" alt="Force recording protocol"> [AMTI selected baseline3/3](../health-codec/docs/motion/AMTI-AUDIT.md):complete raw-backed metadata and bounded-buffer audit;39focused AMTI+10Tekscan checks,strict hints,independent reference,actual browsers and isolated packages. Overall partial/gated:SDK,additional exports/calibration and server supervision tracked. Remaining AMTI contracts tracked;physical acceptance last.

<img src="../health-codec/assets/icons/bertec.svg" width="22" height="22" alt="Force platform"> [Bertec selected controls baseline3/3](../health-codec/docs/motion/BERTEC-AUDIT.md):final source/model/resource/server audit complete.42focused tests,5shared-process regressions,4096structural batches,strict hints and actual browser/native-value/denied-command proof. Actual-exit registry cleanup;overall partial/gated,with further controls and server budgets explicitly tracked. AMTI selected baseline now complete;physical acceptance last.

<img src="../health-codec/assets/icons/tekscan.svg" width="22" height="22" alt="Pressure matrix protocol"> [Tekscan selected baseline3/3](../health-codec/docs/motion/TEKSCAN-AUDIT.md):observed movie/common/readonly worker routes audited.34focused checks,8192structural frames,514public-reference frames/500556cells,strict hints and actual browser HTTP/cleanup proof. Overall partial/contract-gated;no optional runtime download. Priority8/Bertec controls next.

<img src="../health-codec/assets/icons/nirx.svg" width="22" height="22" alt="Optical observed-stream profile"> [NIRx selected baseline3/3](../health-codec/docs/optical/NIRX-AUDIT.md):observed/native/browser gateway and scoped standard recording/HTTP routes plus final model/source/resource/access audit.40focused checks,strict hints,16384-frame actual-browser and native-gateway/close proofs. Overall partial/gated;public older-file work separately queued. Priority8/Tekscan next;physical acceptance last.

<img src="../health-codec/assets/icons/artinis.svg" width="22" height="22" alt="Optical observed-stream profile"> [Artinis selected baseline3/3](../health-codec/docs/optical/ARTINIS-AUDIT.md):native/browser gateway and scoped standard recording/HTTP routes audited;actual browser/liblsl proof and acknowledged native close. Overall partial/contract-gated;optional backends stay lazy. NIRx next.

<img src="../health-codec/assets/icons/obelab.svg" width="22" height="22" alt="Optical source integration"> [OBELAB selected baseline3/3](../health-codec/docs/optical/OBELAB-AUDIT.md): observed LSL, scoped standard SNIRF and final source/model/resource audit complete. Pure numeric task-marker encoding uses the existing TCP transport.36 focused checks and strict hints; overall partial/access-gated for proprietary contracts. Priority7 continues with Hamamatsu; physical/current vendor acceptance stays last.

[HeartMath selected DB9 baseline 3/3](../health-codec/docs/biofeedback/HEARTMATH-AUDIT.md):actual readonly database/common/worker HTTP route complete; final source/export/resource audit and 35focused checks. Host-installed Python stays optional; no runtime/backend bundled. Overall live/current-format access gaps remain explicit. Priority 7 OBELAB NIRSIT next.

[ProComp selected export3/3](../health-codec/docs/biofeedback/PROCOMP-AUDIT.md):core/browser and Node file/common/worker HTTP baseline complete; full historical COM contract/source/resource audit. Overall ProComp remains partial/access-gated for live runtime/TCP, not counted fully complete.17core checks including 2 new boundary regressions; no backend/runtime bundled. Priority 6 stays6/8; HeartMath next.

<img src="../health-codec/assets/icons/smarting.svg" width="22" height="22" alt="SMARTING integration"> [SMARTING selected baseline3/3](../health-codec/docs/eeg/SMARTING-AUDIT.md):numeric/opaque-marker LSL and canonical BDF/XDF access,full native data/clocks/types,consistent label/name metadata checks. Final model/SDK/radio/status/resource boundaries explicit,no optional backend bundled. Priority6 now6/8;ProComp next,then HeartMath.

<img src="../health-codec/assets/icons/neuroelectrics.svg" width="22" height="22" alt="Neuroelectrics"> [Neuroelectrics selected direct baseline3/3](../health-codec/docs/eeg/NEUROELECTRICS-AUDIT.md):EASY/INFO,NIC TCP,four historical NIC LSL offerings and selected NEDF EEG/motion/stimulation logs. Final SDK/control/export/model/resource dispositions documented;TCP clocks now scoped by user/connection/device. No optional backend or SDK bundled. Selected scope and remaining access requirements are recorded in the audit. Physical acceptance remains priority1,last.

[DSI selected SDK baseline 3/3](../health-codec/docs/eeg/DSI-MANAGEMENT.md): Selected public C1.13.1 operational baseline 3/3:90effective bindings and all 115declarations disposition-audited, with 25 alternate/debug/custom-processing exclusions. Foreground raw/common acquisition plus explicit idle configuration/impedance/battery/alarms/reset/logs/stage inspection. No SDK/backend bundled; physical/current SDK/export acceptance remains explicit. Priority 6 now4/8; next Neuroelectrics.

[TMSi selected SDK baseline complete](../health-codec/docs/eeg/TMSI-AUDIT.md): 3/3 steps covering typed SampleData, SAGA/APEX raw acquisition, explicit native controls/pairing/card access, and the final resource audit. Exact declaration handshakes and 2,000-record directories use one canonical wire; no SDK/backend is bundled. Physical/account acceptance remains priority 1, last.

[BrainAccess selected C3.6.1 baseline 3/3](../health-codec/docs/eeg/BRAINACCESS-NATIVE.md): explicit inspection/discovery, owned raw/common acquisition, typed grant-scoped annotations/charging/pause/resume and immutable channel/gain/bias/impedance/core configuration. Header ABI reconciliation, five lifetime callbacks, HTTP/offline and synthetic resource proofs; one stdlib-Python child uses the host-installed C library. No vendor Python, NumPy, MNE or SDK binary on import. Physical acceptance remains priority 1, last.

[Mentalab selected native acquisition](../health-codec/docs/eeg/MENTALAB-NATIVE.md) uses the dependency-free core `health-codec/local/mentalab/wire` API for owned GATT, authorized USB serial and explicit host duplex ports. Typed raw/common acquisition and granted control receipts run in browser workers or through the existing authenticated worker server. No Mentalab SDK/backend is bundled; the separate `health-codec-node/mentalab` entry remains the explicit LSL route. The selected direct acquisition baseline and model/runtime/resource audit are complete; physical acceptance remains separate.

Optional [Orbbec local sensors](../health-codec/docs/motion/ORBBEC.md):explicit SDK-v1/v2 depth/video/IMU/native/common/HTTP, property grants/network and v2 owned recording/paused playback. Typed raw bytes/clocks/nullable fields, model/ABI limits and full-HD resource tests.39focused Orbbec checks plus 14affected wire/RealSense checks, strict types and real offline two-package proof. Shared bulk base64 improved one synthetic frame-path comparison roughly 14–18%; no backend bundled. Priority 5 complete4/4; next priority 6 Mentalab.

Optional [RealSense direct sensors](../health-codec/docs/motion/REALSENSE.md):`health-codec-node/realsense` uses exact host SDK/serial/profiles and one bounded direct callback queue; SDK frame padding copied through CPython without NumPy. Typed common imaging/video/motion/events/profile and worker HTTP; 32focused checks plus 10wire regressions and a real offline two-package install proof. Owned recording publishes only after clean helper exit with format/hash/no-replace receipts; paused playback/initial seek and native scalar option readback/write grants stay on `.api.connection()`. No SDK/runtime installed by import. Selected baseline 3/3 complete, including full-HD resource/HTTP proof, explicit model/ABI limits and a roughly 7x synthetic wire-path improvement. Required acquisition provenance distinguishes live/recording/playback/injected profiles. Priority 5 complete4/4; next priority 6 Mentalab.

Optional [EyeLink acquisition](../health-codec/docs/motion/EYELINK.md): `health-codec-node/eyelink` pins host Python/SDK 2.2.596/IPv4/source and an explicit owned-link recording grant. Public lower-level listener avoids SDK convenience defaults; one SDK thread, demand pulls, loss markers, private canonical wire and acknowledged/forced cleanup. Common worker/HTTP integration is implemented; selected native controls/calibration/EDF and final audit complete (3/3), with 50focused checks/offline package proof. No SDK/backend is loaded by import or auto-installed.

Optional [Tobii Pro acquisition](../health-codec/docs/motion/TOBII-PRO.md):`health-codec-node/tobii-pro` uses an explicit host Python/SDK installation and bounded isolated callbacks; no SDK/runtime is installed or loaded by import. Selected SDK 2.1 acquisition/discovery/controls/calibration baseline 3/3 audited; source/model/runtime/physical limits remain explicit.73focused checks and offline tarball proof, with no optional SDK installed. EyeLink selected baseline is complete; priority 5 RealSense is next.

[Tobii Pro Glasses 3](../health-codec/docs/motion/TOBII-GLASSES3.md) is imported directly from `health-codec/local/tobii-glasses3` on Node 22 or browser workers. Standard native WebSocket/fetch, typed RPC and common sensor handles; the existing worker/server needs no extra backend. Real socket/browser and authenticated HTTP proofs pass; physical/media acceptance remains.

[IronBCI32, NeuroPawn Knight/IMU](../health-codec/docs/eeg/SERIAL-EEG-PROFILES.md) and [BioListener8](../health-codec/docs/biofeedback/BIOLISTENER.md) extend the existing `health-codec-node/profiles` registry to 42 models. Explicit serial or local-listener policies, typed motion/raw matrices and actual SDK playback/TCP simulation; no new backend/server/auto-install. Physical, current firmware, controls and framing/calibration limits remain.

[Mentalab explorepy LSL](../health-codec/docs/eeg/MENTALAB.md): `health-codec-node/mentalab` pins one ExG, motion or string-marker outlet, with familiar typed getters and raw source data. Existing optional isolated liblsl acquisition and authenticated worker HTTP; no SDK/backend install or hidden publisher workflow. Physical/current publisher/direct hardware acceptance remains.

[PowerLab via LabChart 8 COM](../health-codec/docs/biofeedback/POWERLAB.md): explicit read-only existing-app/document attachment in one owned Python STA, typed ranges and optional native callbacks. [Trusted registration](examples/powerlab-devices.mjs); no runtime/SDK download or source-control commands. Licensed/current app and physical validation remain separate.

[BIOPAC NDT](../health-codec/docs/biofeedback/BIOPAC.md): `health-codec-node/biopac` receives reverse TCP or UDP in an owned built-in worker, preserves mixed-rate native arrays/bytes and feeds common waveform getters plus authenticated HTTP. [Trusted streaming registration](examples/biopac-stream-devices.mjs); [snapshot registration](examples/biopac-devices.mjs). No extra backend or automatic acquisition commands; physical/current licensed-source acceptance remains.

[BrainAccess](../health-codec/docs/eeg/BRAINACCESS.md): explicit EEG/contact/motion and normal/test-signal profile over the existing isolated LSL inlet. No vendor SDK/Android or publisher is installed; direct BLE/SDK and physical/current publisher acceptance remain separate.

[TMSi SAGA / APEX](../health-codec/docs/eeg/TMSI.md): exact source/UID/XML profile and explicit typed EEG/EMG/ECG/EOG getters on the existing isolated inlet. Full native status/counter rows and clock/offset evidence remain available. No vendor SDK/publisher is installed or started; physical/current publisher validation remains.

[Wearable Sensing DSI](../health-codec/docs/eeg/DSI.md): pinned native LSL registration with exact UID/channel/reference XML, typed EEG and optional canonical triggers. Existing isolated native inlet and acquisition worker/HTTP; liblsl/Koffi are selected only at setup. No DSI SDK or publisher is downloaded or started. Physical/current publisher acceptance remains.

[Brain Products / BrainVision RDA](../health-codec/docs/eeg/BRAINPRODUCTS.md): existing built-in TCP ports and acquisition worker/HTTP now host the independent float32/signed 16 RDA EEG/marker route. Familiar typed getters preserve native resolution, full markers, block-counter evidence and raw bytes. No amplifier SDK, LSL or BrainFlow dependency; physical/current Recorder and native impedance/state payload acceptance remain separate.

[PLUX native SDK](../health-codec/docs/biofeedback/PLUX.md): `health-codec-node/plux` provides host-selected SignalsDev/MemoryDev live acquisition and finite stored replay, raw mixed-rate channels, events and typed sensor/memory metadata. Common getters, explicit controls and worker/HTTP reuse the existing lifecycle; terminal reset requires fresh setup. [Owned modules](src/integrations/plux/README.md), [trusted registration](examples/plux-devices.mjs). Explicit existing Python/SDK only; no implicit backend installation or physical-device claim.

[EmotiBit direct Wi-Fi](../health-codec/docs/biofeedback/EMOTIBIT.md): `health-codec-node/emotibit` pairs a selected tracker, services keepalive/time requests and exposes explicit native power/SD controls through the same typed common getters and worker/HTTP host. Passive native/OSC UDP ingress and typed firmware sidecars remain selectable. Built-ins/core only; no backend installation. [Owned sources](src/integrations/emotibit/README.md), [trusted registration](examples/emotibit-wifi-devices.mjs). OSC uses an independent float32/bundle codec; physical/custom-firmware acceptance remains pending.

[WFDB files and annotations](../health-codec/docs/files/WFDB.md): `health-codec-node/wfdb` adds explicit file maps, an owned worker, 16-handle LRU, native annotation cursors and familiar events reads. Node built-ins/core only; no Python or backend dependency.

[ARRUS ultrasound RF/IQ](../health-codec/docs/imaging/ARRUS.md): `health-codec-node/arrus` receives an explicit host-output bridge with built-in TCP/verified TLS and the shared imaging workflow. Its optional Python CPU sender is exposed by path only; no backend imports/downloads or scanner commands.

[MRD2.2.1 binary/NDJSON](../health-codec/docs/imaging/MRD.md) (`health-codec-node/mrd`) adds independent file/read-only TCP workers, all 22 native stream variants, exact clocks and transferable typed arrays/Maps. No third-party runtime dependency.

[Typed experiment/image XML](../health-codec/docs/imaging/ISMRMRD-XML.md) composes explicitly with native records using `health-codec/clinical/ismrmrd/xml`; it adds no backend or native runtime dependency.

[ISMRMRD HDF5 containers](../health-codec/docs/imaging/ISMRMRD-HDF5.md) (`health-codec-node/ismrmrd/hdf5`) use an explicitly selected existing Python/h5py process with bounded native VLEN allocations. No runtime installer or browser-native HDF5 claim.

[Established ISMRMRD raw MRI/physiology workers](../health-codec/docs/imaging/ISMRMRD.md) (`health-codec-node/ismrmrd`) provide typed binary-file/read-only TCP acquisition, trajectory, image, waveform and array data with no optional peers. HDF5 containers and newer Yardl MRD remain separate routes.

[NIfTI native file worker](../health-codec/docs/imaging/NIFTI.md) (`health-codec-node/nifti`) provides range reads, explicitly bounded built-in gzip and the same typed setup/getImaging/stream/.api workflow, without imaging SDK dependencies.

**Backends are opt-in.** This add-on has no mandatory third-party runtime dependencies. HTTP/TCP/UDP and public imports work without WebSocket, FFI, ZeroMQ or HDF5 runtimes. Install only the route you select; SDKs are never downloaded automatically. [Installation matrix, presence checks and isolated consumer proof](../health-codec/docs/start/BACKENDS.md). The demo defaults to HTTP; sockets require `sockets: true` and an explicit `ws` install.

`health-codec-node/openigtlink` adds a read-only image/volume/transform stream over the shared bounded TCP port, with no SDK or automatic source-control requests. [Guide](../health-codec/docs/imaging/OPENIGTLINK.md), [MRI/ultrasound map](../health-codec/docs/imaging/IMAGING.md), [owned source folder](src/integrations/openigtlink/README.md), [finite worker demo](examples/openigtlink-demo.mjs). Actual scanner/PLUS/Slicer and calibration acceptance remain pending.

For ordered clinical messages, `health-codec-node/hl7-v2` supplies bounded TCP/verified TLS links and adoption of host-authorized sockets, with explicit send outcomes and `.api.socket`. [HL7 core/ACK/transport guide](../health-codec/docs/clinical/HL7-V2.md), [owned integration folder](src/integrations/hl7-v2/README.md), [finite worker-hosted demo](examples/hl7-demo.mjs). No optional runtime dependency or automatic ACK/replay is added; site profiles, actual storage and clinical association remain host-owned.

[OYMotion gForce](../health-codec/docs/motion/OYMOTION.md), [Enophone](../health-codec/docs/eeg/ENOPHONE.md) and [Synchroni EEG/ECG](../health-codec/docs/eeg/SYNCHRONI.md) add nine typed model profiles. Each family owns its source folder. Actual SDK 5.23 synthetic playback passes; native helper omissions, vendor requirements and physical acceptance remain explicit. The common registry now has 42 models.

For model-specific setup with automatic descriptor/preset mapping, use `health-codec-node/profiles`: 11 EEG/EMG/ECG/biofeedback profiles across Neurosity, EmotiBit, BrainBit, Callibri, Unicorn and Mentalab Explore. [Model matrix, data contract and limits](../health-codec/docs/eeg/BRAINFLOW-PROFILES.md). [Profile coordinator](src/integrations/brainflow/profiles.mjs).

The [short workflow guide](../health-codec/docs/start/QUICKSTART.md) shows shared local/remote `start`, reads and streams. BrainFlow adds typed `describe`/`insertMarker` commands; LSL adds `describe`/`clockCorrection`. Full local `.api` access remains available, and hosts explicitly choose which commands remote clients may use.

For a few-line device registry, worker-hosted demo server and reusable HTTP/socket handlers, see [SERVER.md](../health-codec/docs/api/SERVER.md). The same remote handle vocabulary supports cloud clients and local BrainFlow/LSL pipelines; setup secrets and native sessions stay on the host.

![Senso](../health-codec/assets/icons/senso.svg) [Senso selected software baseline 4/4](../health-codec/docs/haptics/SENSO-SERVER.md):independent `/senso` native TCP/UDP, `/senso/device` common reads/finite driver controls, and `/senso/server` authenticated host-pinned registry. Per-audience metadata/output permission, raw data/clocks, worker timers and retained cross-session cleanup quarantine reuse the existing server/device owners.79 focused checks and offline strict HTTP driver-TCP/DK3-UDP proofs pass; no optional backend or unrelated radio is forced. BLE/DK3 finite timing-stop and physical/runtime acceptance remain gated.

[Teslasuit](src/integrations/teslasuit/README.md) has independently selected raw SDK, stream copier, SDK owner, finite local output, and read-only process/server entries. `health-codec-node/teslasuit/process` supplies the canonical device host from an application main thread or server worker; `health-codec-node/teslasuit/server` pins identity/audience/resources for HTTP/socket use. All native layers require an explicitly estimated Windows x64 ABI and optional Koffi; imports install/load no backend. Selected estimated software stages1–4 are complete; vendor ABI/quiescence/hardware remain gated.

For secure EMOTIV Cortex acquisition, use `health-codec-node/emotiv` with the independent main-package coordinator. [Setup, stream contracts and licensing](../health-codec/docs/eeg/EMOTIV.md), [Node transport](src/integrations/emotiv/README.md). The optional `ws` peer supplies certificate-verified WSS and can run acquisition/DSP in one worker. Real synthetic TLS/worker checks pass; live Launcher/headsets remain pending.

For earlier JSON NeuroSky / ThinkGear Connector, use `health-codec-node/neurosky` with `neuroskyDevice` from the main package. [Protocol, setup, native methods and limits](../health-codec/docs/eeg/NEUROSKY.md), [Node integration](src/integrations/neurosky/README.md). Loopback TCP and real acquisition/filter workers are tested with synthetic data; actual vendor service/headsets remain pending.

For Pupil Labs Neon, `health-codec-node/neon` supplies explicit RTSP/UDP, status WebSocket and time echo for the main typed common handles. [Guide](../health-codec/docs/motion/NEON.md), [Node sources and limits](src/integrations/neon/README.md). Eight actual synthetic network/worker checks pass; physical Companion/glasses remain pending.

For Pupil Core, `health-codec-node/pupil-core` dynamically loads the optional `zeromq`6.8 peer for strict controls and multipart streams. [Guide](../health-codec/docs/motion/PUPIL-CORE.md), [driver](src/integrations/pupil-core/README.md), [minimal runnable example](examples/pupil-core.mjs). Seven actual synthetic network/worker checks pass; hardware/application acceptance remains pending.

Native implementations are grouped by integration: [LSL](src/integrations/lsl/README.md) and [BrainFlow](src/integrations/brainflow/README.md). Shared process/session ownership and gateway code remain in `src/`. Public imports remain stable. The [main repository map](../health-codec/docs/reference/INTEGRATIONS.md) includes their protocols and source pointers.

Optional native acquisition and local gateway for the independent health-codec API. Node 22+; select Koffi 3.3.3 for FFI and ws 8.22.0 for sockets separately. No old device-decoder/Graphscript runtime and no cloud accounts. This package is private/unpublished; it does not ship SDK binaries.

For typed common `setup`/getters/streaming, import `brainFlowDevice` or `lslDevice`
from `health-codec-node/api`. The [common local guide](../health-codec/docs/api/LOCAL-API.md)
documents explicit presets/row selection, native clocks, retained raw batches and
cleanup reports. Native inlet/outlet/board method types are distinct. The new
binding checks exercise real synthetic native SDKs and a shipped-worker gateway
harness; no physical hardware compatibility is inferred.

The full API, clocks, formats, limits and evidence are in [BRIDGES.md](../health-codec/docs/api/BRIDGES.md). The main health-codec package keeps zero runtime dependencies. This sibling package owns native processes; the browser client uses a module worker.

</details>
