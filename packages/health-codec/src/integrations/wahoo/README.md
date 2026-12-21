# Wahoo

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/WAHOO.md) · [API reference and types](#api-reference-and-types)

**List finished workouts and retrieve their recorded files.** Connect the user’s Wahoo account and check that the app can access the requested files.

**External resources** · [Wahoo Cloud API](https://developers.wahooligan.com/cloud)

<details>
<summary>Supported formats and testing limits</summary>

Cloud REST, recorded files, OAuth and polling

Typed reads, callback/export and storage fixtures checked. Approved app/plan entitlements and physical/live data pending.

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

### Activity · Cloud request · `wahooDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/health-services/WAHOO.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { wahooDevice } from 'health-codec/api/sources/wahoo';
import { createWahooDataClient } from 'health-codec/cloud/wahoo';

export async function runSensor({ clientOptions, request }) {
  const client = createWahooDataClient(clientOptions);
  const sensor = wahooDevice(client);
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

**What you should see** · The console shows the reading under `activity`. Look for `workouts`, `total`, `page`. The connection closes after the read.

To try profile or device status, change `device.getActivity(request)` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Activity | `device.getActivity()` | `result.data.activity` | `workouts`, `total`, `page`, `per_page` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `id`, `height`, `weight`, `first` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `user`, `workouts`, `workout`, `workoutSummary`, `plans`, `plan`, `plansForWorkout`, `routes`, `route`, `powerZones`, `powerZone` |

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

[API reference and types for `wahooDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `wahoo`. [Full guide](../../../docs/health-services/WAHOO.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-wahoo.ts](cloud/expected-wahoo.ts), [wahoo.ts](cloud/wahoo.ts), [device.ts](device.ts) | `health-codec/cloud/wahoo` |

Common handles: [wahooDevice](device.ts) (`health-codec/api/sources/wahoo`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Wahoo Cloud

Reviewed **2026-10-21**. Independent `health-codec/cloud/wahoo` implementation,
zero third-party runtime dependencies. This covers all **11 read-only
health/training GETs**, six scheduled data branches, OAuth, explicit revocation,
callback hints and explicit file downloads. The write-grant upload-status GET and
all acquisition-external writes are excluded. All **28 REST operations** and
their sample fields are accounted for in [wahoo-coverage.json](../../../evidence/coverage/wahoo-coverage.json).
Public examples are not a complete formal schema; future JSON fields are preserved.

## Access and setup

Apply at the [developer portal](https://developers.wahooligan.com/cloud). Sandbox
and production are separate app registrations; production review and applicable
scopes/entitlements are required. Both use `https://api.wahooligan.com`, not an
invented sandbox hostname. `environment` binds the selected registration to its
engine account, credentials and quota tier. No production approval is implied.

Keep tokens and secrets on the host. PKCE uses an app configured **Confidential?
No** in the portal. The provider requires a separate stable 32-byte
`credentialBindingKey` from the host's secret manager for credential sealing; do
not reuse the database encryption key. Explicit `oauthMode: 'confidential'` instead
requires `clientSecret`; PKCE and client-secret modes never silently fall back.

```js
import { createWahooProvider } from 'health-codec/cloud/wahoo';
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';

const provider = createWahooProvider({
  clientId: hostSecrets.wahooClientId,
  redirectUri: 'https://your-registered-host.example/wahoo/callback',
  environment: 'sandbox',
  oauthMode: 'pkce',
  credentialBindingKey: hostSecrets.wahooBindingKey32Bytes,
  scopes: ['user_read', 'workouts_read', 'offline_data'],
});
const store = await createNodeCloudStore({
  path: hostConfig.absoluteDatabasePath,
  encryptionKey: hostSecrets.databaseKey32Bytes,
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  authorize: hostAuthorizationPolicy, // authenticate caller, owner/participant,
  // approved use/retention and action grants
});
const target = {
  id: 'own-wahoo-account',
  providerId: 'wahoo',
  ownerId: signedInOwnerId,
  targetUserId: participantId,
  environment: 'sandbox',
};
const flow = await engine.beginAuthorization({
  principalId: signedInOwnerId,
  target,
});
// Redirect this same authenticated host user to flow.authorizationUrl.
// In that user's callback, pass state/code to engine.completeAuthorization.
// Do not accept ownerId/participantId/provider subject from an untrusted request.
// Once linked, and only while host policy permits retaining the data:
await engine.schedule({
  principalId: signedInOwnerId,
  accountId: target.id,
  metric: 'workouts',
  everyMs: 3600000,
});
// engine.start() explicitly starts scheduling; stop it and close the store on exit.
```

The standalone [offline example](../../../examples/wahoo.mjs) runs the built engine and real
encrypted SQLite worker with an in-process synthetic fetch, reads all six branches,
parses a synthetic plan and purges its fixture account. Run `node examples/wahoo.mjs`
after building. No keys, servers, files on disk or actual Wahoo requests are needed.

## Authorization and rotation

`wahooReadScopes` lists `user_read`, optional `email`, `workouts_read`,
`power_zones_read`, `plans_read`, `routes_read`, `offline_data`. Default requests
only profile/workout/offline access. `user_read` is required. Request only the
additional scopes the feature needs. The developer portal lists zone/plan/route
scopes even though the main reference's global scope table omits them.

The provider uses the existing single-use, principal/target-bound ten-minute
authorization transaction and S256 PKCE. PKCE's original verifier remains encrypted
in grant metadata because Wahoo documents its use during refresh too. Token JSON
is exchanged in the POST body, keeping secrets out of query strings. The public
examples use query strings while also recommending JSON request bodies; actual
approved-app acceptance remains a live test item.

Only an explicit returned token `scope` confirms capabilities; requested scopes
are not substituted for missing server confirmation. Missing/unknown/expanded
scope, wrong subject or malformed lifetime fails closed. The public guide does
not publish a full token-response schema, so scope format is an explicit live
validation gap. Refresh also currently requires confirmed scope and a returned
refresh token. No undocumented token-info/introspection endpoint is guessed.

Access expiry uses the returned lifetime. Wahoo documents roughly two-hour access
tokens, a ten-unrevoked-token/user limit and revocation of prior tokens only after
an API request succeeds with the newly refreshed token. The engine refreshes just
before a needed request, persists the replacement **before** calling `/v1/user`
to verify/activate it, and resumes a saved grant if verification is throttled.
CDN downloads do not activate refreshed grants. No timer refreshes idle grants.
Refresh without a saved refresh token requires relinking. Uncertain rotation
failures never blindly replay an old token. Engine account leases serialize work.

The host's sealing key binds provider/app/environment/mode, token strings, expiry,
scope ceiling and verifier/metadata; caller-forged credentials cannot be linked by
claiming wider scopes. Encrypted storage and host authorization are separate.

## Full read surface and data

`createWahooDataClient({request, accessToken, providerUserId?})` exposes explicit
read methods. A known verified `providerUserId` checks all exposed `user_id` fields
and profile identity. Endpoints themselves are bearer-scoped to the authenticated
account; there is no arbitrary participant selector. The request hook must enforce
host authorization, fixed origin, quotas, byte/deadline limits and sanitized errors.

| Client method | Public route | Scheduled branch / constraints |
| --- | --- | --- |
| `user()` | `GET /v1/user` | `profile`; `user_read`, optional `email` |
| `workouts({page?, perPage?})` | `GET /v1/workouts` | `workouts` and summary discovery; `workouts_read` |
| `workout(id)` | `GET /v1/workouts/:id` | Explicit exact-object read; no implicit file download |
| `workoutSummary(workoutId)` | `GET /v1/workouts/:id/workout_summary` | `workout-summaries`; raw detail or pending null |
| `powerZones()` / `powerZone(id)` | `GET /v1/power_zones[/:id]` | `power-zones`; `power_zones_read` |
| `plans(externalId?)` / `plan(id)` | `GET /v1/plans[/:id]` | `plans`; `plans_read`; app-owned or separately entitled plans |
| `plansForWorkout(workoutId)` | `GET /v1/workouts/:workout_id/plans` | Explicit linked plan options; same entitlement rules |
| `routes(externalId?)` / `route(id)` | `GET /v1/routes[/:id]` | `routes`; `routes_read`; uploaded by the same app |

The six branches are independent. Default minimum interval is one hour, with
summary-detail cycles at six hours. The host explicitly chooses which branches
to schedule; defining a provider starts no polling. Missing grants reject work
before a data request. Polling a branch requires `user_read` as well as its own
data scope. No grant implies sharing with another user or a Drive support group.

All raw fields remain available, including unknown nested fields and decimal
**strings**; zero and null remain distinct. Large integer wire IDs are decimal
strings, never rounded JS numbers. Pass IDs as strings; unsafe numeric inputs fail.
Records carry account/provider/user, owner/participant and sandbox/production source
identity. `starts` provides observed time only when it has a real offset; original
local/calendar strings and `time_zone` stay intact. No fake device clock is added.

Workouts preserve `starts`, `day_code`, `minutes`, type, `plan_id`, `plan_ids`,
`route_id`, `workout_token`, original created/updated clocks and nested summaries.
Workouts can be future planned activities with no result. Summary branch keys are
the **parent workout ID** and data is `{workoutId, summary}`. The upstream summary
ID remains inside the original object; explicit null means pending/absent results,
not a zero-valued session. Available detail includes elevation, cadence, energy,
distance, active/paused/total durations, HR, normalized/average power, TSS, speed,
work, timezone, manual/edited flags, source app ID and file metadata.

Units remain provider-native: height/metres, weight/kg; summary distance/elevation
in metres, cadence/rpm, HR/bpm, power/watts, speed/metres per second, duration/seconds,
energy/kcal, work/joules, TSS/unitless. Workout `minutes` differs from summary seconds.
`day_code` is a calendar-day count since 2020-01-01, not a Unix timestamp. Power-zone
definitions preserve zone values/count, FTP/critical power, sport/family/location
and source fields. Never interpret unknown type IDs as a familiar default.

Wahoo states that completed workouts originating in third-party apps are not
shared through this API. Cloud coverage does not mean all workouts visible in a
user's other products will be returned. No standalone sleep/recovery/glucose,
beat-interval HRV, live PPG/ECG/EEG/EMG or hardware diagnostic log route is established.
The portal mentions HR zones but publishes no matching endpoint/schema here;
power zones are implemented, HR-zone cloud access is not invented. Live FTMS,
cycling/HR BLE and local device protocols remain separate acquisition branches.

## Pagination, reconciliation and compute limits

Initial workout/summary cycles scan the available pages. Subsequent cycles read
one recent page by default, with a full reconciliation every 24 hours. Configure
`pageSize` (1–50, default 20), `recentPages` (1–100), `maxHistoryPages` (default
10,000) and `fullReconciliationMs` deliberately for the account's volume/quota.
The direct client permits pages up to 100 rows as a local bound, not a vendor
maximum claim. Missing date/updated-since filters are not silently added.

Summary discovery and each exact summary GET run in separate durable jobs. No job
loops over an entire history or needs an unbounded request budget. Explicit pending
null skips a redundant detail request. A 64-entry revision memo skips unchanged
recent summary detail; full reconciliations recheck them. A transition through null
invalidates that memo. Pending IDs and progress survive retry/quota delay. Cursor
format is bound to subject/metric/app/environment/configuration, fits the shared
16 KiB cursor cap, and repeated pages or the maximum scan bound fail visibly.

Pagination is offset-based, not a snapshot. New insertions may shift pages, and old
edits outside recent pages wait for the next full pass. No documented deletion
stream or stable delta cursor exists. Missing rows/empty snapshots are **not**
proof of deletion. Explicit metadata `deleted: true` is preserved as a tombstone;
the module cannot discover all removed historical workouts by itself. The host
must stop displaying unavailable data and implement its retention/removal workflow.

Plan, route and power-zone endpoints return arrays without documented paging.
Snapshots are capped at 500 rows and at the request byte limit; oversize fails,
never truncates. `external_id` filters can narrow plan/route reads. All provider
HTTP uses the shared bounded host engine and encrypted worker store; file traffic
is separate and cannot make the cloud job download unexpectedly large data.

The [reference](https://cloud-api.wahooligan.com/#rate-limiting) gives sandbox
25/5 min, 100/hour, 250/day and production 200/5 min, 1,000/hour, 5,000/day. Header
triples are ordered **day, hour, five minutes**; reset is relative seconds. The
provider uses shared app budgets and one concurrent account job. It conservatively
counts auth calls although Wahoo exempts them. Any zero remaining window closes
the app gate using reset; absent/zero reset waits one day rather than spinning.
429 uses the documented reset/Retry-After path. No scope downgrades or bypasses
follow 403/422; production approval failures remain explicit. Large histories may
take several quota windows; scheduling cadence is bounded by real budgets.

## Files, FIT and structured plans

Summary `file.url` exposes an activity FIT file; route `file.url` exposes a route
FIT file; plan `file.url` exposes structured JSON. `createWahooFileClient` requires
explicit HTTPS `allowedOrigins`, `authorizeFile` and a bounded `requestBytes` hook.
It never forwards OAuth headers/cookies. The hook must enforce origin/DNS policy,
no redirects, timeout and the byte limit **before buffering**. Returned bytes are
copied into caller ownership; default cap is 8 MiB, configurable to 32 MiB. No URL
is downloaded merely because it appears in a webhook or saved metadata.

Use freshly fetched, host-authorized metadata and actual approved download hosts.
The CDN domain is documented, but sample URLs are not an origin-discovery policy;
do not accept arbitrary sample hosts or wildcard storage domains. Signed URLs can
be secrets: do not log full URLs. Files can expire or be unavailable. A host should
retrieve fresh metadata rather than retrying a saved URL indefinitely.

Pass FIT bytes to the independent [FIT reader/worker](../../../docs/files/FIT.md), imported explicitly
from `health-codec/files/fit` or `/worker`; semantic FIT Profile translation and
actual device-channel availability remain that reader's documented limitations.
Cloud JSON summaries do not supply a raw sample stream by themselves.

`readWahooPlan(bytes)` reads strict UTF-8 JSON up to 1 MiB, depth 32 and 65,536
nodes. It preserves the header, interval tree, targets, controls, unknown fields
and future semantic versions, without expanding repetitions, calculating a
training prescription or executing device controls. The [public v1 format](https://cloud-api.wahooligan.com/docs/plan-json-format.pdf)
is inventoried; this reader is not a full authoring/semantic validator. Example
format errors in that PDF do not enable JSON-with-comments parsing at runtime.

Wahoo Plans are separate entitlement-controlled material. Their files additionally
require an active Wahoo subscription and server access within three days before
through one day after the workout starts. An empty/null file URL is not a reason
to guess a download path. Device-specific target support differs from cloud JSON
availability, and no entitlement/copy/redistribution right is inferred by the reader.

## Callback hints and logs

Configure `webhook_enabled`, `webhook_url`, and a high-entropy `webhook_token` in
the portal. The [webhook reference](https://cloud-api.wahooligan.com/#webhooks)
describes a JSON POST for workout summaries requiring `offline_data` and a valid
token, with retries after 30 minutes, four hours, 24 hours and 72 hours. Duplicates
are possible. No subscription CRUD route, HMAC envelope or signed delivery time is
documented; this provider intentionally does not implement `verifyWebhook`.

`parseWahooWebhookHint({body, webhookToken})` bounds body size to 64 KiB, preserves
exact IDs, compares token digests without content-dependent early exit, and returns
**IDs and a revision hint only**, tagged `shared-token-no-signed-freshness`. It
returns no bearer token, file URL, raw payload or authoritative summary. The digest
ID helps host deduplication but cannot prove recency, ordering or resource deletion.

The host maps the returned provider subject to an existing consented account,
checks current owner/participant policy and `offline_data`, rate-limits/coalesces
replayed hints, then acknowledges promptly and rechecks `/workouts/:id`/summary
through its authorized data client. A durable host queue can target that exact
ID, or an authorized `engine.enqueue` can request bounded reconciliation. Hints
are not generic `engine.ingestWebhook` events. Never insert callback health data,
infer deletion from a hint, fetch its embedded file URL, or log the shared token.

The provider supplies no diagnostic log API. Sanitized engine status/errors are
available separately. Raw summaries, upload status metadata in the audit and
provider callback hints are distinct from hardware diagnostic logs. The upload
status GET requires `workouts_write` and stays excluded with upload/write workflows.

## Disconnect, erasure and permitted retention

The [API agreement](https://www.wahoofitness.com/wahoo-api-agreement) limits use to
the approved application's purpose, requires explicit user authorization and
privacy/attribution controls, restricts transfers and competitive uses, and
requires deletion after user withdrawal or specified provider requests. Its
retention section permits limited purpose-bound caching, while its restrictions
also constrain geographic/user-information storage. Confirm the actual approved
use; this library's technical coverage grants no independent retention right.

`revokeWahooAccess({request, accessToken})` explicitly calls `DELETE /v1/permissions`.
Review the app's **Delete Upcoming Workouts / Delete Owned Plans** portal flags
first: revocation can trigger those remote deletions. Construction, polling and
local disconnect never call remote revocation automatically.

`engine.disconnect` stops access and drops credentials/jobs but retains records.
New `engine.purgeAccount({principalId, accountId})` requests the separate **`purge`**
host authorization action and atomically removes that account's live records,
credentials, account row, jobs, checkpoints, pending notifications and outstanding
OAuth transactions; it restores record byte/row capacity and fences in-flight
jobs. Other accounts and shared provider quota/dedupe state remain intact. It
does not call remote revocation. Custom stores must implement the new
`CloudStoreOperations.purgeAccount` operation atomically.

For user/provider withdrawal, block new host reads/link attempts, stop schedules,
clear browser/memory/derived/downloaded copies, handle explicitly authorized remote
revocation if appropriate, and purge the account. Also address host backups,
SQLite/WAL/free-page remnants and external copies: live-row SQL erasure is not
physical/media erasure or a compliance certificate. Already-running authorization
flows must be denied by current host policy if they complete after withdrawal.
The package does not create permanent raw webhook logs or automatic public shares.

## Validation

Thirty new synthetic Wahoo/purge tests cover all eleven reads, six polling
branches, actual encrypted SQLite workers, PKCE/confidential grant sealing,
scope/subject checks, durable rotation/verification retries, pending summary and
revision memo transitions, paging/reconciliation/quotas, callback hints, file
approval/origin/size/ownership, bounded plan parsing and account purge isolation,
capacity and in-flight fetch races. Strict ESM/declarations/public imports and the
offline example are checked. No Wahoo account credentials were supplied or used.

Live OAuth/token-scope/body format, app-specific permission/plan entitlements,
portal callback delivery, actual CDN files, quotas and Wahoo-device data remain
unverified. Known reference defects and all unimplemented/gated/log surfaces are
explicit in the machine audit; fixture success is not live approval or hardware
compatibility.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Cloud request · Core · wahooDevice

`health-codec/api/sources/wahoo` · [Type declarations](../../../dist/integrations/wahoo/device.d.ts) · [Client types](../../../dist/cloud/wahoo.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createWahooDataClient(clientOptions)` | The client to pass to `wahooDevice`. |
| `wahooDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity(request)` or `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `user`, `workouts`, `workout`, `workoutSummary`, `plans`, `plan`, `plansForWorkout`, `routes`, `route`, `powerZones`, `powerZone` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Driver = ReturnType<typeof wahooDevice>;

type SensorInputs = {
  clientOptions: Parameters<typeof createWahooDataClient>[0];
  request: Parameters<Driver['getActivity']>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof wahooDevice>;
type ClientOptions = Parameters<typeof createWahooDataClient>[0];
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
>['data'];

type Native = Device['api'];
~~~

[Back to Health records and fitness services](../README.md#health-records-and-fitness-services) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
