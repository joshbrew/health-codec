# Android/Wear Haptics

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/ANDROID-HAPTICS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Android/Wear UI feedback, Vibrator and VibratorManager hosts**

Native source, ownership and framework checks completed. Device output and OEM behavior need acceptance.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Build the Android host with health-codec-android-haptics or provide its bridge contract.

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · Device status and controls. Expand the other options below for their setup and examples.

### Device status and controls · `androidViewFeedbackDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/ANDROID-HAPTICS.md) for the accepted values.

`options` uses `AndroidViewFeedbackOptions { bridge }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  androidViewFeedbackDevice,
} from 'health-codec/local/android-view-feedback';

const sensor = androidViewFeedbackDevice(options);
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

| While connected | `androidViewFeedbackDevice` |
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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>androidVibratorDevice · Device status and controls · health-codec/local/android-vibrator</summary>

### Device status and controls · `androidVibratorDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/ANDROID-HAPTICS.md) for the accepted values.

`options` uses `AndroidVibratorOptions { bridge }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { androidVibratorDevice } from 'health-codec/local/android-vibrator';

const sensor = androidVibratorDevice(options);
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

| While connected | `androidVibratorDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('frequencyProfile')`, `device.command('presetSupport', input)`, `device.command('play', input)`, `device.command('stop')`, `device.command('snapshot')`, `device.command('effectSupport', input)`, `device.command('primitiveSupport', input)`, `device.command('primitiveDurations', input)` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `stop`, `snapshot`, `getEffectSupport`, `getPrimitiveSupport`, `getPrimitiveDurations`, `close`, `getFrequencyProfile`, `getPresetSupport` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `session`, `capabilities`, `hostActive`, `nativeTimeMs` |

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
<summary>androidVibratorManagerDevice · Device status and controls · health-codec/local/android-vibrator-manager</summary>

### Device status and controls · `androidVibratorManagerDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/ANDROID-HAPTICS.md) for the accepted values.

`options` uses `AndroidVibratorManagerOptions { bridge }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  androidVibratorManagerDevice,
} from 'health-codec/local/android-vibrator-manager';

const sensor = androidVibratorManagerDevice(options);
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

| While connected | `androidVibratorManagerDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('frequencyProfile', input)`, `device.command('presetSupport', input)`, `device.command('play', input)`, `device.command('stop')`, `device.command('snapshot')`, `device.command('targetProfile', input)`, `device.command('effectSupport', input)`, `device.command('primitiveSupport', input)`, `device.command('primitiveDurations', input)` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `stop`, `snapshot`, `getVibratorProfile`, `getEffectSupport`, `getPrimitiveSupport`, `getPrimitiveDurations`, `close`, `getFrequencyProfile`, `getPresetSupport` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `session`, `capabilities`, `hostActive`, `nativeTimeMs` |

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

Owned routes and shared-source pointers are in [integration.json](integration.json). The main guide is [../../../ANDROID-HAPTICS.md](../../../docs/haptics/ANDROID-HAPTICS.md).

`health-codec/local/android-view-feedback` independently selects typed native View feedback and the common `androidViewFeedbackDevice` factory. `view-catalog.ts` owns the public constant metadata;the optional Java catalog is generated from it and checked against installed SDK signatures. Requests reuse the existing common/discrete-cue owner. The Java host lives in the separate `health-codec-android-haptics` source package;it is not a core dependency.

`health-codec/local/android-vibrator` independently selects direct effects, attributes, support queries and cancellation through `androidVibratorDevice`. Its optional native worker and global direct-target lease are separate from View feedback. See [the direct actuator guide](../../../docs/haptics/ANDROID-VIBRATOR.md) and `vibrator-source.json`; the stock View WebView channel is not yet an actuator channel.

`health-codec/local/android-vibrator-manager` selects native all-motor/targeted parallel combinations,discovered per-target capabilities and support queries. It reuses the canonical effect DTO and native worker/actuator lease. See [manager guide](../../../docs/haptics/ANDROID-VIBRATOR-MANAGER.md) and `manager-source.json`.

SDK36 envelopes/frequency and SDK37.2 timeline/preset support extend the existing two actuator entries. See [envelope guide](../../../docs/haptics/ANDROID-ENVELOPES.md) and `envelope-source.json`. Android6/6 selected source stages are complete,including the shared actuator transport and final source review. SDK/DEX compilation does not imply runtime or physical-output acceptance. See `source.json` for reviewed primary contracts and current limits.

`view-port.ts` provides a bounded explicit MessagePort host and top-frame bootstrap. Native companion wiring/example is [ANDROID-WEBVIEW.md](../../../docs/haptics/ANDROID-WEBVIEW.md);see `transport-source.json`.

Current source baseline:Android6/6 complete. [Shared actuator transport,worker/lifecycle limits and source demo](../../../docs/haptics/ANDROID-FINAL.md). Injected transports remain supported;runtime/device acceptance stays priority1,last.

<!-- generated driver guide -->

## Android and Wear haptics

Priority10,Android selected source route **complete (6/6 stages)**;platform6/8. UI/frame feedback,direct/manager effects,envelopes/frequency/timelines and the [final shared transport/resource review](../../../docs/haptics/ANDROID-FINAL.md) are implemented. Native source and both app examples compile against SDK37.2/D8-min26. Gradle/AAR/APK,Android runtime and physical output remain priority1,last.

```js
import { createHealthApi } from 'health-codec/api';
import {
  createAndroidViewFeedbackBridge,
  androidViewFeedbackDevice,
} from 'health-codec/local/android-view-feedback';

