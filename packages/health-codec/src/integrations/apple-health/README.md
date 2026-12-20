# Apple Health / HealthKit

<!-- generated overview -->

[Driver directory](../README.md#health-records-and-fitness-services) · [Guide](../../../docs/health-services/HEALTH-HISTORY.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md) · [Example](../../../docs/start/RECIPES.md#healthkit-or-health-connect-history)

**iOS HealthKit bridge and Apple Health XML export**

History, changes and XML implemented. Native Swift/Xcode and iPhone acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For HealthKit, build the iOS app with HealthKit access and a usage description. Supply your bridge or install health-codec-native. Ask the wearer for read access to the requested data.

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Phone health history · `nativeHealthDevice`

#### Setup

Configure the phone bridge for the correct platform. Ask for sleep access on the phone before reading a date range.

Use `{ fromTimeMs, toTimeMs }` for `request`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nativeHealthDevice } from 'health-codec/api/sources/native-health';

const toTimeMs = Date.now();
const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };

const sensor = nativeHealthDevice(client);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', { metrics: ['sleep'] });

  const result = await device.getSleep(request);

  if (result.status === 'ok') {
    console.log(result.data.sleep);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `nativeHealthDevice` |
| --- | --- |
| Read once | `getSleep(request)`, `getHeartRate(request)`, `getHrv(request)`, `getSteps(request)`, `getWeight(request)`, `getOxygenSaturation(request)`, `getRespiration(request)`, `getGlucose(request)`, `getHydration(request)`, `getNutrition(request)`, `getBloodPressure(request)`, `getTemperature(request)`, `getBodyComposition(request)`, `getActivity(request)`, `getPower(request)`, `getSpeed(request)`, `getCadence(request)` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `sleep`, `heartRate`, `hrv`, `steps`, `weight`, `oxygenSaturation`, `respiration`, `glucose`, `hydration`, `nutrition`, `bloodPressure`, `temperature`, `bodyComposition`, `activity`, `power`, `speed`, `cadence` | `changes`, `hasMore`, `nextCursor` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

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

Install/sync health-codec-native in your Capacitor app. Configure its HealthKit entitlement or Android metric-specific read permissions. Invoke the permission request from the user's access flow.

~~~js
import { Capacitor } from '@capacitor/core';
import {
  createHealthKit,
  createHealthConnect,
} from 'health-codec/local/health';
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
  const createStore =
    platform === 'ios' ? createHealthKit : createHealthConnect;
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

Keep the logical storeId stable. For Android, save beginChanges(metric) before backfill and later drain changes({metric,cursor}). For iOS, start changes({metric,fromTimeMs}) and retain the cursor with that predicate. Commit records, deletions and checkpoint together. Apple Swift/Xcode acceptance remains pending. [Native setup and checkpoints](../../../../health-codec-native/README.md)
