# Apple Health / HealthKit

<!-- generated overview -->

[Driver directory](../README.md#health-records-and-fitness-services) · [Guide](../../../HEALTH-HISTORY.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md) · [Example](../../../RECIPES.md#healthkit-or-health-connect-history)

**iOS HealthKit bridge and Apple Health XML export**

History, changes and XML implemented. Native Swift/Xcode and iPhone acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { nativeHealthDevice } from "health-codec/api/sources"
~~~

<!-- end overview -->

Integration ID: `apple-health`. [Full guide](../../../HEALTH-HISTORY.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native | platform-validation-pending | [client.ts](../../local/health/client.ts), [HealthCodecHealthPlugin.swift](../../../../health-codec-native/ios/Sources/HealthCodecHealth/HealthCodecHealthPlugin.swift) | `health-codec/local/health` |
| file | implemented | [health-xml.ts](../../files/health-xml.ts) | `health-codec/files/health-xml` |

Common handles: [nativeHealthDevice](../../api/native-health.ts) (`health-codec/api/sources`). The native tools property is `.api`; common getters/streams remain on the handle.

nativeHealthDevice uses the shared store bridge; Apple native build/device validation pending.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

[Native source selection](../../../HEALTH-ORIGINS.md) binds exact publisher app IDs and checkpoints;actual hardware identity remains separate. Android implementation is emulator tested;Apple build/device acceptance remains pending.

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
