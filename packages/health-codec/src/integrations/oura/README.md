# Oura

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/OURA.md) · [API reference and types](#api-reference-and-types)

**Review last night’s sleep or a day of heart-rate readings.** Use an authorized Oura account on your server, or run the sample below without a ring.

**External resources** · [Oura API](https://cloud.ouraring.com/v2/docs) · [Authentication](https://cloud.ouraring.com/docs/authentication)

<details>
<summary>Supported formats and testing limits</summary>

Oura V2 OAuth/REST, logs and explicit subscriptions

All 18 public sandbox collections exercised. Sandbox by-ID failures recorded. Real OAuth/ring/account acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read sleep once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Try sample data](#try-it-without-a-device-or-account) · [Save pages](#save-up-to-two-sleep-pages)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Sleep · Cloud request · `ouraDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/wearables/OURA.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ouraDevice } from 'health-codec/api/sources/oura';
import { createOuraDataClient } from 'health-codec/cloud/oura';

export async function runSensor({ clientOptions }) {
  const client = createOuraDataClient(clientOptions);
  const sensor = ouraDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getSleep();

    if (result.status !== 'ok') throw new Error(result.status);
    console.dir(result.data, { depth: 4 });
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `data`, `next_token`. The connection closes after the read.

To try heart rate, change `device.getSleep()` to `device.getHeartRate()` in the task. Look under `result.data.heartRate`.

##### Try it without a device or account

Save the block above as `sensor.mjs`. Add these lines at the bottom and run `node sensor.mjs`. Look for `demo-night` in the output. Remove these test lines when you connect your own data.

~~~javascript
await runSensor({
  clientOptions: {
    sandbox: true,
    async request() {
      return {
        headers: {},
        data: { data: [{ id: 'demo-night' }], next_token: null },
      };
    },
  },
});
~~~

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `result.data.sleep` | `data`, `next_token` |
| Heart rate | `device.getHeartRate()` | `result.data.heartRate` | `data`, `next_token` |
| Activity | `device.getActivity()` | `result.data.activity` | `data`, `next_token` |
| Oxygen saturation | `device.getOxygenSaturation()` | `result.data.oxygenSaturation` | `data`, `next_token` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `id`, `age`, `weight`, `height` |
| Devices | `device.getDevices()` | `result.data.devices` | `data`, `next_token` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `list`, `get`, `latest`, `personalInfo` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save up to two sleep pages

Use your storage function `saveBatch` to store each response with its original payload. Follow the returned token only after a successful write. Keep the same filters across pages.

~~~js
const first = await device.getSleep();
if (first.status !== 'ok') throw first;
await saveBatch([first]);

const token = first.data.sleep.next_token;
if (token) {
  const next = await device.getSleep({ nextToken: token });
  if (next.status !== 'ok') throw next;
  await saveBatch([next]);
}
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

[API reference and types for `ouraDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `oura`. [Full guide](../../../docs/wearables/OURA.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-oura.ts](cloud/expected-oura.ts), [oura.ts](cloud/oura.ts), [device.ts](device.ts) | `health-codec/cloud/oura` |

Common handles: [ouraDevice](device.ts) (`health-codec/api/sources/oura`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Oura cloud data

Independent, server-hosted Oura V2 adapter, audited against the official OpenAPI
asset `openapi-1.42.json` on **2026-10-21**. No Oura SDK, old device-decoder code,
old Fitbit package or third-party runtime dependency is used. Import separately:

```js
import {
  createOuraProvider,
  createOuraSandboxProvider,
  createOuraDataClient,
  createOuraSubscriptionClient,
  answerOuraWebhookChallenge,
  ouraCollections,
  ouraScopes,
} from 'health-codec/cloud/oura';
```

The [75-operation audit](../../../evidence/coverage/oura-coverage.json) accounts for every current schema
operation: **35 production data reads, 34 sandbox data reads and 6 subscription
operations**. OAuth authorization/exchange/refresh are also implemented. Remote
grant revocation is documented separately below. Implementation coverage is not
authenticated compatibility: real OAuth accounts, application review, scopes,
subscription mutations and physical rings have not been tested.

## Data surface

All fields are retained by default, including unknown fields, nulls, original
classification strings, quality flags, contributors, firmware, algorithm versions,
ring metadata, nested sample arrays and timezone strings. The default collector
does not send `fields` or `latest`, which would discard historical detail.

| Metric | Upstream collection | Data retained | Adapter scope policy |
| --- | --- | --- | --- |
| `daily-activity` | `daily_activity` | Calories, steps, distances/targets, MET samples, activity classifications, durations and contributors | `daily` |
| `daily-cardiovascular-age` | `daily_cardiovascular_age` | Vascular age and pulse-wave velocity | `heart_health` |
| `daily-readiness` | `daily_readiness` | Score, temperature deviations/trend and contributors | `daily` |
| `daily-resilience` | `daily_resilience` | Level and recovery/stress contributors | `daily` |
| `daily-sleep` | `daily_sleep` | Sleep score, contributors and timestamp | `daily` |
| `daily-spo2` | `daily_spo2` | SpO₂ aggregates and breathing-disturbance index | `spo2` |
| `daily-stress` | `daily_stress` | Stress/recovery durations and day summary | `daily` |
| `enhanced-tags` | `enhanced_tag` | Tag codes, comments/custom names, start/end days and times | `tag` |
| `heart-rate` | `heartrate` | Full returned timestamp/BPM/source series, including `timestamp_unix` when supplied | `heartrate` |
| `personal-info` | `personal_info` | Verified account ID and whichever personal/email fields Oura releases | No scope needed for ID |
| `rest-mode` | `rest_mode_period` | Start/end days/times, episodes and tags | `daily` |
| `ring-battery` | `ring_battery_level` | Battery percentage, charging/in-charger state and sample times | Upstream authorization |
| `ring-configuration` | `ring_configuration` | Ring identity, hardware, firmware, color/design, size and setup time | Upstream authorization |
| `sessions` | `session` | Session type/mood, start/end and HR/HRV/motion samples | `session` |
| `sleep` | `sleep` | Every sleep period, HR/HRV samples, breathing, stages/movement, durations and algorithm metadata | `daily` |
| `sleep-time` | `sleep_time` | Bedtime recommendation, optimal window and status | `daily` |
| `tags` | `tag` | Earlier user tags; retained for old history | `tag` |
| `vo2-max` | **`vO2_max`** | Estimate, day and timestamp | `heart_health` |
| `workouts` | `workout` | Activity, intensity, source/label, calories, distance and interval | `workout` |

The current schema lists OAuth security without **per-operation** scope
requirements. The table's group assignments are adapter policies, not a claim
that Oura has specified every endpoint's permission precisely. The schema adds
`heart_health`, while the older authentication page still lists eight scopes.
Battery/configuration have no separate documented scope in that schema: host
authorization and Oura's own authorization remain mandatory. Confirm all enabled
groups with the actual approved app. HTTP 403 can mean missing permission **or an
expired Oura membership**; it is never converted into an empty successful page.
Earlier tags are deprecated upstream; prefer enhanced tags for new use.

## Units, clocks and missing samples

The record's `data` is the complete upstream object. No waveform, score or unit
conversion is silently applied.

| Data | Interpretation |
| --- | --- |
| HR, breathing | Beats/minute, breaths/minute respectively |
| HRV | Vendor-derived HRV summaries/series; retain their original meaning. They are not raw RR intervals or PPG |
| Sleep/activity/workout durations | Seconds where specified in field schemas |
| `daily_stress.stress_high`, `recovery_high` | **Seconds according to field definitions**; the tag overview says minutes, so use field definitions and retain raw values |
| Sample objects | Original `timestamp`, `interval` in seconds and `items`; null items remain gaps |
| Calories, distances | Kilocalories and meters for the documented activity/workout fields |
| SpO₂, battery | Percent; retain aggregation objects, charging flags and nulls |
| Pulse-wave velocity, vascular age | m/s and estimated age, respectively |
| VO₂ max, temperature and other fields without an unambiguous schema unit | Preserve native value; do not attach a guessed standardized unit |
| `day`, `start_day`, `end_day` | Provider calendar labels, not UTC instants |
| ISO timestamps | Keep their original offset; derive `observedTimeMs` only from a timezone-qualified timestamp/start |
| `timestamp_unix` | Current series schema defines epoch **milliseconds**; preserve it alongside the original timestamp |

Activity classifications use 5-minute bins; sleep stages can have 30-second,
5-minute and app-aligned 5-minute strings. These are separate representations.
The API's sleep HR averages/minima may differ from the app's 5-minute aggregation.
Keep the fields separate. The deprecated sleep `ring_id` may be null.

This API exposes processed cloud data. It does not provide a raw ring PPG,
ECG, EEG, electrical/accelerometer waveform or a live Bluetooth stream. Do not
pass sparse cloud summaries into the uniformly sampled DSP pipeline. No unlisted
meal, glucose or reproductive-health endpoint is invented from product marketing.

## Server setup and ownership

Use an Oura developer app, server-held client secret and registered redirect URI.
Current Oura documentation limits unapproved applications to **10 users**.
Member support says Gen3 and later require an active Oura membership for API data.
Device generation, app version and data availability still affect each collection.
Personal access tokens were deprecated in December 2025 and are not supported.

```js
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createOuraProvider } from 'health-codec/cloud/oura';

// These values and authorizeHealthAccess come from your server configuration/policy.
const provider = createOuraProvider({
  clientId,
  clientSecret,
  redirectUri,
  historyStartMs: Date.parse('2025-01-01T00:00:00Z'),
  scopes: [
    'daily',
    'heartrate',
    'session',
    'workout',
    'spo2',
    'tag',
    'heart_health',
  ],
  // For new clients that use universal links, set authorizationMode to 'universal-link'.
});
const store = await createNodeCloudStore({
  path: absoluteDatabasePath,
  encryptionKey,
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  maxRequestsPerJob: 12,
  authorize: authorizeHealthAccess,
});
const { authorizationUrl } = await engine.beginAuthorization({
  principalId,
  target: {
    id: connectionId,
    providerId: 'oura',
    ownerId,
    targetUserId,
    environment: 'production',
  },
});
// Redirect the authenticated user to authorizationUrl. In the registered callback:
const account = await engine.completeAuthorization({
  principalId,
  providerId: 'oura',
  state: callbackState,
  code: callbackCode,
});
await engine.enqueue({
  principalId,
  accountId: account.id,
  metric: 'sleep',
});
await engine.runDue();
const page = await engine.read({
  principalId,
  accountId: account.id,
  metric: 'sleep',
});
```

Every owner, participant, account, metric and support/delegation decision belongs
to `authorizeHealthAccess`. The verified Oura subject comes from `personal_info`,
not a browser-supplied target user ID. Requesting a subject explicitly binds it as
an expectation. A task/Drive share is not a grant to an Oura account or its tokens.
No automatic task-manager ingestion, upload or cross-user sharing is added.

The universal-link URL opens in-app consent on supported mobile devices; it does
not make client secrets safe in a mobile/browser bundle. OAuth uses S256 PKCE,
one-use expiring state, exact redirect binding and a server-side code exchange.
The adapter does not implement the older implicit grant.

### Partial consent and token rotation

An explicit token-response `scope` is normalized and bounded to the requested
grant. Known `extapi:` prefixes are accepted; unknown scopes fail closed. Prefix
normalization still needs live verification. Deprecated callback `scope` is never
trusted. Oura's published token example omits `scope`, despite permitting partial
consent: in that case the adapter verifies representative resource access with
small one-day projected reads. HTTP 403 removes that group; other failures stop
linking/verification. Personal/email scopes are conservatively retained only when
the identity response supplies a non-null corresponding field. Empty datasets
are valid successful probes; null profile fields cannot prove consent.

Provider metadata is MAC-bound to the actual token response/candidate scope set
and encrypted in the host store. `link` cannot forge a grant by declaring scopes.
Fallback verification needs up to eight calls; refresh + verification + data read
can need ten, hence the example's **12-request job budget**. This is a documented
fallback inference from resource access, not token introspection or a decoded JWT.

Oura refresh tokens are single-use. The coordinator serializes refresh per account,
persists rotated credentials before further requests and requires reauthorization
after an ambiguous exchange/crash. Refresh cannot expand scopes or change subject.
No token lifetime is hard-coded: `expires_in` controls expiry. A missing rotated
refresh token is rejected by this provider because Oura documents rotation.

## History, reconciliation and polling

Initial history begins at the explicit `historyStartMs`. Date collections use
calendar labels obtained from that UTC date; returned local days are never shifted.
Series use exact UTC ISO instants. Windows are 30 days by default, configurable
1–90; adjacent windows overlap their inclusive boundaries. `next_token` is opaque
and consumed before advancing the window. Ring configuration paginates without
date parameters. No history cap is invented; upstream retention remains upstream.

Document IDs are stable record identities. HR samples use a hash of UTC instant
and source; battery samples use a hash of UTC instant. Corrections replace the
same sample. Same-instant duplicate source samples collapse to the last returned
row; the API has no separate sequence/device identity for these samples. The
SQLite store retains latest records and a forward change cursor, not all revisions.

After a completed backfill, the next collection cycle revisits seven days by
default (`reconciliationDays`: 1–3650). Older edits require their webhook or a
deliberate fresh history job/store checkpoint. Changing history/window settings
invalidates an existing cursor rather than silently skipping data. Reconciliation
does not infer deletions from absence.

Prefer initial backfill + webhooks. For periodic reconciliation, schedule only the
needed metrics, for example `engine.schedule({ principalId, accountId, metric:
'sleep', everyMs: 21600000 })`, then explicitly `engine.start()`. There is one
scheduler timer, bounded global/provider concurrency, worker-owned storage and
one page per job. The default minimum history-cycle interval is one second
(`minimumSyncIntervalMs`), **not an automatic polling rate**. Exact-object backlog
drains like pagination under shared quotas/leases without resetting history.

Current docs describe app and per-token limits, while the FAQ gives 5000 requests
per five minutes. Defaults conservatively enforce both shared app and account
windows at 5000/300000 ms. Supply `rate` for the app's actual limits. HTTP 429 and
`Retry-After` persist a shared app gate; sanitized numeric status is available in
diagnostics. Other response details and credentials are not logged. Records stay
subject to the engine's response/page/JSON bounds; larger historical responses
need smaller windows or explicitly raised bounds within documented engine maxima.

## Webhooks, exact object reads and deletion logs

Supported event types are `create`, `update`, `delete` for all 16 document
collections. `vo2_max` is the webhook spelling, while **`vO2_max`** is the read
route. There is no documented HR/battery webhook type: poll their series if needed.

For the callback POST, retain the **original body bytes** and pass bounded headers:

```js
const result = await engine.ingestWebhook('oura', {
  headers,
  body: rawBodyBytes,
});
// Acknowledge only after the durable ingest resolves. Dispatch reads through runDue/start.
```

HMAC-SHA256 verifies `x-oura-timestamp` concatenated with the original body using
the client secret; uppercase/lowercase hex signatures are accepted. No JSON
reserialization precedes verification. Epoch seconds and milliseconds are accepted.
The default replay age is 65 minutes to accommodate Oura's documented retry hour,
with at most five minutes of future skew; `webhookMaxAgeMs` can set 1 minute–1 day.
Event identity hashes subject/type/object/operation/original event time, so changed
delivery timestamps do not defeat the durable 24-hour deduplication window.

An accepted event atomically stores its complete JSON under `events-<metric>` and
queues an exact object read. Both independently require current host policy and
scope/generation checks. Updates to years-old objects do not trigger a historical
scan. Deletes create tombstones without HTTP. A 404 after create/update retries as
transient; it is not treated as proof of deletion. Other errors follow core retry
and reauthorization rules. Duplicate or older events cannot undo a later processed
delete. Equal-time delete wins; equal-time non-delete events fetch current state.

The worker durably coalesces pending events per object, encrypts their payloads,
retains processed event-time watermarks and fences stale in-flight responses.
History cursors are independent from targeted work. Pending targets are bounded
by `maxJobs`, watermark identities by `maxRecords`; capacity failure rolls back
the event, log and enqueue together. No silent eviction occurs. Account/generation,
metric/object IDs, event times and deletion/version metadata remain queryable
plaintext, like the other SQLite routing metadata; this is **field encryption**.
Processed watermarks intentionally persist, so operators must plan storage capacity.

For callback verification GET, compare an independent random token of 32–256
characters and return the challenge as JSON:

```js
const body = await answerOuraWebhookChallenge(
  verificationSecret,
  queryVerificationToken,
  queryChallenge,
); // { challenge: ... }; host returns HTTP 200/application-json
```

Webhook acknowledgement should complete within Oura's documented ten seconds.
If durable ingestion fails, return a failure so delivery can retry. The host must
retain/schedule reconciliation for outages; a missed old deletion cannot be
recovered from a collection's absence alone. Authentic events do not bypass host
authorization. If policy denies an event, its dedup ID is still retained; restoring
permission does not replay the already-denied event automatically.

## Explicit data and subscription clients

For custom server jobs, `createOuraDataClient({ request: ctx.request, accessToken:
ctx.credential.accessToken })` exposes:

- `list(metric, { start?, end?, nextToken?, fields? })`: original collection page;
  start/end use timezone-qualified instants for series and dates/instants for date routes.
- `get(metric, objectId)`: all 16 documented single-document reads.
- `latest('heart-rate' | 'ring-battery')`: both documented latest-sample queries.
- `personalInfo()`: production identity/profile endpoint.

Field projection is opt-in for custom reads; it is intentionally absent from the
history collector. Passing `{ sandbox: true }` uses only a fixed generated-data
placeholder and rejects a real `accessToken`. Sandbox has no personal-info route.

`createOuraSubscriptionClient({ clientId, clientSecret, request })` implements all
six app-level operations: `list()`, `get(id)`, `create(input)`, `update(id, input)`,
`renew(id)`, `delete(id)`. Creation requires `{ callbackUrl, verificationToken,
eventType, dataType }`; update requires `verificationToken`, with the other fields
optional. Callback URLs must be HTTPS without query/fragment/userinfo. Verification
tokens must be independent of the OAuth client secret and at least 32 characters.
Original subscription responses include expiration time; DELETE 204 returns null.

These helpers require a **host-controlled bounded, quota-accounted request**
implementing `CloudContext.request`; they do not call global fetch or expose a
public engine credential getter. Use them inside a server-owned custom job or an
equivalent controlled administration service. Subscription permissions are app-wide,
not participant read permissions: the host must separately authorize administrators
and durably schedule renewals from returned expiration times. No subscription is
created/renewed/deleted automatically, and no such mutation was performed here.
Do not route subscription lists or verification secrets into participant health logs.

`engine.disconnect()` disables local jobs and removes local credentials. It does
not remotely revoke Oura consent or erase stored history. Oura documents
`/oauth/revoke?access_token=...`; this adapter intentionally does not make an
automatic token-in-query request. Revoke through Oura or an explicitly authorized
host operation, and apply your own retention/deletion policy. Drain engine/provider
operations, `await engine.stop()`, then `await store.close()` on shutdown.

## Validation and runnable examples

After building, `node examples/oura.mjs` runs synthetic responses for all 18
collections, all 16 by-ID paths and both latest-sample queries through the actual
coordinator and SQLite worker. No keys or network needed.

`node examples/oura.mjs --public-sandbox` explicitly uses Oura's public generated
data, never a real account. It attempts each collection once and records failures
without a retry storm. The service currently requires any Authorization string;
the sandbox adapter sends a fixed placeholder, not a real credential.

Live public-sandbox audit on 2026-10-21: **all 18 collection reads and both latest
queries succeeded** through the real coordinator. **All 16 by-ID reads returned
HTTP 500 when given IDs from their own collection results**, also reproduced for
sleep with an independent HTTP client. Those service paths remain fixture-tested,
not live-validated. The diagnostic command exits nonzero when these failures occur.
No workaround invents records or claims authentication succeeded.

The automated suite covers original raw bytes/independent Node HMAC, partial
consent and missing-scope probes, exact unsafe integer IDs, full fields/nulls/series,
pagination/windows/overlap, token rotation, identity/scope mismatch, old-object
updates/deletes, history/targeted races, 404/429 behavior, host policy, capacity
rollback, sandbox separation and actual SQLite worker restart/watermarks. Full
core build/type declarations and public-consumer compilation are also checked.
Node 22.18's built-in SQLite emits its expected experimental warning.

Real OAuth token formats/prefixes, app-specific scope assignments, signed upstream
deliveries, active membership, approved application limits and subscription lifecycle
remain to be validated with a developer app and consenting test user. Hardware,
generation-specific data quality and sustained production load remain unverified.

Primary sources: [current V2 documentation](https://cloud.ouraring.com/v2/docs),
[versioned schema](https://cloud.ouraring.com/v2/static/json/openapi-1.42.json),
[OAuth](https://cloud.ouraring.com/docs/authentication),
[member API access](https://support.ouraring.com/hc/en-us/articles/4415266939155-Oura-API).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · ouraDevice

`health-codec/api/sources/oura` · [Type declarations](../../../dist/integrations/oura/device.d.ts) · [Client types](../../../dist/cloud/oura.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createOuraDataClient(clientOptions)` | The client to pass to `ouraDevice`. |
| `ouraDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep()` | `result.data.sleep` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `list`, `get`, `latest`, `personalInfo` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createOuraDataClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof ouraDevice>;
type ClientOptions = Parameters<typeof createOuraDataClient>[0];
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
  | 'activity'
  | 'oxygenSaturation'
  | 'profile'
  | 'devices'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
