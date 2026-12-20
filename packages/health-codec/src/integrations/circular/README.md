# Circular selected phone-store history

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../docs/wearables/CIRCULAR.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Observed publisher-scoped Health Connect/HealthKit records**

Common history and changes implemented. Direct ring/raw signals and approved business cloud/export contracts remain gated.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Phone health history · `circularDevice`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/wearables/CIRCULAR.md) for the accepted values. Pass the [connection or input settings](../../../docs/wearables/CIRCULAR.md) as `setup`.

`input` uses `CircularOptions { targetUserId, connectionId, bridge, deviceId, provider, originAppIds }`. Use `{ fromTimeMs, toTimeMs }` for `request`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { circularDevice } from 'health-codec/local/circular';

const toTimeMs = Date.now();
const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };

const sensor = circularDevice(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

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

| While connected | `circularDevice` |
| --- | --- |
| Read once | `getSleep(request)`, `getHeartRate(request)`, `getSteps(request)`, `getOxygenSaturation(request)`, `getRespiration(request)`, `getActivity(request)`, `getHrv(request)`, `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `sleep`, `heartRate`, `steps`, `oxygenSaturation`, `respiration`, `activity`, `hrv` | `changes`, `hasMore`, `nextCursor` |
| `profile` | `kind`, `brand`, `provider`, `originAppIds` |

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

[Guide](../../../docs/wearables/CIRCULAR.md) · [routes](integration.json) · [primary sources](source.json).

`device.ts` is a small source-specific configuration over the same canonical `api/health-store-profile.ts` coordinator as RingConn. `types.ts` controls provider HRV and optional observed temperature types. Full native `.api` remains available;source-app identity never becomes a physical-ring identity.

Phone-store read access and direct business API/SDK are different contracts. No business account,cloud SDK,radio,CSV schema or actuation is loaded or invented by this entry. The mobile native host remains an optional dependency.

<!-- generated driver guide -->

## Circular: selected phone-store history and separate business access

`health-codec/local/circular` supplies a compact,typed Health Connect/HealthKit source profile over the canonical [native-store workflow](../../../docs/health-services/HEALTH-HISTORY.md). The exact observed publisher IDs are required. It does not log into a Circular account,open the ring's radio or install a business SDK.

```js
import { createHealthApi } from 'health-codec/api';
import { circularDevice } from 'health-codec/local/circular';

const ring = createHealthApi({
  ring: circularDevice({
    provider: 'health-connect',
    bridge,
    targetUserId,
    connectionId,
    deviceId: 'phone-store',
    originAppIds: [origin.appId],
  }),
}).device('ring');
await ring.start({
  metrics: ['sleep', 'hrvRmssd', 'exercise'],
  requestPermissions: true,
});

try {
  const sleep = await ring.getSleep({ fromTimeMs, toTimeMs });
  const hrv = await ring.getHrv({ fromTimeMs, toTimeMs });
  await savePage(sleep);
  await savePage(hrv);
} finally {
  await ring.disconnect();
}
```

`bridge`,authorized identity,publisher selection,time window and persistence belong to the host. Defaults select only sleep and heart rate. Permission prompts are explicit;construction,setup and the static profile do not read records. Unsupported native record availability/source-filter capabilities produce a setup action before a permission request. An empty metric list rejects.

For iOS use `provider:'healthkit'`,select `hrvSdnn` in setup,and supply the optional Apple native host. `.api` retains concrete provider methods;only Android has `beginChanges`. Apple read-grant state remains unknown after a prompt. The Swift bridge has not been compiled or validated on Apple hardware in this Windows workspace.

## Current source/access audit

Circular's [current professionals page](https://www.circular-ring.com/professionals) offers a business dashboard,CSV exports and project-scoped API/SDK access. The [older support article](https://circular.crisp.help/en/article/do-you-have-any-api-sdk-web-dashboard-integration-riqxgu/) describes selected-project API access and phone-store sharing;its unreleased-dashboard roadmap is historical. The current offer does not provide a public production auth/subject/pagination/rate-limit contract or versioned CSV columns. Those routes remain explicit follow-ups,not fabricated clients.

The official [release notes](https://www.circular-ring.com/release-notes) document sports-session sharing in27.61.5,intraday temperature/SpO2/respiration in28.44.0,and HRV synchronization fixes in29.14.2. They do not establish the exact native temperature record type,raw ECG/PPG access or complete proprietary-score export. An app feature is not a usable wire/schema contract.

## Setup and source ownership

1. In the official app,enable the available Apple Health or Android Health Connect sharing and allow the categories you want. Let the app finish syncing. Exact screens depend on the installed app/model.
2. Configure the optional [mobile native host](../../../../health-codec-native/README.md) and only the relevant read permissions. No write/background/extended-history permission or vendor login is introduced by this source profile.
3. Use a bounded authorized native page and `observeHealthOrigins(page)` to choose an entry's `.origin.appId`. Follow [the source-selection guide](../../../docs/api/HEALTH-ORIGINS.md);do not guess package aliases or search all history automatically.
4. Pass the observed IDs to `circularDevice`. Selection is canonical and immutable;native history/change predicates and every page/cursor keep that scope. The publisher can represent several physical devices or app-entered values. It is not a serial,model or account authentication check.

Missing data does not prove denied access,a missing device or unsupported vendor. Confirm the official app actually wrote the selected native category. A capability acknowledgement confirms the host contract,not a cryptographic attestation.

## Getters and exact data

| Handle | Canonical native record | Important limits |
| --- | --- | --- |
| `getSleep(query)` |`sleep`;ordered stage intervals and native stage codes |No sleep score,apnea interpretation or reconstructed total. |
| `getHeartRate(query)` |`heartRate`;bpm quantity/series |No raw PPG or guarantee of a continuous trace. |
| `getSteps(query)` |`steps`;count |No merging/deduplication into a daily total. |
| `getOxygenSaturation(query)` |`bloodOxygen`;% |No optical waveform or inferred diagnosis. |
| `getRespiration(query)` |`respiratoryRate`;breaths/min |Only records actually shared by the publisher. |
| `getActivity(query)` |`exercise`;native session fields |Retains available activity type,laps,segments,authorized route fields and provider-specific events. No calories/distance are reconstructed. |
| `getHrv(query)` |Android `hrvRmssd`;Apple `hrvSdnn`;ms |Different native statistics stay different. No conversion/equivalence or reinterpretation of vendor algorithms. |
| `getTemperature(query)` |Only the explicitly configured native type |Absent from device-specific hints unless a type is selected below. |
| `getProfile()` |Static software contract,publisher IDs,available convenience routes |No native data read,physical ring detection or permission proof. |

Responses keep the existing canonical page locally as `{data:{hrv:page},raw:page}` and analogous metric keys. Upsert/delete order,record IDs,native type,source identity,intervals,offsets,publisher metadata,cursors and native units survive. This `raw` is the supported bridge page,not an unrestricted proprietary SDK dump. `HealthHistoryPage<M>` and `HealthRecordFor<M>` provide one canonical set of metric-specific structural hints across profiles.

The full native `.api` is retained for explicit host-authorized history/change queries and other supported store families. The convenience profile does not advertise raw ECG,proprietary scores,period/mood data,estimated blood pressure/glucose or undocumented account history just because the product has those features. Native SDK/store catalog gaps remain visible;no opaque dataset is silently relabeled as supported sensor data.

## Temperature requires an observed native type

The release notes say temperature without fixing its native type. First inspect the chosen publisher's actual authorized native record,then explicitly select:

```js
const definition = circularDevice({
  ...nativeOptions,
  provider: 'health-connect',
  originAppIds: [origin.appId],
  temperatureRecord: 'skinTemperature',
});
// start with metrics:['skinTemperature'];getTemperature() now has typed delta hints.
```

Android permits an observed `bodyTemperature`,`basalBodyTemperature` or `skinTemperature`;this bridge's Apple route permits the first two. These are choices of native types,not claims that Circular writes all of them. There is no default,fallback or automatic conversion. A wrong-provider or non-temperature type rejects during construction;untyped record overrides cannot retarget an existing getter.

Skin data keeps `kind:'skin-temperature'`,optional `baselineCelsius`,native `measurementLocation` and owned `Float64Array` fields `timestampsMs`/`deltasCelsius`. Missing baseline stays absent,zeros/duplicate times/signed deltas survive,and no absolute/core temperature is invented. Android's feature gate,read permission and whole-page point budget remain in force. Quantity temperatures keep their actual scalar values and units. Apple sleeping-wrist-temperature or another unsupported catalog type is not silently substituted.

## Paging,changes,callbacks and backends

All source profiles share `api/health-store-profile.ts`,the generic native availability/permission workflow and the same bounded native-page operation. Circular's module is a route/metric configuration;it does not depend on RingConn. Imports,construction and getters add no history cache,prefetch,record index or polling job. Setup metric arrays and route choices are snapshotted. Native calls retain their cancellation/deadline/concurrency/record/point budgets.

Use `.api.history()`/`.api.historyPage()` for demand-driven pages. On Android obtain a changes token before backfill,then drain `.api.changes()`;Apple retains its anchored predicate. Commit ordered edits/deletions and the canonical scoped cursor atomically in your backend. A cursor cannot be reused for a different publisher,user,metric or time predicate. Ordinary application callbacks can consume each result;the library does not hide a background sync loop.

Browser module workers can use an explicit host-provided bridge seam. Capacitor plugin calls normally belong to the native app's JavaScript context,so moving processing to a worker requires the host's RPC boundary. Existing [HTTP/socket device registries](../../../../health-codec-node/README.md) can pin the definition,setup,owner,resource and publisher scope. Remote callers must not supply arbitrary bridge objects,read-prompt settings or publisher IDs. The proof uses an authenticated acquisition worker with synthetic records,not a native phone store.

Only the selected source profile,shared coordinator,canonical store and common API are needed by its browser bundle. Native hosts remain optional;no mobile plugin,SDK,cloud backend or other device profile is downloaded or launched by importing this module.

## Validation and remaining gates

Twelve focused Circular checks plus64 affected JavaScript checks cover the shared RingConn/source/store workflows. Strict positive/negative consumers retain exact HRV,sleep,exercise and selected temperature shapes,and reject wrong-provider methods,guessed temperature and invented ECG access. Browser module-worker,authenticated worker-HTTP and isolated offline core-only package proofs are recorded in [the audit](../../../evidence/audits/circular-audit.json). Existing native SDK/Capacitor evidence remains separately scoped;this change adds no native serializer or platform claim.

Direct API/SDK access still needs approved authentication,subject consent,schemas,paging/refresh/rate limits and test entitlement. A production CSV reader needs versioned columns/units/time zones or an authorized representative export. No sample-dashboard display is treated as the production export specification. Direct BLE/control and ECG/PPG contracts remain unimplemented. Real ring/model/region/app-version acceptance and Apple compilation stay priority1,last.
