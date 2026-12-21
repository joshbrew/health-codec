# Apple Health / HealthKit

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/HEALTH-HISTORY.md) · [API reference and types](#api-reference-and-types) · [Example](../../../docs/start/RECIPES.md#healthkit-or-health-connect-history)

**Read sleep or other health records stored on an iPhone.** Ask for HealthKit access in an iOS app. For offline use, open an Apple Health XML export.

**External resources** · [HealthKit permissions](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data) · [HealthKit data types](https://developer.apple.com/documentation/healthkit/data-types)

<details>
<summary>Supported formats and testing limits</summary>

iOS HealthKit bridge and Apple Health XML export

History, changes and XML implemented. Native Swift/Xcode and iPhone acceptance pending.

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

For HealthKit, build the iOS app with HealthKit access and a usage description. Supply your bridge or install health-codec-native. Ask the wearer for read access to the requested data.

### Sleep · Phone health history · `nativeHealthDevice`

#### Setup

Call from a permission button in the mobile app. Use `createCapacitorHealthBridge()` from `health-codec-native` for the [phone bridge](../../../docs/start/RECIPES.md#healthkit-or-health-connect-history). This asks to read sleep from the past 24 hours.

| Pass in | Where it comes from |
| --- | --- |
| `bridge` | The phone connection to the native health store. |
| `targetUserId` | The ID your app uses for the person who owns these readings. |
| `storeId` | An ID for this phone’s health store. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ bridge, targetUserId, storeId })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nativeHealthDevice } from 'health-codec/api/sources/native-health';
import { createHealthKit } from 'health-codec/local/health';

export async function runSensor({ bridge, targetUserId, storeId }) {
  const client = createHealthKit({
    bridge,
    targetUserId,
    deviceId: storeId,
    connectionId: crypto.randomUUID(),
  });
  const toTimeMs = Date.now();
  const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };
  const sensor = nativeHealthDevice(client);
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
| Beat intervals or variability (HRV) | `device.getHrv(request)` | `result.data.hrv` | `changes`, `hasMore`, `nextCursor` |
| Steps | `device.getSteps(request)` | `result.data.steps` | `changes`, `hasMore`, `nextCursor` |
| Weight | `device.getWeight(request)` | `result.data.weight` | `changes`, `hasMore`, `nextCursor` |
| Oxygen saturation | `device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` | `changes`, `hasMore`, `nextCursor` |
| Respiration | `device.getRespiration(request)` | `result.data.respiration` | `changes`, `hasMore`, `nextCursor` |
| Glucose | `device.getGlucose(request)` | `result.data.glucose` | `changes`, `hasMore`, `nextCursor` |
| Hydration | `device.getHydration(request)` | `result.data.hydration` | `changes`, `hasMore`, `nextCursor` |
| Nutrition | `device.getNutrition(request)` | `result.data.nutrition` | `changes`, `hasMore`, `nextCursor` |
| Blood pressure | `device.getBloodPressure(request)` | `result.data.bloodPressure` | `changes`, `hasMore`, `nextCursor` |
| Temperature | `device.getTemperature(request)` | `result.data.temperature` | `changes`, `hasMore`, `nextCursor` |
| Body composition | `device.getBodyComposition(request)` | `result.data.bodyComposition` | `changes`, `hasMore`, `nextCursor` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `changes`, `hasMore`, `nextCursor` |
| Power | `device.getPower(request)` | `result.data.power` | `changes`, `hasMore`, `nextCursor` |
| Speed | `device.getSpeed(request)` | `result.data.speed` | `changes`, `hasMore`, `nextCursor` |
| Cadence | `device.getCadence(request)` | `result.data.cadence` | `changes`, `hasMore`, `nextCursor` |

Call a getter again to refresh the data. This connection has no live subscription.

