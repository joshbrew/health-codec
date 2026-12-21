# Capacitor Haptics

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/CAPACITOR-HAPTICS.md) · [API reference and types](#api-reference-and-types)

**Add feedback to a button in a mobile app.** Install the Capacitor Haptics plugin, sync the native app and pass the plugin instance.

**External resources** · [Capacitor Haptics plugin](https://github.com/ionic-team/capacitor-haptics/blob/bfa03b7169071242875fff188866c6d7aa7dc32b/src/definitions.ts)

<details>
<summary>Supported formats and testing limits</summary>

Explicit Capacitor plugin → six audited native APIs

Published SDK/type and synthetic lifecycle checks. Host native build and physical output pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Check the device before sending feedback](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Connect the Capacitor Haptics plugin in the native app and supply the plugin instance.

### Profile or device status · Device status and controls · `capacitorHapticsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/CAPACITOR-HAPTICS.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`. |
| `setup` | The value passed to the connection function when the driver starts. `CapacitorHapticsSetup`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  capacitorHapticsDevice,
} from 'health-codec/local/capacitor-haptics';

export async function runSensor({ input, setup }) {
  const sensor = capacitorHapticsDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

**What you should see** · The console shows the reading under `profile`. Look for `auditedPluginVersion`, `methods`, `capabilities`. The connection closes after the read.

**No data?** Check the selected source and permissions. Print `device.capabilities()` inside the task to see which requests are available.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `auditedPluginVersion`, `methods`, `capabilities`, `selection` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('play', input)`, `device.command('selectionStart')`, `device.command('selectionChanged')`, `device.command('selectionEnd')` |
| `device.api` | `connection` |
| `device.api.connection()` | `profile`, `play`, `selectionStart`, `selectionChanged`, `selectionEnd`, `close`, `stats` |

</details>

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop active output using the control supported by this device before closing the app.

[API reference and types for `capacitorHapticsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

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

In the host Capacitor app, install the plugin matching the host major version and run its usual native synchronization (`npm install @capacitor/haptics@8.0.2`, then `npx cap sync`). The reviewed package peers on Capacitor core8+, its Swift package declares iOS15+, and its Android manifest declares `android.permission.VIBRATE`. Native app builds/deployment remain the host's workflow. The development proof used core8.0.0 and haptics8.0.2; these are not health-codec dependencies or automatically downloaded components.

An already imported plugin can be passed directly as `{plugin:Haptics,...}`. Alternatively omit both sources and use `start({plugin:Haptics})` after setup guidance. Exactly one configured/setup source is allowed. Registration performs no plugin import, enumeration, native method call or listener installation. Capture uses the original plugin receiver and tolerates Capacitor's dynamically generated method wrappers.

**Lazy providers return the module object.** Capacitor core's proxy fabricates method wrappers even for `then`; returning `Haptics` directly from an async provider can make promise assimilation invoke a nonexistent plugin method and hang. Use `loadPlugin:()=>import('@capacitor/haptics')`, not an async function returning its `Haptics` export. The module-box signature is typed and the published-proxy browser proof covers this behavior. Loader abort/deadline fences late results before ownership or native commands.

## All native methods and expected I/O

| Owned workflow | Native method | Input/default | Expected output and meaning |
| --- | --- | --- | --- |
| `command('play',{kind:'impact',...})` | `impact(options?)` | Exact `HEAVY`, `MEDIUM`, `LIGHT`; omission keeps native HEAVY default | SDK declares `Promise<void>`; fulfilled acknowledgement is not physical completion |
| `command('play',{kind:'notification',...})` | `notification(options?)` | Exact `SUCCESS`, `WARNING`, `ERROR`; omission keeps native SUCCESS default | Same acknowledgement semantics |
| `command('play',{kind:'vibrate',...})` | `vibrate(options?)` | Positive integer `duration` milliseconds; omission keeps native 300 ms | Same acknowledgement semantics; native timing/fallbacks depend on platform |
| `command('selectionStart')` | `selectionStart()` | No arguments; prepare selection interaction | Acknowledges preparation only |
| `command('selectionChanged')` | `selectionChanged()` | Requires an acknowledged owned start | Requests selection feedback; not an arbitrary waveform API |
| `command('selectionEnd')` | `selectionEnd()` | No arguments | Ends selection state/generator; does not cancel other output |

Options and acknowledgements are retained without enum/unit conversion or JSON cloning. An omitted options field stays absent in the owned request. Supplied option objects are immutable own-data copies; unknown fields, accessors, invalid enums, noninteger durations and budget violations reject before dispatch. Zero duration is rejected on the owned route. Requests do not acquire extra amplitude, pattern, frequency or physical-dose fields that the plugin does not expose.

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

SDK typings declare void. Native bridge paths can deliver empty acknowledgement objects/null; `raw` keeps the actual fulfilled payload and the concrete plugin method's expected return type remains available in hints. `outcome:'resolved'` describes promise fulfillment only. The web SDK discards the underlying `navigator.vibrate` boolean; the adapter cannot recover it or infer hardware/enabled state. Native iOS methods queue UI work and resolve before that queued work necessarily executes.

## Physical stop and platform differences

The plugin has **no physical-stop API**. There is no owned `.stop()` or common `command('stop')` alias. Selection end is a resource/control operation, not cancellation of impact, notification or vibration. Closing an adapter fences future library commands and cleans owned selection; it does not claim to stop output already requested.

Never use `vibrate({duration:0})` as cancellation through this plugin. The pinned web code uses `duration || 300`, so zero requests300 ms. Android's one-shot API requires a positive duration; the iOS implementation may fall back to system vibration. The actual published web proof records the 300 ms request under interception. For browser-native cancellation with different semantics, use the separately selected [Web Vibration route](../../../docs/haptics/WEB-VIBRATION.md).

The pinned web mappings are impact LIGHT20/MEDIUM43/HEAVY61 ms; notification SUCCESS[35, 65, 21], WARNING[30, 40, 30, 50, 60], ERROR[27, 45, 50]; selectionChanged[70] only while selection is started. These are implementation requests, not measured output or a cross-platform stimulus definition. The iOS/Android native implementations render through their platform primitives and can have different timing/fallbacks. Source links are in [source.json](source.json).

The pinned iOS custom-duration path creates a Core Haptics engine for each vibration call. The adapter adds no loop, engine, worker or replay queue. Use the native UI/selection primitives for UI feedback and configure host pacing if appropriate. Direct Apple engine ownership/reuse is separate queued work, not an undocumented change to this plugin.

## Ownership,lifecycle and cleanup

One library owner reserves the original plugin object through the shared haptics lease pool. The complete original plugin remains at `feedback.api.connection().api.plugin`; generic types preserve its extra native methods and exact I/O. `getProfile().raw` is that object, not a wire/JSON representation. Profile capability data reports unknown hardware, unsupported physical stop and no duration-completion signal. `auditedPluginVersion` records the source contract, not runtime version detection. Optional `platform` is a host label, not hardware attestation.

All owned native calls are serialized with busy rejection and no queue. Selection changed requires a settled owned start; repeated start is rejected until selection ends. Native dispatch reserves its slot before synchronous reentry. Optional `minOutputIntervalMs` defaults 0 and rejects rapid output instead of delaying/replaying it. `maxDurationMs` defaults 5000, max 60000; an omitted300 ms vibration also has to fit that budget. Operation/loader acknowledgements default 5000 ms, max 60000; close/drain defaults 1000 ms, max 10000. Timers exist only while operations, loading or cleanup are pending.

Available Window/document visibility and pagehide events close ownership by default. A host `lifecycle` can supply its own event targets. On mobile, also forward app-state loss using a host AbortController, for example from the independently chosen Capacitor App plugin's app-state callback. That plugin is not pulled in here. No positive output or probing pulse is used for readiness.

Close publishes one idempotent promise, removes listeners and rejects waiting wrappers. It waits for in-flight native acknowledgements before ending owned selection. A late selectionStart therefore cannot be followed by an earlier selectionEnd that already finished. If the budget expires, the plugin lease remains quarantined through late acknowledgement and selection cleanup. Failed selectionEnd or listener cleanup also retains the lease, even after its promise settles; there is no automatic retry loop. See [the shared cleanup review](../../../docs/haptics/HAPTICS.md).

`{forced,pendingRequests,selectionEnd,selectionEndRaw,outputStop}` distinguishes software cleanup and native output. `outputStop` is `unsupported` after output was requested, otherwise `not-requested`; it never says stopped. A non-forced software close still does not cancel physical output. Native/UI queues remain owned by the SDK; draining JS acknowledgements is not a native scheduling barrier. The immutable close receipt records the deadline snapshot. `stats()` exposes live selection-end status/raw acknowledgement and lease release if cleanup finishes later. Common `.api.lastCloseResult` retains the original receipt.

Direct `.api.plugin` calls bypass the adapter's lifecycle, selection bookkeeping, budgets and common command authorization. Applications own those calls and any coordination across other plugin proxies, apps or underlying physical actuators. One plugin-object lease is not global hardware exclusion. Setup/profile/output use the existing common coordinator vocabulary; no remote endpoint or alternate transport format is created. Parent haptics work retains the final server/policy audit.

## Verification and remaining acceptance

37 focused Capacitor checks plus 93 affected Gamepad/WebXR/Web Vibration regressions pass, including module boxing, all six methods, raw acknowledgements, zero rejection, serialization, late selection cleanup, quarantine, visibility/abort and authorization. Strict consumers include the actual published SDK declarations. An actual browser runs published haptics8.0.2/core8.0.0 with every vibration intercepted; native boolean false remains SDK void, and zero's300 ms behavior is reproduced. Offline core-only installation verifies operation/types without an installed SDK. [Audit](../../../evidence/audits/capacitor-haptics-audit.json) records proof outputs and source/runtime hashes.

No phone simulator, Android/iOS native build, hardware output or physical cancellation is verified by these software tests. Native build, app-state, device/platform settings, latency and output behavior remain priority 1, last. Apple, Android/Wear, Windows and Meta/OpenXR remain separately queued routes.

[Integration ownership](integration.json) · [Queue](../../../../../docs/health-codec-priority-queue.md)

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Profile or device status · Device status and controls · Core · capacitorHapticsDevice

`health-codec/local/capacitor-haptics` · [Type declarations](../../../dist/local/capacitor-haptics.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `capacitorHapticsDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `CapacitorHapticsSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getProfile()` | `result.data.profile` |
| `await device.command('play', input)` | Check `status` before using the command’s `data`. |
| `await device.command('selectionStart')` | Check `status` before using the command’s `data`. |
| `await device.command('selectionChanged')` | Check `status` before using the command’s `data`. |
| `await device.command('selectionEnd')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection` |
| `device.api.connection()` | Connection members · `profile`, `play`, `selectionStart`, `selectionChanged`, `selectionEnd`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof capacitorHapticsDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof capacitorHapticsDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof capacitorHapticsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getProfile']>;
type Reply = Awaited<ReturnType<Device['getProfile']>>;
type ProfileData = typeof result.data.profile;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
