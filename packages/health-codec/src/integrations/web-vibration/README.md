# Browser Web Vibration

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/WEB-VIBRATION.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Explicit Window navigator.vibrate pattern or cancel**

Native boolean and browser/injected-pattern checks. Browser policy, actuator availability and physical output acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Device status and controls · `webVibrationDevice`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/haptics/WEB-VIBRATION.md) for the accepted values.

`input` uses `WebVibrationOptions { targetUserId, connectionId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { webVibrationDevice } from 'health-codec/local/web-vibration';

const sensor = webVibrationDevice(input);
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

| While connected | `webVibrationDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('play', input)`, `device.command('stop')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `stop`, `close`, `stats` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `documentVisibility`, `capabilities`, `limits`, `referenceLimits` |

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

[integration.json](integration.json) owns this optional Window-native route. [../../../WEB-VIBRATION.md](../../../docs/haptics/WEB-VIBRATION.md) covers setup,patterns/native booleans,limits,original API access and cleanup. [source.json](source.json) pins normative and implementation differences;[NOTICE](NOTICE) records attribution. No hardware availability or physical output is inferred from API presence or fixtures.

<!-- generated driver guide -->

## Browser Web Vibration

<img src="../../../assets/icons/web-vibration.svg" width="24" height="24" alt="Web Vibration"> Priority10/browser-mobile haptics: **third selected route implemented**. This optional Window adapter calls the hosting device's `navigator.vibrate`. It exposes explicit profile/play/stop/disconnect handles and the original navigator,with no SDK,driver,polling or device chooser.

```ts
import { createHealthApi } from 'health-codec/api';
import { webVibrationDevice } from 'health-codec/local/web-vibration';

const phone = createHealthApi({
  phone: webVibrationDevice({
    targetUserId: 'participant',
    connectionId: 'phone-feedback',
  }),
}).device('phone');
await phone.start({}); // Selects the current Window API;no vibration.
// Run output from your app's explicit authorized interaction.
const r = await phone.command('play', { pattern: [50, 100, 50] });
if (r.status === 'ok') console.log(r.data.result, r.data.raw); // Native boolean.
await phone.command('stop'); // Explicit native vibrate(0).
await phone.disconnect();
```

Patterns alternate vibration and pause,starting with vibration. A scalar requests one duration. Owned calls accept integer nonnegative milliseconds and dense arrays;zero,empty arrays,single-zero arrays and even-length trailing pauses stay as requested. The adapter copies/freezes the request without padding,clipping,trimming or pretending to know the browser's applied pattern. Native true/false is retained verbatim. It does not report duration completion,measured output,hardware availability or enabled state.

## Contracts and capability limits

| Boundary | Behavior |
|---|---|
| W3C2026 reference | Defines a10-entry pattern cap and10000ms per entry,with visibility/activation restrictions. |
| Pinned Chromium implementation | Allows99 entries,clamps each segment to10000ms and removes a trailing pause. The native method returns a synchronous boolean before asynchronous playback finishes. |
| Owned adapter | Defaults to10 entries,10000ms per entry and10000ms total requested entries. Explicit host configuration allows up to99 entries and60000ms total. It rejects an exceeded budget rather than silently changing the request. |
| Requested versus applied | Receipts preserve the scalar/array requested by the host. Reference limits are reported separately. No `appliedPattern` is invented;the browser may normalize,deny or produce no physical vibration. |
| Browser support | The reviewed specification describes Chromium implementation,WebKit opposition and Firefox removal. Check actual API presence. Native presence and a true result still do not establish physical hardware output. |

[Pinned source manifest](source.json) records the published specification and actual Chromium controller/IDL revisions separately. The10/99 difference is deliberate evidence,not two library formats. Adapter limits are application bounds,not a claim about every browser. The sum budget includes requested pauses and a trailing pause even when a particular browser would ignore it. Each segment is bounded at10000ms. Unknown native coercion or truncation is never reconstructed as measured output.

Owned requests reject fractions,negative/nonfinite values,strings,booleans,sparse arrays,index accessors,extra/symbol array properties and unbounded iterables. This avoids implicit WebIDL wrapping/coercion and iterator work. A typed array is not an owned pattern array. Applications needing another native input form can call the original native navigator explicitly and own its conversion/lifetime themselves.

## Setup and native access

Import and registration do not touch global browser objects,look up native vibration,install listeners,request activation or output anything. Connect selects the current navigator and captures its original method/receiver. Missing API or hidden Window returns setup guidance. It does not install a mobile plugin,substitute Gamepad/XR or fall back to another device.

