# Haptics integration candidates

Inventory reviewed 2026-11-01;Ultraleap entry updated 2026-11-04. **22 candidates in 4 groups**. Research inventory,not device support. Work state and order belong to [priority10 in the numbered queue](health-codec-priority-queue.md). No native SDK,driver,mobile plugin or gateway is installed by this inventory.

Source data: `health-codec-integration-backlog.json#haptics_candidate_inventory`. Candidate IDs and groups are distinct from supported runtime integration IDs.

## Browser,mobile and platform haptics

| Candidate | Route / contract boundary |
| --- | --- |
| **Gamepad output** | Browser actuators,including dual/trigger effects only where reported;exact browser/controller capability and promise result require audit. [developer source 1](https://w3c.github.io/gamepad/) |
| **WebXR input haptics** | XR input gamepad actuator capabilities;session and actuator ownership separate from ordinary controller discovery. [developer source 1](https://www.w3.org/TR/webxr-gamepads-module-1/) |
| **Web Vibration** | Pattern/cancel API with browser/device/activation limits;no per-actuator amplitude or measured-output guarantee. [developer source 1](https://www.w3.org/TR/vibration/) |
| **Capacitor Haptics** | Optional mobile plugin;impact/notification/selection/vibration may resolve on incapable hardware without physical output. [developer source 1](https://capacitorjs.com/docs/apis/haptics) |
| **Apple native haptics** | Core Haptics and platform-specific UIKit/watch APIs require separate native capability/lifecycle audits;not HealthKit sensor access. [developer source 1](https://developer.apple.com/documentation/corehaptics) |
| **Android and Wear haptics** | Native VibrationEffect/VibratorManager,versioned capabilities/amplitude/envelopes and device-specific fallback semantics. [developer source 1](https://developer.android.com/develop/ui/views/haptics/haptics-apis) |
| **Windows input haptics** | InputHapticsManager-compatible devices;exact WinRT ABI/capabilities and optional host route to audit. [developer source 1](https://learn.microsoft.com/en-us/windows/apps/develop/input/haptics) |
| **Meta/OpenXR haptic rendering** | Original C/C++ rendering SDK;renderer and physical runtime backend are distinct. Native/WASM/license/version audit before any implementation. [developer source 1](https://github.com/facebook/meta-haptics-sdk) |

## Wearable and local actuator haptics

| Candidate | Route / contract boundary |
| --- | --- |
| **bHaptics** | Public SDK/JS route;per-model actuator maps,player/network ownership and stop/ack semantics require exact audit. [developer source 1](https://docs.bhaptics.com/sdk/) |
| **SenseGlove** | Native Core API/SenseCom;Nova/DK capabilities differ. Force and vibration remain distinct channels. [developer source 1](https://senseglove.gitlab.io/SenseGloveDocs/index.html) |
| **WEART** | Vendor SDK entry points;TouchDIVER variants and G1/Pro split. Contact/force/thermal units and lifecycle require separate contracts. [developer source 1](https://weart.it/developer-guide/) |
| **MANUS** | Native glove/skeleton identity and finger power/stop semantics;not every tracking glove supports the same actuator set. [developer source 1](https://docs.manus-meta.com/latest/Plugins/SDK/C%2B%2B/SDK%20Client/) |
| **HaptX** | [Selected public ROS baseline4/4](../packages/health-codec/docs/haptics/HAPTX.md):14 typed records,six message families,common getters,optional rclnodejs process and authenticated typed browser/HTTP registry. Graph/per-message GIDs,bounded credits,domain quarantine and cleanup reviewed with synthetic ROS API clients. Actual ROS/driver/model acceptance remains;proprietary C++/engine SDK and pneumatic contracts require authorized documentation. [Vendor feature source](https://haptx.com/tech/),[research ROS2 definitions](https://github.com/NU-Haptics-Lab/haptx_interfaces/tree/7b75c2d4a8bb7d4b0161f771124d390bf11e2731) |
| **Actronika Skinetic** | [Stages1,2,4 and finite portion of3](../packages/health-codec/docs/haptics/ACTRONIKA.md):pinned1.6.1 contracts,passive supplied host,full-field finite controls and authenticated worker registry. Read-only reserved status preserves terminal data;exact SDK-global log audience and resource/cleanup policy are checked. Native SDK loader remains documentation-gated;overall route partial-gated,selected wearable count5/9 unchanged. [Pinned vendor wrapper](https://gitlab.com/skinetic/examples/mod-template/-/blob/128ecff0e2437643dcf7293338ac7d73970f402e/Skinetic/SkineticSDK.cs) |
| **Teslasuit** | [Stages1–2/4](../packages/health-codec/docs/haptics/TESLASUIT.md):138 public C declarations,14 copied records and selected passive common host across9 callback families. Exact native availability/64-bit samples,private UUID/version/mode checks,bounded callbacks/shared producer cleanup;BIA attach-only. Native SDK/backend/output and final review remain. [Vendor C reference](https://documentation.teslasuit.io/docs/apis/c/core/ts-types) |
| **Senso** | Official developer SDK entry located through search;exact model/transport/actuator contract remains pending. [developer source 1](https://senso.me/dev) |
| **Buttplug / Intiface** | Explicit local actuator gateway and JS/TS bindings;per-device capabilities,feature identity,protocol/version and ownership require audit. [developer source 1](https://buttplug.io/) |

## Force-feedback hardware

| Candidate | Route / contract boundary |
| --- | --- |
| **Haply** | Versioned Inverse SDK/service HTTP discovery/WebSocket. State updates can require force commands;do not advertise passive reads or browser hard realtime. [developer source 1](https://docs.haply.co/inverseSDK/3.4.x/) |
| **Force Dimension** | Native Haptic/Robotic SDK;servo loop stays in native host with explicit control mode,units,limits and acknowledged stop. [developer source 1](https://www.forcedimension.com/software/sdk) |
| **3D Systems OpenHaptics** | Touch/Touch X/Phantom families through optional native SDK;retain scheduler/servo/capability semantics. [developer source 1](https://www.3dsystems.com/haptics-devices/openhaptics) |
| **Novint Falcon / libnifalcon** | Original open-source native driver;USB/libusb/firmware/version/license and local servo ownership require audit. [developer source 1](https://github.com/libnifalcon/libnifalcon) |

## Mid-air ultrasound haptics

| Candidate | Route / contract boundary |
| --- | --- |
| **Ultraleap STRATOS / HDK-REC192** | [SDK 4 HDK-REC192 monitoring](../packages/health-codec/docs/haptics/ULTRALEAP-HAPTICS-SERVER.md) is complete through stage 4/4. STRATOS SDK 2 access, managed emission and physical acceptance remain gated. |

## API and runtime rules

- Keep one canonical native .api and common capability/play/stop handles only where the native contract supports them;preserve native patterns,actuator identities,units,clocks,status and errors.
- Model vibration,force,torque,thermal,electrotactile and mid-air output separately;normalized intensity is not a universal physical stimulus or medical dose.
- Typed receipts must distinguish accepted/completed/preempted/unsupported according to native evidence;API resolution alone never proves physical output.
- No output on import,registration,connection,login or sensor observation. Actuation requires an explicit selected device/operation and host policy.
- Bound command duration,amplitude/native units,queue and ownership using the documented device contract;implement stop/watchdog/close acknowledgments where available and expose uncertainty when they are not.
- Keep force-servo and ultrasound scheduling in optional native/worker hosts;browser or HTTP dispatch does not establish a hard realtime loop.
- Use the existing canonical wire/server operation grants;do not add a second transport data format or implicitly expose arbitrary actuator commands to remote clients.
- Native SDKs,gateways,mobile plugins and firmware remain separately supplied,lazy and optional;no mandatory downloads for unrelated users.
- Pair sensor input and feedback through explicit application logic;HRV/EEG readings do not themselves authorize actuator output. Preserve separate source and device identities.
- Audit exact model/API version,capabilities,license,platform and runtime availability before implementation. Physical acceptance remains priority1,last.
