# Whoop

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/WHOOP.md) · [API reference and types](#api-reference-and-types)

**Review sleep, workouts and heart-rate variability.** Authorize the wearer’s WHOOP account. Partner data needs a separate contract.

**External resources** · [WHOOP developer guide](https://developer.whoop.com/docs/developing/oauth/)

<details>
<summary>Supported formats and testing limits</summary>

Consumer OAuth/REST and separate contracted partner reads

Typed read/event/storage fixtures checked. Approved app, account, partner scope and hardware acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read sleep once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save pages](#save-up-to-two-sleep-pages)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Sleep · Cloud request · `whoopDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/wearables/WHOOP.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { whoopDevice } from 'health-codec/api/sources/whoop';
import { createWhoopDataClient } from 'health-codec/cloud/whoop';

export async function runSensor({ clientOptions }) {
  const client = createWhoopDataClient(clientOptions);
  const sensor = whoopDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getSleep();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `sleep`. Look for `records`, `next_token`. The connection closes after the read.

To try activity, change `device.getSleep()` to `device.getActivity()` in the task. Look under `result.data.activity`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `result.data.sleep` | `records`, `next_token` |
| Activity | `device.getActivity()` | `result.data.activity` | `records`, `next_token` |
| Heart rate | `device.getHeartRate()` | `result.data.heartRate` | `records`, `next_token` |
| Beat intervals or variability (HRV) | `device.getHrv()` | `result.data.hrv` | `records`, `next_token` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `email`, `first_name`, `last_name` |
| Weight | `device.getWeight()` | `result.data.weight` | `height_meter`, `weight_kilogram`, `max_heart_rate` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `list`, `cycle`, `sleep`, `workout`, `sleepForCycle`, `recoveryForCycle`, `profile`, `bodyMeasurements`, `mapActivity` |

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
  activity: undefined,
});

console.log(batch.results.sleep);
console.log(batch.results.activity);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `whoopDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `whoop`. [Full guide](../../../docs/wearables/WHOOP.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-whoop.ts](cloud/expected-whoop.ts), [whoop-partner.ts](cloud/whoop-partner.ts), [whoop.ts](cloud/whoop.ts), [device.ts](device.ts) | `health-codec/cloud/whoop` |

Common handles: [whoopDevice](device.ts) (`health-codec/api/sources/whoop`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## WHOOP cloud data

Independent WHOOP V2 consumer adapter and a separate contracted healthcare-partner
read client. Audited **2026-10-21** against WHOOP's current official OpenAPI.
Zero third-party runtime dependencies; no old Fitbit/device-decoder implementation
is imported. [Current overall coverage](../../../docs/reference/COVERAGE.md).

```js
import {
  createWhoopProvider,
  createWhoopDataClient,
  revokeWhoopAccess,
  whoopScopes,
  whoopCollections,
} from 'health-codec/cloud/whoop';
import {
  createWhoopPartnerReadClient,
  verifyWhoopPartnerWebhook,
} from 'health-codec/cloud/whoop/partner';
```

The [22-operation audit](../../../evidence/coverage/whoop-coverage.json) accounts for every schema operation:
all **13 consumer/migration/read/revoke operations** and **5 partner token/read
operations** are implemented. Four partner workflow mutations are explicitly
excluded from this read-focused API: two status changes, diagnostic-result upload,
and test-order creation. No real account, app registration, lab order, remote
revocation, upload, callback configuration or device was touched. WHOOP validation
is synthetic; its "Sandbox" developer tier is not a public generated-data service.

## Consumer data and identity

| Engine metric | Contents | Scope |
| --- | --- | --- |
| `cycles` | Physiological cycle interval, score state, day strain, HR averages/maxima, kilojoules | `read:cycles` |
| `recoveries` | Sleep/cycle relation, calibration, recovery score, resting HR, RMSSD, SpO₂, skin temperature | `read:recovery` |
| `sleep` | Every sleep/nap, score state, timing/offset, stage totals, missing-data duration, sleep need/debt and performance/consistency/efficiency | `read:sleep` |
| `workouts` | Sport name, timing/offset, strain, HR, energy, recording percentage, zones, optional distance/elevation; includes recovery activities exposed by V2 | `read:workout` |
| `profile` | Verified user ID, name and email | `read:profile` |
| `body-measurements` | Current height, weight and calculated max HR | `read:body_measurement` |
| `events-sleep`, `events-workouts`, `events-recoveries` | Complete authenticated notification plus signed delivery timestamp | Same read scope as corresponding data |

Every returned object field, unknown field, null, flag, original timestamp and
quality/algorithm field is retained. `SCORED`, `PENDING_SCORE`, `UNSCORABLE` and
`user_calibrating` are preserved. Missing scores are not synthesized as zero.
Body measurements are a current snapshot: no historical body-measurement endpoint
or deletion feed is documented. Cycles, body measurements and profile have no
documented consumer webhook and need explicit polling/reconciliation.

The token's verified subject comes from `/v2/user/profile/basic`; consequently
`read:profile` is required even when the host does not store profile records.
Every data object's returned `user_id` is checked against that subject. The host's
`targetUserId` is a separately authorized participant, not an arbitrary WHOOP member
selector. Int64 user/cycle/earlier IDs remain exact decimal strings, including values
beyond JavaScript's safe integer range. Sleep/workout IDs are canonical lowercase
UUIDs. V1 IDs are not guessed from V2 UUIDs.

Recovery records use **`sleep_id` as the health-codec record ID** so V2 webhook
updates/deletions address the same stable key. The original `cycle_id` and full
recovery object remain in `data`. Cycles use their native decimal ID; sleep/workouts
use their native UUID; profile/body snapshots use the verified user ID.

## Units, clocks and coverage limits

| Fields | Native interpretation |
| --- | --- |
| HR, resting/max HR; respiratory rate | Beats/minute; breaths/minute |
| `hrv_rmssd_milli` | RMSSD in milliseconds, not SDNN or raw RR intervals |
| Sleep stages/need/debt and workout `zone_*_milli` | Milliseconds; negative nap contributions to sleep need remain negative |
| `kilojoule` | Kilojoules, not kilocalories |
| `height_meter`, `weight_kilogram` | Meters and kilograms |
| Distance/elevation fields | Meters; signed altitude change is retained |
| `skin_temp_celsius` | Celsius |
| Recovery/sleep/SpO₂/recording percentages | Percent, without normalizing missing values |
| Strain | WHOOP's vendor scale, 0–21; not a percentage |
| `start`, `end`, `created_at`, `updated_at`, `timezone_offset` | Original strings/offset retained; `observedTimeMs` comes only from timezone-qualified `start`; native `updated_at` is the revision |

SpO₂/skin temperature fields are documented for WHOOP 4.0 and later; presence still
depends on the user's data. End times may be missing/null for current cycles.
Physiological cycles are not assumed to be UTC calendar days. V2 sport names are
retained; deprecated `sport_id`/`v1_id` fields, when present, are not dropped.

The public schema has no raw PPG/accelerometer/ECG stream, continuous beat-level HR
feed, raw RR series, journal/nutrition diary, healthspan or hormonal-health endpoint.
Product/device features do not establish API access. No private mobile API, reverse
engineered endpoint or invented metric is used. WHOOP cloud summaries remain
separate from the local waveform/DSP APIs.

## OAuth and server setup

```js
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createWhoopProvider } from 'health-codec/cloud/whoop';

