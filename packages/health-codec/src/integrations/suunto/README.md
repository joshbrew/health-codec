# Suunto

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/SUUNTO.md) · [API reference and types](#api-reference-and-types)

**Read completed activities and their recorded samples.** Connect an authorized Suunto account. The cloud supplies uploaded workouts and files.

**External resources** · [Get started](https://apizone.suunto.com/how-to-start) · [API portal](https://apizone.suunto.com/apis)

<details>
<summary>Supported formats and testing limits</summary>

Cloud REST, sample windows, FIT/GPX and notification hints

Typed read/poll/OAuth/signature fixtures checked. Approved live app, data and hardware acceptance pending.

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

### Sleep · Cloud request · `suuntoDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/wearables/SUUNTO.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`, `subscriptionKey`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { suuntoDevice } from 'health-codec/api/sources/suunto';
import { createSuuntoDataClient } from 'health-codec/cloud/suunto';

export async function runSensor({ clientOptions }) {
  const client = createSuuntoDataClient(clientOptions);
  const toMs = Date.now();
  const request = { fromMs: toMs - 86_400_000, toMs };
  const sensor = suuntoDevice(client);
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

To try heart rate, change `device.getSleep(request)` to `device.getHeartRate(request)` in the task. Check the request options for this reading. Look under `result.data.heartRate`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep(request)` | `result.data.sleep` | `length` |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `length` |
| Activity | `device.getActivity()` | `result.data.activity` | `error`, `metadata`, `payload` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `uploadStatus` |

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

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `suuntoDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `suunto`. [Full guide](../../../docs/wearables/SUUNTO.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-suunto.ts](cloud/expected-suunto.ts), [suunto-extensions.ts](cloud/suunto-extensions.ts), [suunto-webhooks.ts](cloud/suunto-webhooks.ts), [suunto.ts](cloud/suunto.ts), [device.ts](device.ts) | `health-codec/cloud/suunto` |

Common handles: [suuntoDevice](device.ts) (`health-codec/api/sources/suunto`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Suunto cloud acquisition

Independent Suunto Cloud API reads for workouts, sensor extensions, 24/7 activity/sleep/recovery, routes, points of interest, app-owned guides and existing upload diagnostics. Zero third-party runtime dependencies. No import-time networking, polling, credential discovery, subscriptions, device control, health writes or uploads.

```js
import { createSuuntoProvider } from 'health-codec/cloud/suunto';

const provider = createSuuntoProvider({
  clientId: hostSecrets.suuntoClientId,
  clientSecret: hostSecrets.suuntoClientSecret,
  subscriptionKey: hostSecrets.suuntoSubscriptionKey,
  redirectUri: 'https://your-host.example/oauth/suunto',
  metrics: [
    'workouts',
    'activity',
    'sleep',
    'recovery',
    'daily-statistics',
  ],
  // Optional fixed sample-history lower bound; default is seven days before the first cycle.
  sampleHistoryStartMs: Date.UTC(2026, 9, 1),
});
// Supply provider to createCloudEngine with encrypted storage and host authorization.
const flow = await engine.beginAuthorization({
  principalId: owner.id,
  target: {
    id: 'suunto-account',
    providerId: provider.id,
    environment: 'production',
    ownerId: owner.id,
    targetUserId: consentingParticipant.id,
  },
});
// Open flow.authorizationUrl in the system browser. The host callback supplies state/code.
await engine.completeAuthorization({
  principalId: owner.id,
  providerId: provider.id,
  state,
  code,
});
await engine.schedule({
  principalId: owner.id,
  accountId: 'suunto-account',
  metric: 'workouts',
  everyMs: 86400000,
});
engine.start(); // explicit scheduler start; no collection starts from importing the provider
```

The runnable [offline example](../../../examples/suunto.mjs) uses actual encrypted SQLite and the coordinator with synthetic OAuth/HTTP. Run `node examples/suunto.mjs` after building. It exercises five branches, duplicate samples, source offsets/fractional SpO₂, on-demand refresh, an empty-window update and explicit local purge. It makes no network calls or persistent health files.

## Coverage audit and validation

Reviewed **2026-10-21** against Suunto's public developer catalog, all **10 API groups / 32 operations**, and **110 schema entries / 278 declared property entries** across nine schema documents. Repeated earlier/current schemas are counted as separate entries, not 110 unique health types. The [machine audit](../../../evidence/coverage/suunto-coverage.json) retains protocol facts, parameters, schema shapes, source hashes, all **37 workout extension selectors**, explicit write exclusions and documentation conflicts. Vendor prose, code examples and example credentials are omitted.

Implemented **20 data-read operations**: 16 JSON and four explicit file routes. The three OAuth operations cover browser authorization, token exchange/refresh and separate remote deauthorization. Nine health/navigation/guide/upload writes are excluded. Two operation-detail resources return public HTTP 400; their earlier FIT/deauthorization methods remain documented in the public operation catalog and associated schemas. No authentication or access restriction was bypassed to retrieve these public references.

Validation covers synthetic HTTP and real encrypted SQLite, with independent Node HMAC fixtures. Build/public declarations, the offline example and focused integration checks pass. No authenticated Suunto account/app, subscription entitlement, actual token rotation, extension/FIT/GPX/ZIP data, notification delivery, watch or Production quota has been validated. New partner access is not inferred from public documentation availability.

## Access, identity and token lifecycle

Suunto documents partner-program/organization access and an API agreement; its FAQ says personal-use access is not offered. The public Developer product is listed without subscription approval, but that does not establish an arbitrary application's partner eligibility or Production approval. Obtain the app client ID/secret, registered callback and a primary/secondary subscription key through the approved account. Development/Production products use the same cloud hostname; this provider uses `environment:'production'` rather than inventing a different Suunto sandbox endpoint. Use separate approved app configurations and host policies where needed.

Data requests send both `Authorization: Bearer <access token>` and `Ocp-Apim-Subscription-Key`. OAuth requests use **cloudapi-oauth.suunto.com**, not the data host shown in some portal templates; token exchange uses confidential HTTP Basic plus form parameters and no subscription key. The authorization request uses one-use state and a pinned redirect URI. The current public reference does not document a PKCE contract, so the provider explicitly records that limitation and does not claim S256 enforcement. It does not request a made-up fine-grained read scope: Suunto's coarse grant is `workout`. The adapter exposes acquisition methods only even though that upstream grant can cover more operations.

The access token is a JWT whose custom `user` claim identifies the Suunto username. That claim is accepted **only from the authenticated HTTPS token response**, cross-checked against a top-level response `user` if supplied, and then sealed with the token/refresh/expiry/scope/client/redirect metadata using a host-secret HMAC. This is not a public JWT signature verifier or an unsigned-token login mechanism. No profile endpoint or JWT signing-key URL is invented. A successful bearer read of the first selected branch proves API access before linking. A user-supplied forged credential or mismatched target cannot activate an account.

Refresh runs on demand when a scheduled read needs it. Returned rotation is persisted before identity/access verification and data commit; an omitted refresh token retains the previous token. A changed username, malformed/expired response or failed refresh requires reauthorization. No refresh-token lifetime is fabricated. Coarse scope and subscription product do not prove every optional API entitlement; unavailable selected branches report sanitized authorization errors rather than silently downgrading APIs or accepting callback data.

A provider can be rebuilt with the secondary key for the same approved app without invalidating sealed OAuth identity or history cursors. Keep its client/redirect/selection settings and provider ID unchanged; preserve shared app quota state during key rotation. Never treat key rotation as permission to change patient mapping. Client-secret or acquisition configuration changes require the host's controlled account/cursor migration or relink.

Local disconnect/purge does not revoke the remote app. `deauthorizeSuuntoAccess({request,accessToken,clientId})` is a separate explicit GET to `/oauth/deauthorize?client_id=...` with the user's bearer; it is never called by import, polling, local disconnect or purge. The public catalog specifies that contract, but live acceptance is unvalidated. Live-row purge does not erase host backups, WAL, exports, logs or other copies. Owner/participant/subject/generation checks remain part of the shared coordinator; a task/Google Drive share does not authorize Suunto credentials or raw data.

## Raw data and units

| Surface | Retained data |
| --- | --- |
| Workouts | Complete JSON envelope, summary/activity IDs, native timing/offsets, editing/access flags, rankings/achievements, HR/cadence/speed/altitude/energy and opaque extensions |
| Activity | Original timestamp and entryData: HR/min/max, HRV, step count, energy, SpO₂, altitude and unknown future values |
| Sleep | Durations/stages, quality/feeling, HR/HRV/sample count, SleepId, bed times, SpO₂, altitude, naps, SOL/WASO/WBO and algorithm-dependent fields |
| Recovery | Native balance/body-resource level, stress-state code and sample timestamp |
| Daily statistics | Aggregation name/type, separate source/watch identifiers, native sample timestamps, values including duplicate/null daily entries |
| Routes/POI | Native coordinates, altitude/points, IDs, activity mapping, visibility/watch flags, creation/modification fields and metadata |
| Guides | App-owned guide metadata, pinned state, localDate, rich text, owner/external ID, file/modification timestamps; ZIP explicit |
| Upload diagnostics | Existing upload ID/status/message/workoutKey/notification flags; no upload initialization or file submission |

All case-sensitive fields, zeros, nulls, flags and unknown nested values are preserved. Lossless HTTP parsing retains oversized JSON integers as decimal strings. Known credential keys and URL parameters/userinfo are removed from stored JSON. Unknown free text is not guaranteed secret-free; records and explicit file exports remain private host data.

The current schema defines activity energy in **joules** and workout summary energy in **kcal**. Activity `SpO2` and sleep `MaxSpo2` are **fractions 0–1**, not percentage points. HR is BPM, published HRV fields are milliseconds, sleep/recovery durations are seconds and recovery balance is 0–1. Native stress codes include zero/invalid and are not clamped into a different interpretation. Sample timestamps retain their offsets; daily-statistic source groups and nullable duplicate entries are not flattened into fabricated measurements.

There are real reference conflicts. The FAQ/examples describe workout start/stop timestamps in milliseconds; the workout schema descriptions say seconds. The adapter retains raw values and omits a guessed common `observedTimeMs`. Speed/cadence/temperature extension values are not assigned units or scaled based on a different summary example. Query `since/until/from/to` are explicitly **epoch milliseconds**. POI timestamp examples and route timestamp examples use different magnitudes; no shared unit is inferred. Source clocks, UTC offsets and provider receive time remain distinct.

### Workout sensor extensions

`suuntoWorkoutExtensions` exposes the complete 37-name selector list. Categories include altitude, battery, cadence, depth, distance/step/stroke deltas, HR/IBI, power, EPOC, speed/vertical speed, pressure, temperature, location, laps, intervals, pauses/multisport markers, swimming/dive/ski data, fitness/intensity/performance, weather, summary and SuuntoPlus `ZappChannelsExtension`.

```js
await api.workouts.get(workoutKey, [
  'HeartrateStreamExtension',
  'IBIStreamExtension',
  'PowerStreamExtension',
  'LocationStreamExtension',
  'SummaryExtension',
  'ZappChannelsExtension',
]);
// Or use suuntoWorkoutExtensions for every published selector.
```

The schema models extension payloads as an **open object**, not 37 complete typed waveform schemas. The API preserves exactly what Suunto returns, including native stream clocks, gaps, units, quality and developer fields. It does not fabricate a sampling rate, RR series from BPM, calibrated waveform or cross-device schema. Availability depends on watch/sport-mode recording and source data. For comprehensive recorded series/laps/developer data, Suunto also recommends FIT; use explicit FIT acquisition and the independent [FIT reader/worker](../../../docs/files/FIT.md). No old decoder or Suunto SDK is imported.

## Explicit client and file API

```js
import {
  createSuuntoDataClient,
  createSuuntoFileClient,
  suuntoWorkoutExtensions,
} from 'health-codec/cloud/suunto';

const api = createSuuntoDataClient({
  request: boundedHostRequest,
  accessToken,
  subscriptionKey,
  providerUserId: linkedSuuntoUsername,
});
await api.workouts.list({
  since: 0,
  until: Date.now(),
  limit: 20,
  offset: 0,
  filterByModificationTime: true,
});
await api.workouts.get(workoutKey, suuntoWorkoutExtensions);
await api.samples.activity(fromMs, toMs);
await api.samples.sleep(fromMs, toMs);
await api.samples.recovery(fromMs, toMs);
await api.samples.dailyStatistics(
  '2026-10-20T00:00:00Z',
  '2026-10-21T00:00:00Z',
);
await api.routes.list({ page: 0, size: 20, since: 0, sort: 'asc' });
await api.routes.get(routeId);
await api.pointsOfInterest.list({ limit: 20, offset: 0 });
await api.pointsOfInterest.get(poiKey);
await api.guides.list({ limit: 20, offset: 0 });
await api.uploadStatus(existingUploadId);

const files = createSuuntoFileClient({
  request: boundedHostRequest,
  accessToken,
  subscriptionKey,
  providerUserId: linkedSuuntoUsername,
  requestBytes: boundedHostByteRequest,
});
const fit = await files.workoutFit(workoutKey);
const gpx = await files.routeGpx(routeId);
const zip = await files.guideZip(guideId);
```

`request` is the `CloudContext.request` contract: the host must enforce allowed fixed origin, quota, deadlines, no redirects/cookies and bounded response/JSON. Direct calls outside the coordinator need equivalent policy; unbounded fetch does not satisfy it. Nothing follows a returned web/icon/blob/upload URL. Username/ID fields, when present, are checked against the bound subject/requested key. `accessible:false` is not deletion. Guide endpoints are restricted by Suunto to guides created for that user by the calling app; no per-guide metadata GET exists.

All lists have bounded local page sizes (1–100), offsets/pages and repeat detection in the provider. Workouts use a fixed modification-time `[since,until)` interval. Route listing uses zero-based pages and a modification lower bound; there is no documented upper-bound snapshot. Guide `fileSince` is available explicitly, but polling performs full guide metadata scans because file-only modification filtering can miss pinned/metadata edits. Guide records retain the list envelope/metadata with their single guide as payload. Route/POI/workout objects are fetched again by exact key before durable recording; guides use the authenticated list because no detail operation is published.

24/7 sample and daily-statistic requests are limited to **28 days**. Statistics use explicit zoned ISO strings; sample queries use integer milliseconds. The public descriptions do not specify inclusivity for both 24/7 endpoints, so query boundaries remain labeled `upstream-unspecified`. The collector preserves possible boundary duplicates instead of blindly deduplicating timestamps. Typed waveform conversion and cross-window aggregation must account for those native semantics.

The v2 client includes: `workouts`, `workout`, `summary`, `dailyStatistics`; the file client also exposes the deprecated v2 FIT route. There is no automatic v3→v2 fallback. Numeric workout IDs are accepted by both documented `workoutIdOrKey` FIT routes, including exact decimal strings beyond JavaScript's safe integer range; unsafe numeric inputs are rejected. Hex keys receive an exact JSON ownership/access check first. A numeric-only FIT ID has no documented JSON lookup endpoint, so its ownership enforcement is Suunto's authenticated binary endpoint; the adapter does not invent a JSON lookup. Prefer current v3/key calls where possible.

Byte downloads default to **8 MiB**, configurable 1 byte–32 MiB. The byte transport enforces the limit while streaming plus origin/auth/no redirects/cookies/deadline/quota; the adapter checks returned size and copies Uint8Array/Buffer output. FIT/GPX/ZIP bytes are opaque, not automatically parsed, unzipped, ingested, uploaded or shared. Guide ZIP may contain application content and private instructions; the host controls storage and any later bounded parsing. Use `readFit`/a FIT worker explicitly for wire fields, CRCs and developer metadata. Binary downloads do not imply a complete FIT Profile semantic dictionary.

## Durable polling, bounds and retention

Defaults are five separately scheduled branches: workouts/activity/sleep/recovery/daily-statistics. Optional selected branches are routes, points-of-interest and guides. Poll floor **24 hours**, full reconciliation **30 days**, workout overlap **24 hours**, sample overlap **3 days**, page size **20**, per-cycle request/page ceiling **10,000**. Configure only needed branches and history; this provider never schedules itself on import.

The public Developer product currently advertises **10 calls/minute and 200/week**. Those are the default shared app gates, conservatively accounting for OAuth requests too. Production terms vary; override `rate` only for the app's actual quota. Backfill can pause at a durable rate gate and resume later. Library scans, exact object rechecks and dense sample splits all consume requests. Suunto recommends notification-driven fetches and daily activity reconciliation; a default daily sync is not a license to ignore your contracted budget.

Workout history starts at `workoutHistoryStartMs` (default 0), using a fixed cycle-start upper bound and modification-time filtering. Pending keys are checkpointed and fetched one per page. A transient exact-read failure preserves the pending key. Periodic full scans catch currently visible older edits. Route/POI/workout exact-object jobs are available through host-authorized `engine.enqueueObject`; they retain the history cursor and obey the metric poll floor. A current authenticated 404 creates a tombstone; 403/inaccessible does not. Absence from a paginated list alone does not prove remote deletion. Guides lack exact-object jobs; deleted/hidden guide metadata is not inferred from absence.

Sample history defaults to the seven days before the first cycle, then its floor is saved in the cursor. An explicit `sampleHistoryStartMs` is honored; the collector never rounds its query below that floor. Recent reconciliation selects logical UTC weeks intersecting the overlap; full reconciliation revisits saved history. Each root query spans at most seven days and clips its current upper bound at cycle start. Source timestamps remain unchanged; UTC query planning does not convert local observations.

If a sample response exceeds the bounded HTTP/JSON capacity, returns 413, or exceeds the adapter's 512 KiB raw-part budget, the pending interval is bisected and saved for later jobs. A bounded stack (32 ranges) visits the parts in order. It does not truncate records. If the minimum one-second interval is still too dense, or page/cursor limits are reached, failure is visible and no successful empty window is invented. The cursor has a 14 KB budget below the foundation's 16 KB limit. Large single-workout JSON cannot be divided into time windows; choose a smaller explicit extension selection or use bounded FIT rather than silently dropping channels. Host HTTP JSON depth/node and full-record limits still apply.

Each successful sample request produces a `sample-window-part` with exact from/to and complete native array. A matching `sample-window-manifest` identifies the active cycle and part count. Duplicate timestamps/nulls/source groups are retained without manufacturing individual sample IDs. When a re-query returns empty or needs fewer split parts, older trailing parts remain in storage but are inactive under the new manifest.

```js
import { assembleSuuntoSampleWindows } from 'health-codec/cloud/suunto';

// First page through engine.read to gather all relevant stored parts/manifests.
for (const window of assembleSuuntoSampleWindows(allRelevantRecords)) {
  if (window.status === 'complete') {
    for (const part of window.parts)
      consumeNativeArray(part.raw, part.fromMs, part.toMs);
  } else showUpdating(window.windowId);
}
```

Do not sum every stored part directly or combine cycles. The helper reports `updating` if a prior manifest's parts are being replaced; a new root is hidden until its completion manifest exists. Hosts needing an immutable prior view should cache completed windows separately. Inactive-part compaction/retention is host storage policy; the foundation does not yet offer a window-compaction operation.

The API is not a gap-free or transactionally consistent mirror. Offset/page scans can race remote changes, library deletion events are not documented here, and older sample edits outside overlap need full reconciliation or an explicit host range job. Keep the original interval labels/duplicate source observations when reconciling. No missing watch data or undocumented health metric is synthesized.

## Signed notifications

```js
import { createSuuntoWebhookVerifier } from 'health-codec/cloud/suunto-webhooks';

const verifier = await createSuuntoWebhookVerifier({
  notificationSecret: hostSecrets.suuntoNotificationSecret,
});
const hint = await verifier.verify({
  headers: requestHeaders,
  body: untouchedRawBodyBytes,
});
const account = await resolveAndAuthorizeSuuntoAccount(hint.providerUserId);
if (hint.objectId) {
  await engine.enqueueObject({
    principalId: account.authorizedOwnerId,
    accountId: account.id,
    metric: hint.metric,
    objectId: hint.objectId,
  });
} else {
  // Durable host range/file job using this account's actual bearer and quota.
  // sampleRangeMs is a native first/last timestamp hint, not an invented [from,to) interval.
  await hostNotificationQueue.enqueueAuthorized(account, hint);
}
return httpResponse(200); // after durable receipt, within Suunto's documented two seconds
```

Set notification URLs/secret explicitly in the owner's ApiZone OAuth settings. This package does not provision URLs or change sharing. The current reference supports **WORKOUT_CREATED, ROUTE_CREATED, SUUNTO_247_ACTIVITY_CREATED, SUUNTO_247_SLEEP_CREATED, SUUNTO_247_RECOVERY_CREATED**. Earlier form workoutid/username notifications are supported only with the same required signature. Numeric workout IDs retain their original format; hosts may explicitly fetch a FIT or reconcile their existing mapping.

The verifier uses built-in Web Crypto HMAC-SHA256 over a byte-for-byte owned snapshot, including Node Buffer input, and compares the documented 64-character hex `X-HMAC-SHA256-Signature`. It checks content type, event/user/key shape, source timestamps, duplicate earlier form fields, byte/depth/node/sample bounds. Default body 256 KiB, maximum 1 MiB, depth 32/65,536 nodes and at most 10,000 samples. Invalid or unsigned requests do not enqueue anything automatically. Raw bounded event content is available as transient private diagnostics; it is never an authoritative health record or automatically archived.

There is no documented signed event ID/creation timestamp: output states `hintOnly:true` and `signedFreshness:false`. A valid old body can still be authentic. The body fingerprint is useful for short-lived coalescing, not permanent freshness or a permission to erase data. Resolve the username under current host owner/participant/generation policy; never choose an arbitrary account from a callback. Native sample first/last times are returned for an explicit host durable range re-query, with no guessed end inclusivity. Local exact object jobs re-read current server data, not the old callback body.

The generic coordinator does not carry arbitrary sample ranges on a normal enqueue, so this adapter does not expose a misleading automatic webhook ingestion hook. The host owns durable callback receipt, sample-range pagination/replacement and retries. Recent polling alone may miss an older interval. There are no documented delete/update event types in this reference; no fake event names or direct deletion from payloads are accepted. Suunto documents exponential retries and a circuit breaker after excessive failures, without a retry-duration guarantee here.

## Reference conflicts and exclusions

The older FAQ says sleep, POI and daily-activity notifications are unavailable. Newer API groups and notification docs publish those surfaces; the machine audit records both sources. Workout timestamp units conflict as described above. The extension schema is deliberately generic. A daily-activity min/max reference uses a components path inside a definitions container; this inventory retains the mismatch without fabricating a different wire shape.

All nine published health/navigation/guide/upload mutations are excluded: route/POI create/update, guide create/update/delete, workout upload initialization and description changes. Existing upload status is a permitted read. There is no undocumented user-profile/body endpoint, mobile-app login emulation, personal-access bypass or automatic route-to-watch push. Full raw data access remains subject to the user's grant, approved product, device/sport recording and upstream retention.

Primary sources: [API catalog](https://apizone.suunto.com/apis), [public operation catalog](https://apizone.suunto.com/developer/apis?api-version=2022-04-01-preview), [setup/OAuth](https://apizone.suunto.com/how-to-start), [current notifications](https://apizone.suunto.com/webhooks), [FAQ](https://apizone.suunto.com/faq), [public Developer product](https://apizone.suunto.com/developer/products?api-version=2022-04-01-preview), [guide read semantics](https://apizone.suunto.com/how-to-use-suuntoplus-guides-api). The machine audit pins individual operation/schema hashes. No vendor implementation or example credentials are bundled; public release/license decisions for health-codec remain separate.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · suuntoDevice

`health-codec/api/sources/suunto` · [Type declarations](../../../dist/integrations/suunto/device.d.ts) · [Client types](../../../dist/cloud/suunto.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createSuuntoDataClient(clientOptions)` | The client to pass to `suuntoDevice`. |
| `suuntoDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `uploadStatus` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createSuuntoDataClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof suuntoDevice>;
type ClientOptions = Parameters<typeof createSuuntoDataClient>[0];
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
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
