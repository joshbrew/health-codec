# Apple native haptics / AHAP patterns

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../APPLE-HAPTICS.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**AHAP files, Core Haptics, UIKit, WatchKit, AppKit and controller hosts**

Typed JavaScript/Swift host sources and synthetic checks. Apple compilation, pairing and physical output pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { appleHapticsDevice } from "health-codec/local/apple-haptics"
import { uikitFeedbackDevice } from "health-codec/local/apple-uikit"
import { watchKitFeedbackDevice } from "health-codec/local/apple-watchkit"
import { appKitFeedbackDevice } from "health-codec/local/apple-appkit"
import { gameControllerHapticsDevice } from "health-codec/local/apple-gamecontroller"
~~~

<!-- end overview -->

Owner: [integration.json](integration.json). Guide: [../../../APPLE-HAPTICS.md](../../../APPLE-HAPTICS.md).

`health-codec/files/ahap` independently selects the native AHAP reader/writer. `health-codec/local/apple-haptics` selects typed Core Haptics access and the common `appleHapticsDevice` factory. `json.ts` is one private own-data serializer for both routes. Native source is a separate optional [Swift package](../../../../health-codec-apple-haptics/README.md);no SDK/backend is a core dependency. Native compilation/output remains unverified. UIKit,WatchKit,AppKit and GameController selected source adapters are implemented;Apple cross-route source review is complete;actual native acceptance remains priority1,last.

`health-codec/local/apple-uikit` independently selects UIKit cues with `uikitFeedbackDevice`. It does not select Core Haptics or AHAP. [UIKit guide](../../../APPLE-UIKIT.md).

`health-codec/local/apple-watchkit` independently selects WatchKit cues with `watchKitFeedbackDevice` and the shared discrete-cue owner. [WatchKit guide](../../../APPLE-WATCHKIT.md). Watch and optional phone relay targets have no Core Haptics/UIKit dependencies.

`health-codec/local/apple-appkit` selects AppKit cues with `appKitFeedbackDevice`;the independent Swift product retains native synchronous alignment-filter/performer access. [AppKit guide](../../../APPLE-APPKIT.md).

`health-codec/local/apple-gamecontroller` owns exact reported controller/locality haptics through `gameControllerHapticsDevice`,with passive inventory and canonical Core player controls. [GameController guide](../../../APPLE-GAMECONTROLLER.md).

[Apple source review](../../../APPLE-FINAL.md) records the selected five-route baseline,shared lifecycle fixes and remaining native acceptance.

<!-- generated driver guide -->

## Apple haptics

![Apple haptics pattern](../../../assets/icons/apple-haptics.svg)

Priority 10, platform route 5 of 8 **selected source baseline complete;native acceptance pending**. The independent AHAP codec and optional Core Haptics JavaScript/Swift bridge source are implemented. Apple SDK compilation and actual output remain unverified. The independently selected [UIKit feedback](../../../APPLE-UIKIT.md) JS/Swift source is implemented;[WatchKit](../../../APPLE-WATCHKIT.md) watch/phone-relay source is also implemented;[AppKit](../../../APPLE-APPKIT.md) performer/alignment source is implemented;[GameController localities](../../../APPLE-GAMECONTROLLER.md) source is implemented;[cross-route source review is complete](../../../APPLE-FINAL.md). The file entry below never plays an actuator or opens an audio resource and needs no Apple SDK, HealthKit, Capacitor, account or backend.

```ts
import { readAhap, writeAhap } from 'health-codec/files/ahap';

const pattern = readAhap(await selectedFile.text());
console.log(pattern.raw.Pattern, pattern.summary, pattern.issues);
const originalFile = pattern.rawText; // exact supplied text
const nativeJson = writeAhap(pattern.raw); // own-data AHAP JSON
```

Use this synchronous codec in a module worker when importing larger patterns. It starts no worker itself and can be imported by browsers, Node, server workers and mobile webviews. Only this selected module is needed. Filesystem access, HTTP, permission checks and any future native playback belong to the host. `EventWaveformPath` is an opaque string; inspecting untrusted patterns must not authorize resource access.

## Native JSON and hints

`raw` offers concrete optional native fields for events, event parameters, dynamic parameters, curves and curve points, together with open identifier strings and JSON extension fields. Optional fields represent actual omission; the codec fills no defaults. The reader freezes parsed arrays/objects and uses null-prototype dictionaries. `rawText` retains whitespace, escapes and lexical number spellings. Writing preserves the JSON tree and negative zero, but reformats whitespace/numbers. It never invokes `toJSON` or accessors, drops `undefined`, sorts events, deduplicates paths or clamps numeric values. Explicit undefined, sparse arrays, cycles and other non-JSON values are rejected.

Supported inspection fields include all four documented event kinds; all ten event parameter identifiers; all twelve dynamic parameter identifiers; custom audio paths; waveform loop/envelope flags; and scheduled dynamic parameters/curves. Curves keep their native point order and times. Unknown identifiers, wrapper entries, metadata and extra JSON fields survive. Unknown fields are retained rather than interpreted.

