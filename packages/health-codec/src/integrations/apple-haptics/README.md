# Apple native haptics / AHAP patterns

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/APPLE-HAPTICS.md) · [API reference and types](#api-reference-and-types)

**Check haptic support and play a supported feedback pattern.** Use the matching Apple app bridge for the device. Pattern files require a compatible player.

**External resources** · [Apple haptics API](https://developer.apple.com/documentation/corehaptics/representing-haptic-patterns-in-ahap-files)

<details>
<summary>Supported formats and testing limits</summary>

AHAP files, Core Haptics, UIKit, WatchKit, AppKit and controller hosts

Typed JavaScript/Swift host sources and synthetic checks. Apple compilation, pairing and physical output pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Core Haptics patterns](#setup) | Device status and controls · Core | Check support, send commands |
| [iPhone interface feedback](#option-1) | Device status and controls · Core | Check support, send commands |
| [Apple Watch feedback](#option-2) | Device status and controls · Core | Check support, send commands |
| [Mac interface feedback](#option-3) | Device status and controls · Core | Check support, send commands |
| [A connected game controller](#option-4) | Device status and controls · Core | Check support, send commands |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Check the device before sending feedback](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Build the selected Apple target with health-codec-apple-haptics or supply a compatible host.

### Profile or device status · Device status and controls · `appleHapticsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/APPLE-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `bridge`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { appleHapticsDevice } from 'health-codec/local/apple-haptics';

export async function runSensor({ options }) {
  const sensor = appleHapticsDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `session`, `generation`, `capabilities`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `session`, `generation`, `capabilities` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('prepare', input)`, `device.command('play', input)`, `device.command('stop', input)`, `device.command('pause', input)`, `device.command('resume', input)`, `device.command('seek', input)`, `device.command('configure', input)`, `device.command('sendParameters', input)`, `device.command('scheduleCurve', input)`, `device.command('releasePlayer', input)`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `prepare`, `command`, `play`, `stop`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `appleHapticsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>iPhone interface feedback · Device status and controls · Core · uikitFeedbackDevice</summary>

### Profile or device status · Device status and controls · `uikitFeedbackDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/APPLE-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `bridge`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { uikitFeedbackDevice } from 'health-codec/local/apple-uikit';

export async function runSensor({ options }) {
  const sensor = uikitFeedbackDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `session`, `capabilities`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `session`, `capabilities` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('play', input)`, `device.command('prepare', input)`, `device.command('release', input)`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `prepare`, `play`, `release`, `snapshot`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `uikitFeedbackDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Apple Watch feedback · Device status and controls · Core · watchKitFeedbackDevice</summary>

### Profile or device status · Device status and controls · `watchKitFeedbackDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/APPLE-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `bridge`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { watchKitFeedbackDevice } from 'health-codec/local/apple-watchkit';

export async function runSensor({ options }) {
  const sensor = watchKitFeedbackDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `session`, `capabilities`, `state`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `session`, `capabilities`, `state`, `nativeTimeMs` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('play', input)`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `snapshot`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `watchKitFeedbackDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Mac interface feedback · Device status and controls · Core · appKitFeedbackDevice</summary>

### Profile or device status · Device status and controls · `appKitFeedbackDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/APPLE-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `bridge`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { appKitFeedbackDevice } from 'health-codec/local/apple-appkit';

export async function runSensor({ options }) {
  const sensor = appKitFeedbackDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `session`, `capabilities`, `state`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `session`, `capabilities`, `state` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('play', input)`, `device.command('snapshot')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `snapshot`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `appKitFeedbackDevice`](#api-4)

</details>

<a name="option-4"></a>

<details>
<summary>A connected game controller · Device status and controls · Core · gameControllerHapticsDevice</summary>

### Profile or device status · Device status and controls · `gameControllerHapticsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/APPLE-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `bridge`, `target`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  gameControllerHapticsDevice,
} from 'health-codec/local/apple-gamecontroller';

export async function runSensor({ options }) {
  const sensor = gameControllerHapticsDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getProfile();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `profile`. Look for `session`, `generation`, `capabilities`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `session`, `generation`, `capabilities` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('prepare', input)`, `device.command('play', input)`, `device.command('stop', input)`, `device.command('pause', input)`, `device.command('resume', input)`, `device.command('seek', input)`, `device.command('configure', input)`, `device.command('sendParameters', input)`, `device.command('scheduleCurve', input)`, `device.command('releasePlayer', input)`, `device.command('snapshot')` |
| `device.api` | `discover`, `connection` |
| `device.api.connection()` | `profile`, `close`, `play`, `stop`, `prepare`, `command` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

#### Device commands

Request `snapshot` through the shared command API.

~~~js
const response = await device.command('snapshot');
console.log(response);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `gameControllerHapticsDevice`](#api-5)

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

Priority 10, platform route 5 of 8 **selected source baseline complete; native acceptance pending**. The independent AHAP codec and optional Core Haptics JavaScript/Swift bridge source are implemented. Apple SDK compilation and actual output remain unverified. The independently selected [UIKit feedback](../../../docs/haptics/APPLE-UIKIT.md) JS/Swift source is implemented; [WatchKit](../../../docs/haptics/APPLE-WATCHKIT.md) watch/phone-relay source is also implemented; [AppKit](../../../docs/haptics/APPLE-APPKIT.md) performer/alignment source is implemented; [GameController localities](../../../docs/haptics/APPLE-GAMECONTROLLER.md) source is implemented; [cross-route source review is complete](../../../docs/haptics/APPLE-FINAL.md). The file entry below never plays an actuator or opens an audio resource and needs no Apple SDK, HealthKit, Capacitor, account or backend.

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

[UIKit feedback](../../../docs/haptics/APPLE-UIKIT.md) now has an independently selected JS adapter and Swift product; native UIKit compilation/output remains unverified. [WatchKit](../../../docs/haptics/APPLE-WATCHKIT.md) watch/phone-relay source is implemented. [AppKit](../../../docs/haptics/APPLE-APPKIT.md) source is implemented. [GameController localities](../../../docs/haptics/APPLE-GAMECONTROLLER.md) source is implemented. [Apple cross-route source review](../../../docs/haptics/APPLE-FINAL.md) is complete. Next:Android/Wear. No native builds or physical acceptance have been performed on this Windows host. Mac/Xcode builds, actual output, settings/app-state behavior, interruptions, latency and watch sensor interaction remain priority 1, last.

Owned pointers: [integration.json](integration.json), [source snapshots](source.json), [audit](../../../evidence/audits/apple-haptics-audit.json). This is an independent implementation from public Apple specifications; no Apple SDK or sample source is bundled.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Core Haptics patterns · Device status and controls · Core · appleHapticsDevice

`health-codec/local/apple-haptics` · [Type declarations](../../../dist/local/apple-haptics.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `appleHapticsDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('prepare', input)` | Check `status` before using the command’s `data`. |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stop', input)` | Check `status` before using the command’s `data`. |
| `await device.command('pause', input)` | Check `status` before using the command’s `data`. |
| `await device.command('resume', input)` | Check `status` before using the command’s `data`. |
| `await device.command('seek', input)` | Check `status` before using the command’s `data`. |
| `await device.command('configure', input)` | Check `status` before using the command’s `data`. |
| `await device.command('sendParameters', input)` | Check `status` before using the command’s `data`. |
| `await device.command('scheduleCurve', input)` | Check `status` before using the command’s `data`. |
| `await device.command('releasePlayer', input)` | Check `status` before using the command’s `data`. |
| `await device.command('snapshot')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `profile`, `prepare`, `command`, `play`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof appleHapticsDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof appleHapticsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

<a name="api-2"></a>

<details>
<summary>iPhone interface feedback · Device status and controls · Core · uikitFeedbackDevice</summary>

`health-codec/local/apple-uikit` · [Type declarations](../../../dist/local/apple-uikit.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `uikitFeedbackDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('prepare', input)` | Check `status` before using the command’s `data`. |
| `await device.command('release', input)` | Check `status` before using the command’s `data`. |
| `await device.command('snapshot')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `profile`, `prepare`, `play`, `release`, `snapshot`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof uikitFeedbackDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof uikitFeedbackDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

</details>

<a name="api-3"></a>

<details>
<summary>Apple Watch feedback · Device status and controls · Core · watchKitFeedbackDevice</summary>

`health-codec/local/apple-watchkit` · [Type declarations](../../../dist/local/apple-watchkit.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `watchKitFeedbackDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('snapshot')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `profile`, `play`, `snapshot`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof watchKitFeedbackDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof watchKitFeedbackDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Mac interface feedback · Device status and controls · Core · appKitFeedbackDevice</summary>

`health-codec/local/apple-appkit` · [Type declarations](../../../dist/local/apple-appkit.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `appKitFeedbackDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('snapshot')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `profile`, `play`, `snapshot`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof appKitFeedbackDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof appKitFeedbackDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

</details>

<a name="api-5"></a>

<details>
<summary>A connected game controller · Device status and controls · Core · gameControllerHapticsDevice</summary>

`health-codec/local/apple-gamecontroller` · [Type declarations](../../../dist/local/apple-gamecontroller.d.ts) · [Setup example](#option-4)

| Call | What you get |
| --- | --- |
| `gameControllerHapticsDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('prepare', input)` | Check `status` before using the command’s `data`. |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stop', input)` | Check `status` before using the command’s `data`. |
| `await device.command('pause', input)` | Check `status` before using the command’s `data`. |
| `await device.command('resume', input)` | Check `status` before using the command’s `data`. |
| `await device.command('seek', input)` | Check `status` before using the command’s `data`. |
| `await device.command('configure', input)` | Check `status` before using the command’s `data`. |
| `await device.command('sendParameters', input)` | Check `status` before using the command’s `data`. |
| `await device.command('scheduleCurve', input)` | Check `status` before using the command’s `data`. |
| `await device.command('releasePlayer', input)` | Check `status` before using the command’s `data`. |
| `await device.command('snapshot')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `discover`, `connection` |
| `device.api.connection()` | Connection members · `profile`, `close`, `play`, `stop`, `prepare`, `command` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof gameControllerHapticsDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof gameControllerHapticsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

</details>

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
