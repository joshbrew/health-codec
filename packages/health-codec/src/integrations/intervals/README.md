# Intervals

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/INTERVALS.md) · [API reference and types](#api-reference-and-types)

**Compare training sessions with daily wellness records.** Authorize an athlete’s Intervals.icu account or use a supported export.

**External resources** · [Intervals.icu API](https://intervals.icu/api/v1/docs)

<details>
<summary>Supported formats and testing limits</summary>

Intervals.icu REST, API keys/OAuth and exports

Native read/poll contracts and synthetic storage checks. Actual athlete/account/scopes acceptance pending.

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

### Sleep · Cloud request · `intervalsDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/health-services/INTERVALS.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `authentication`. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intervalsDevice } from 'health-codec/api/sources/intervals';
import { createIntervalsDataClient } from 'health-codec/cloud/intervals';

export async function runSensor({ clientOptions, request }) {
  const client = createIntervalsDataClient(clientOptions);
  const sensor = intervalsDevice(client);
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

**What you should see** · The console shows the reading under `sleep`. Look for `length`. The connection closes after the read.

To try heart rate, change `device.getSleep(request)` to `device.getHeartRate()` in the task. Look under `result.data.heartRate`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `result.data.sleep` | `length` |
| Heart rate | `device.getHeartRate()` | `result.data.heartRate` | `length` |
| Beat intervals or variability (HRV) | `device.getHrv()` | `result.data.hrv` | `length` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `length` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `id`, `name`, `firstname`, `lastname` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `read` |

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
  sleep: undefined,
  heartRate: undefined,
});

console.log(batch.results.sleep);
console.log(batch.results.heartRate);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `intervalsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `intervals`. [Full guide](../../../docs/health-services/INTERVALS.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-intervals.ts](cloud/expected-intervals.ts), [intervals-routes.ts](cloud/intervals-routes.ts), [intervals.ts](cloud/intervals.ts), [device.ts](device.ts) | `health-codec/cloud/intervals` |

Common handles: [intervalsDevice](device.ts) (`health-codec/api/sources/intervals`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Intervals.icu

Independent own-account cloud acquisition through `health-codec/cloud/intervals`.
Zero third-party runtime dependencies. Browser-compatible JSON/OAuth primitives;
the shared host coordinator and encrypted SQLite worker supply durable polling.
Nothing connects, polls, uploads, modifies a calendar or shares health data on import.

## Coverage and source audit

Reviewed **2026-10-21** against the [official OpenAPI reference](https://intervals.icu/api/v1/docs),
[API access guide](https://forum.intervals.icu/t/api-access-to-intervals-icu/609),
[OAuth guide](https://forum.intervals.icu/t/intervals-icu-oauth-support/2759),
[integration cookbook](https://forum.intervals.icu/t/intervals-icu-api-integration-cookbook/80090)
and [API terms](https://forum.intervals.icu/t/intervals-icu-api-terms-and-conditions/114087).
[intervals-coverage.json](../../../evidence/coverage/intervals-coverage.json) accounts for **149 schema operations
across 117 paths**, all **111 schemas / 2,310 schema field entries**, request
parameters, response references, exclusions and access/validation limits. Referenced
schemas retain their names instead of expanding recursive trees indefinitely.

**70 read operations** are implemented: **64 JSON routes** and **six byte-only
exports**, plus CSV variants where the reference declares an extension. The fixed,
deeply frozen `intervalsRoutes` registry lists operation names, URLs, read scopes and
parameters; `IntervalsParameters` supplies individual TypeScript parameter types.
Only this subpath imports the provider. No earlier package or generated SDK is used.

| Resource | Implemented reads |
| --- | --- |
| Athlete/settings | Own profile with sport settings and custom items, profile view, connections, sport settings and pace distances, UI settings, training plan, weather configuration/forecast |
| Activities | Date ranges, bulk IDs, search/full search, interval search, nearby/matching activities, full detail, activity tags |
| Recorded channels | Streams including selected/custom streams, original values, `data2`, vector values, anomalies and nulls; activity intervals, interval statistics, segments and map |
| Analysis | Activity/athlete power, HR and pace curves, arbitrary-stream power curves, power/HR relation, time-at-HR, histograms, HR-load and power-spike models, best efforts, athlete MMP model |
| Wellness | Date ranges or exact local day, all documented fields and unknown/custom fields; CSV |
| Calendar/library | Planned workouts, notes and other calendar events, event/workout tags, folders/plans, workout library and exact workout |
| Other training data | Gear, routes/path and route similarity, fitness model events, custom field/chart definitions; bearer-only own athlete summary |
| Files | Original activity file; generated FIT/GPX; all-activity CSV; calendar workout ZIP; exact planned-workout ZWO/MRC/ERG/FIT; declared CSV extensions for streams, curves, wellness, gear, events and summary |

Nine GETs are deliberately excluded: gear-stat recalculation **changes upstream
state despite using GET**; the cross-athlete directory, folder-sharing directory,
shared-race directory, groups, chats and messages are separate capabilities. The
70 POST/PUT/DELETE schema operations are inventoried, including conversion/
processing operations, but are outside this read adapter. Explicit OAuth
disconnection is the sole separately exposed remote account-control action.
No chats/messages are sent. No provider diagnostic-log or raw EEG/EMG/PPG access
is claimed by this API.

## Authentication and ownership

Personal access uses HTTP Basic with literal username `API_KEY` and the personal
API key as password. The adapter fixes athlete paths to **`/athlete/0`**, which
selects the credential's owner. API keys can have broad upstream permissions;
`credential.scopes` is a host-selected local read ceiling, not a claim that the key
has been converted into an upstream scoped grant. A private settings read verifies
the subject before link. Any subsequent upstream denial remains authoritative.

Multi-user applications use registered/approved OAuth applications and a separate
grant for each consenting user. These are different from `ownerId` and
`targetUserId`, which identify host ownership and participant routing. An API key,
connected-device flag, Drive share or arbitrary athlete ID does not grant access
to another participant. Coaching/directory targeting is not implicitly enabled.

Default requested scopes are the read variants of `ACTIVITY`, `WELLNESS`,
`CALENDAR`, `LIBRARY` and `SETTINGS`. Narrower subsets are allowed, with
`SETTINGS:READ` required for coordinator identity verification. OAuth-returned
grants may be narrower; unavailable branches stay blocked. Unknown/write grants
are rejected. Route-family scope mapping is a conservative local policy because
the schema does not annotate each route's OAuth requirements. It is not a
replacement for upstream scope checks.

The coordinator always uses state and **S256 PKCE**. Intervals.icu explicitly
documents S256 and registered public clients. Code exchange goes to
`https://intervals.icu/api/oauth/token`, with `client_secret` only for confidential
clients. Register exact redirect URLs; the upstream guide describes loopback-port
handling. Complete an issued code within the documented two minutes.

No refresh/expiry contract is documented in the current guide: the provider has no
refresh method and invents no token lifetime. An unexpected expiry/refresh field
fails explicitly so a future lifecycle cannot silently become a permanent grant.
401 marks reconnection required; 403 blocks the operation. OAuth credentials are
sealed over token, scopes, subject and app configuration. Confidential servers can
use the client secret; public-client coordinator deployments must supply a stable
host-only `credentialBindingKey` (at least 16 bytes, preferably 32 random bytes).
Never embed that host sealing key or a confidential client secret in a browser or
phone. `createIntervalsOAuthClient` supports public code exchange without either
secret when used outside the durable host coordinator; the caller still owns
state/verifier generation, one-use callback handling and secure token storage.

## Direct object-tree API

```js
import { createIntervalsDataClient } from 'health-codec/cloud/intervals';

const client = createIntervalsDataClient({
  request: boundedHostRequest,
  authentication: { kind: 'api-key', apiKey: secretFromHostStore },
  providerUserId: verifiedAthleteId,
});
const athlete = await client.athlete.get();
const wellness = await client.wellness.list({
  oldest: '2026-10-01',
  newest: '2026-10-21',
});
const calendar = await client.calendar.list({
  oldest: '2026-10-21',
  newest: '2026-11-21',
});
const activities = await client.activities.list({
  oldest: '2026-10-01',
  limit: 100,
});
const channels = await client.activities.streams(activityId, {
  types: ['time', 'raw_watts', 'heartrate', 'latlng'],
  includeDefaults: false,
});
const curve = await client.read('getActivityPowerCurve', {
  id: activityId,
});
// Generic reads return {data, headers}; convenience tree methods return data.
```

`boundedHostRequest` follows [CloudContext.request](../../../docs/api/CLOUD.md): allow only the fixed
HTTPS origin, reject redirects, omit cookies, enforce body/node/depth/deadline
limits and account/app quotas before buffering/parsing, and preserve large JSON
integers with `numericMode: 'lossless-integers'`. These are required host transport
responsibilities for direct clients. The coordinator already supplies them.
There is no unbounded default fetch hidden inside the adapter.

Use the frozen registry for other reads, e.g. `getIntervalStats`,
`listAthletePowerCurves`, `getAthleteRoute`, `listActivityPaceCurves` or
`getSettings_1`. Parameters retain official names. Unknown operations/parameters,
athlete selectors, unsafe numeric IDs and traversal paths are rejected. Bulk
activity IDs use a bounded array. Primitive array parameters use comma encoding;
object filter arrays use bounded JSON-array encoding. Exact live filter acceptance
is not verified. The schema marks comparison filters `f1/f2/f3` required but its
descriptions make them conditional; they are optional here, with the discrepancy
recorded in the audit. Date ranges reject invalid calendar rollover and reversal.

Activity subresources and file downloads require an expected subject and a fresh
activity-parent read with matching `icu_athlete_id`. Empty/restricted stubs cannot
authorize streams or files. Parent ownership is reused only inside a single
coordinator detail step, avoiding duplicate reads without a cross-job cache.
`getAthleteSummary` is bearer-only: the reference says API-key calls can include
coached athletes, so that mode is rejected and each bearer result's athlete ID is
checked. Shared library `athlete_id` can identify the original author; it remains
authorship metadata, and never changes the connected subject or triggers a request
to that author's account. Such externally authored exact workouts can be denied
by own-account routes; the adapter does not fall back to another author's URL.

## Durable polling

```js
import {
  createIntervalsProvider,
  intervalsReadScopes,
} from 'health-codec/cloud/intervals';

const provider = createIntervalsProvider({
  authentication: { kind: 'api-key' },
  historyStart: '2020-01-01',
  // Optional; bulk stream history can be expensive and is disabled by default.
  streamTypes: ['time', 'raw_watts', 'heartrate'],
});
// Register with createCloudEngine({providers: [provider], store, authorize, ...}).
await engine.link({
  principalId,
  target: {
    id: accountId,
    providerId: 'intervals',
    environment: 'production',
    ownerId,
    targetUserId,
    providerUserId: verifiedAthleteId,
  },
  credential: {
    kind: 'api-key',
    accessToken: personalKeyFromHostStore,
    scopes: intervalsReadScopes,
  },
});
await engine.enqueue({ principalId, accountId, metric: 'wellness' });
await engine.runDue();
// Or explicitly schedule with engine.schedule and run the host scheduler.
```

Fourteen default branches: `profile`, `connections`, `sport-settings`,
`training-plan`, `gear`, `custom-items`, `fitness-model-events`, `library-folders`,
`library-workouts`, `activities`, `activity-details`, `activity-intervals`,
`wellness` and `calendar`. Setting `streamTypes` adds `activity-streams` as the
fifteenth branch. Expensive analysis/maps/exports remain explicit direct reads.
Snapshot branches store the complete cleaned response under the connected subject
ID. Date-based branches store each exact activity/event/day separately.

Defaults: one-hour minimum cycle, seven local-calendar overlap days, weekly full
reconciliation, 30-day chunks, 100 records per committed window, at most 10,000
window reads per cycle, 42 future calendar days plus one day for timezone coverage.
Omitting `historyStart` limits full scans to a moving 90-day history. Set an
explicit start for older coverage; there is no all-history claim for the default.
Full reconciliation does not evict earlier saved data.

The reference exposes no general updated-since/deletion feed. Later cycles start
at the **previous completed cycle's start minus overlap**, not the newest row's
timestamp. This captures typical late edits, while periodic full scans revisit the
configured historical range. Edits older than the overlap await a full scan or a
targeted authenticated recheck. New calendars beyond the configured future horizon
are not acquired until the horizon reaches them.

Activities/events request `pageSize + 1` to detect saturation. Activity date chunks
use explicit midnight-to-next-midnight timestamp bounds, covering the last day
without assuming how a date-only `newest` is interpreted. Crowded date windows
split by day. Activity windows can split to overlapping second boundaries so
fractional timestamps are not lost in gaps; duplicate IDs across windows upsert
normally. More than the configured size inside an unsplittable second or one local
calendar day fails visibly with `capacity`. Wellness date windows split too.
No cursor is advanced past such a failure. This assumes the server honors its
documented limit/filter semantics; those are still awaiting authenticated live
verification. A larger explicitly bounded direct read can investigate dense data.

Discovery and each pending detail are separate durable steps. Retry/restart resumes
the saved pending ID; it does not repeatedly rescan history. Cursors bind account,
metric and configuration and have bounded window/pending stacks. The shared
coordinator retains request limits, cancellation, leases and generation fencing.
`runDue` processes up to 32 jobs by default; a long backlog continues on later
scheduler wakes. No import-time timers, tight loops or automatic device connections.

An omitted collection row **never** means deletion. Opted-in exact rechecks use
`engine.enqueueObject({principalId, accountId, metric, objectId})`. Only a fresh
authorized exact 404 creates a tombstone. Missing streams/intervals with an existing
parent have `availability: 'unavailable'` and `response: null`; they are not deleted
activities. 403/restricted stubs never become tombstones. A restricted/incomplete
stub discovered in the own-activity list is retained with
`availability: 'restricted-or-incomplete'` for detail branches, so it does not block
other authorized activities or trigger unsupported downloads. Object rechecks retain the
history cursor, coalesce pending IDs and obey host enqueue/sync authorization,
capacity, minimum cycles and generation/version fencing.

## Native data, clocks, units and sensitive fields

All noncredential JSON fields, custom fields, vendor quality/source/status,
device names and unknown future properties survive. Integer IDs outside Number's
safe range stay decimal strings. No unit conversion, interpolation, resampling,
signal repair or normalization occurs. Library/chart source is inert data.

`start_date` with an explicit timezone can populate `observedTimeMs`.
`start_date_local`, event dates and wellness day IDs remain calendar values;
they are never recast as UTC physiological observations. Import/sync/update times
remain revision metadata, not sensor capture times. Source API activity/workout
IDs and device names support host deduplication; the adapter does not silently merge
activities from different providers.

The official cookbook specifies metric units. Useful native distinctions include
activity distance in metres, time/duration and `sleepSecs` in seconds, power in
watts, heart rate in bpm, wellness weight in kg, and separate `hrv` (rMSSD) and
`hrvSDNN`. Do not reinterpret recovery/readiness values as raw RR, PPG or ECG.
The schema does not define units for every custom/vitals field: retain the supplied
values and obtain the actual field/device definition before converting them.

`ActivityStream.data` and `data2` have an underspecified schema. Their actual
arrays/objects, nulls, zeroes, irregular/duplicate time values, vector data,
anomalies and custom flags are preserved. No sample rate, channel alignment,
timestamp clock or physical unit is invented. Intervals.icu documents that
requesting `raw_watts` (or omitting types) can rename original watts, while fixed
watts may be returned as `watts`; choose explicit types and preserve names.
Streams are recorded workout history, not browser/BLE real-time streams. For raw
local processing use the separate [device/processing APIs](../../../docs/reference/COVERAGE.md).

Known credential/invitation keys are removed recursively before JSON is returned
or stored: `icu_api_key`, `icu_friend_invite_token`, `shareToken`, `password`,
`access_token`, `refresh_token`, `client_secret`. `intervalsRedactedKeys` exposes the
list. Health records must not become a source of account keys or bearer invites.
The main credentials remain in the host's encrypted credential store.

## Exports, quotas, callbacks and disconnection

`createIntervalsFileClient({...clientOptions, requestBytes, maxResponseBytes})`
has `download(operation, parameters, format?)`. Use `downloadActivityFile`,
`downloadActivityFitFile`, `downloadActivityGpxFile`, `downloadActivitiesAsCSV`,
`downloadWorkouts` (ZIP with query `ext`), or `downloadWorkout_1` with `zwo`, `mrc`,
`erg` or `fit`. Use format `csv` for documented JSON/CSV extension routes such as
`getActivityStreams`, `listEvents` or `listWellnessRecords`. Fixed file routes
ignore the default CSV suffix and use their documented fixed path.

The byte transport must enforce origin, no redirects/cookies, quota and deadline/
byte limits **before** buffering. Returned bytes are copied and checked again;
default 8 MiB, configurable to 32 MiB. No arbitrary URL, remote link, XML entity,
archive member, CSV formula or inline workout base64 is opened/executed. A file
404 is not by itself proof an activity was deleted. The independent FIT reader
can process explicitly selected FIT bytes in its worker; it is not imported by
this cloud module.

The access guide documents paired `X-RateLimit-Limit` and
`X-RateLimit-Remaining`: rolling 15-minute and UTC-day buckets. API-key defaults
are 2,500 / 5,000 respectively; OAuth app budgets depend on users/approval. There is
also a 10 requests/second IP cap. The local default is deliberately stricter:
120/minute, 2,000/15 minutes, 4,000/sliding day, 150 ms spacing and one concurrent
job. `parseIntervalsRateHeaders` returns the pairs and a conservative gate; a zero
rolling remainder waits 15 minutes, a zero daily remainder waits until UTC midnight.
Successful coordinator reads persist that gate. Shared HTTP429 `Retry-After`
handling persists provider backoff. The host must coordinate IP budgets across
separate provider IDs/processes and enforce the same policies on explicit files.

The cookbook documents a body-shared secret in webhook POSTs, not a cryptographic
body signature. `parseIntervalsWebhookHints(bytes, {secret, nowMs, maxAgeMs})`
checks a bounded body, constant-work digest comparison, event count and timestamp
age; default age is 15 minutes, with 60 seconds future tolerance. It returns only
claimed athlete/type/time and available activity/calendar IDs, including deleted
IDs as **recheck hints**. Unknown types can remain hints with no IDs; do not invent
their payload mapping. This timestamp is not signed and replay remains possible.
No automatic `verifyWebhook`, event persistence, authoritative deletion or raw
health-payload archival is registered. The host terminates HTTPS, protects the
secret, rate-limits/coalesces delivery, binds a known consenting account and queues
fresh authenticated object/range checks. No account fanout by a supplied ID.

`revokeIntervalsAccess({request, accessToken})` explicitly calls
`DELETE /api/v1/disconnect-app`, which stops that app's delivery. The host should
revoke when the user disconnects/deletes its app connection, as the OAuth guide
instructs. Then call local `engine.disconnect` or explicitly authorized
`engine.purgeAccount`. Local disconnect retains health records; purge removes
live account rows and fences in-flight work. Backups/WAL/export retention remain
the host's responsibility. Personal keys are regenerated/cleared in upstream
settings rather than passed to the OAuth revoke endpoint.

## Source restrictions and validation

Strava-origin activities are documented as restricted stubs and do not produce
activity webhooks; no fallback is attempted. The access guide's October 2026 notes
describe a changing Garmin API-data policy. Do not promise Garmin availability via
this intermediary. Preserve `source` and `device_name`; follow required Garmin
display attribution when applicable. Mixed wellness provenance may be incomplete.
See the dated official terms/access guide before deploying a downstream product;
this API does not grant additional upstream redistribution rights.

**37 targeted tests** exercise personal/confidential/public OAuth, subject/scope
checks, credential sealing/redaction, all polling branches with actual encrypted
SQLite workers, overlapping/saturated/fractional date windows, restart/backlog,
quotas, lifecycle, raw channels, errors, fixed read routes and explicit exports.
Strict public consumer declarations and the zero-runtime-dependency build pass.
Run the offline [example](../../../examples/intervals.mjs):

```text
node examples/intervals.mjs
node --test tests/intervals.test.mjs
```

No private key/account, approved app, real OAuth/PKCE, exact scope requirements,
actual filter serialization, live streams/exports, callback delivery or physical
device has been validated. Fixtures are synthetic, not captured vendor/hardware
conformance samples. The prior full suite had 553 passing tests; this increment
uses focused testing rather than claiming all existing tests were rerun.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · intervalsDevice

`health-codec/api/sources/intervals` · [Type declarations](../../../dist/integrations/intervals/device.d.ts) · [Client types](../../../dist/cloud/intervals.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createIntervalsDataClient(clientOptions)` | The client to pass to `intervalsDevice`. |
| `intervalsDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` or `await device.getSleep()` | `result.data.sleep` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getHrv()` | `result.data.hrv` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `read` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Driver = ReturnType<typeof intervalsDevice>;

type SensorInputs = {
  clientOptions: Parameters<typeof createIntervalsDataClient>[0];
  request: Parameters<Driver['getSleep']>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof intervalsDevice>;
type ClientOptions = Parameters<typeof createIntervalsDataClient>[0];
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
>['data'];

type Native = Device['api'];
~~~

[Back to Health records and fitness services](../README.md#health-records-and-fitness-services) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