`Time` and `Duration` retain seconds. A curve point's `Time` is relative to the curve start. Envelope parameter values such as `AttackTime` are normalized values; they must not be treated as seconds. Parameter values and event timing remain exactly as parsed, including values outside documented ranges. The codec reports bounded advisories for selected missing fields, unknown identifiers, out-of-range values, ambiguous wrappers and decreasing curve-point times. These advisories are **not native playback approval**. Apple's loader can apply defaults, clamp values or reject a file. Device capabilities and OS availability still govern playback. See [Apple's AHAP reference](https://developer.apple.com/documentation/corehaptics/representing-haptic-patterns-in-ahap-files) and [native pattern keys](https://developer.apple.com/documentation/corehaptics/chhapticpattern/key).

`AhapError.code` is `input`, `format` or `capacity`. Errors and issue records expose fixed codes/field names and numeric indexes, without echoing source contents or asset paths. Byte inputs require valid UTF-8; BOM-prefixed JSON is rejected consistently with string input. Duplicate JSON keys, unsafe integers and nonfinite numbers fail instead of silently losing data. Both readers and writers enforce byte, JSON-value, nesting, entry, total curve-point and retained-issue budgets. Default limits: 1 MiB, 100000 JSON keys/values, depth 32, 4096 entries, 16384 total points and 256 issues. Hard ceilings and options are documented in `AhapLimits`. `issuesTruncated` records suppressed advisories, including a zero issue budget. Limits bound one synchronous call; cancellation and streaming are not advertised.

## Native route map

| Route | Native access and relevant differences | Setup to preserve |
| --- | --- | --- |
| Core Haptics | Custom haptic/audio patterns; advanced players offer pause/resume/seek/loop and completion handling. | Native app/framework, runtime haptic/audio capability query, owned engine/player/resources, actual OS availability, interruption/reset recovery. |
| UIKit | Impact, notification, selection and canvas feedback generators. | Native app/UI lifecycle, supported generator/style/OS capabilities, discrete cue receipts; canvas APIs have separate availability. |
| WatchKit | Named Apple Watch cues through `WKInterfaceDevice.play`. | Watch app, active app state or permitted workout background context, settings and rate limits. A named `stop` cue is **not** a cancellation API. |
| AppKit | Force Touch trackpad feedback through a performer. | Native macOS host, current input device/preferences, native pattern and performance-time choices. |
| GameController | Controller haptic localities and Core Haptics engines. | Supported connected controller/locality, capability queries and resource ownership; separate from browser Gamepad/WebXR access. |

Core Haptics availability does not establish a built-in actuator on every Mac, iPad or other supported OS. Query hardware capabilities at runtime. The future bridge must preserve advanced player controls and original native errors/callbacks; it must not substitute fire-and-forget playback for stoppable ownership. See [Core Haptics](https://developer.apple.com/documentation/corehaptics) and [advanced players](https://developer.apple.com/documentation/corehaptics/chhapticadvancedpatternplayer).

For controllers, use `GCDeviceHaptics.supportedLocalities`: an engine's device-level `supportsHaptics` is not a controller capability test. Keep locality engines independently addressable. See [controller haptics](https://developer.apple.com/documentation/gamecontroller/gcdevicehaptics). UIKit's [canvas generator](https://developer.apple.com/documentation/uikit/uicanvasfeedbackgenerator) and newer view/location-aware feedback methods must retain their actual OS requirements rather than being silently flattened to a earlier impact style.

WatchKit has important acquisition constraints: background cues generally require an active workout session, rapid replacement imposes a native delay, and haptics temporarily pause HealthKit heart-rate gathering. The adapter must expose this interaction rather than silently interrupt a biofeedback pipeline. See [WatchKit playback](https://developer.apple.com/documentation/watchkit/wkinterfacedevice/play(_:)). AppKit feedback is intended to accompany user actions; retain its native timing/preferences through the [feedback performer](https://developer.apple.com/documentation/appkit/nshapticfeedbackperformer).

## Remaining work and evidence

The independently selected `health-codec/local/apple-haptics` now provides `connectAppleHaptics`, `appleHapticsDevice` and `createWebKitCoreHapticsBridge`. The [optional Swift host](../../../../health-codec-apple-haptics/README.md) owns a reusable engine, advanced players, allowlisted audio and passive native completion/stopped/reset callbacks on a serial queue. Setup constructs no physical output. Typed controls preserve native seconds, player generations, configuration, dynamic parameters, curves, snapshots, attributes and NSError diagnostics. Close/abort/deadlines retain ownership through late native work; resets invalidate old handles without automatic replay.

```ts
import {
  connectAppleHaptics,
  createWebKitCoreHapticsBridge,
} from 'health-codec/local/apple-haptics';

// The Apple app installs the optional Swift host first; this import installs no backend.
const haptics = await connectAppleHaptics({
  bridge: createWebKitCoreHapticsBridge(window),
});
const player = await haptics.prepare({ ahap: pattern.raw });
await haptics.play(player);
await haptics.stop(player);
await haptics.close();
```

The host guide includes common device commands, origin/frame restrictions, native lifecycle forwarding, audio resource limits and callback overflow/sequence behavior. Core imports do not include the Swift package or an Apple SDK. Node/server hosts can provide the same typed request/subscription interface through their own optional native endpoint; this entry does not claim a Node Apple runtime or install one.

[UIKit feedback](../../../APPLE-UIKIT.md) now has an independently selected JS adapter and Swift product;native UIKit compilation/output remains unverified. [WatchKit](../../../APPLE-WATCHKIT.md) watch/phone-relay source is implemented. [AppKit](../../../APPLE-APPKIT.md) source is implemented. [GameController localities](../../../APPLE-GAMECONTROLLER.md) source is implemented. [Apple cross-route source review](../../../APPLE-FINAL.md) is complete. Next:Android/Wear. No native builds or physical acceptance have been performed on this Windows host. Mac/Xcode builds, actual output, settings/app-state behavior, interruptions, latency and watch sensor interaction remain priority 1, last.

Owned pointers: [integration.json](../../../src/integrations/apple-haptics/integration.json), [source snapshots](../../../src/integrations/apple-haptics/source.json), [audit](../../../apple-haptics-audit.json). This is an independent implementation from public Apple specifications; no Apple SDK or sample source is bundled.
