# OnePlus / OHealth

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/ONEPLUS.md) · [API reference and types](#api-reference-and-types)

**Read the sleep and activity records OHealth shared with the phone.** Sync OHealth and select its records in Health Connect. Check the exact watch model for Wear OS support.

**External resources** · [OnePlus watch](https://www.oneplus.com/us/oneplus-watch-2/specs)

<details>
<summary>Supported formats and testing limits</summary>

Observed OHealth Health Connect, selected Wear companion and Strava handoff

Shared software routes checked. Private cloud/BLE/history/export schemas and physical model acceptance unresolved.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read sleep once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save changes](#save-a-page-of-changes)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Sleep · Phone health history · `oneplusHealthDevice`

#### Setup

Sync the device to the phone’s health store first. Use the source app IDs from that store. Call from a permission button to request the last 24 hours of sleep. [Set up the phone bridge](../../../docs/wearables/ONEPLUS.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `bridge`, `deviceId`, `provider`, `originAppIds`, `records`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { oneplusHealthDevice } from 'health-codec/local/oneplus';

export async function runSensor({ input }) {
  const toTimeMs = Date.now();
  const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };
  const sensor = oneplusHealthDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      metrics: ['sleep'],
      requestPermissions: true,
    });

    // Start task
    const result = await device.getSleep(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `changes`, `hasMore`, `nextCursor`. The connection closes after the read.

To try heart rate, change `device.getSleep(request)` to `device.getHeartRate(request)` in the task. Also request permission for `heartRate` in `metrics`. Check the request options for this reading. Look under `result.data.heartRate`.

**No data?** Check the selected date range, the source app and the phone’s read permissions. An empty page can be valid.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep(request)` | `result.data.sleep` | `changes`, `hasMore`, `nextCursor` |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `changes`, `hasMore`, `nextCursor` |
| Steps | `device.getSteps(request)` | `result.data.steps` | `changes`, `hasMore`, `nextCursor` |
| Oxygen saturation | `device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` | `changes`, `hasMore`, `nextCursor` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `changes`, `hasMore`, `nextCursor` |
| Weight | `device.getWeight(request)` | `result.data.weight` | `changes`, `hasMore`, `nextCursor` |
| Body composition | `device.getBodyComposition(request)` | `result.data.bodyComposition` | `changes`, `hasMore`, `nextCursor` |
| Respiration | `device.getRespiration(request)` | `result.data.respiration` | `changes`, `hasMore`, `nextCursor` |
| Beat intervals or variability (HRV) | `device.getHrv(request)` | `result.data.hrv` | `changes`, `hasMore`, `nextCursor` |
| Temperature | `device.getTemperature(request)` | `result.data.temperature` | `changes`, `hasMore`, `nextCursor` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `kind`, `brand`, `provider`, `originAppIds` |

Call a getter again to refresh the data. This connection has no live subscription.

When switching readings, request access to the new record type at startup. The sleep example uses the past 24 hours.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes`, `beginChanges` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a page of changes

Use the same time range, metric and source for the next page. Your app supplies `saveBatch` to apply upserts and deletions. Only advance the cursor after the write succeeds.

~~~js
const page = await device.getSleep(request);
if (page.status !== 'ok') throw page;

const sleep = page.data.sleep;
await saveBatch(sleep.changes);
if (sleep.hasMore) {
  const nextRequest = { ...request, cursor: sleep.nextCursor };
  console.log(nextRequest);
}
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Save the cursor only after storing its page. Closing the handle leaves the phone’s permission settings unchanged.

[API reference and types for `oneplusHealthDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Owned routes and factory](integration.json) · [Setup, models and limits](../../../docs/wearables/ONEPLUS.md) · [Primary-source matrix](source.json)

Protocol: observed Android Health Connect history through `health-codec/local/oneplus`. The profile shares the existing native-store coordinator and preserves its pages, types, clocks and full `.api`. It requires exact observed publisher IDs and native record mappings. No vendor account/cloud, Bluetooth, Wear SDK or phone plugin loads implicitly.

Selected Wear OS watch acquisition uses the existing `health-codec/local/wear/device` factory and separately selected optional companion. OHealth/Strava transfer is an indirect existing cloud route. Earlier RTOS, other OEM/model/region, private radio/optical/ECG and archive contracts stay separate; no all-model acceptance is claimed.

<!-- generated driver guide -->

## OnePlus / OHealth

Selected public software/source review **3/3 complete**, overall **partial/gated**. The new `oneplusHealthDevice` profile reads actually published OHealth records through Health Connect. Selected Wear OS watches use the existing foreground companion and canonical `wearDevice`; user-enabled Strava transfer can use the existing Strava integration. Direct OHealth cloud, private radio/raw sensors, unestablished archives and physical/account/model acceptance remain separate.

## Minimal observed phone-history setup

```ts
import { createHealthApi } from 'health-codec/api';
import { oneplusHealthDevice } from 'health-codec/local/oneplus';

// Only in a separately installed Capacitor host:
import { createCapacitorHealthBridge } from 'health-codec-native';

const watch = createHealthApi({
  watch: oneplusHealthDevice({
    provider: 'health-connect',
    bridge: createCapacitorHealthBridge(),
    targetUserId: authorizedLocalParticipantId,
    deviceId: stableLogicalPhoneStoreId,
    connectionId: crypto.randomUUID(),
    originAppIds: observedOHealthPublisherIds,
    records: { sleep: 'sleep', heartRate: 'heartRate' },
  }),
}).device('watch');

// Run from the user's explicit access flow; omit requestPermissions to check only.
await watch.start({ requestPermissions: true });
const result = await watch.getSleep({ fromTimeMs, toTimeMs });
if (result.status === 'ok') {
  for (const change of result.data.sleep.changes) {
    if (change.type === 'upsert') consume(change.record);
  }
}
await watch.disconnect();
```

The authorization labels, stable logical store ID and publisher IDs are your host's inputs, not library defaults. The store belongs to the local phone owner: `targetUserId` routes authorized output and cannot query another person's device/account. Configure exact publisher IDs and native record kinds **observed in Health Connect**, not a guessed package name or a feature brochure. Publisher identity is not a verified physical watch serial/model. Source manufacturer/model/version fields remain native optional metadata, not acceptance evidence.

OnePlus documents Health Connect sharing for Watch2/2R/3/3-43mm and Watch Lite; actual synced categories depend on OHealth/model/app/region/firmware and user choices. Enable the supported sharing flow in OHealth and verify records reach Health Connect before selecting a mapping. App pairing, vendor sharing consent and this app's Health Connect permission are separate. This profile deliberately supports only `provider:'health-connect'`. Selected Wear OS watch products exclude iOS/Android Go; **Watch Lite separately supports iOS14+pairing**, but that does not establish Apple Health sharing or native types/publisher IDs. No unsupported HealthKit profile is inferred; existing canonical HealthKit tools remain available for records actually published by any source.

Core has no third-party runtime dependency. `health-codec/local/oneplus` shares the existing source-profile coordinator and native client rather than copying their runtime. It imports no cloud/Bluetooth/Wear backend, Capacitor runtime, proprietary SDK or other vendor profile. Any conforming `NativeHealthBridge` can be supplied; the optional [native plugin](../../../../health-codec-native/README.md) is only needed when using that host. A browser/module-worker can run the JS contract with an explicitly supplied bridge, but does not gain Android store access by importing it. Setup checks source-filter support/availability/grants and prompts only when requested; it reads no health records or vendor account and starts no poller.

## Typed common getters and full native tools

Only keys explicitly present in `records` generate common getters. An empty mapping, unsupported key, invalid type, cloud/API-key configuration or accessor-backed configuration is rejected before native IO. `OnePlusHealthRecords`, `OnePlusHealthOptions`, `OnePlusHealthMetric` and `OnePlusHealthProfile` are exported for editor hints. Literal selected mappings preserve specific request/page/record shapes through `createHealthApi().device()`.

| Common key / generated getter | Explicit observed Health Connect mapping | Preserved native meaning |
| --- | --- | --- |
| `sleep` / `getSleep` | `sleep` | Session/stage intervals, original stage codes, IDs and source metadata |
| `heartRate` / `getHeartRate` | `heartRate` or `restingHeartRate` | Series versus scalar remain distinct; no beat-interval derivation |
| `steps` / `getSteps` | `steps` | Original count/interval, zero retained |
| `oxygenSaturation` / `getOxygenSaturation` | `bloodOxygen` | Percentage points, not a fraction |
| `activity` / `getActivity` | `exercise`, `activeEnergy`, `totalEnergy` or `distance` | Host selects one meaning; exercise laps/segments/route state, energy kcal and distance meters are not conflated |
| `weight` / `getWeight` | `bodyMass` | Native kg only if actually published |
| `bodyComposition` / `getBodyComposition` | `bodyFat` or `leanBodyMass` | Native percentage versus mass stays explicit |
| `respiration` / `getRespiration` | `respiratoryRate` | Native breaths/min only if actually published |
| `hrv` / `getHrv` | `hrvRmssd` | RMSSD ms, not SDNN, a stress score or raw RR stream |
| `temperature` / `getTemperature` | `bodyTemperature`, `basalBodyTemperature` or `skinTemperature` | Scalar and skin-delta series remain different; no missing baseline is invented |

The table describes selectable **native-store contracts**, not a promise OHealth exports all ten groups. Weight/body composition/HRV/temperature/other selected records need actual publisher observation; sensor presence and in-app scores do not establish sharing. OHealth/OnePlus does not become a glucose/ECG/raw-PPG provider by virtue of a generic store API. The common profile's `getProfile()` states selected publisher/type contracts without reading data, and the entire source-scoped client remains on `.api` for history, updates/deletions/change tokens and other actual native record types.

Each getter returns the canonical `HealthHistoryPage<selected-native-type>` as the same object in the metric data and raw payload. Units, source intervals, supplied zone offsets, optional metadata, source IDs and native types remain intact. Irregular/repeated times and zero survive; native series use their existing typed arrays. Source scope is native-filtered and bound into version 2 cursors; incompatible cursors or out-of-scope native pages fail without exposing a partial result/cursor. An old bridge that cannot confirm source filtering returns setup guidance before prompting/reading. Existing record/point/response/concurrency/deadline bounds and acknowledged cancellation remain authoritative. Disconnect fences late native replies and closes the same client.

Read the existing [history](../../../docs/health-services/HEALTH-HISTORY.md), [publisher scopes](../../../docs/api/HEALTH-ORIGINS.md) and [native host](../../../../health-codec-native/README.md) guides for OS/app declarations, feature support and limits. Health Connect history/background/route permissions remain separate from ordinary type grants. Empty records do not establish denied permission or absent health events. Host sharing/storage/Google Drive/backend authorization is a later host action using these typed pages, not an expansion of local device ownership.

## Existing live Wear OS route

For a selected compatible Wear OS model, install the optional [health-codec-wear](../../../../health-codec-wear/README.md) phone plugin/watch companion explicitly. The source entry points remain `health-codec/local/wear` and the isolated `health-codec/local/wear/device`; there is no second OnePlus alias or duplicate native pipeline.

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { createWearClient } from 'health-codec/local/wear';
import { wearDevice } from 'health-codec/local/wear/device';
import { createCapacitorWearBridge } from 'health-codec-wear';

const native = createWearClient(createCapacitorWearBridge());
const nodes = await native.devices(); // nearby nodes; choose explicitly in your UI
const nodeId = await selectWatch(nodes); // host UI, not an exported helper
const capabilities = await native.capabilities(nodeId);
// Verify the selected companion is armed and every requested stream is supported/granted.
const live = createHealthApi({
  live: wearDevice(native, { accelerometer: ['android.accelerometer'] }),
}).device('live');
await live.start({
  nodeId,
  streams: ['android.accelerometer'],
  androidPeriodUs: 20000,
  source: {
    targetUserId: authorizedLocalParticipantId,
    deviceId: nodeId,
    connectionId: crypto.randomUUID(),
    transport: 'wear-data-layer',
  },
});
await consumeHealthStream(
  live.stream('accelerometer', {}),
  async (result) => {
    if (result.status === 'ok')
      await consumeNativeBatch(result.data.accelerometer);
  },
);
await live.disconnect();
```

For stream consumption see [the common API](../../../docs/api/API.md); a native `session.read()` loop is also available on `.api`. The existing Android provider can discover accelerometer (including gravity), linear acceleration, gyroscope, magnetometer, pressure and heart-rate estimates. A watch may omit or deny any stream; query actual capabilities, do not register everything from a marketing sensor list. HR needs the actual OS/target permission. The native backend already selects earlier `BODY_SENSORS` versus API36/target36 `android.permission.health.READ_HEART_RATE`; it uses SensorManager callbacks on a HandlerThread and copies Android's reused event values once into its bounded queue. No new SDK or per-sample reflection is introduced here.

Wear batch clocks remain exact `android-elapsed-realtime-ns` bigint ticks with native channel units, validity masks, extras/accuracy, sequence/drop counters and original stop reports. They are not wall-clock Health Connect timestamps. The shared pull coordinator supports awaited callbacks/backpressure and owns stop/cleanup. Normal stream return does not itself stop an otherwise live native session; disconnect explicitly. For simultaneous streams where every batch matters, use **one** `.api.connection().read()` dispatch loop: common metric filtering consumes/skips unrelated batches and exposes the count in `.api.stats().ignored`. Do not start competing native readers. Rates are requested periods, not a guaranteed firmware sampling rate.

This is a foreground, selected companion route. No inference about RTOS/power-saver execution, background/reboot continuity, vendor's own monitoring, raw PPG/SpO2/temperature/ECG or all-model compatibility is made. Samsung-only tracker IDs and SDK do not apply to OnePlus. Paired watch/signing/permissions/firmware/drop/battery/stop acceptance remains priority 1, last. Existing native permission logic and sensor code were reviewed, not rebuilt or validated on a physical OnePlus in this increment.

## Model, region and indirect-cloud boundaries

| Model / family | Source-backed route and explicit limit |
| --- | --- |
| Watch2 | Wear OS4+RTOS/third-party apps and OHealth Health Connect documented; use actual store records or selected companion capabilities |
| Watch2R | Health Connect and Strava documented; Strava footnote requires OHealth4.23.8+. The standalone seven-day display note is not a store/API retention contract |
| Watch3 | Wear OS+RTOS, Health Connect/Strava documented; in-app ECG/vascular/sleep/temperature features do not provide a raw acquisition API |
| Watch3 43mm | Separate sensor/features; Health Connect note requires OHealth4.20.23+. Android 9+/GMS23.45.23+, no iOS/Go. Do not inherit larger-model ECG/temperature claims |
| Watch4 | Regional spec lists Wear OS6.0/OxygenOSWatch8; global page requires OHealth/Android 9+/GMS23.45.23+, no iOS/Go. Exact regional sharing/native record behavior still needs observation; API36 permission logic already exists |
| Watch Lite | Regional product page explicitly documents Health Connect/Strava and Android 9+/iOS14+pairing; spec lists OxygenOSWatch7.1/MCU. No Wear OS companion or Apple Health sharing is inferred from those names/pairing features |
| Original Watch / OnePlus Band / other models/regions/OEM partners | Original watch used RTOS. No inherited Wear/OHealth/store/Apple support. OPPO hardware/app/region contracts are the next separate review |

Regional ECG/Health Check-In activation/approval differs; old launch timelines are not proof of current enabled firmware or public data access. Product pages' sensor and workout values are model-specific and can differ even within a similarly named family. Existing core code does not authenticate watch identity from a Bluetooth name, nearby-node display name or app publisher.

For models with documented OHealth→Strava sharing, the user can enable it in the vendor app and separately authorize the existing `health-codec/cloud/strava` client/provider. The canonical cloud engine supplies owner/target checks, token lifecycle and explicit polling for **Strava's** API. That route does not expose all OHealth sleep/history/raw signals or guarantee a OnePlus model identifier. Core OnePlus history import does not import/start Strava or any cloud scheduler. No current approved direct OHealth login/token/read/refresh/polling contract was established by this review, so no scraper or guessed vendor endpoint is supplied.

No exact private GATT/history/raw optical/RR/ECG wire or versioned account archive/member/field/unit/clock contract was established. Bluetooth version, vendor export/privacy rights and standard codec availability do not supply those contracts. Existing FIT/TCX/CSV/JSON readers are not labeled OnePlus/OHealth export support without an actual matching source specification/example.

## Evidence and next work

Synthetic profile checks cover explicit setup/source/type mapping, concrete pages and metadata, RMSSD/skin delta distinctions, scope/cursor fences, permission prompts, bounds, deletion tools and cancellation. Existing selected profile/Wear regression checks cover the reused runtime. Strict positive/negative consumers validate hints. Module-worker, authenticated worker-HTTP, core-only offline install and selected bundle evidence establish software composition, not actual OnePlus phone/watch/firmware/data acceptance. No phone/Zepp simulator was launched and no native SDK/backend was downloaded.

[Owned source/model matrix](source.json), [audit](../../../evidence/audits/oneplus-audit.json). Primary sources: [Watch2](https://www.oneplus.com/us/oneplus-watch-2/specs), [Watch2R sharing](https://www.oneplus.com/us/oneplus-watch-2r/specs), [Watch3](https://www.oneplus.com/us/oneplus-watch-3/specs), [43mm](https://www.oneplus.com/us/oneplus-watch-3-43mm), [Watch4 Wear OS6](https://www.oneplus.com/mm/oneplus-watch-4/specs), [Watch4 pairing](https://www.oneplus.com/global/oneplus-watch-4), [ECG region matrix](https://www.oneplus.com/eg/oneplus-watch-3-key-features-available-time), [Wear permission guide](https://developer.android.com/health-and-fitness/health-services/permissions), [Health Connect types](https://developer.android.com/health-and-fitness/health-connect/data-types). Reviewed2026-11-02. Selected public review closes partial/gated; next is OPPO. Physical/accounts remain priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Phone health history · Core · oneplusHealthDevice

`health-codec/local/oneplus` · [Type declarations](../../../dist/local/oneplus.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `oneplusHealthDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', { metrics: ['sleep'], requestPermissions: true })` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getSteps(request)` | `result.data.steps` |
| `await device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getWeight(request)` | `result.data.weight` |
| `await device.getBodyComposition(request)` | `result.data.bodyComposition` |
| `await device.getRespiration(request)` | `result.data.respiration` |
| `await device.getHrv(request)` | `result.data.hrv` |
| `await device.getTemperature(request)` | `result.data.temperature` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes`, `beginChanges` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof oneplusHealthDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof oneplusHealthDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getSleep']>;
type Reply = Awaited<ReturnType<Device['getSleep']>>;
type SleepData = typeof result.data.sleep;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'sleep'
  | 'heartRate'
  | 'steps'
  | 'oxygenSaturation'
  | 'activity'
  | 'weight'
  | 'bodyComposition'
  | 'respiration'
  | 'hrv'
  | 'temperature'
  | 'profile'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