// Your app-owned,authenticated native transport forwards to AndroidViewFeedbackSession.request.
// It resolves the native {ok,value}/{ok:false,error} envelope. No global bridge is installed.
const bridge = createAndroidViewFeedbackBridge(nativeTransport);
const view = createHealthApi({
  view: androidViewFeedbackDevice({ bridge }),
}).device('view');
await view.start({}); // owns a session;no cue or user-action authorization probe
const result = await view.command('play', { type: 'CONFIRM' });
if (result.status === 'ok') console.log(result.data.performed); // exact Android boolean
await view.disconnect();
```

`connectAndroidViewFeedback({bridge})` is the direct equivalent,with `.play()`,`.snapshot()`,`.profile()` and `.close()`. Common setup/profile/commands/disconnect match the other native feedback adapters. `.api.bridge` preserves the concrete injected bridge and its extensions. When using the envelope helper,`.api.bridge.host` preserves your concrete transport. `.api.opened` is the unedited native setup response;private session/capability snapshots cannot be redirected by editing that raw object. Registration and queries never dispatch feedback or consume host user-action authorization.

The21 public `HapticFeedbackConstants` names are typed and SDK-gated. Their original names,integer IDs,minimum API levels and Android's own `KEYBOARD_TAP`/`KEYBOARD_PRESS` alias remain available through `androidViewFeedbackConstants`. `LONG_PRESS` is0 and `NO_HAPTICS` is-1. Availability in the profile means the constant exists at that SDK level,not that a particular motor or effect is supported. Unsupported API levels fail without substituting another cue. The profile reports `platform:'android'` and the SDK's separate `watchDevice` feature;it does not infer Wear certification or a watch model. The same native View API can be used by a Wear app with a real attached app view.

Cue flags preserve native bits0..3,including omitted versus explicitly supplied0. Bit1 ignores the View's feedback setting. Bit2 is Android's deprecated global-setting flag;newer Android restricts it to privileged apps. Every cue and flags combination passes a required native app authorization callback;these options neither grant privilege nor guarantee that settings are bypassed. The SDK return `performed:false`,including `NO_HAPTICS`,is valid raw data. It is not converted into an exception,completion,measured output or fabricated hardware-support verdict.

The Java host starts inactive. Wire activity/scene lifecycle with `setActive(true/false)` and invalidate on navigation/process loss/teardown. Output requires an attached,shown,visible,focused view plus host user-action authorization. Native request dispatch is main-thread bounded at16 outstanding calls;bounded scalar request trees are copied before dispatch. Lifecycle invalidation bypasses those request credits and changes a generation so stale queued setup/play/snapshot work cannot run after resume. Exact session IDs prevent old close requests from releasing a newer owner. Native `withView` retains the full SDK view interface;its app-owned callback must preserve lifecycle and SDK policy.

Cues carry a receiver Unix-ms expiry derived from the request budget,and the host rechecks it immediately before SDK dispatch after app policy. Expired or over60s future deadlines fail without retry. The optional `clock` defaults to `Date.now`;for a remote transport supply a clock compatible with the receiver explicitly. Setup/snapshot/receipts retain native `System.currentTimeMillis()` observations;snapshot separately exposes `SystemClock.elapsedRealtime()` milliseconds,including deep sleep. Neither is presented as physical cue onset,and no clock correction or UTC conversion is invented.

JavaScript reuses the canonical bounded discrete-cue owner:one outstanding operation,finite setup/request/close budgets,abort handling,late-open cleanup,idempotent close receipts and quarantine while native work or release remains unconfirmed. A dispatched View cue has no public cancellation/completion handle. Disconnect releases session ownership and reports `outputStop:'unsupported'`;there is deliberately no `.stop()` or invented `getEeg()` on this UI-feedback handle. No polling,automatic retries,SDK,AndroidX,Play Services,Capacitor or native backend is downloaded by the core import.

The optional [Java host guide](../../../../health-codec-android-haptics/README.md) shows native lifecycle and transport binding. An injected transport remains supported;the optional [stock WebView bootstrap](../../../docs/haptics/ANDROID-WEBVIEW.md) now supplies concrete app/frame wiring. No unsafe all-frame `addJavascriptInterface` is automatically installed. Source/protocol/ownership evidence is in [android-haptics-audit.json](../../../evidence/audits/android-haptics-audit.json) and [owned source metadata](source.json).

Remaining Android/Wear queue:

1. View feedback typed/native source and SDK compilation — implemented.
2. Explicit frame-scoped native transport and bootstrap example — implemented;Android runtime acceptance pending.
3. `Vibrator`:one-shot/waveform/predefined effects,primitive composition,capability/support queries,attributes and cancellation — implemented;see [direct actuator guide](../../../docs/haptics/ANDROID-VIBRATOR.md).
4. `VibratorManager`/`CombinedVibration`:reported vibrator IDs and synchronized targets — implemented;see [manager guide](../../../docs/haptics/ANDROID-VIBRATOR-MANAGER.md).
5. SDK36 envelopes/frequency and SDK37.2 timeline/preset APIs — implemented;see [envelope guide](../../../docs/haptics/ANDROID-ENVELOPES.md).
6. Android/Wear cross-route source/type/resource/package review and actuator frame transport — implemented;see [final contract](../../../docs/haptics/ANDROID-FINAL.md).

Primary references:[UI constants](https://developer.android.com/reference/android/view/HapticFeedbackConstants),[haptics API families](https://developer.android.com/develop/ui/views/haptics/haptics-apis),[Vibrator](https://developer.android.com/reference/android/os/Vibrator),[manager](https://developer.android.com/reference/android/os/VibratorManager),[effect APIs](https://developer.android.com/reference/android/os/VibrationEffect),[compile SDK/minor API configuration](https://developer.android.com/build). Follow each actuator route's own permission and background requirements when those routes are implemented;UI-feedback acceptance does not imply actuator/medical-device acceptance.

Current native source requires compile SDK37.2. The existing entries also expose [envelope/frequency and timeline/preset APIs](../../../docs/haptics/ANDROID-ENVELOPES.md);runtime gates remain explicit.
