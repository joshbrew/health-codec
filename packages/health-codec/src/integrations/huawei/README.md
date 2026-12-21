# Huawei Health Service Kit

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/HUAWEI.md) · [API reference and types](#api-reference-and-types)

**Review synced sleep, steps and other Health Kit records.** Authorize your app for the wearer’s region and the data types you want to read.

**External resources** · [Huawei API](https://developer.huawei.com/consumer/en/doc/HMSCore-References/api_server-0000001050116803) · [Data models](https://developer.huawei.com/consumer/en/doc/HMSCore-References/data-model-0000001054556973) · [Authorization](https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/auth-example-0000001054581058)

<details>
<summary>Supported formats and testing limits</summary>

Health Service Kit REST, OAuth and subscriptions

Public-spec read/poll implementation. Vendor approval, scopes, region and live-account acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read sleep once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Sleep · Cloud request · `huaweiDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/wearables/HUAWEI.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`, `clientId`, `appVersion`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { huaweiDevice } from 'health-codec/api/sources/huawei';
import { createHuaweiClient } from 'health-codec/cloud/huawei';

export async function runSensor({ clientOptions }) {
  const client = createHuaweiClient(clientOptions);
  const toMs = Date.now();
  const request = { fromMs: toMs - 86_400_000, toMs };
  const sensor = huaweiDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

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

**What you should see** · The console shows the reading under `sleep`. Look for `data`, `headers`. The connection closes after the read.

To try heart rate, change `device.getSleep(request)` to `device.getHeartRate(request)` in the task. Check the request options for this reading. Look under `result.data.heartRate`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep(request)` | `result.data.sleep` | `data`, `headers` |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `data`, `headers` |
| Beat intervals or variability (HRV) | `device.getHrv(request)` | `result.data.hrv` | `data`, `headers` |
| Steps | `device.getSteps(request)` | `result.data.steps` | `data`, `headers` |
| Glucose | `device.getGlucose(request)` | `result.data.glucose` | `data`, `headers` |
| Weight | `device.getWeight(request)` | `result.data.weight` | `data`, `headers` |
| Blood pressure | `device.getBloodPressure(request)` | `result.data.bloodPressure` | `data`, `headers` |
| Oxygen saturation | `device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` | `data`, `headers` |
| Temperature | `device.getTemperature(request)` | `result.data.temperature` | `data`, `headers` |
| Heart electrical signal (ECG) | `device.getEcg(request)` | `result.data.ecg` | `data`, `headers` |
| Respiration | `device.getRespiration(request)` | `result.data.respiration` | `data`, `headers` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `data`, `headers` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `data`, `headers` |
| Devices | `device.getDevices()` | `result.data.devices` | `data`, `headers` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `goals` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getSleep(request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  profile: undefined,
  devices: undefined,
});

console.log(batch.results.profile);
console.log(batch.results.devices);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `huaweiDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

See [HUAWEI.md](../../../docs/wearables/HUAWEI.md) for public cloud reads, expected native schemas, scoped OAuth/polling, enterprise subscription controls and validation gates. [integration.json](integration.json) gives canonical source/protocol pointers.

Cloud implementation lives in `cloud/`; the common handle is [device.ts](device.ts). There is no direct native HarmonyOS, proprietary watch BLE or live raw-PPG adapter in this folder. Access approval, region, account and model validation remain explicit.

<!-- generated driver guide -->

## Huawei Health Service Kit

`health-codec/cloud/huawei` is an independent implementation of the public **v2 cloud** contracts reviewed on 2026-10-23. It supplies 23 typed reads, confidential OAuth, owner-bound polling snapshots, enterprise subscription lifecycle helpers, and notification verification. No Huawei SDK, older health-codec package, vendor credential, or automatic timer is bundled.

The [coverage inventory](../../../evidence/coverage/huawei-coverage.json) records the reviewed endpoints, schema evidence, known ambiguities, bounds and acceptance gates. This is an implemented public-spec adapter, **not live approval or physical Watch/Band certification**. Native HarmonyOS/Android sensor APIs, direct Huawei BLE and raw watch PPG streaming are separate unimplemented routes. HONOR devices are not assumed to use Huawei's API.

## A familiar handle

```js
import { createHuaweiClient } from 'health-codec/cloud/huawei';
import { huaweiDevice } from 'health-codec/api/sources/huawei';
import { createHealthApi } from 'health-codec/api';

// Run on your authenticated backend. The host owns the token and bounded transport.
const client = createHuaweiClient({
  request: boundedHostRequest,
  accessToken,
  clientId,
  appVersion: 'and_wear_1.0.0',
});
const watch = await createHealthApi({ watch: huaweiDevice(client) }).start(
  'watch',
);

try {
  const sleep = await watch.getSleep({ fromMs, toMs });
  await saveForAuthorizedParticipant(sleep.raw.data.healthRecords);
  // Native methods and all provider fields remain available:
  const latest = await watch.api.samples.latest([
    'com.huawei.heart_rate_variability',
  ]);
  await saveNativeEnvelope(latest);
} finally {
  await watch.disconnect();
}
```

Application functions, credentials, identities and time ranges above are supplied by the host. `boundedHostRequest` implements the [CloudContext request contract](../../cloud/types.ts): fixed approved origins, deadlines, response-byte limits, redirects/cookies disabled, lower-case response headers, quota accounting, cancellation, and `lossless-integers` JSON parsing. The existing cloud engine supplies this transport within provider operations. Never proxy arbitrary URLs or put the client secret in browser code. The [offline example](../../../examples/huawei.mjs) runs without an account.

Common getters are `getSleep`, `getHeartRate`, `getHrv`, `getSteps`, `getGlucose`, `getWeight`, `getBloodPressure`, `getOxygenSaturation`, `getTemperature`, `getEcg`, `getRespiration`, `getActivity`, `getProfile` and `getDevices`. They retain the **native body and response headers** in `data`/`raw`. Setup activates an already configured client; it does not silently sign in or grant scopes. `getDevices` returns data collectors, which can represent a phone, app or derived source rather than one physical sensor. `getSleep` requests the sleep record and related sleep-state detail. Other sample getters use Huawei's native convergence query; they do not claim untouched hardware samples.

## Native read tree

All paths below are relative to `https://health-api.cloud.huawei.com/healthkit/v2`. GET is used except where indicated. Returned keys, zeroes, unknown extensions, original metadata JSON strings, units, source collectors and deletion lists remain unchanged.

| Method | Native path | Result / query notes |
| --- | --- | --- |
| `collectors.list` | `/dataCollectors` | `dataCollector[]`, optional native cursor and data-type selector |
| `collectors.get` | `/dataCollectors/{id}` | `DataCollector` with app/device/type metadata |
| `samples.get` | `/dataCollectors/{id}/sampleSets/{startNs}-{endNs}` | Collector sample page; up to 2000 points, native cursor |
| `samples.history` | `/dataCollectors/{id}/sampleSets/history` | Inserted/deleted native points; up to 1000, terminal cursor retained |
| `samples.details` | POST `/sampleSet:polymerize` | `group[]`; at most 20 selectors and a 30-day window |
| `samples.statistics` | POST `/sampleSet:polymerize` | Native statistics; 31-day window, interval or calendar grouping |
| `samples.daily` | POST `/sampleSet:dailyPolymerize` | Explicit `yyyyMMdd`, fixed-offset timezone and selected types |
| `samples.latest` | `/sampleSets/latestSamplePoint` | Type-keyed point map; missing types remain absent |
| `samples.dailyActivity` | POST `/sampleSet:dailyActivitySummary` | Native daily activity; Huawei Health >=14.0.8.300 |
| `activities.list` | `/activityRecords` | Workouts, deletions, `hasMoreData`, cursor; source/detail/type filters |
| `healthRecords.list` | `/healthRecords` | Type-specific records with optional related sample sets |
| `healthRecords.forCollector` | `/dataCollectors/{id}/healthRecords` | Nanosecond window, limit and native cursor |
| `profile.privacy` | `/profile/privacyRecords` | Native opinion 1/2/3; distinguishes Health-app authorization |
| `profile.scopes` | `/consents/{clientId}` | Native localized scope description/authorization envelope |
| `profile.basic` | `/user/basicInfos` | Gender and optional age; requires its separate personal scope |
| `goals` | `/sampleConfigs?type=9002&id=...` | Step, calorie, duration or active-hour goal |
| `subscriptions.list` | `/subscriptions` | Existing subscription records; retains both documented envelope forms |
| `subscriptions.achievements` | `/subscriptions/{id}/achievedRecord` | Scenario-goal results; requires an existing scenario subscription |
| `sync.latest` | `/cloudSyncMessages/receipts?dataType=all` | Native sync receipt; wait at least 5 minutes between calls |
| `performance.latest` | `/athleticPerformance/latest` | Running ability/condition/fitness/fatigue and predicted times; special access |
| `performance.history` | `/athleticPerformance` | Day-keyed performance values; explicit timezone, up to 31 days |
| `trends.get` | `/healthTrends` | Native trend reports; special access, documented language `zh-CN` |
| `reports.get` | `/sportReports` | Personal/cumulative sport scores; special access |

The native latest-point reference lists heart rate, BP, SpO2, glucose, weight, height, stress, VO2max, temperature and ECG details; newer type guides also describe latest HRV. This discrepancy is retained as an acceptance gate. Passing a catalog type does not establish its availability on every endpoint/device. No medical interpretation is added to native scores, ECG fields, glucose or trends.

### Time, field and schema hints

Activity and convergence-query windows use **milliseconds**. Collector sample sets and health-record windows use **19-digit nanoseconds**. `huaweiNanoseconds(ms)` performs exact BigInt conversion, and native nanosecond inputs accept string/BigInt only. Do not multiply milliseconds as a floating-point Number. The transport preserves unsafe JSON integers as decimal strings; already rounded numbers in native long fields are rejected. No epoch, time-zone, physiological-unit or sampling-rate inference occurs.

The adapter declares 50 shared native models and 104 public data types with 454 named fields. [Runtime metadata](cloud/data-types.ts) contains native field types, units, guide links and documented read-scope candidates. These metadata scopes are **not** an inferred AND grant rule. `HuaweiFieldName<Type>` narrows field names, and `samples.latest([...])` plus `healthRecords.list({dataType: ...})` narrow known native value names while preserving numeric slots and custom-type access. Other record/summary/deletion shapes retain their concrete declared fields and unknown extensions.

Examples include RMSSD HRV, finger-prick/continuous glucose, BP, SpO2, ECG details/records, body versus skin temperature, sleep breathing, menstrual/reproductive records, exercise kinetics and source metadata. Availability is conditional on approved scopes, user grants, app/version, region and exact model. The catalog contains no model certification or permission entitlement.

Public-reference ambiguities are explicit: subscription tables use a wrapper but examples use an array; the sample-set table requires `timeZone` while duration examples omit it; health-record endpoint tables link a plural wrapper but examples contain direct records; `ScopeLangItem.appName` is declared Long; `MessageResp` is referenced but absent from the common-model page. The code preserves wire data and avoids inventing undocumented receipt fields. Types describe audited expected output; they are not a full schema validator for every proprietary extension.

## Login, refresh and scheduled history

Huawei application approval and selected read scopes are required before real access. Individual and enterprise application routes are documented; subscription notifications additionally require an **enterprise** developer account and registered/tested callback. The library performs no developer registration or consent on the user's behalf.

```js
import { createHuaweiProvider } from 'health-codec/cloud/huawei';
import { createCloudEngine } from 'health-codec/cloud';

const sleepScope = 'https://www.huawei.com/healthkit/sleep.read';
const provider = createHuaweiProvider({
  clientId,
  clientSecret,
  redirectUri,
  appVersion: 'and_wear_1.0.0',
  scopes: [sleepScope],
  historyStartMs,
  feeds: [
    {
      metric: 'sleep',
      kind: 'health-records',
      dataType: 'com.huawei.health.record.sleep',
      scopes: [sleepScope],
    },
  ],
});
const cloud = createCloudEngine({
  providers: [provider],
  store,
  authorize,
});
const login = await cloud.beginAuthorization({ principalId, target });
// Send login.authorizationUrl to the user; complete the one-use authenticated callback.
```

Use the existing [cloud engine workflow](../../../docs/api/CLOUD.md) to finish authorization, schedule selected metrics, read records and stop the engine/store. Store and authorization policy are host-owned. Engine HTTP/storage can use the existing workers and server routes; no worker/timer is created per participant or per API call.

`createHuaweiOAuth` supplies the same confidential exchange/refresh flow for custom hosts. Authorization requests include `openid` and `access_type=offline`. Token forms use the official login endpoint. Token-info requests authenticate the app ID and app-scoped OpenID, rather than trusting an arbitrary target user or decoding an unverified ID token. Granted scopes cannot exceed the requested ceiling. A rotating refresh result reaches durable engine storage **before** the next token-info request, after which identity and scope are reverified. The public confidential reference does not document S256, so the provider declares that limitation explicitly rather than retrying an undocumented browser flow. This adapter does not implement carrier-specific server discovery or login-free native SDK authorization.

Polling feeds support `samples` (converged detail), `health-records`, and `activities`, with explicit required scopes and native type/filter settings. Other native reads remain available on `.api` for the host's specific workflows. Defaults are one-day windows, seven-day overlap, 15-minute minimum cycles, 10,000 native requests per cycle, two concurrent jobs, and conservative app/account request budgets. These budgets are host safeguards, not published Huawei quotas. Pass a stable history floor; changing it or feed predicates requires explicit reconciliation. Historical access may be narrower than the requested range according to the account/app's actual history entitlement.

Each query window produces native response parts and a completion manifest. `assembleHuaweiWindows(records)` exposes a window only when every part matches its manifest's reconciliation cycle. Capacity responses trigger bounded window bisection down to one second, and activity cursors cannot repeat. Hidden nested sample cursors fail rather than claiming complete history. Body size, page count and cursor count/length remain bounded; no record-ID cache or fabricated native IDs are needed. Native delete lists are retained inside snapshots. They are not converted to guessed sample tombstones or deduplicated across overlapping native windows. This is a bounded observation archive, not a promise of a complete deletion-aware mirror: use explicit collector `samples.history` for its native change log and reconcile older history when needed.

## Enterprise notifications

`createHuaweiSubscriptions({request, accessToken, clientId, appVersion})` separates explicit `register({subscriberId,eventTypes})` and `remove(subscriptionId)` from the read client. It requires the host's approved enterprise subscriber and authorized user token. No health-data write/delete API is exposed by this helper. Its scenario-goal configuration uses the shared native goal models; live scenario registration remains unvalidated.

Huawei's published HMAC signs the concatenated **OpenID, event type and event time**, using a Base64-decoded subscriber secret. It does not sign the complete JSON. `createHuaweiNotificationVerifier` returns only that verified tuple, enforces configured event types, exact Base64, bounded bytes and freshness, and excludes unsigned metadata/subscription/object/deletion fields. The provider's optional `notifications.events` map translates approved signed event types to existing feed metrics. The encrypted engine deduplicates the tuple and rechecks current account ownership/grants before enqueueing history reconciliation. An attacker changing unsigned metadata cannot inject measurements or targeted deletes. HTTP controllers should acknowledge according to Huawei's documented callback contract after verification/enqueue succeeds.

Scenario-array goal notifications use a different body and are not accepted by this tuple verifier. Query `subscriptions.achievements` under an authenticated account instead. Remote cancellation/user-deletion callbacks are not treated as signed clinical records or automatically converted to local destructive actions.

## Validation and remaining acceptance

32 focused Huawei checks pass, including all 23 native read branches, exact integer clocks, generic/native handles, malformed queries, OAuth app/subject/scope binding, refresh ordering, bounded snapshots, signed-tuple tampering/freshness and subscription lifecycle shapes. Three checks use the actual encrypted Node worker store and CloudEngine to verify participant access, rotated-token persistence order, callback deduplication and withdrawn host authorization. Synthetic requests contact no vendor, account, callback or physical device.

Live Huawei developer approval, scope/history/region entitlements, Watch/Band sync, real token refresh, proprietary score access, enterprise callbacks, scenario-goal registration and native platform/radio behavior remain unvalidated. No claim is made that every named sensor is physically present or readable on every watch. No full-repository test run, credentials or automatic account polling is installed by this increment.

Primary references: [current REST index](https://developer.huawei.com/consumer/en/doc/HMSCore-References/api_server-0000001050116803), [common models](https://developer.huawei.com/consumer/en/doc/HMSCore-References/data-model-0000001054556973), [authentication](https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/auth-example-0000001054581058), [token exchange](https://developer.huawei.com/consumer/en/doc/HMSCore-References/account-obtain-token_hms_reference-0000001050048618), [token identity](https://developer.huawei.com/consumer/en/doc/HMSCore-References/account-gettokeninfo-0000001050050585), [subscription setup](https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/subscription-0000001078496860), [signature contract](https://developer.huawei.com/consumer/en/doc/HMSCore-References/subscriber-event-0000001076878214), and the per-type links in `huaweiDataTypes`.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · huaweiDevice

`health-codec/api/sources/huawei` · [Type declarations](../../../dist/integrations/huawei/device.d.ts) · [Client types](../../../dist/cloud/huawei.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createHuaweiClient(clientOptions)` | The client to pass to `huaweiDevice`. |
| `huaweiDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getHrv(request)` | `result.data.hrv` |
| `await device.getSteps(request)` | `result.data.steps` |
| `await device.getGlucose(request)` | `result.data.glucose` |
| `await device.getWeight(request)` | `result.data.weight` |
| `await device.getBloodPressure(request)` | `result.data.bloodPressure` |
| `await device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` |
| `await device.getTemperature(request)` | `result.data.temperature` |
| `await device.getEcg(request)` | `result.data.ecg` |
| `await device.getRespiration(request)` | `result.data.respiration` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `goals` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createHuaweiClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof huaweiDevice>;
type ClientOptions = Parameters<typeof createHuaweiClient>[0];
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
  | 'glucose'
  | 'weight'
  | 'bloodPressure'
  | 'oxygenSaturation'
  | 'temperature'
  | 'ecg'
  | 'respiration'
  | 'activity'
  | 'profile'
  | 'devices'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