The page must satisfy its browser's activation,visibility,embedding and user-setting rules. An observed `userActivation.hasBeenActive` value appears in the profile when available;its absence remains absent. The adapter does not reject a request merely because its activation snapshot is false:the native method's actual boolean remains authoritative. Capability metadata reports `hardwareAvailable:'unknown'`,no amplitude control and no completion event. No sensor/log/history output is fabricated.

```ts
import { connectWebVibration } from 'health-codec/local/web-vibration';

const owner = connectWebVibration({ targetUserId, connectionId });
const profile = owner.profile();
const receipt = await owner.play({ pattern: 75 });
const originalNavigator = owner.api.navigator;
const cleanup = await owner.close();
```

`.api.connection()` is the canonical native owner on common handles. Its `.api.navigator` is the original object,and a supplied concrete navigator type keeps its extra native methods/fields in hints. Default handles retain the browser `Navigator` type. `getProfile().raw` is that native object,not a JSON representation;applications should select appropriate serializable information for any remote endpoint. Direct native calls bypass owned validation,tracking and common command authorization.

`environment` optionally supplies trusted navigator,document and Window event-target objects for embedding/testing. It is fixed by registration and cannot be supplied by setup or play requests. Its navigator/method identity stays fixed;method replacement fences further owned play/profile work. Cleanup still calls the originally captured method/receiver. Source user/connection labels are host registration information,not authenticated device or participant identity.

## Cancellation,ownership and efficiency

The adapter uses the same private bounded actuator owner as Gamepad and WebXR. One library owner holds the selected navigator object;this does not exclude other tabs,native applications or direct native escapes. There is no pattern queue,automatic repeat,reconnect,background poller or synthetic completion wait.

Native dispatch occurs synchronously before the first await. The promise wraps the boolean result and the common lifecycle only;it does not wait out the requested pattern. Returning a nonboolean,including a promise from an invalid host implementation,is rejected as a native-contract error. A browser/host function that blocks synchronously cannot be forcibly interrupted by a JavaScript timeout.

Defaults allow four outstanding wrappers,maximum64,with1000ms grace/reset-close budget,maximum10000ms. Timers exist only while wrappers/reset work are pending and are cleared on settlement. The shared owner reserves dispatch credit before a host call,so synchronous reentrant calls consume the limit. Stop/reset/close promises are published before native reentry. Concurrent stops share bounded cancellation work.

Boolean play results leave conservative owned activity set until an explicit stop/cleanup;even true may arrive before playback finishes. Stop sends native `vibrate(0)`,without converting its result into an effect enum. Visibility loss,pagehide,lifecycle abort or operation abort close ownership and request zero cancellation when output may remain. Idle close sends nothing. Browsers may reject cancellation after visibility loss even though their own visibility policy has stopped output;the original false receipt remains visible.

Close is idempotent,removes owned listeners,fences pending delivery and returns `{forced,pendingRequests,reset}`. Reset is the native boolean or not-needed/failed/deadline. An unacknowledged stop or unresolved owned work is not relabeled clean physical shutdown and retains its lease. A settled false cancellation does not permit automatic reacquisition. Common `.api.lastCloseResult` retains cleanup. See [the shared cleanup review](../../../docs/haptics/HAPTICS.md). Complete physical stop,enabled state and actual pattern timing require device acceptance,not a boolean or wrapper timer.

The canonical common coordinator handles setup/profile/commands/disconnect and host authorization. An incoming health signal does not itself authorize feedback. There is no remote output endpoint enabled by this import;parent haptics work retains the final cross-platform/server audit. Native browser objects stay in their Window;analysis can use independently chosen workers without transferring the navigator or pretending browser output is hard realtime.

## Evidence and remaining work

32 focused checks cover scalar/array/zero/trailing-pause preservation,bounds,noncoercion,activation/visibility,raw booleans,native errors,identity,reentrant limits,cleanup and common authorization. Browser checks use injected positive patterns. The real browser path requests only zero cancellation after activating its local test page;no positive native vibration is requested. Offline core-only installation compiles concrete consumer types and exercises the same fixture workflow. [Audit](../../../evidence/audits/web-vibration-audit.json) records source/runtime hashes and the selected graph,which excludes other haptic drivers and backends.

Actual phones,browsers,user settings,hardware output,pattern truncation,timing,visibility and stop acceptance remain priority1,last. [Capacitor Haptics](../../../docs/haptics/CAPACITOR-HAPTICS.md) is independently implemented;Apple,Android/Wear,Windows and Meta/OpenXR remain queued.

[Integration ownership](integration.json) · [Queue](../../../../../docs/health-codec-priority-queue.md)
