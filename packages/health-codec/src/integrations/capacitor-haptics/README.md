# Capacitor Haptics

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/CAPACITOR-HAPTICS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Explicit Capacitor plugin → six audited native APIs**

Published SDK/type and synthetic lifecycle checks. Host native build and physical output pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Connect the Capacitor Haptics plugin in the native app and supply the plugin instance.

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Device status and controls · `capacitorHapticsDevice`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/haptics/CAPACITOR-HAPTICS.md) for the accepted values. Pass the [connection or input settings](../../../docs/haptics/CAPACITOR-HAPTICS.md) as `setup` (`CapacitorHapticsSetup`).

`input` uses `CapacitorHapticsOptions { targetUserId, connectionId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  capacitorHapticsDevice,
} from 'health-codec/local/capacitor-haptics';

const sensor = capacitorHapticsDevice(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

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

| While connected | `capacitorHapticsDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| Commands | `device.command('play', input)`, `device.command('selectionStart')`, `device.command('selectionChanged')`, `device.command('selectionEnd')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `selectionStart`, `selectionChanged`, `selectionEnd`, `close`, `stats` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `profile` | `auditedPluginVersion`, `methods`, `capabilities`, `selection` |

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

[integration.json](integration.json) owns this optional SDK route. [../../../CAPACITOR-HAPTICS.md](../../../docs/haptics/CAPACITOR-HAPTICS.md) documents module-box loading,all six native methods,acknowledgements,selection cleanup and the lack of physical stop. [source.json](source.json) pins package/core/platform contracts;[NOTICE](NOTICE) records attribution. No SDK or native runtime is installed by registration or bundled with this entry.

<!-- generated driver guide -->

## Capacitor Haptics

<img src="../../../assets/icons/capacitor-haptics.svg" width="24" height="24" alt="Capacitor Haptics"> Priority10/browser-mobile haptics: **fourth selected route implemented**,audited against `@capacitor/haptics8.0.2`. The host supplies its plugin or loads the module lazily. The library installs/imports no SDK and exposes no invented physical-stop command.

```ts
import { createHealthApi } from 'health-codec/api';
import { capacitorHapticsDevice } from 'health-codec/local/capacitor-haptics';

