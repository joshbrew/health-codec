# Trainingpeaks

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/TRAININGPEAKS.md) · [API reference and types](#api-reference-and-types)

**Review workouts and nutrition for an authorized athlete.** Use an approved partner app and identify the athlete the account may access.

**External resources** · [TrainingPeaks partner API](https://github.com/TrainingPeaks/PartnersAPI/wiki/Frequently-Asked-Questions)

<details>
<summary>Supported formats and testing limits</summary>

Approved-partner REST, recorded streams and polling

Typed read/OAuth/export/subscription fixtures checked. Partner onboarding, coach targets and live account acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read activity once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Activity · Cloud request · `trainingPeaksDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/health-services/TRAININGPEAKS.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`, `grantedScopes`, `environment`, `accountType`, `authenticatedUserId`, `athleteId`. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. Include `startDate`, `endDate`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  trainingPeaksDevice,
} from 'health-codec/api/sources/trainingpeaks';
import {
  createTrainingPeaksDataClient,
} from 'health-codec/cloud/trainingpeaks';

export async function runSensor({ clientOptions, request }) {
  const client = createTrainingPeaksDataClient(clientOptions);
  const sensor = trainingPeaksDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getActivity(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `activity`. Look for `length`. The connection closes after the read.

To try profile or device status, change `device.getActivity(request)` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Activity | `device.getActivity(request)` | `result.data.activity` | `length` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | See format below |
| Nutrition | `device.getNutrition(request)` | `result.data.nutrition` | `NutritionId`, `AthleteId`, `NutritionDate`, `Calories` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `read`, `identity`, `profile`, `zones`, `metrics`, `nutrition`, `availability`, `strength`, `planned`, `routes`, `subscriptions`, `wod`, `structure`, `events`, `nextEvent` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getActivity(request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `trainingPeaksDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `trainingpeaks`. [Full guide](../../../docs/health-services/TRAININGPEAKS.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-trainingpeaks.ts](cloud/expected-trainingpeaks.ts), [trainingpeaks-admin.ts](cloud/trainingpeaks-admin.ts), [trainingpeaks-routes.ts](cloud/trainingpeaks-routes.ts), [trainingpeaks.ts](cloud/trainingpeaks.ts), [device.ts](device.ts) | `health-codec/cloud/trainingpeaks` |

Common handles: [trainingPeaksDevice](device.ts) (`health-codec/api/sources/trainingpeaks`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## TrainingPeaks

Independent, dependency-free TrainingPeaks Partners API acquisition. Browser-compatible clients use a host-provided bounded transport; confidential OAuth, automated polling, encrypted storage and subscription administration belong on the server. Importing a module starts no collection, scheduler, upload or sharing.

```js
import {
  createTrainingPeaksProvider,
  createTrainingPeaksDataClient,
  createTrainingPeaksFileClient,
  assembleTrainingPeaksWindows,
  deauthorizeTrainingPeaksAccess,
  trainingPeaksReads,
} from 'health-codec/cloud/trainingpeaks';
import {
  createTrainingPeaksSubscriptionAdmin,
  createTrainingPeaksUploadLogClient,
} from 'health-codec/cloud/trainingpeaks-admin';
```

## Access and setup

The [official access FAQ](https://github.com/TrainingPeaks/PartnersAPI/wiki/Frequently-Asked-Questions) requires approved partner credentials and excludes personal-use API applications. Apply through the [partner access form](https://api.trainingpeaks.com/request-access). No credentials are required for the offline example or tests. Do not put credentials in application bundles, URLs, examples, source control or this package.

The provider defaults to **sandbox**. TrainingPeaks refreshes it from production each weekend; test accounts and changes may disappear. Production requires [partner validation and promotion](https://github.com/TrainingPeaks/PartnersAPI/wiki/Pre-Production-Validation). Use separate provider configurations and stored accounts for each environment. Network calls use the documented HTTPS API/OAuth origins only.

```js
const provider = createTrainingPeaksProvider({
  clientId: serverSecrets.clientId,
  clientSecret: serverSecrets.clientSecret,
  redirectUri: 'https://your-host.example/oauth/trainingpeaks',
  environment: 'sandbox',
  metrics: ['profile', 'zones', 'workouts', 'metrics', 'strength'],
  // Optional. Otherwise calendar history starts seven dates before the first sync.
  historyStartDate: '2026-01-01',
});
```

Register this provider with `createCloudEngine`, an encrypted `createNodeCloudStore` and your mandatory `authorize` policy; see [CLOUD.md](../../../docs/api/CLOUD.md). Use `beginAuthorization` and `completeAuthorization` for one-use, expiring, state-bound consent. After linking, explicitly `enqueue` selected metrics, or call the coordinator's `schedule` and explicitly start its scheduler. The provider does not start timers itself. Owner, target participant, account generation, environment, metric scopes and host permission remain attached to records. Drive sharing/ownership is a separate host policy; possession of a TrainingPeaks grant does not confer sharing rights.

The coordinator supplies bounded, quota-accounted HTTP with cancellation/deadlines, redirects and cookies disabled. A custom direct-client `request` must provide equivalent protections. Direct clients are not autonomous rate limiters. The client supplies `User-Agent: health-codec/0.1.0`; a browser cannot reliably set that header or protect a client secret. Use a server transport for deployment and confirm your partner's approved User-Agent requirement.

## Athlete and coach authorization

TrainingPeaks [does not allow athlete and coach identity scopes together](https://github.com/TrainingPeaks/PartnersAPI/wiki/Frequently-Asked-Questions). Athlete mode uses `athlete:profile`; coach mode uses `coach:athletes` and excludes `athlete:profile`. Each data scope is independent: `workouts:details` does **not** include `workouts:read`. Select only the branches your product and account permit. Details additionally need `workouts:read` here to verify the current workout before loading its sensors.

```js
const selectedAthleteProvider = createTrainingPeaksProvider({
  id: 'trainingpeaks-coach-athlete-12345',
  clientId: serverSecrets.clientId,
  clientSecret: serverSecrets.clientSecret,
  redirectUri: 'https://your-host.example/oauth/trainingpeaks-coach',
  accountType: 'coach',
  athleteId: '12345',
  authorizeAthlete: async (athleteId) => {
    await permissions.requireSelectedAthlete(athleteId);
  },
  metrics: ['profile', 'workouts', 'workout-details', 'metrics'],
});
```

Coach mode pins one athlete per provider configuration. Use distinct IDs for separate selected athletes. The authenticated coach's `CoachId` stays in encrypted grant metadata; the public account's `providerUserId` and record source identify the **selected athlete**. Each polling page rechecks the host selection policy, coach profile and current direct athlete roster. Removing a relationship produces an access error; it never means the athlete's workouts were deleted. Roster results are not automatically imported for other athletes. Assistant directories are explicit reads; their existence does not grant inherited access to an assistant's athletes.

Fresh HTTPS OAuth responses are bound to verified athlete/coach profile identity and a local HMAC seal. It binds access/refresh tokens, expiry, scopes, subjects, application/configuration and environment. Arbitrary tokens and caller-supplied IDs cannot bypass the provider's linking path. Tokens rotate on refresh; an omitted refresh token retains the previous one. The coordinator persists the replacement before re-verifying its identity, and permits one on-demand refresh after HTTP 401. Revoked refresh grants require consent again. Config/client-secret changes require a deliberate migration or relink; do not reinterpret old sealed grants/cursors.

OAuth uses confidential form `client_id`/`client_secret`, authorization-code and refresh-token grants. State is enforced. Public partner docs do not document PKCE support, so this adapter does not claim S256 enforcement. Actual state roundtrip, scopes and token rotation must still be validated against an approved application.

## Complete read surface

The [machine audit](../../../evidence/coverage/trainingpeaks-coverage.json) records all **51 active endpoint-index operations**, two extra documented upload-status GETs, OAuth, all 83 retrieved wiki pages with checksums, 237 table field entries, 683 per-page example-key entries and 43 example sensor channel names. Table entries are facts extracted from wiki tables, not a formal vendor JSON Schema. Historical/obsolete pages are audited separately from current supported routes.

| Area | Reads and data preserved |
| --- | --- |
| Service | Version/build metadata |
| Athlete | Profile, all zones, zones by heart rate/speed/power |
| Coach | Coach profile, athletes, athlete zones/all or selected type, assistants, one assistant and their athlete directory |
| Calendar | Availability with reasons/sport restrictions; planned workouts with structure; events by date and next event |
| Workouts | Own/selected-athlete date ranges, UTC modification feeds, exact ID, details, mean-max curves and time in zones |
| Strength | Structured sessions, blocks, exercises, prescriptions, parameter/value strings, performed sets, completion and compliance |
| Wellness | Sparse v2 metrics: HRV, pulse, steps, glucose, BP, SpO₂, sleep stages/quality, weight/body composition, hydration, stress, symptoms and notes; unknown fields retained |
| Nutrition | Calories, carbohydrates, fat, protein and native card metadata |
| Routes | Uploaded route metadata, file hash/name, owner, correction and warning fields; no invented GPX download |
| Structured files | WOD eligibility/formats and explicit FIT, ERG, MRC, ZWO downloads; JSON structure read through the JSON transport |
| Notifications | Subscription listings; explicit create/update/delete in the separate administrator |
| Existing uploads | v3/v4 completion/status diagnostics and workout/strength IDs through the explicit log client |

`trainingPeaksReads` lists 35 JSON read operations with exact paths, required scopes, role, response shape and parameter names. `api.read(operation, parameters)` provides the full surface, including coach directories. `api.workouts`, `profile`, `zones`, `metrics`, `nutrition`, `strength`, `availability`, `planned`, `wod`, `structure`, `events`, `nextEvent`, `routes` and `subscriptions` provide the simpler object tree. Responses retain native objects, arrays and envelopes.

```js
const api = createTrainingPeaksDataClient({
  request: boundedHostRequest,
  accessToken: decryptedGrant.accessToken,
  grantedScopes: decryptedGrant.scopes,
  environment: 'sandbox',
  accountType: 'athlete',
  authenticatedUserId: '12345',
  athleteId: '12345',
});
const sensors = await api.workouts.details('9007199254740993');
const metrics = await api.metrics({
  startDate: '2026-10-20',
  endDate: '2026-10-21',
});
const strength = await api.strength({
  startDate: '2026-10-20',
  endDate: '2026-10-21',
  page: 0,
  pageSize: 50,
});
```

Workout IDs are signed-int64-compatible positive decimal strings. Unsafe JavaScript numeric IDs are rejected; the bounded transport preserves large integer JSON tokens as strings. Native ownership fields and exact workout IDs are checked before returning data. Direct clients cache identity/roster proof only for that instance; create a fresh short-lived client for each host job or request.

## Sensor clocks, units and unavailable data

[Workout details](https://github.com/TrainingPeaks/PartnersAPI/wiki/Workouts-Get-Details) include ordered `WorkoutChannels.Channels`, corresponding `Data[].Values`, `Event`, `MillisecondOffset`, workout stats, lap stats and swim stats. Preserve their pairing. The audit includes all 43 documented example names: motion/running dynamics, GPS, power balance/phases, heart rate, cadence, speed, elevation, temperature and hemoglobin fields. Unknown channels are retained without recompilation. Nulls, zeros, duplicates, negative source statistics and source quality/status values are not repaired or reinterpreted.

Summary `TotalTime` is hours; strength duration fields explicitly use seconds; sensor and lap offsets explicitly use milliseconds. Workout distance is metres, speed zones metres/second, weight kilograms, v2 `SPO2` percent and sleep duration metrics hours. The metric table leaves HRV units/algorithm unspecified, and channel descriptions do not provide a complete unit schema: preserve native fields and do not infer scaling from names. No HRV/RMSSD algorithm or raw EEG/PPG exposure is implied by a cloud summary.

Workout/calendar times and v2 metric `DateTime` may lack offsets. v2 metric times are recorded local times truncated to the minute. The adapter never stamps a guessed UTC `observedTimeMs` on them. Calendar query dates use the selected athlete's `TimeZone`, or explicit `calendarTimeZone` override. Missing/invalid timezone produces an error for calendar acquisition. UTC change-feed watermarks remain distinct from calendar dates.

Details need a completed workout and associated uploaded activity file. A documented empty HTTP 204 is stored as `{availability:'no-content', raw:null}`. It is not a deleted workout. A forbidden HTTP 403 remains an error; Premium-related nulls remain null. [Basic/Premium restrictions](https://github.com/TrainingPeaks/PartnersAPI/wiki/Premium-vs-Basic-Athlete), trial exclusions and app entitlements need live confirmation. Where the verified profile explicitly says `IsPremium:false`, known restricted detail/nutrition/availability/planned reads are refused locally. Otherwise upstream enforces the actual entitlement; do not reinterpret a failed read as an empty dataset.

## Polling and reconciliation

There are 14 selectable branches: `profile`, `zones`, `workouts`, `workout-details`, `mean-maxes`, `time-in-zones`, `metrics`, `nutrition`, `availability`, `strength`, `planned`, `wod`, `events`, `routes`. Defaults are profile/workouts/metrics. WOD and events are athlete-only. Selection requests only the necessary identity/data scopes; `workouts:plan` is an upstream read/write grant even though this API exposes no planning writes.

Defaults: six-hour minimum interval, 50 results/page, one job per provider concurrently, 10,000 list/object acquisitions per cycle and a full reconciliation every 30 days. The FAQ states **no preset hard API limit**; the default 30 requests/minute and 500 ms spacing is a conservative local policy. Override `rate` only to match your approved workload. Durable shared quotas, HTTP 429/Retry-After handling, cancellation, leases and backoff come from the coordinator.

Workout branches page the current modification feed, starting at 2000-01-01 or the configured `historyStartDate` interpreted as a UTC modification floor for this feed. This is not a workout start-date filter. Pending IDs and page positions persist before detail fetching. Every modified/deleted ID is re-read through the authenticated exact-workout endpoint. Only that endpoint's 404 creates a tombstone; 403, missing list rows, unsigned callbacks or unavailable sensor details do not. Optional sensor/analysis branches follow the same IDs and require an accessible current workout first. Future cycles overlap the previous cycle's start by five minutes. Full passes re-query from the configured modification floor.

Calendar branches initially read seven dates of history or the configured local date. The initial floor persists. Subsequent cycles revisit the recent three days, with periodic full passes from that floor. Metrics, nutrition, availability and strength use stable calendar-week windows; events use individual dates. Planned workouts and WOD cover **today through six days ahead**. Use explicit raw reads for wider permitted ranges; the planned-workout documentation permits up to 365 future days while general help describes seven-day access. Actual grants control access.

Window pages retain full raw arrays/objects, duplicate rows and unknown fields. `assembleTrainingPeaksWindows(records)` selects only parts matching a completed manifest. Old trailing pages are excluded when a list shrinks; an incomplete replacement is `updating`. Keep the whole returned window as a snapshot when deriving charts, rather than interpreting each row's absence as a global deletion. Profile/zones/routes/WOD are current snapshots. Calendar windows are not an exhaustive immutable event history.

The provider validates paging bounds, detects repeated pages and stops visibly at configured limits. Singleton examples in paged list documentation are accepted; singleton pages continue until an empty array and repeated identical pages fail. Cursor size is bounded to 16 KiB and pending IDs to 200; windows/snapshots are bounded to 512 KiB raw. The shared transport defaults to 1 MiB per response, configurable up to 4 MiB. Very dense unpageable sensor responses or long histories can reach these limits and fail visibly. Use the explicit bounded client for host-managed jobs if a larger permitted record needs special processing. There is no silent truncation, guessed paging cursor, immutable server snapshot or gap-free synchronization guarantee. The public changed-feed documentation does not specify deletion retention.

`engine.enqueueObject` supports exact workouts and their detail/mean-max/time-in-zone branches. It re-reads the object without replacing the history cursor. It is a host-authorized operation, not authorization for accepting arbitrary callback IDs. Enqueue the related optional branches as needed.

## Files, upload diagnostics and subscription administration

`createTrainingPeaksFileClient({...clientOptions, requestBytes})` exposes `structuredWorkout(id, format, todayLocalDate)` for `fit | erg | mrc | zwo`. It first checks the current seven-day WOD list and the specific workout's advertised file formats. Binary downloads use a fixed API path, an 8 MiB default / 32 MiB maximum response budget and an owned `Uint8Array` copy. The host transport must enforce the byte budget **while reading**, deadline/cancellation, origin allowlist, shared quotas and no redirects/cookies. No remote filename is trusted for filesystem writes. JSON structure uses `api.structure(id)`. These are structured training instructions, not an original completed activity export; a recorded-workout FIT/TCX/PWX download is not documented. The independent `health-codec/files/fit` worker reader is available for explicitly downloaded FIT data.

`createTrainingPeaksUploadLogClient` reads existing `/v3/status/{trackingId}` or `/v4/status/{trackingId}`. Upstream requires the broader `file:write` scope for these GETs, so this client is separate from read-only OAuth/polling. Require a host `authorize(trackingId)` callback. Returned status/error text, completion, exact workout IDs and strength workout IDs are preserved after known credential-field redaction. No upload or arbitrary returned `Location` URL is followed. Treat IDs, filenames, notes and vendor error messages as untrusted display data.

`createTrainingPeaksSubscriptionAdmin` requires `webhook:write-subscriptions`, a selected athlete and host `authorize(action, athleteId, subscriptionId?)`. Each explicit call creates, updates or deletes one subscription. Event types are workout-created/updated/deleted; callback URLs must be HTTPS with no credentials, query or fragment. Host policy must prove subscription ownership on update/delete because those endpoints don't include an athlete in their path. Callback URLs are redacted from returned records because they may carry private routing information. Subscription lists use the read client and `webhook:read-subscriptions`.

The public early-access subscription docs do **not** publish a complete delivery signature, freshness/replay, retry or deletion payload contract. No invented webhook verifier is exposed. Do not wire arbitrary callbacks into `enqueueObject` or treat them as deletion proof. Obtain the partner's delivery/authentication specification, add a verified host ingress with replay limits and authorize its selected athlete before durably queueing a current-object re-read. Polling works independently of webhook setup.

`deauthorizeTrainingPeaksAccess` explicitly POSTs upstream deauthorization. Local `disconnect` stops acquisition; local `purgeAccount` erases live account rows under host policy. Neither silently invokes remote deauthorization/subscription deletion. Your deployment must handle backups, WAL/checkpoints, retention, exports and previously shared copies according to its own ownership policy.

## Reference conflicts and exclusions

The audit records these choices without fallback probing:

- Self changes: use `/v2/workouts/changed` from concrete examples, index and ID migration; one resource bullet says `changes`.
- Planned GET: use `/v1/workouts/plan` from its current individual page/examples; index says v2. Partner validation is required.
- Routes: use plural `/v2/athletes/{id}/routes` from individual examples/scope section; one index entry is singular.
- Coach details: use `/v2/workouts/{athleteId}/id/{id}/details`; one production example swaps segments.
- Assistants: use `coach:athletes` from scope index/OAuth instructions; assistant pages use singular `coach:athlete`.

All 13 indexed health/upload/calendar writes are explicitly excluded; three indexed subscription writes are implemented in the administrator. Obsolete v1 metrics, dated-path changes feeds and commented-out new zones/applied-plans operations are not used. A scope-index link for v2 metric-by-ID has no retrieved individual page; v2 range reads preserve all returned metric fields instead. No unofficial account login, private mobile API, personal-use bypass or runtime TrainingPeaks SDK dependency is included.

## Validation

Run the focused suite and offline example from this package:

```sh
npm run build
node --test --test-reporter=spec tests/trainingpeaks.test.mjs
node examples/trainingpeaks.mjs
npm run check:package
```

Tests exercise synthetic fixed routes, all polling branches and actual encrypted SQLite workers; they do not prove live partner compatibility. Before production, validate approved scopes, sandbox/production identities, role/roster removal, Basic/Premium/trial behavior, the documented route conflicts, real detail/strength/metric payloads, file formats, token rotation, throttling and optional callback/admin contracts. No real user, OAuth credentials, proprietary data or physical device was used for this increment.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Cloud request · Core · trainingPeaksDevice

`health-codec/api/sources/trainingpeaks` · [Type declarations](../../../dist/integrations/trainingpeaks/device.d.ts) · [Client types](../../../dist/cloud/trainingpeaks.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createTrainingPeaksDataClient(clientOptions)` | The client to pass to `trainingPeaksDevice`. |
| `trainingPeaksDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getNutrition(request)` | `result.data.nutrition` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `read`, `identity`, `profile`, `zones`, `metrics`, `nutrition`, `availability`, `strength`, `planned`, `routes`, `subscriptions`, `wod`, `structure`, `events`, `nextEvent` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Driver = ReturnType<typeof trainingPeaksDevice>;

type SensorInputs = {
  clientOptions: Parameters<typeof createTrainingPeaksDataClient>[0];
  request: Parameters<Driver['getActivity']>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof trainingPeaksDevice>;
type ClientOptions = Parameters<typeof createTrainingPeaksDataClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getActivity']>;
type Reply = Awaited<ReturnType<Device['getActivity']>>;
type ActivityData = typeof result.data.activity;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'activity'
  | 'profile'
  | 'nutrition'
>['data'];

type Native = Device['api'];
~~~

[Back to Health records and fitness services](../README.md#health-records-and-fitness-services) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
