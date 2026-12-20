# Apple native haptics / AHAP patterns

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/APPLE-HAPTICS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**AHAP files, Core Haptics, UIKit, WatchKit, AppKit and controller hosts**

Typed JavaScript/Swift host sources and synthetic checks. Apple compilation, pairing and physical output pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Build the selected Apple target with health-codec-apple-haptics or supply a compatible host.

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · Device status and controls. Expand the other options below for their setup and examples.

### Device status and controls · `appleHapticsDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/APPLE-HAPTICS.md) for the accepted values.

`options` uses `AppleHapticsOptions { bridge }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { appleHapticsDevice } from 'health-codec/local/apple-haptics';

const sensor = appleHapticsDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `appleHapticsDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('prepare', input)`, `device.command('play', input)`, `device.command('stop', input)`, `device.command('pause', input)`, `device.command('resume', input)`, `device.command('seek', input)`, `device.command('configure', input)`, `device.command('sendParameters', input)`, `device.command('scheduleCurve', input)`, `device.command('releasePlayer', input)`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `prepare`, `command`, `play`, `stop`, `close` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `session`, `generation`, `capabilities` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>uikitFeedbackDevice · Device status and controls · health-codec/local/apple-uikit</summary>

### Device status and controls · `uikitFeedbackDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/APPLE-HAPTICS.md) for the accepted values.

`options` uses `UIKitFeedbackOptions { bridge }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { uikitFeedbackDevice } from 'health-codec/local/apple-uikit';

const sensor = uikitFeedbackDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `uikitFeedbackDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('play', input)`, `device.command('prepare', input)`, `device.command('release', input)`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `prepare`, `play`, `release`, `snapshot`, `close` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `session`, `capabilities` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

</details>

<details>
<summary>watchKitFeedbackDevice · Device status and controls · health-codec/local/apple-watchkit</summary>

### Device status and controls · `watchKitFeedbackDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/APPLE-HAPTICS.md) for the accepted values.

`options` uses `WatchKitFeedbackOptions { bridge }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { watchKitFeedbackDevice } from 'health-codec/local/apple-watchkit';

const sensor = watchKitFeedbackDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `watchKitFeedbackDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('play', input)`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `snapshot`, `close` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `session`, `capabilities`, `state`, `nativeTimeMs` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

</details>

<details>
<summary>appKitFeedbackDevice · Device status and controls · health-codec/local/apple-appkit</summary>

### Device status and controls · `appKitFeedbackDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/APPLE-HAPTICS.md) for the accepted values.

`options` uses `AppKitFeedbackOptions { bridge }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { appKitFeedbackDevice } from 'health-codec/local/apple-appkit';

const sensor = appKitFeedbackDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `appKitFeedbackDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('play', input)`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `snapshot`, `close` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `session`, `capabilities`, `state` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

</details>

<details>
<summary>gameControllerHapticsDevice · Device status and controls · health-codec/local/apple-gamecontroller</summary>

### Device status and controls · `gameControllerHapticsDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/APPLE-HAPTICS.md) for the accepted values.

`options` uses `GameControllerHapticsOptions { bridge, target }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  gameControllerHapticsDevice,
} from 'health-codec/local/apple-gamecontroller';

const sensor = gameControllerHapticsDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `gameControllerHapticsDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('prepare', input)`, `device.command('play', input)`, `device.command('stop', input)`, `device.command('pause', input)`, `device.command('resume', input)`, `device.command('seek', input)`, `device.command('configure', input)`, `device.command('sendParameters', input)`, `device.command('scheduleCurve', input)`, `device.command('releasePlayer', input)`, `device.command('snapshot')` |
| `device.api` | `discover`, `connection` |
| `device.api.connection()` | `profile`, `close`, `play`, `stop`, `prepare`, `command` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `session`, `generation`, `capabilities` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

</details>

<!-- end overview -->

Owner: [integration.json](integration.json). Guide: [../../../APPLE-HAPTICS.md](../../../docs/haptics/APPLE-HAPTICS.md).

`health-codec/files/ahap` independently selects the native AHAP reader/writer. `health-codec/local/apple-haptics` selects typed Core Haptics access and the common `appleHapticsDevice` factory. `json.ts` is one private own-data serializer for both routes. Native source is a separate optional [Swift package](../../../../health-codec-apple-haptics/README.md);no SDK/backend is a core dependency. Native compilation/output remains unverified. UIKit,WatchKit,AppKit and GameController selected source adapters are implemented;Apple cross-route source review is complete;actual native acceptance remains priority1,last.

`health-codec/local/apple-uikit` independently selects UIKit cues with `uikitFeedbackDevice`. It does not select Core Haptics or AHAP. [UIKit guide](../../../docs/haptics/APPLE-UIKIT.md).

`health-codec/local/apple-watchkit` independently selects WatchKit cues with `watchKitFeedbackDevice` and the shared discrete-cue owner. [WatchKit guide](../../../docs/haptics/APPLE-WATCHKIT.md). Watch and optional phone relay targets have no Core Haptics/UIKit dependencies.

`health-codec/local/apple-appkit` selects AppKit cues with `appKitFeedbackDevice`;the independent Swift product retains native synchronous alignment-filter/performer access. [AppKit guide](../../../docs/haptics/APPLE-APPKIT.md).

`health-codec/local/apple-gamecontroller` owns exact reported controller/locality haptics through `gameControllerHapticsDevice`,with passive inventory and canonical Core player controls. [GameController guide](../../../docs/haptics/APPLE-GAMECONTROLLER.md).

[Apple source review](../../../docs/haptics/APPLE-FINAL.md) records the selected five-route baseline,shared lifecycle fixes and remaining native acceptance.

<!-- generated driver guide -->

## Apple haptics

![Apple haptics pattern](../../../assets/icons/apple-haptics.svg)

Priority 10, platform route 5 of 8 **selected source baseline complete;native acceptance pending**. The independent AHAP codec and optional Core Haptics JavaScript/Swift bridge source are implemented. Apple SDK compilation and actual output remain unverified. The independently selected [UIKit feedback](../../../docs/haptics/APPLE-UIKIT.md) JS/Swift source is implemented;[WatchKit](../../../docs/haptics/APPLE-WATCHKIT.md) watch/phone-relay source is also implemented;[AppKit](../../../docs/haptics/APPLE-APPKIT.md) performer/alignment source is implemented;[GameController localities](../../../docs/haptics/APPLE-GAMECONTROLLER.md) source is implemented;[cross-route source review is complete](../../../docs/haptics/APPLE-FINAL.md). The file entry below never plays an actuator or opens an audio resource and needs no Apple SDK, HealthKit, Capacitor, account or backend.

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

[UIKit feedback](../../../docs/haptics/APPLE-UIKIT.md) now has an independently selected JS adapter and Swift product;native UIKit compilation/output remains unverified. [WatchKit](../../../docs/haptics/APPLE-WATCHKIT.md) watch/phone-relay source is implemented. [AppKit](../../../docs/haptics/APPLE-APPKIT.md) source is implemented. [GameController localities](../../../docs/haptics/APPLE-GAMECONTROLLER.md) source is implemented. [Apple cross-route source review](../../../docs/haptics/APPLE-FINAL.md) is complete. Next:Android/Wear. No native builds or physical acceptance have been performed on this Windows host. Mac/Xcode builds, actual output, settings/app-state behavior, interruptions, latency and watch sensor interaction remain priority 1, last.

Owned pointers: [integration.json](integration.json), [source snapshots](source.json), [audit](../../../evidence/audits/apple-haptics-audit.json). This is an independent implementation from public Apple specifications; no Apple SDK or sample source is bundled.