When switching readings, request access to the new record type at startup. The sleep example uses the past 24 hours.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes` |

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

[API reference and types for `nativeHealthDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `apple-health`. [Full guide](../../../docs/health-services/HEALTH-HISTORY.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native | platform-validation-pending | [client.ts](../../local/health/client.ts), [HealthCodecHealthPlugin.swift](../../../../health-codec-native/ios/Sources/HealthCodecHealth/HealthCodecHealthPlugin.swift) | `health-codec/local/health` |
| file | implemented | [health-xml.ts](../../files/health-xml.ts) | `health-codec/files/health-xml` |

Common handles: [nativeHealthDevice](../../api/native-health.ts) (`health-codec/api/sources/native-health`). The native tools property is `.api`; common getters/streams remain on the handle.

nativeHealthDevice uses the shared store bridge; Apple native build/device validation pending.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

[Native source selection](../../../docs/api/HEALTH-ORIGINS.md) binds exact publisher app IDs and checkpoints;actual hardware identity remains separate. Android implementation is emulator tested;Apple build/device acceptance remains pending.

<!-- generated driver guide -->

## HealthKit or Health Connect history

[Apple HealthKit](https://developer.apple.com/documentation/healthkit) · [Android Health Connect](https://developer.android.com/health-and-fitness/guides/health-connect)

Install/sync health-codec-native in your Capacitor app. Configure its HealthKit entitlement or Android metric-specific read permissions. Invoke the permission request from the user's access flow.

~~~js
import { Capacitor } from '@capacitor/core';
import { createHealthKit, createHealthConnect } from 'health-codec/local/health';
import { createCapacitorHealthBridge } from 'health-codec-native';

export async function importSteps({
  targetUserId,
  storeId,
  fromTimeMs,
  toTimeMs,
  signal,
  savePage,
}) {
  const platform = Capacitor.getPlatform();
  if (!['ios', 'android'].includes(platform))
    throw new Error('Open the native app');
  const createStore = platform === 'ios' ? createHealthKit : createHealthConnect;
  const store = createStore({
    bridge: createCapacitorHealthBridge(),
    targetUserId,
    deviceId: storeId,
    connectionId: crypto.randomUUID(),
  });
  try {
    await store.requestReadAccess(['steps'], { signal });
    for await (const page of store.history({
      metric: 'steps',
      fromTimeMs,
      toTimeMs,
      signal,
    })) {
      await savePage(page);
    }
  } finally {
    store.close();
  }
}
~~~

Keep the logical storeId stable. For Android, save beginChanges(metric) before backfill and later drain changes({metric, cursor}). For iOS, start changes({metric, fromTimeMs}) and retain the cursor with that predicate. Commit records, deletions and checkpoint together.

Apple Swift/Xcode acceptance remains pending. [Native setup and checkpoints](../../../../health-codec-native/README.md)

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Phone health history · Core · nativeHealthDevice

`health-codec/api/sources/native-health` · [Type declarations](../../../dist/api/native-health.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `nativeHealthDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor', { metrics: ['sleep'], requestPermissions: true })` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getHrv(request)` | `result.data.hrv` |
| `await device.getSteps(request)` | `result.data.steps` |
| `await device.getWeight(request)` | `result.data.weight` |
| `await device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` |
| `await device.getRespiration(request)` | `result.data.respiration` |
| `await device.getGlucose(request)` | `result.data.glucose` |
| `await device.getHydration(request)` | `result.data.hydration` |
| `await device.getNutrition(request)` | `result.data.nutrition` |
| `await device.getBloodPressure(request)` | `result.data.bloodPressure` |
| `await device.getTemperature(request)` | `result.data.temperature` |
| `await device.getBodyComposition(request)` | `result.data.bodyComposition` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getPower(request)` | `result.data.power` |
| `await device.getSpeed(request)` | `result.data.speed` |
| `await device.getCadence(request)` | `result.data.cadence` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  bridge: Parameters<typeof createHealthKit>[0]['bridge'];
  targetUserId: string;
  storeId: string;
};
~~~

The typed function starts with `export async function runSensor({ bridge, targetUserId, storeId }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof nativeHealthDevice>;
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
  | 'hrv'
  | 'steps'
  | 'weight'
  | 'oxygenSaturation'
  | 'respiration'
  | 'glucose'
  | 'hydration'
  | 'nutrition'
  | 'bloodPressure'
  | 'temperature'
  | 'bodyComposition'
  | 'activity'
  | 'power'
  | 'speed'
  | 'cadence'
>['data'];

type Native = Device['api'];
~~~

[Back to Health records and fitness services](../README.md#health-records-and-fitness-services) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
