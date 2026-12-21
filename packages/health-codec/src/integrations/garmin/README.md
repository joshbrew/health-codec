# Garmin

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/GARMIN-PERSONAL.md) · [API reference and types](#api-reference-and-types)

**Review personal health logs or import a recorded activity.** Use an authorized Garmin Personal account or a FIT file. Business sensor feeds require separate approval.

**External resources** · [Garmin Personal API](https://developer.garmin.com/gc-developer-program/personal/personal-api) · [API explorer](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/) · [FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/)

<details>
<summary>Supported formats and testing limits</summary>

Garmin Personal cloud, Business account controls and FIT files

Live auth/settings/subject preflight and official FIT sample checked. Other live data and Business sensor feeds remain pending/gated.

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

### Sleep · Cloud request · `garminPersonalDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/wearables/GARMIN-PERSONAL.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`. |
| `date` | The day to request in YYYY-MM-DD format. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, date })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { garminPersonalDevice } from 'health-codec/api/sources/garmin';
import {
  createGarminPersonalClient,
} from 'health-codec/cloud/garmin/personal';

export async function runSensor({ clientOptions, date }) {
  const client = createGarminPersonalClient(clientOptions);
  const request = { date };
  const sensor = garminPersonalDevice(client);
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

**What you should see** · The console shows the reading under `sleep`. Look for `id`, `calendarDate`, `sleepTimeSeconds`. The connection closes after the read.

To try heart rate, change `device.getSleep(request)` to `device.getHeartRate(request)` in the task. Check the request options for this reading. Look under `result.data.heartRate`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep(request)` | `result.data.sleep` | `id`, `calendarDate`, `sleepTimeSeconds`, `napTimeSeconds` |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `calendarDate`, `startTimestampGMT`, `endTimestampGMT`, `startTimestampLocal` |
| Beat intervals or variability (HRV) | `device.getHrv(request)` | `result.data.hrv` | `hrvSummary`, `hrvReadings`, `startTimestampGMT`, `endTimestampGMT` |
| Activity | `device.getActivity()` | `result.data.activity` | `length` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `displayName`, `preferredLocale`, `measurementSystem`, `firstDayOfWeek` |
| Nutrition | `device.getNutrition(request)` | `result.data.nutrition` | `dailyNutritionContent`, `dailyNutritionGoals`, `dayEndTime`, `dayStartTime` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `read`, `downloadActivity` |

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
  activity: undefined,
  profile: undefined,
});

console.log(batch.results.activity);
console.log(batch.results.profile);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `garminPersonalDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `garmin`. [Full guide](../../../docs/wearables/GARMIN-PERSONAL.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-garmin-personal.ts](cloud/expected-garmin-personal.ts), [garmin-business.ts](cloud/garmin-business.ts), [garmin-personal.ts](cloud/garmin-personal.ts), [device.ts](device.ts) | `health-codec/cloud/garmin/personal`, `health-codec/cloud/garmin/business` |

Common handles: [garminPersonalDevice](device.ts) (`health-codec/api/sources/garmin`). The native tools property is `.api`; common getters/streams remain on the handle.

Personal client implemented; Business sensor feeds require approved access.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Garmin Connect Personal API

Independent implementation of Garmin's public Personal API 1.0.0. Direct import:
`health-codec/cloud/garmin/personal`. No Garmin Python package, old decoder or
unofficial Connect password/session library is used at runtime.

The public [Personal guide](https://developer.garmin.com/gc-developer-program/personal/personal-api),
[FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/)
and [Swagger reference](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/)
are available without signing in. The `/personal/` landing page redirects in
client-side JavaScript; its initial HTML does not contain these instructions.
Business portal documentation has separate access checks.

## Authentication and ownership

Create a key through [Garmin Connect settings](https://connect.garmin.com/app/settings/personalApiToken).
Keep it in the host's secret store or environment, never browser storage, source,
URLs, command arguments, diagnostic logs or chat. The key is shown once. The FAQ
offers key lifetimes of 30/90/180 days or one year. Deleting a key invalidates it
and its associated access tokens.

The key is not itself a bearer token. The documented flow is:

1. `POST https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token`
   with `Authorization: ApiKey <key>` and no username/password/session cookie.
2. The response is **plain-text JWT**, not an OAuth JSON token object.
3. Data GETs use `Authorization: Bearer <temporary-token>` on the same origin.
   Tokens last at most 24 hours or the key's remaining lifetime. There is no
   refresh-token grant; obtain another bearer from the key when needed.

`exchangeGarminPersonalKey({ apiKey, request, nowMs })` exposes that exchange for
an explicit controlled host request function. It returns `accessToken` and
`expiresAtMs`. JWT `exp` only shortens the memory cache lifetime, capped at 24h;
the decoded payload is not used as verified account identity. Do not log its
return value.

The provider accepts an engine credential with `kind: 'api-key'`. Its
`accessToken` field holds the **Personal key**, despite the generic engine field
name. SQLite encrypts that credential using the host-owned encryption key. The
Garmin bearer is cached only in a bounded provider-local memory map, keyed by
account ID and a hash of the Personal key. Default capacity is 32, configurable
with `maxTokenCacheEntries` (1–1,024). Expiry/restart/eviction obtains a new
bearer and rechecks account identity; no disk bearer cache is created.

An unexpected bearer HTTP401 invalidates the cached bearer and requires explicit
reauthorization/relinking. It does not repeatedly retry the key or fall back to
password login. Expiration detected before a request renews automatically. A
deleted/expired Personal key must be replaced through Garmin settings.

Verification reads settings for the account's timezone and a current daily
summary for the upstream numeric `userProfileId`. An optional expected
`providerUserId` must match. No identity is derived from the key suffix, display
name, supplied participant ID or unsigned JWT claims. If the stable numeric ID
or timezone cannot be obtained, linking fails explicitly. Use
`calendarTimeZone` to supply a deliberate valid IANA timezone override if the
upstream setting is unavailable/unsupported. Declared subject IDs returned in
history responses must also agree with the linked subject.

`garminPersonalReadScope` is the **local engine capability label**
`garmin.personal.read`; it is not a scope claimed to have been granted by Garmin.
Garmin's public Personal reference does not advertise granular OAuth grants or
quota headers. Host authorization still controls every selected metric and
participant, including reproductive/nutrition data. An accepted key does not
establish availability of every data set on that account/device.

Personal access is for the user's own data. Mapping that account to an app's
`targetUserId` does not turn it into a commercial multi-user API. Business follows
through its separate approved program; see [GARMIN.md](../../../docs/wearables/GARMIN.md).

## Host setup and polling

```js
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import {
  createGarminPersonalProvider,
  garminPersonalReadScope,
} from 'health-codec/cloud/garmin/personal';

const store = await createNodeCloudStore({
  path: './private-health.sqlite',
  encryptionKey: await applicationSecrets.getHealthStoreKey(),
});
const provider = createGarminPersonalProvider({
  historyStartDate: '2026-10-01', // deliberate user-local start date
  windowDays: 7,
  reconcileDays: 7,
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  authorize: applicationHealthPolicy, // required; check owner/subject/action/metric
});
await engine.link({
  principalId: ownerId,
  target: {
    id: 'my-garmin',
    providerId: 'garmin-personal',
    ownerId,
    targetUserId: myParticipantId,
    environment: 'production',
  },
  credential: {
    kind: 'api-key',
    accessToken: await applicationSecrets.getGarminPersonalKey(),
    scopes: [garminPersonalReadScope],
  },
});
await engine.schedule({
  principalId: ownerId,
  accountId: 'my-garmin',
  metric: 'heart-rate',
  everyMs: 15 * 60 * 1000,
});
engine.start(); // explicit opt-in; construction/linking do not start collection
// await engine.schedule({ ..., everyMs: null }); // remove that schedule
// await engine.disconnect({ principalId: ownerId, accountId: 'my-garmin' });
// await engine.stop(); await store.close();
```

Use the [cloud host/storage contract](../../../docs/api/CLOUD.md) for application authorization,
durable encryption-key handling, service lifecycle, diagnostics, response budgets
and retention. To import once, `engine.enqueue` then `engine.runDue` replaces the
schedule/start calls. No application UI or Google Drive sharing automatically
enables this integration. No desktop reminder/automation is created.

Default minimum metric interval is 15 minutes; configurable `pollIntervalMs` is
60 seconds to 365 days. The default **local conservative request budget** is
60/minute and 2,000/day shared by the provider, concurrency one. These are not
advertised Garmin limits. Override `rate` only for the actual account/app policy;
HTTP429/Retry-After goes through the engine's shared backoff. A date window is
one request per day/range, not per sample. Tokens are reused until expiry.

## Complete read surface

`createGarminPersonalClient({ request, accessToken, requestBytes?, maxExportBytes? })`
offers `read(operation, pathParameters?, query?)` for all 25 documented JSON GETs.
It performs no background work. `request` must enforce host permission, origin,
timeouts, byte limits and shared quotas, just like the cloud engine's request
hook. All original JSON properties, including undocumented future fields, are
retained. Large integer tokens use the engine's lossless-integer mode.

| Operation / polling metric | Data / parameters |
| --- | --- |
| `settings` | Preferences, timezone, display units and training days; current snapshot |
| `heart-rate-zones` | Current zone configuration by sport; optional `generateDefaults` query is explicit, not used by polling |
| `activities` | Paginated summaries/metadata and complete returned activity fields; every documented search filter, repeated `excludedActivitySubType`/`requiredField` arrays |
| `activity` (explicit read) | Detailed summary, measurements, split summaries and metadata; path `activityId` |
| `activity-workouts` (explicit read) | Performed workout/step data; path `activityId` |
| `fitness-age` | A target local day's fitness-age/components; `calendarDate`, optional `fullHistoryScan` |
| `weight-goals` | Effective goal ranges; `startDate`, `endDate` |
| `hrv` | Daily HRV summary/readings/baseline/status and original clocks; `calendarDate` |
| `hrv-summaries` | Date-range summaries; `fromDate`, `toDate` |
| `nutrition` | Daily food/nutrient logs/goals/meals/media references; path `date`, explicit optional include flags/`mealId` |
| `menstrual-summary` | Cycle summary; `calendarDate` |
| `menstrual-day` | Daily symptoms, logged flow/mood, analysis and pregnancy/goal fields when returned; `calendarDate`, optional `todayDate`, `reducedResponse`, `skipbm`, `includeAnalysis` |
| `sleep` | Complete daily sleep/nap/score/need/respiration and returned sensor series; query `date` |
| `sleep-summaries` | Date range, maximum 31 inclusive dates |
| `hydration` | Daily hydration/goals, maximum 31 inclusive dates |
| `steps` | Daily steps, maximum 28 inclusive dates |
| `stress` | Daily stress statistics, maximum 28 inclusive dates |
| `daily-summary` | Steps/calories/intensity, stress, HR, Body Battery, respiration, oxygen, hydration and all returned wellness fields; query `calendarDate` |
| `daily-summaries` | V2 nested movement/calories/HR/stress/Body Battery/respiration/oxygen/hydration/chronology; `startDate`, `endDate`, bounded to 365 inclusive dates here |
| `weight-entries` | Original dated weight/body-composition entries; `startDate`, `endDate` |
| `weight-summaries` | Range averages/adjacent/daily weights; `startDate`, `endDate`, optional `includeAll` |
| `body-battery` | Range reports, events and returned sample arrays; `startDate`, `endDate`, optional `chunks`; maximum 31 inclusive dates |
| `spo2` | Daily oxygen/acclimation and sample descriptors; `calendarDate` |
| `heart-rate` | Daily HR, descriptors, original timed samples/abnormal flags and thresholds; query `date` |
| `wellness-activities` | Detected activity summaries; inclusive `fromDate`, `untilDate` |

Activity search also accepts distance/duration/elevation/depth/location/power,
activity subtype/event, favorites, child-exclusion, sorting and dive filters.
Names/types are validated against the public reference; unknown keys/routes and
extra path keys fail before requests. Strings are encoded as parameter values,
never interpreted as URLs. Signed elevation values are allowed. Activity IDs
accept exact decimal strings or safe integers, never rounded large numbers.
Partial date filters are allowed for explicit activity search.

The provider exposes **23 scheduled metrics**: all rows except the two explicit
activity-ID reads. It does not automatically fetch details/workouts/downloads for
every discovered activity. Use the explicit client when those are needed under
the same host policy. This avoids hidden request amplification.

Examples:

```js
const data = createGarminPersonalClient({
  request: controlledRequest,
  accessToken,
});
await data.read('heart-rate', {}, { date: '2026-10-21' });
await data.read('activity', { activityId: '9007199254740998' });
await data.read(
  'activities',
  {},
  {
    start: 0,
    limit: 99,
    startDate: '2026-10-01',
    endDate: '2026-10-21',
    requiredField: ['averageHR', 'averagePower'],
    excludedActivitySubType: ['indoor_cycling'],
  },
);
```

## Cursors, corrections and data shape

`historyStartDate` is a validated local calendar date. Date arithmetic operates
on date labels, so DST changes do not turn a day into an assumed 24-hour sample
block. The current local date uses the verified settings/override timezone.
No raw GMT/local clock strings are rewritten or silently parsed as host time.
No record `observedTimeMs` is fabricated from a range's start date.

Daily metrics request one date at a time. Range metrics use contiguous inclusive
windows of `windowDays` (default 7, range 1–28). After completion, the last
`reconcileDays` dates (default 7, maximum 365) are reread for late data/corrections.
Cursors bind the subject, metric, timezone, start/window/page configuration and
fixed horizon. They are not usable across accounts/configuration changes.

Date/day reads store a provider-preserving snapshot:
`{ startDate, endDate, response: originalJson }`, keyed by its date/range.
Repeated reads of the same range replace that snapshot. These are not flattened
individual samples; overlapping reconciliation ranges remain distinct snapshots.
Consumers selecting timeseries should choose the freshest applicable snapshot
and retain its original source/clock/descriptor fields.

Activities retain each full summary keyed by exact `activityId`. Pagination uses
the documented offset, explicit dates, ascending order and no child exclusion.
Default `activityPageSize` is 99 (range 1–99); maximum pages per window defaults
to 100 (`maxActivityPagesPerWindow`, range 1–10,000). A repeated page or exhausted
page budget fails visibly without advancing past the window. Offset pagination
is not an immutable upstream snapshot; concurrent edits may shift rows. Recent
window reconciliation reduces that risk, and full history can be deliberately
reimported. No undocumented server cursor or deletion event is invented.

404, empty snapshots, gaps, null quality or zero readings do not synthesize
tombstones, sample values or device capabilities. Original errors/status and
source identity remain available through the engine's data/job diagnostics.
Host request/page/record-size limits may need deliberate adjustment for dense
daily samples; oversized responses fail rather than truncate.

## Activity files

`downloadActivity(activityId)` covers the remaining documented GET. It requires
an explicit `requestBytes` callback enforcing the same policy, allowed origin,
no redirects, credential protection, timeout, streaming byte ceiling and quota.
There is no unrestricted raw-fetch fallback. Default export ceiling is 8 MiB,
configurable to 32 MiB; returned bytes are owned copies, including Node Buffers.

Garmin returns the activity's original format. This can be a ZIP containing FIT,
not necessarily bare FIT bytes. The client preserves content type and bytes;
it does not automatically unzip, interpret headers as filenames, or parse
unbounded archives. After host-controlled bounded extraction, use the independent
[FIT reader](../../../docs/files/FIT.md). Live downloads, archive contents and all device/file formats
remain unverified.

## Validation and reproducibility

The public Swagger embeds 26 GET operations and 109 schemas; the separate
documented token POST brings the surface to 27 operations. The machine audit
[garmin-personal-coverage.json](../../../evidence/coverage/garmin-personal-coverage.json) inventories every
operation/parameter and schema field. No fields are allowlisted out of responses.
The extractor `scripts/audit-garmin.py` reads the JSON string in the public
documentation bundle without running that JavaScript or importing a vendor SDK.

23 dedicated tests use synthetic HTTP responses and real encrypted SQLite workers:
all 23 metrics/25 JSON routes, exact subject/IDs/fields, token exchange/renewal,
cache eviction, calendar boundaries/cursors, pagination/repetition limits,
authorization, quotas/errors, binary ownership/limits and recurring schedules.
Strict ESM/declarations and public consumer compilation pass.

Live smoke validation on 2026-10-21 made exactly three requests: token exchange,
settings and the daily-summary identity probe; all returned HTTP200 and a numeric
subject was verified. No key, token, subject value or health payload was printed
or persisted. This validates that account's basic authentication only, not every
metric/history/export/expiry/quota behavior or Business access.

Run `node examples/garmin-personal.mjs` for a synthetic SQLite example.
`node examples/garmin-personal-live.mjs` is an explicit three-request live check
using the host environment's `GARMIN_PERSONAL_API_KEY`; `--stdin-key` supports a
non-echoed TTY input. It never enables recurring collection or saves credentials.
No live account check is part of the ordinary test suite.

Raw optical/electrical signals and model-specific features not returned by these
APIs are not inferred from HR/HRV summaries. Native Garmin sensor SDKs, Connect IQ
and Business APIs remain separate coverage items.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · garminPersonalDevice

`health-codec/api/sources/garmin` · [Type declarations](../../../dist/integrations/garmin/device.d.ts) · [Client types](../../../dist/cloud/garmin-personal.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createGarminPersonalClient(clientOptions)` | The client to pass to `garminPersonalDevice`. |
| `garminPersonalDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getHrv(request)` | `result.data.hrv` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getNutrition(request)` | `result.data.nutrition` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `read`, `downloadActivity` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createGarminPersonalClient>[0];
  date: string;
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, date }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof garminPersonalDevice>;
type ClientOptions = Parameters<typeof createGarminPersonalClient>[0];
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
  | 'activity'
  | 'profile'
  | 'nutrition'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