const provider = createWhoopProvider({
  clientId,
  clientSecret,
  redirectUri,
  historyStartMs: Date.parse('2025-01-01T00:00:00Z'),
});
const store = await createNodeCloudStore({
  path: absoluteDatabasePath,
  encryptionKey,
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  authorize: authorizeHealthAccess,
});
const flow = await engine.beginAuthorization({
  principalId,
  target: {
    id: connectionId,
    providerId: 'whoop',
    ownerId,
    targetUserId,
    environment: 'production',
  },
});
// Redirect the authenticated caller to flow.authorizationUrl. In the callback:
const account = await engine.completeAuthorization({
  principalId,
  providerId: 'whoop',
  state: callbackState,
  code: callbackCode,
});
await engine.enqueue({
  principalId,
  accountId: account.id,
  metric: 'recoveries',
});
await engine.runDue();
const page = await engine.read({
  principalId,
  accountId: account.id,
  metric: 'recoveries',
});
```

Client secrets, encryption keys, OAuth state and raw data stay on the host. Supply
your own `authorizeHealthAccess` for owner/participant/delegation/metric access;
sharing a task or Drive document does not authorize health reads or expose tokens.
Native SDK requests and cloud grants are separate. This package adds no automatic
task-manager ingestion, uploads or Google Drive health-data sharing.

Default scopes are all six documented read scopes plus `offline`. Request fewer
explicitly when appropriate; `read:profile` remains required for verified identity.
WHOOP's token response must explicitly supply `scope`; it is bounded to the
requested transaction and MAC-bound to the token in encrypted provider metadata.
Missing, expanded or unknown scopes fail closed. Callback scope and unsigned JWT
claims are not accepted as proof. No personal/API-key grant is invented.

Authorization uses one-use state and **S256 PKCE**, with the verifier and client
credentials in a form-encoded server exchange. WHOOP's public guide does not
explicitly confirm PKCE; its live public OAuth discovery metadata confirms
`client_secret_post` but does not advertise code-challenge methods. S256 acceptance
must therefore be checked with the registered app; the implementation never
silently downgrades. The guide says state "must be eight
characters", while its official Postman tutorial says **at least eight**; the engine
uses its stronger random 256-bit state. Custom-scheme redirects mentioned by WHOOP
are outside this server adapter: use HTTPS or a literal loopback callback.

`offline` is required for refresh. Expiry comes from `expires_in`; refresh sends
`scope=offline`, replaces both access/refresh tokens, and is serialized by the
durable account lease. Rotated credentials are stored before further network reads.
Missing rotated refresh token with offline access is rejected. Uncertain exchanges
require reconnect; no automatic reuse of a consumed token. Without offline access,
the account works until token expiry, then requires reauthorization. Refresh cannot
expand consent or change subject. A link interrupted after consuming its one-use
code may require a new authorization flow; it is not replayed automatically.

Current app tiers are Sandbox 10 members, Build 100, Growth 1,000, Scale 5,000,
Production unlimited, with WHOOP's tier-by-tier approval conditions. Sandbox still
requires a real registered app, consenting member and OAuth; no public fake data
endpoint was found in the official consumer schema. Current limits/terms should be
checked in the developer dashboard before rollout.

## History, quotas and scheduling

The four collections use explicit ISO start/end instants, a default 30-day window
(`windowDays`: 1–90), and pages of **25** (WHOOP's documented maximum). Results are
descending by activity start/related sleep start. `next_token` is passed as opaque
`nextToken`, with the same window bounds until exhausted. Start is inclusive, end
exclusive according to each endpoint's intersection semantics; adjacent windows
share the boundary, and stable IDs handle repeated intersecting activities.

The next completed cycle revisits seven days (`reconciliationDays`: 1–3650).
No provider retention limit is fabricated. Older edits need an exact webhook or
deliberate extended backfill. No deletion is inferred from list absence. Current
checkpoints bind subject, metric and settings; changing historical/window settings
requires a deliberate fresh checkpoint instead of silently changing a saved cursor.

Poll only the needed branches, for example `engine.schedule({ principalId,
accountId, metric: 'cycles', everyMs: 21600000 })`, then explicitly `engine.start()`.
Imports/constructors start no timers or acquisition. One scheduler owns bounded
jobs; SQLite runs in its worker. Collection minimum spacing defaults to one second;
that is not an automatic polling rate. Exact-object backlog drains like pagination,
under shared quotas/concurrency, without rescanning history for every event.

Defaults enforce WHOOP's app-level **100/minute and 10,000/day**, with 600 ms request
spacing. Override `rate` only for the actual approved limits. Shared reservations,
leases and server gates coordinate all account jobs. WHOOP defines
`X-RateLimit-Reset` as **relative seconds**, not an epoch: the provider declares
`resetAfterHeader`, so HTTP 429 persists the later of that delay and Retry-After.
Successful responses with remaining=0 also set a gate. Unrelated providers do not
guess reset-header meaning. HTTP status is available as sanitized diagnostics;
provider bodies, tokens and exception text are not logged.

## Consumer events and recovery relationships

Configure a V2 HTTPS webhook endpoint in the WHOOP dashboard, separately per app.
There is no public subscription-management API to fabricate. V1 events are retired.
The six V2 types are `sleep.updated/deleted`, `workout.updated/deleted`, and
`recovery.updated/deleted`. Creation arrives as `updated`.

Pass original body bytes and bounded headers to `engine.ingestWebhook('whoop',
{ headers, body })`. HMAC-SHA256 covers the decimal millisecond
`X-WHOOP-Signature-Timestamp` followed by the raw body, with the app client secret;
the signature is **base64**, unlike Oura's hex. Verification precedes parsing or
routing. Unsafe integer user IDs are preserved. Default maximum delivery age is
65 minutes for WHOOP's retry hour, with five minutes future skew; configure
`webhookMaxAgeMs` within 1 minute–1 day. Event dedup hashes subject/type/object/trace,
not delivery timestamp, so retry timestamps do not duplicate work. Event type is
included because related sleep/recovery notifications may share a trace.

Durable ingestion atomically stores full logs and exact-object work, subject to
current host authorization and scope/generation checks. Acknowledge only after
that transaction succeeds; WHOOP recommends a response within **one second**.
Network reads are asynchronous through the coordinator; one page/object per job.
Capacity failure rolls back dedup/log/queue changes, and pending work survives
restart. Keep reconciliation for missed webhooks; a missed old deletion is not
recoverable from absence alone.

**Recovery event IDs are sleep UUIDs, not cycle IDs.** Default
`recoveryWebhooks: 'targeted'` resolves sleep → cycle ID → recovery-for-cycle,
checks both returned subjects and the original sleep ID, and stores the result
under the sleep UUID. It needs **both read:sleep and read:recovery**. Configuration
and link reject a recovery grant missing sleep in this mode; do not silently claim
exact recovery updates on a grant that cannot resolve that relationship.

For a narrower grant, explicitly select `recoveryWebhooks: 'reconcile'`. Recovery
updates enqueue the bounded recovery collection instead, so updates older than its
configured overlap may be missed until a broader backfill. Deletion events still
produce a sleep-keyed tombstone; with no sleep grant they rely on the authenticated
delete event and delivery ordering. This tradeoff is explicit. The low-level
recovery-for-cycle route always works with just read:recovery when the caller
already has an authorized cycle ID.

WHOOP's signed header is **delivery time, not an original event timestamp**. The
worker uses it for delivery ordering/version fencing, without claiming causal
ordering. In targeted mode, a delete rechecks the current resource: 404 plus a valid
delete event yields a tombstone, while an existing current resource is retained.
This prevents a re-signed delayed delete from erasing a still-current object. The
worker's processed deletion state follows that confirmed result, allowing later
history reconciliation. Update-only 404 is transient (bounded retries), never
proof of deletion. Newer in-flight notification versions fence older responses.
Out-of-order deliveries, eventual upstream consistency and outages still require
reconciliation; no exactly-once/causal provider guarantee is invented.

## Explicit data and revocation helpers

Inside a controlled server job, create `createWhoopDataClient({ request:
ctx.request, accessToken: ctx.credential.accessToken })`. It exposes `list(metric,
{ start?, end?, nextToken?, limit? })`, `cycle(id)`, `sleep(uuid)`, `workout(uuid)`,
`sleepForCycle(id)`, `recoveryForCycle(id)`, `profile()`, `bodyMeasurements()` and
`mapActivity(v1Id)`. Every documented consumer read route is available. Positive
int64 IDs may be supplied as exact decimal strings; unsafe Number IDs are rejected.
Migration mapping is the sole implemented `/v1/` utility, not a earlier data client.

`revokeWhoopAccess({ request, accessToken })` explicitly calls DELETE
`/v2/user/access` and expects 204/null. WHOOP says this also stops user webhooks.
The host must authorize and serialize remote revocation, then disconnect locally.
`engine.disconnect()` alone removes local credentials/jobs; it does not call the
remote API, erase history/backups or purge event logs. Helpers do not expose an
engine credential getter; they use its controlled request contract or an equivalent
server administration service. No remote revocation was performed in validation.
Drain work, `await engine.stop()`, then `await store.close()` on shutdown.

## Healthcare-partner branch

This is an independently imported **read client**, not a consumer provider or a
patient-directory scanner. It requires WHOOP-approved healthcare partner onboarding,
separate client credentials and host resource/patient authorization. Consumer grants
do not authorize it. Do not equate its UUID patient/resource IDs to consumer user IDs.

```js
const partner = createWhoopPartnerReadClient({
  clientId: partnerClientId,
  clientSecret: partnerClientSecret,
  request: controlledJsonRequest,
  authorize: authorizePartnerResource,
  // Optional: a separate controlled binary transport, described below.
  requestBytes: controlledBinaryRequest,
});
const requisition = await partner.requisition(authorizedRequisitionId);
const serviceRequest = await partner.serviceRequest(
  authorizedServiceRequestId,
);
const metadata = await partner.document(authorizedDocumentId);
const { bytes, contentType } = await partner.downloadDocument(
  authorizedDocumentId,
);
partner.close();
```

Token acquisition uses JSON `client_credentials`/`whoop-partner/token`. The client
caches it until near expiry, reacquires once after a definite 401 and limits itself
to one in-flight operation; overlapping calls reject instead of accumulating.
Authorization runs before network access and before returning a result, with the
returned resource available for patient/partner checks. All JSON fields are retained,
including patient metadata, service-request statuses, appointments/addresses,
document type/bundle and timestamps. Original document URLs are retained but **never
followed**; downloads use the fixed documented content route. No arbitrary URL is
fetched and no lab workflow is modified.
Link-only documents have no internal content according to WHOOP; retain their URL
as metadata. Fetching an external link requires a separately authorized host
downloader and is not silently substituted for the fixed content endpoint.

`request` must implement the bounded, quota-accounted `CloudContext.request`
contract. `requestBytes` is deliberately separate from the JSON coordinator. The
host must enforce exact allowed origin, no redirect/cookies, HTTP errors,
streaming byte limits, deadlines/cancellation and quota accounting **before buffering**.
It receives `{ url, headers, maxResponseBytes }`; the returned bytes are checked
again and copied into an owned result. Default document cap is 8 MiB, configurable
1 byte–32 MiB. A post-return check cannot make an unbounded host downloader safe.
Without that hook only the JSON reads are available. This binary transport contract
was fixture-tested, not a real document HTTP download. No background queue,
automatic partner polling, encrypted document store or patient mapping is supplied:
the host must implement them. Create clients per valid host request lifetime; do
not reuse a job's expired request closure. `close` discards results/tokens and blocks
new work; the host cancels its actual network/job to interrupt an in-flight request.

Partner notifications use **`WHOOP-Signed`: lowercase hex HMAC of raw body with a
separate onboarding signing secret**, not the consumer timestamp/base64 scheme.
`verifyWhoopPartnerWebhook({ signingSecret, signature, body })` snapshots/validates
the body and returns its full data, resource ID, event type and raw-body hash.
Documented types are `lab_requisition.created` and
`clinical_report_review.requested`. There is **no signed timestamp or event ID**:
signature verification cannot establish freshness. The host must durably deduplicate,
authorize resource routing and retain/enqueue logs before its one-second
acknowledgement. It does not use the consumer engine's subject-routing ingestion.
The public schema contains no clinical-report-review read endpoint, so none is
invented. Partner webhook verification alone is not a complete workflow integration.

Excluded operations are accounted for in the audit. Test-data generation is not
a harmless local simulator: WHOOP says it books a real partner scheduling timeslot,
and it is unavailable on production. Result upload and order/status changes are
clinical workflow writes, separate from this data-read API and not performed here.

## Validation

`npm run build:health-codec` performs strict declarations/public-consumer compilation
and checks zero runtime dependencies. `npm run test:health-codec` includes WHOOP
OAuth, all branches/parameters, int64 IDs, pending scores/units, rotating refresh,
pagination/windows, wrong subjects/relationships, independent Node HMAC, raw-byte
tampering/replays, update/delete races, reconciliation-only permission mode, HTTP
404/429/reset semantics and both partner authentication/signature formats.
Actual SQLite workers are used. Partner/binary request inputs are synthetic.
`node examples/whoop.mjs` runs a self-contained synthetic coordinator example.

No live compatibility claim: OAuth PKCE/token formats, approved scopes/tier,
real signed notifications, revocation, partner contracts/content downloads and
physical hardware require the corresponding credentials and test systems. Node
22.18 built-in SQLite emits its expected experimental warning.

Primary references: [API/schema](https://api.prod.whoop.com/developer/doc/openapi.json),
[OAuth](https://developer.whoop.com/docs/developing/oauth/),
[public OAuth discovery](https://api.prod.whoop.com/oauth/.well-known/openid-configuration),
[webhooks](https://developer.whoop.com/docs/developing/webhooks/),
[rate limits](https://developer.whoop.com/docs/developing/rate-limiting/),
[tiers](https://developer.whoop.com/docs/developing/app-approval/),
[partner authentication](https://developer.whoop.com/docs/partner/authentication/),
[partner event format](https://developer.whoop.com/docs/partner/tutorials/handle-webhooks/).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · whoopDevice

`health-codec/api/sources/whoop` · [Type declarations](../../../dist/integrations/whoop/device.d.ts) · [Client types](../../../dist/cloud/whoop.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createWhoopDataClient(clientOptions)` | The client to pass to `whoopDevice`. |
| `whoopDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep()` | `result.data.sleep` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getHrv()` | `result.data.hrv` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getWeight()` | `result.data.weight` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `list`, `cycle`, `sleep`, `workout`, `sleepForCycle`, `recoveryForCycle`, `profile`, `bodyMeasurements`, `mapActivity` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createWhoopDataClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof whoopDevice>;
type ClientOptions = Parameters<typeof createWhoopDataClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getSleep']>;
type Reply = Awaited<ReturnType<Device['getSleep']>>;
type SleepData = typeof result.data.sleep;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'sleep'
  | 'activity'
  | 'heartRate'
  | 'hrv'
  | 'profile'
  | 'weight'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
