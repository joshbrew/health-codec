# RingConn selected phone-store history

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/RINGCONN.md) · [API reference and types](#api-reference-and-types)

**Read the sleep, heart rate and oxygen records shared by RingConn.** Sync to the phone and select the RingConn source in Health Connect or Apple Health.

**External resources** · [RingConn support](https://ringconn.com/blogs/guides/health-connect-sync)

<details>
<summary>Supported formats and testing limits</summary>

Observed publisher-scoped Health Connect/HealthKit records

Canonical history, changes and native provenance implemented. Direct ring BLE/cloud/export and physical acceptance unresolved.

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

### Sleep · Phone health history · `ringConnDevice`

#### Setup

Sync the device to the phone’s health store first. Use the source app IDs from that store. Call from a permission button to request the last 24 hours of sleep. [Set up the phone bridge](../../../docs/wearables/RINGCONN.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `bridge`, `deviceId`, `provider`, `originAppIds`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ringConnDevice } from 'health-codec/local/ringconn';

export async function runSensor({ input }) {
  const toTimeMs = Date.now();
  const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };
  const sensor = ringConnDevice(input);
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
| Weight | `device.getWeight(request)` | `result.data.weight` | `changes`, `hasMore`, `nextCursor` |
| Oxygen saturation | `device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` | `changes`, `hasMore`, `nextCursor` |
| Respiration | `device.getRespiration(request)` | `result.data.respiration` | `changes`, `hasMore`, `nextCursor` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `changes`, `hasMore`, `nextCursor` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `kind`, `brand`, `provider`, `originAppIds` |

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

[API reference and types for `ringConnDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Setup and data guide](../../../docs/wearables/RINGCONN.md) · [routes](integration.json) · [primary sources](source.json).

`types.ts` declares RingConn scope/profile types;canonical HealthHistoryPage/HealthRecordFor provide page hints. `device.ts` configures the shared api/health-store-profile.ts coordinator as one inert `ringConnDevice` definition over the existing native health client and common workflow. The exact observed publisher IDs are mandatory;they identify an app,not a physical ring or serial.

Health Connect and HealthKit remain separate providers. Android adds the feature-gated skin-temperature delta shape;the Apple handle has no skin-temperature method. Full native queries/changes/deletions stay on `.api`. Native bridge/platform dependencies are optional and imported by the host. No vendor SDK,private BLE/cloud adapter or guessed export reader is bundled.

<!-- generated driver guide -->

## RingConn selected phone-store history

`health-codec/local/ringconn` supplies a small, typed RingConn workflow through an explicitly selected Health Connect or HealthKit publisher. It reuses the canonical [native-store client](../../../docs/health-services/HEALTH-HISTORY.md), [source predicates](../../../docs/api/HEALTH-ORIGINS.md) and common device workflow. It does not connect directly to the ring or log into RingConn's cloud.

```js
import { createHealthApi } from 'health-codec/api';
import { ringConnDevice } from 'health-codec/local/ringconn';

// bridge is your installed optional native host;origin.appId was selected
// from this user's actual records using observeHealthOrigins(page).
const ring = createHealthApi({
  ring: ringConnDevice({
    provider: 'health-connect',
    bridge,
    targetUserId,
    connectionId,
    deviceId: 'phone-store',
    originAppIds: [origin.appId],
  }),
}).device('ring');
await ring.start({
  metrics: ['sleep', 'heartRate', 'skinTemperature'],
  requestPermissions: true,
});

try {
  const sleep = await ring.getSleep({ fromTimeMs, toTimeMs });
  const skin = await ring.getTemperature({ fromTimeMs, toTimeMs });
  await persistPage(sleep);
  await persistPage(skin);
} finally {
  await ring.disconnect();
}
```

Identity, bridge, time window and persistence are application inputs. Native setup is separate from RingConn app syncing. Defaults request only `sleep` and `heartRate`; permission prompts occur only with `requestPermissions:true`. An unavailable platform, source-filter capability or selected record family returns a setup action before requesting permissions. An empty setup metric list rejects. No data is read during construction, setup or `getProfile()`.

For iOS choose `provider:'healthkit'` and your Apple bridge. The returned type has no RingConn skin-temperature getter and no Android `beginChanges` method. HealthKit source remains uncompiled/unvalidated on this Windows host; read-grant state remains `unknown`, including after a completed native prompt. Common runtime handles keep their familiar lexicon and report unsupported methods; device-specific TypeScript hints advertise only this definition's getters.

## Configure the publisher and native host

1. Let the official RingConn app synchronize and enable the desired phone-store categories in its sharing settings. On Android the documented path is Me → Data Management → Connect to Health Connect; exact menus can vary with app versions. On iOS enable the available Apple Health connection/categories.
2. Install/build the optional [Capacitor native host](../../../../health-codec-native/README.md) with the platform setup it documents. Declare only read permissions for requested types. Android skin temperature additionally requires `android.permission.health.READ_SKIN_TEMPERATURE` and an available `FEATURE_SKIN_TEMPERATURE`; the bridge checks the feature before permission/history/change operations. No background-read or write permission is added.
3. Discover publishers from a bounded authorized native page using `observeHealthOrigins(page)`. Select an entry's `.origin.appId`. Never guess package/bundle aliases from the brand. Filtered native queries require capability acknowledgement and exact publisher scope on every page/cursor.
4. Create the definition using those IDs. `originAppIds` is mandatory and nonempty, canonicalized and frozen. A publisher may represent several rings or user-entered app records; it is not a physical ring identity or serial check.

If discovery returns no records, do not infer denial, an unsupported ring or an empty account. Confirm the app actually wrote the chosen category. Discovery is not an automatic full-history scan. Host-owned user/store/connection IDs are distinct from publisher IDs.

## Data and hints

The [baseline RingConn guide](https://ringconn.com/blogs/guides/health-connect-sync) describes a subset of app data, including HRV limitations. Its category list predates [the official4.5.0 release](https://ringconn.com/zh/blogs/%E6%B6%88%E6%81%AF/ringconn-v4-5-0-is-here), which adds respiratory-rate sharing on both platforms and skin-temperature sharing on Android. These are app-level routes, not a guarantee that a particular account/model wrote every record. The installed SDK/native store is authoritative for record availability.

| Common getter | Checked native page | Limits |
| --- | --- | --- |
| `getSleep(query)` | `sleep`; stage intervals and original stage codes | No scores, apnea diagnosis or reconstructed totals. |
| `getHeartRate(query)` | `heartRate`; series or quantity in bpm | Shared summaries are not raw PPG or a guaranteed continuous trace. |
| `getHeartRate({...query,record:'restingHeartRate'})` | `restingHeartRate`; quantity in bpm | Select it in setup explicitly; never calculated from another series. |
| `getSteps(query)` | `steps`; count | No merging of overlapping sources or inferred daily total. |
| `getWeight(query)` | `bodyMass`; kg | May be app-entered rather than ring-measured. |
| `getOxygenSaturation(query)` | `bloodOxygen`;% | No raw optical data. |
| `getRespiration(query)` | `respiratoryRate`; breaths/min | App4.5.0+ documented sharing; both stores. |
| `getActivity(query)` | `activeEnergy`; kcal | No exercise-session export or resting-calorie reconstruction inferred. |
| `getTemperature(query)` | `skinTemperature`; structured deltas in degC | Android only, app4.5.0+ and native feature required; not body/basal temperature. |
| `getProfile()` | Static software contract, provider, selected publisher IDs and convenience metrics | No data pull, permission proof, physical model or firmware detection. |

`height` in setup supports explicit `.api.historyPage({metric:'height',...query})` in meters. The resting-energy category does not establish which exact native record was written. The full `.api` retains actual store queries/permissions/change functions for host-authorized records; it does not claim undocumented RingConn outputs. Familiar getters outside the setup selection return unsupported before reading data. Sleep and temperature editor hints narrow the returned upsert record to its exact structural kind; upserts and deletions remain discriminated.

## One data format and full native access

Successful common calls keep `{data:{sleep:page},raw:page}` or `{data:{temperature:page},raw:page}`. These are the same canonical provider page locally, without brand-specific renaming, aggregation or a second cursor format. Pages retain source identity, publisher scope, ordered changes, record IDs, native type, intervals, offsets, available origin metadata and `nextCursor`. This `raw` is the supported native-bridge page, not an unrestricted copy of a proprietary app or every native SDK metadata field.

Skin records have `kind:'skin-temperature'`, `metric:'skinTemperature'`, `unit:'degC'`, native `measurementLocation`, optional `baselineCelsius`, and owned `Float64Array` fields `timestampsMs`/`deltasCelsius`. Missing baseline remains absent; real zero remains zero. Duplicate timestamps and signed deltas survive. The wrapper never sums deltas or invents an absolute/core temperature. Android serializers preserve the SDK interval/offsets and stably order delta samples by native time. See [Android's skin-temperature contract](https://developer.android.com/health-and-fitness/health-connect/features/skin-temperature).

Use `.api.history()`/`.api.historyPage()` for demand-driven paging. Android `.api.beginChanges(metric)` then backfill/drain `.api.changes()` with its scoped cursor. Apple uses its anchored query workflow. Store changes/deletions and the cursor atomically in the host; do not relabel cursors across publishers, metrics, time predicates or users. No wrapper polling, history cache, record index or background acquisition is installed. Each native request remains cancellable and uses the existing concurrency/deadline/record/point budgets. Every skin delta counts toward the whole-page point budget before typed arrays/cursors are accepted.

## Workers,servers and dependencies

The browser entry contains only this profile and canonical health-store/common modules. No mobile plugin, cloud backend or other device is installed or launched by importing it. The optional native host remains the application's dependency. Browser module workers can use a host-supplied bridge implementation; Capacitor plugin calls ordinarily belong to the native app's JavaScript context and require an explicit host RPC seam if processing is moved to a worker.

For HTTP/socket applications, use the existing [device server registry](../../../../health-codec-node/README.md) with a host-created definition and pinned `setup`/resource ownership. Do not accept arbitrary bridge objects, publisher scope or permission-prompt settings from a remote caller. The focused worker-HTTP proof uses synthetic records and an authenticated owner/device registry. Store record/point budgets are separate from RPC payload budgets; choose bounded pages. There is no RingConn cloud key/token flow in this route.

## Validation and remaining gates

Strict build and positive/negative consumers cover concrete skin/sleep shapes, provider-specific APIs and unsupported metric/setup hints. Twelve focused JavaScript checks plus 52 affected source/history/common checks pass. Two native SDK tests run on the installed read-only Android 17/API37 emulator, using only the official Health Connect fake and a feature-status test double. The generated SDK fixture also passes the public JavaScript normalizer. The optional bridge compiles against connect-client1.1.0; the three real JavaScript/Capacitor smoke checks test availability/permission status without prompting or reading personal health records. Browser-worker, authenticated worker-HTTP and core-only offline-package proofs are tracked in [the audit](../../../evidence/audits/ringconn-audit.json).

The official export/privacy material does not provide the versioned CSV columns needed for a faithful dedicated importer. No CSV schema, developer endpoint or BLE wire protocol is invented. A documented schema or authorized representative export is needed for that route. Raw PPG, proprietary scores, full vendor-account history, direct BLE/cloud access and additional native types remain separate. HealthKit compilation, real RingConn4.5.0 ingestion, model/region/permission behavior and physical data acceptance remain priority 1, last.

Rebuild native and JavaScript pieces together when updating the record catalog. An old JavaScript bundle cannot normalize a new native record identifier; the example host's build/sync steps keep both sides aligned.

## Shared profile coordinator

RingConn and [Circular](../../../docs/wearables/CIRCULAR.md) now use one internal api/health-store-profile.ts coordinator for strict route choices, setup, source scope and typed getter generation. Canonical HealthHistoryPage<M>/HealthRecordFor<M> types replace brand-specific page type names; the runtime page and cursor format are unchanged. Neither profile imports the other. The RingConn regressions, browser/HTTP and offline-package proofs pass after consolidation; the selected graph is recorded in its current audit.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Phone health history · Core · ringConnDevice

`health-codec/local/ringconn` · [Type declarations](../../../dist/local/ringconn.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `ringConnDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', { metrics: ['sleep'], requestPermissions: true })` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getSteps(request)` | `result.data.steps` |
| `await device.getWeight(request)` | `result.data.weight` |
| `await device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` |
| `await device.getRespiration(request)` | `result.data.respiration` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof ringConnDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof ringConnDevice>;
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
  | 'weight'
  | 'oxygenSaturation'
  | 'respiration'
  | 'activity'
  | 'profile'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