const feedback = createHealthApi({
  phone: capacitorHapticsDevice({
    loadPlugin: () => import('@capacitor/haptics'),
    targetUserId: 'participant',
    connectionId: 'mobile-feedback',
  }),
}).device('phone');
await feedback.start({}); // Loads the supplied module;no output or selection preparation.
const r = await feedback.command('play', {
  kind: 'impact',
  options: { style: 'LIGHT' },
});
if (r.status === 'ok') console.log(r.data.outcome, r.data.raw); // Native acknowledgement.
await feedback.disconnect();
```

In the host Capacitor app,install the plugin matching the host major version and run its usual native synchronization (`npm install @capacitor/haptics@8.0.2`,then `npx cap sync`). The reviewed package peers on Capacitor core8+,its Swift package declares iOS15+,and its Android manifest declares `android.permission.VIBRATE`. Native app builds/deployment remain the host's workflow. The development proof used core8.0.0 and haptics8.0.2;these are not health-codec dependencies or automatically downloaded components.

An already imported plugin can be passed directly as `{plugin:Haptics,...}`. Alternatively omit both sources and use `start({plugin:Haptics})` after setup guidance. Exactly one configured/setup source is allowed. Registration performs no plugin import,enumeration,native method call or listener installation. Capture uses the original plugin receiver and tolerates Capacitor's dynamically generated method wrappers.

**Lazy providers return the module object.** Capacitor core's proxy fabricates method wrappers even for `then`;returning `Haptics` directly from an async provider can make promise assimilation invoke a nonexistent plugin method and hang. Use `loadPlugin:()=>import('@capacitor/haptics')`,not an async function returning its `Haptics` export. The module-box signature is typed and the published-proxy browser proof covers this behavior. Loader abort/deadline fences late results before ownership or native commands.

## All native methods and expected I/O

| Owned workflow | Native method | Input/default | Expected output and meaning |
|---|---|---|---|
| `command('play',{kind:'impact',...})` | `impact(options?)` | Exact `HEAVY`,`MEDIUM`,`LIGHT`;omission keeps native HEAVY default | SDK declares `Promise<void>`;fulfilled acknowledgement is not physical completion |
| `command('play',{kind:'notification',...})` | `notification(options?)` | Exact `SUCCESS`,`WARNING`,`ERROR`;omission keeps native SUCCESS default | Same acknowledgement semantics |
| `command('play',{kind:'vibrate',...})` | `vibrate(options?)` | Positive integer `duration` milliseconds;omission keeps native300ms | Same acknowledgement semantics;native timing/fallbacks depend on platform |
| `command('selectionStart')` | `selectionStart()` | No arguments;prepare selection interaction | Acknowledges preparation only |
| `command('selectionChanged')` | `selectionChanged()` | Requires an acknowledged owned start | Requests selection feedback;not an arbitrary waveform API |
| `command('selectionEnd')` | `selectionEnd()` | No arguments | Ends selection state/generator;does not cancel other output |

Options and acknowledgements are retained without enum/unit conversion or JSON cloning. An omitted options field stays absent in the owned request. Supplied option objects are immutable own-data copies;unknown fields,accessors,invalid enums,noninteger durations and budget violations reject before dispatch. Zero duration is rejected on the owned route. Requests do not acquire extra amplitude,pattern,frequency or physical-dose fields that the plugin does not expose.

```ts
await feedback.command('selectionStart');
await feedback.command('selectionChanged');
await feedback.command('selectionEnd');
await feedback.command('play', {
  kind: 'notification',
  options: { type: 'WARNING' },
});
await feedback.command('play', {
  kind: 'vibrate',
  options: { duration: 100 },
});
```

SDK typings declare void. Native bridge paths can deliver empty acknowledgement objects/null;`raw` keeps the actual fulfilled payload and the concrete plugin method's expected return type remains available in hints. `outcome:'resolved'` describes promise fulfillment only. The web SDK discards the underlying `navigator.vibrate` boolean;the adapter cannot recover it or infer hardware/enabled state. Native iOS methods queue UI work and resolve before that queued work necessarily executes.

## Physical stop and platform differences

The plugin has **no physical-stop API**. There is no owned `.stop()` or common `command('stop')` alias. Selection end is a resource/control operation,not cancellation of impact,notification or vibration. Closing an adapter fences future library commands and cleans owned selection;it does not claim to stop output already requested.

Never use `vibrate({duration:0})` as cancellation through this plugin. The pinned web code uses `duration || 300`,so zero requests300ms. Android's one-shot API requires a positive duration;the iOS implementation may fall back to system vibration. The actual published web proof records the300ms request under interception. For browser-native cancellation with different semantics,use the separately selected [Web Vibration route](../../../docs/haptics/WEB-VIBRATION.md).

The pinned web mappings are impact LIGHT20/MEDIUM43/HEAVY61ms;notification SUCCESS[35,65,21],WARNING[30,40,30,50,60],ERROR[27,45,50];selectionChanged[70] only while selection is started. These are implementation requests,not measured output or a cross-platform stimulus definition. The iOS/Android native implementations render through their platform primitives and can have different timing/fallbacks. Source links are in [source.json](source.json).

The pinned iOS custom-duration path creates a Core Haptics engine for each vibration call. The adapter adds no loop,engine,worker or replay queue. Use the native UI/selection primitives for UI feedback and configure host pacing if appropriate. Direct Apple engine ownership/reuse is separate queued work,not an undocumented change to this plugin.

## Ownership,lifecycle and cleanup

One library owner reserves the original plugin object through the shared haptics lease pool. The complete original plugin remains at `feedback.api.connection().api.plugin`;generic types preserve its extra native methods and exact I/O. `getProfile().raw` is that object,not a wire/JSON representation. Profile capability data reports unknown hardware,unsupported physical stop and no duration-completion signal. `auditedPluginVersion` records the source contract,not runtime version detection. Optional `platform` is a host label,not hardware attestation.

All owned native calls are serialized with busy rejection and no queue. Selection changed requires a settled owned start;repeated start is rejected until selection ends. Native dispatch reserves its slot before synchronous reentry. Optional `minOutputIntervalMs` defaults0 and rejects rapid output instead of delaying/replaying it. `maxDurationMs` defaults5000,max60000;an omitted300ms vibration also has to fit that budget. Operation/loader acknowledgements default5000ms,max60000;close/drain defaults1000ms,max10000. Timers exist only while operations,loading or cleanup are pending.

Available Window/document visibility and pagehide events close ownership by default. A host `lifecycle` can supply its own event targets. On mobile,also forward app-state loss using a host AbortController,for example from the independently chosen Capacitor App plugin's app-state callback. That plugin is not pulled in here. No positive output or probing pulse is used for readiness.

Close publishes one idempotent promise,removes listeners and rejects waiting wrappers. It waits for in-flight native acknowledgements before ending owned selection. A late selectionStart therefore cannot be followed by an earlier selectionEnd that already finished. If the budget expires,the plugin lease remains quarantined through late acknowledgement and selection cleanup. Failed selectionEnd or listener cleanup also retains the lease,even after its promise settles;there is no automatic retry loop. See [the shared cleanup review](../../../docs/haptics/HAPTICS.md).

`{forced,pendingRequests,selectionEnd,selectionEndRaw,outputStop}` distinguishes software cleanup and native output. `outputStop` is `unsupported` after output was requested,otherwise `not-requested`;it never says stopped. A non-forced software close still does not cancel physical output. Native/UI queues remain owned by the SDK;draining JS acknowledgements is not a native scheduling barrier. The immutable close receipt records the deadline snapshot. `stats()` exposes live selection-end status/raw acknowledgement and lease release if cleanup finishes later. Common `.api.lastCloseResult` retains the original receipt.

Direct `.api.plugin` calls bypass the adapter's lifecycle,selection bookkeeping,budgets and common command authorization. Applications own those calls and any coordination across other plugin proxies,apps or underlying physical actuators. One plugin-object lease is not global hardware exclusion. Setup/profile/output use the existing common coordinator vocabulary;no remote endpoint or alternate transport format is created. Parent haptics work retains the final server/policy audit.

## Verification and remaining acceptance

37 focused Capacitor checks plus93 affected Gamepad/WebXR/Web Vibration regressions pass,including module boxing,all six methods,raw acknowledgements,zero rejection,serialization,late selection cleanup,quarantine,visibility/abort and authorization. Strict consumers include the actual published SDK declarations. An actual browser runs published haptics8.0.2/core8.0.0 with every vibration intercepted;native boolean false remains SDK void,and zero's300ms behavior is reproduced. Offline core-only installation verifies operation/types without an installed SDK. [Audit](../../../evidence/audits/capacitor-haptics-audit.json) records proof outputs and source/runtime hashes.

No phone simulator,Android/iOS native build,hardware output or physical cancellation is verified by these software tests. Native build,app-state,device/platform settings,latency and output behavior remain priority1,last. Apple,Android/Wear,Windows and Meta/OpenXR remain separately queued routes.

[Integration ownership](integration.json) · [Queue](../../../../../docs/health-codec-priority-queue.md)
