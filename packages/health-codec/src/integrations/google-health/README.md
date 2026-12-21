# Google Health / Fitbit

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/GOOGLE-HEALTH.md) · [API reference and types](#api-reference-and-types)

**Look up health records that connected apps and devices have uploaded.** Authorize your Google Health project and the person whose records you want to read.

**External resources** · [Google Health overview](https://developers.google.com/health/about) · [REST reference](https://developers.google.com/health/reference/rest) · [Data types](https://developers.google.com/health/data-types)

<details>
<summary>Supported formats and testing limits</summary>

Google Health v4 and explicit v4beta selection

Typed reads, OAuth, polling and webhook hints fixture-checked. Live project/user/approval and actual device data pending.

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

### Sleep · Cloud request · `googleHealthDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/health-services/GOOGLE-HEALTH.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `accessToken`, `scopes`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { googleHealthDevice } from 'health-codec/api/sources/google-health';
import {
  createGoogleHealthDataClient,
} from 'health-codec/cloud/google-health';

export async function runSensor({ clientOptions }) {
  const client = createGoogleHealthDataClient(clientOptions);
  const sensor = googleHealthDevice(client);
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

**What you should see** · The console shows the reading under `sleep`. Look for `dataPoints`, `nextPageToken`. The connection closes after the read.

To try heart rate, change `device.getSleep()` to `device.getHeartRate()` in the task. Look under `result.data.heartRate`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep()` | `result.data.sleep` | `dataPoints`, `nextPageToken` |
| Heart rate | `device.getHeartRate()` | `result.data.heartRate` | `dataPoints`, `nextPageToken` |
| Beat intervals or variability (HRV) | `device.getHrv()` | `result.data.hrv` | `dataPoints`, `nextPageToken` |
| Steps | `device.getSteps()` | `result.data.steps` | `dataPoints`, `nextPageToken` |
| Activity | `device.getActivity()` | `result.data.activity` | `dataPoints`, `nextPageToken` |
| Glucose | `device.getGlucose()` | `result.data.glucose` | `dataPoints`, `nextPageToken` |
| Weight | `device.getWeight()` | `result.data.weight` | `dataPoints`, `nextPageToken` |
| Nutrition | `device.getNutrition()` | `result.data.nutrition` | `dataPoints`, `nextPageToken` |
| Hydration | `device.getHydration()` | `result.data.hydration` | `dataPoints`, `nextPageToken` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `autoRunningStrideLengthMm`, `name`, `autoWalkingStrideLengthMm`, `membershipStartDate` |
| Devices | `device.getDevices()` | `result.data.devices` | `pairedDevices`, `nextPageToken` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `identity`, `profile`, `settings`, `irnProfile`, `list`, `reconcile`, `get`, `rollUp`, `dailyRollUp` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save up to two sleep pages

Use your storage function `saveBatch` to store each response with its original payload. Follow the returned token only after a successful write. Keep the same filters across pages.

~~~js
const first = await device.getSleep();
if (first.status !== 'ok') throw first;
await saveBatch([first]);

const token = first.data.sleep.nextPageToken;
if (token) {
  const next = await device.getSleep({ pageToken: token });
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

[API reference and types for `googleHealthDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `google-health`. [Full guide](../../../docs/health-services/GOOGLE-HEALTH.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-google-health-beta.ts](cloud/expected-google-health-beta.ts), [expected-google-health.ts](cloud/expected-google-health.ts), [google-health-admin.ts](cloud/google-health-admin.ts), [google-health-types.ts](cloud/google-health-types.ts), [google-health-webhooks.ts](cloud/google-health-webhooks.ts), [google-health.ts](cloud/google-health.ts), [device.ts](device.ts) | `health-codec/cloud/google-health` |

Common handles: [googleHealthDevice](device.ts) (`health-codec/api/sources/google-health`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Google Health / Fitbit cloud acquisition

Independent Google Health REST **v4** acquisition, with an explicitly enabled **v4beta** skin-temperature stream. There are no Google SDK, earlier Fitbit package or other third-party runtime dependencies. Imports perform no networking, credential lookup, polling, webhook registration or remote writes. This module does not change the task manager's collection/sharing policy.

```js
import { createGoogleHealthProvider } from 'health-codec/cloud/google-health';

const provider = createGoogleHealthProvider({
  clientId: hostSecrets.googleClientId,
  clientSecret: hostSecrets.googleClientSecret,
  redirectUri: 'https://your-host.example/oauth/google-health',
  scopes: [
    'https://www.googleapis.com/auth/googlehealth.profile.readonly',
    'https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly',
    'https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly',
    'https://www.googleapis.com/auth/googlehealth.sleep.readonly',
  ],
  dataTypes: ['steps', 'heart-rate', 'heart-rate-variability', 'sleep'],
  historyStart: '2026-10-01',
});
// Supply to createCloudEngine with encrypted storage and an owner/participant authorization policy.
const flow = await engine.beginAuthorization({
  principalId: owner.id,
  target: {
    id: 'google-health-account',
    providerId: provider.id,
    ownerId: owner.id,
    targetUserId: consentingParticipant.id,
    environment: 'production',
  },
});
// Redirect the user to flow.authorizationUrl in their system browser.
// The callback supplies Google's code and the original one-use state:
await engine.completeAuthorization({
  principalId: owner.id,
  providerId: provider.id,
  state,
  code,
});
await engine.schedule({
  principalId: owner.id,
  accountId: 'google-health-account',
  metric: 'steps',
  everyMs: 3600000,
});
engine.start(); // explicit host scheduler start
```

Choose only needed scopes/types. ECG needs its separate `ecg.readonly` grant. The [offline example](../../../examples/google-health.mjs) is runnable after `npm run build`: `node examples/google-health.mjs`. It uses the actual encrypted SQLite worker, synthetic OAuth/HTTP, duplicate unnamed points, a token refresh, an empty-window update and explicit local purge. It makes zero network requests and creates no persistent health files.

## Audited coverage and validation

Reviewed **2026-10-21**, Discovery revision **20261020**. The [machine audit](../../../evidence/coverage/google-health-coverage.json) accounts for all **27 v4 methods**, **151 schemas / 601 declared property entries**, all 44 guide-listed data types and the beta differences (**154 schemas**). It includes factual field types, enum values, resource/query/body shapes, operation decisions, source hashes, guide/schema discrepancies and exclusions. Documentation prose/examples are omitted from the machine inventory; source attribution is included. The current read client implements all **12 own-account read method templates**, including the two POST rollup reads and explicit TCX bytes, plus **eight** separately imported project-admin methods.

Validation is synthetic HTTP plus the real encrypted SQLite coordinator/store and independent Node-generated ECDSA signatures. Google's actual published five-key public signing keyset was fetched anonymously and successfully imported by this verifier. No real Google Health user, OAuth client/consent, token rotation, source data, beta sensor, TCX file, subscriber handshake/delivery or actual Google notification signature has been validated. No credentials are needed for the fixture example/tests. There is no claim that every device produces every documented type.

## Google project, access and migration

Use a Google Cloud project with **Google Health API** enabled, a Web application OAuth client, your actual registered callback URI, configured Health data scopes and explicitly registered test users. Keep the client secret and refresh credentials on the host. Google Health has no separate API sandbox; separate development/production projects and explicitly authorized test accounts. Setup guidance describes an unverified 100-user ceiling, testing refresh tokens that expire after seven days and further verification/security review for broader deployment. Confirm the project's actual enablement, consent restrictions and production eligibility before live use. Some overview/migration text still says new-project onboarding is unavailable, while the current setup guide describes project enablement; the adapter does not assume that publishing a client grants access.

The user must first link their Google Account to a Google Health profile in Google's app. OAuth alone does not prove an active Health profile. The adapter calls `users/me/identity` before linking; an unlinked account can return HTTP 400. The shared coordinator surfaces sanitized status/codes, not arbitrary provider error bodies; it cannot currently distinguish `ACCOUNT_NOT_LINKED` from every other HTTP 400 in its public status. Host UI should provide the official account-linking/re-consent path without displaying raw errors or tokens.

Google's current Google Health guide lists **November 2, 2026** as the earlier Fitbit API turn-off. Some older Fitbit reference pages list October 30. Google Health uses its own OAuth grant. `Identity.healthUserId` supplies the current subject. The previous Fitbit user ID remains available for an explicitly authorized migration. Owner, target, subject, and generation remain bound by the coordinator. The optional [Sheets publisher](../../../../health-codec-zepp/GOOGLE.md#google-health-and-fitbit) uses the completed cloud windows for the Task Manager Wearable data view. [Google Health migration timeline](https://developers.google.com/health/about)

OAuth uses confidential form-encoded code exchange, state/S256, `access_type=offline`, a pinned redirect URI and `include_granted_scopes=false`. `promptConsent:true` explicitly requests consent when obtaining a refresh grant/changing scopes; it is off by default. Partial returned read grants narrow the active account. Zero consent, a missing refresh grant, malformed token/expiry or mismatched Health identity cannot activate an account. Consent requests never include write scopes. Discovery's identity operation does not list nutrition/location-only read grants, so the provider requires at least one additional identity-compatible read scope; profile is one option. A direct data client can still use an already authenticated token with a narrower permitted data scope.

Refresh occurs on demand in a due job, not through a separate token-refresh schedule. A missing returned refresh token retains the existing one. Access/refresh expiry and consented scopes are retained in HMAC-bound encrypted grant metadata; modified token/scope/lifecycle metadata is rejected. HTTP 400 token-exchange/refresh failures and expired refresh lifetimes require reauthorization. Refresh credentials are saved before the coordinator verifies current Health identity and commits data. Shared quota/backoff/lease/generation checks apply. Local `disconnect`/`purgeAccount` is distinct from explicit `revokeGoogleHealthAccess({request,token})`; nothing calls remote revocation automatically. Live-row purge does not erase host backups, WAL, exports or external copies.

## Data coverage

`googleHealthDataTypes` is a frozen metadata tree containing per-type JSON field, filter name, record kind, read scope, allowed operations, API version and webhook capability. Generic Discovery methods alone do not guarantee a particular type supports every operation. The guide table is used to restrict calls:

| Group | Supported read data |
| --- | --- |
| Activity/fitness | Active energy, active minutes, active zone minutes, activity level, altitude, distance, daily/run/general VO₂ max, exercise, floors, sedentary periods, steps, swim lengths, time in HR zones; calories in HR zones and total calories through rollups |
| Health measurements | Blood glucose, body fat, core temperature, daily HRV/HR zones/SpO₂/respiratory rate/resting HR/sleep-temperature derivations, heart rate, sample HRV, height, oxygen saturation, respiratory-rate sleep summary, weight |
| Sleep | Sessions, stages, overlapping short awakenings/out-of-bed segments, summaries, edit/processing flags and source clocks |
| ECG | Raw waveform samples, millivolt scaling factor, sample frequency, lead count, classification, average HR and medical-device metadata through list |
| Irregular rhythm | Alert sessions/windows, intervals, medical-device info and explicit IRN enrollment/onboarding profile |
| Nutrition | Food catalogs/measurement units, hydration and nutrition logs, servings/meals/macronutrients/individual nutrients and supplied units |
| Account/device | Health identity, profile, settings, paired device list/detail including native capabilities, battery/sync metadata |
| Explicit beta | `skin-temperature-sensors`, only with `includeBeta:true`; native sensor fields/metadata retained |

There are **39 stable readable types**, plus the beta type. Menstrual periods, moods, ovulation tests and symptoms currently have write-only operations in the guide; those reads are excluded. The live schema advertises some corresponding read scopes, but that does not establish readable data-type support. `basalEnergyBurned` appears in schema unions without a current per-type operation/scope table: no route is guessed. Food catalogs are explicit client reads and opt-in polling through `includeFoodCatalogs:true`; they are not automatically treated as a person's nutrition diary.

There is a concrete nutrition discrepancy: the guide documents `.nutrition.readonly`, while live Discovery omits it from its OAuth scope inventory and lists `nutrition.writeonly` on generic data methods. The adapter implements the guide's read grant and never substitutes write permission; actual server acceptance needs authenticated validation. Other write-only types are not enabled based on generic method scope lists. The beta route is separate and off by default. Every declared method, including unsupported SMART Health Links manifest/resource methods, is inventoried rather than silently counted as account-data support.

## Native fields, units and clocks

JSON envelopes, unrecognized future fields, nulls, zeros, flags and source metadata remain intact except known credential fields. No derived clinical interpretation, unit conversion or clock repair occurs. `DataSource` retains application/device/platform/recording method; reconciled/rollup responses may not expose the same per-source details and are labeled separately. Native capabilities such as `LIVE_DATA` on a paired device do not mean this cloud API supplies a live hardware stream.

| Field family | Representation kept |
| --- | --- |
| Count/int64 | Protobuf JSON decimal strings; oversized JSON integers also remain exact via the core lossless parser |
| HR / HRV | BPM and native RMSSD/SDNN/daily HRV millisecond fields, entropy and metadata; RR intervals are not fabricated |
| ECG | Integer waveform, `millivoltsScalingFactor`, `samplingFrequencyHertz` and classification/device info. Optional downstream conversion is sample/scaling factor; no calibration guessed |
| Glucose / SpO₂ | Native mg/dL field and saturation percentage points, measurement timing/source/specimen/notes |
| Body dimensions | `weightGrams`, `heightMillimeters`, body-fat percentage and supplied native fields |
| Nutrition/hydration | `EnergyQuantity.kcal`, `WeightQuantity.grams`, volume quantity/unit fields, servings and `userProvidedUnit`; no kcal/kJ or mL/L guessing |
| Temperature | Native Celsius and baseline/relative deviations, or explicitly beta sensor representation |
| Physical clocks | RFC-3339 strings including nanoseconds and source offsets as protobuf durations such as `-25200s` |
| Civil clocks | Separate date/time objects and local strings, never assigned UTC because a time zone is missing |

Most data points have **no resource name or stable individual ID**. Multiple samples can share a timestamp and source; raw pagination arrays retain them all. V4 `name`/reconciled `dataPointName`, when supplied, are checked against the requested type and authenticated Health subject (or `me` alias). Exact named GET/TCX requests cannot select a different user.

Filter rules are type-api: physical interval start, physical/civil sample observation, daily civil date, civil session start, **sleep end** and **ECG physical start only**. Historical ECG may have absent/default offsets, so physical time is the reference; the API does not provide a supported upper ECG filter. The adapter preserves this lower-bound-only behavior instead of discarding an ECG because its interval lies after a synthetic upper boundary. Physiological clocks stay inside raw records; page containers do not invent a common `observedTimeMs`.

## Explicit raw API

```js
import {
  createGoogleHealthDataClient,
  createGoogleHealthFileClient,
} from 'health-codec/cloud/google-health';

const api = createGoogleHealthDataClient({
  request: boundedHostRequest,
  accessToken: hostAccessToken,
  scopes: actualGrantedScopes,
  providerUserId: linkedHealthUserId,
});
const page = await api.list('heart-rate', {
  range: {
    clock: 'physical',
    start: '2026-10-21T00:00:00Z',
    end: '2026-10-22T00:00:00Z',
  },
  pageSize: 1000,
  sourceFamily: 'google-wearables',
});
await api.reconcile('sleep', {
  range: {
    clock: 'physical',
    start: '2026-10-21T00:00:00Z',
    end: '2026-10-22T00:00:00Z',
  },
});
await api.get('weight', 'users/me/dataTypes/weight/dataPoints/123');
await api.identity();
await api.profile();
await api.settings();
await api.irnProfile();
await api.devices.list();
await api.devices.get('123');
await api.rollUp('steps', {
  range: {
    clock: 'physical',
    start: '2026-10-21T00:00:00Z',
    end: '2026-10-22T00:00:00Z',
  },
  windowSize: '3600s',
});
await api.dailyRollUp('steps', {
  range: { clock: 'civil', start: '2026-10-21', end: '2026-10-22' },
});
```

All methods enforce declared local read grants. Source families are `all-sources`, `google-wearables`, `google-sources`, `self-sources`. These distinguish raw/wearable/manual/health-store/application sources; they are not interchangeable provenance labels. Source-family filtering is rejected for list sleep/food/unit routes where the current schema explicitly disallows it. Sleep's reconcile route supports the documented family option. The provider prefers raw list wherever documented, reconcile for floors, and rollup for the two rollup-only types.

`request` uses the `CloudContext.request` contract: bounded allowed origins, no redirects/cookies, deadline, quota and JSON limits, with lossless integers. A direct host client must supply equivalent policy; unbounded plain fetch is not a substitute. No caller-supplied URLs or arbitrary AIP filter expressions are accepted. Limits: direct data pages 1–10,000, exercise/sleep pages 1–25, devices 1–100, page tokens at most 8 KiB. Physical rollups use a positive duration of at least one second; daily rollups use civil-midnight windows. Maximum range is 14 days for HR, active minutes, HR-zone calories and total calories, otherwise 90 days. Server-specific validation still applies.

TCX export is explicit via `createGoogleHealthFileClient({ ...clientOptions, requestBytes })` and `exerciseTcx(exerciseResourceName, partialData)`. Both activity and location grants are required; the exercise is verified first, and the download uses `:exportExerciseTcx?alt=media`. The byte transport enforces the fixed origin/deadline/no-redirect/no-cookie/quota rules while streaming; the adapter checks the returned bound and copies bytes, including Node Buffers. Default 8 MiB, configurable up to 32 MiB. No XML parsing, automatic FIT conversion, upload or sharing occurs. ECG waveform data comes from JSON, not an invented ECG export endpoint.

## Durable polling and completed windows

Provider defaults: hourly poll floor, seven calendar days of initial history, 14-day overlap clamped to configured history start, weekly full reconciliation, 1000-point pages (25 for exercise/sleep, 100 for devices), 10,000 requests/pages per cycle. Configure an older `historyStart` for fixed older backfill. Physical/civil/daily queries use daily planner windows; catalogs and lower-bound-only ECG are separate whole-range reads. A civil planner day is an explicit calendar query, not a conversion of a participant's local clock into UTC. Current-day physical queries use tomorrow's boundary while preserving the actual returned times.

The host budget defaults to 120 requests/minute per provider and 150/account, below published default quotas; it is configurable. Actual Google project/user quotas, unverified-app restrictions and 429/backoff still apply. Long backfills paginate through bounded jobs and durable leases, without a polling loop inside the adapter. Cursor tokens/configuration/subject/metric/cycle are bound, with a 14 KB cursor budget, last-64-token loop detection and a total page ceiling. Responses larger than the host JSON/body budget fail visibly. Large ECG/sleep/nutrition payloads may need a larger explicitly bounded host response cap; they are not truncated.

Each successful API response is stored as a `window-page` carrying exact range, API version, view, cycle, page index and raw envelope. The final page adds a `window-manifest` containing its cycle and page count. These containers supply stable window/page IDs **without pretending an unnamed sample has a stable ID**. Empty complete windows reflect removals. If a previously two-page window shrinks to one, its old second page remains in raw storage but is inactive under the new manifest. The helper below excludes it and preserves duplicate points:

```js
import { assembleGoogleHealthWindows } from 'health-codec/cloud/google-health';

const { records } = await engine.read({
  principalId: owner.id,
  accountId,
  metric: 'steps',
  limit: 1000,
});
// Read all relevant pages of the store, not just its first result page, before assembling.
for (const window of assembleGoogleHealthWindows(allRelevantRecords)) {
  if (window.status === 'complete')
    consumeRawPoints(window.points, window.range);
  else showUpdating(window.windowId);
}
```

Never sum every stored `raw.dataPoints` page directly: superseded trailing pages and partial cycles could be counted. Updating pages can temporarily make a prior manifest incomplete; the helper returns `updating` rather than combining cycles. A new window is not surfaced until it has a manifest. The store is not a transactionally consistent remote snapshot; callers needing an immutable prior view should cache completed windows separately under host policy. Retention/compaction of inactive pages is a host storage concern. The shared foundation does not yet expose a window-compaction operation.

Backfill/reconciliation can correct or remove points **inside re-read windows**. An old edited/deleted interval outside overlap requires the periodic configured full range or an explicit host range job. Hard account removals/revocations are not equivalent to a data deletion notification. No gap-free change feed, remote tombstone history or global deletion proof is claimed. Automatic raw hardware streaming is a separate local API branch.

## Signed webhooks and range jobs

```js
import {
  createGoogleHealthWebhookVerifier,
  googleHealthWebhookKeysetUrl,
} from 'health-codec/cloud/google-health-webhooks';

// Host fetches only this fixed HTTPS URL, with bounded bytes/no redirects,
// caches the public keyset, and explicitly reloads it before the verifier expires.
const verifier = await createGoogleHealthWebhookVerifier({
  keyset: trustedFetchedPublicKeyset,
  keysetExpiresAtMs: Date.now() + 6 * 3600000,
  authorizationSecrets: [hostWebhookAuthorizationHeader],
  subscriptionNames: hostAllowedSubscriptionNames,
});
const result = await verifier.verify({
  headers: requestHeaders,
  body: untouchedRawBodyBytes,
});
if (result.kind === 'verification') return httpResponse(200);
for (const hint of result.hints) {
  // Resolve the already-linked Health ID under current host owner/participant/generation policy.
  // Validate/map the native physical/civil interval and queue an idempotent durable range re-query.
  await hostRangeQueue.enqueueAuthorized(hint);
}
return httpResponse(204); // after durable receipt; do not wait for all health reads
```

Webhook signature verification implements the documented Tink prefix plus ECDSA P-256/SHA-256 DER protocol with built-in Web Crypto. The keyset must come from `googleHealthWebhookKeysetUrl`, never from a callback-supplied location. Enabled public TINK keys only; bounded protobuf fields/curve/hash/encoding and DER scalar encoding are validated. Import does not fetch or poll. A host-supplied keyset snapshot expires within 24 hours; reload it explicitly on a small cached schedule or key-rotation signal. A cached keyset can lag a new key; refresh/retry unknown-key delivery under host policy rather than downloading keys for every event.

The configured Authorization header is required in addition to the signature. Up to two authorization values support rotation. The documented handshake is exceptional: authorized `{"type":"verification"}` returns 200/201, while the unauthenticated challenge must return 401/403; it has no health signature requirement. Normal data uses the signature over the exact original body bytes and returns 204 after durable receipt. The implementation snapshots Uint8Array/Buffer bytes before asynchronous verification, accepts single/batched envelopes and validates exact configured subscription names, Health ID, operation and webhook-capable type.

Verified output is **hints only**, including unconverted interval representations, optional `recordId`, raw notification fields, body fingerprint and `signedFreshness:false`. There is no documented signed timestamp/event ID, so authentic delivery is not proof of freshness. A body fingerprint is not a permanent event ID: a later legitimate change can have the same notification body. Use bounded duplicate coalescing/idempotent range queries, preserve retry/generation authorization and never treat `DELETE` as permission to erase local points directly. A valid key may sign notifications for multiple linked people; the host still resolves and authorizes each participant separately.

The generic coordinator's normal enqueue/cursor does **not** carry arbitrary notification ranges and therefore this adapter does not install a misleading automatic `verifyWebhook` hook. Implement `hostRangeQueue` as a durable host job: select that linked account's actual token/grants, convert only supported native interval forms into a typed `GoogleHealthRange`, paginate `api.list`/`api.reconcile`/rollup with fixed query parameters, and atomically replace/mark the completed host window. A generic recent-history enqueue alone may miss an older edited interval. The queue and its storage are host integration work; callbacks do not directly inject records into the foundation store. Periodic provider polling remains available without webhook setup.

Default verifier limits: 256 KiB body (maximum 1 MiB), 100 notifications/body, 100 intervals/notification, JSON depth 32/65,536 nodes, up to 32 public keys, exactly allowed subscription names. Unknown intervals remain raw hints; the host must validate their timestamp/calendar structure before constructing a range job. No raw callback body/error is logged by the module. Google documents limited retry retention; maintain reconciliation for missed notifications and user/account lifecycle changes.

## Separate project administration and logs

`health-codec/cloud/google-health-admin` accepts a separately obtained `cloud-platform` project-administrator bearer and a **numeric project number**. It implements subscriber list/create/update/delete and subscription list/create/update/delete, including user filtering, manual Health-ID routing and optional explicit force deletion. It never uses a person's Health grant to impersonate a project administrator. Subscriber endpoints require an owner-approved HTTPS URI and the synchronous authorized/unauthorized handshake. Automatic/manual type policies are explicit configuration. Returned endpoint authorization secrets are removed. Remote mutations run only when the host explicitly calls a method; no registration happens during linking or polling.

```js
import { createGoogleHealthAdminClient } from 'health-codec/cloud/google-health-admin';

const admin = createGoogleHealthAdminClient({
  request: boundedProjectRequest,
  accessToken: projectAdminToken,
  projectNumber: '123456789012',
});
await admin.subscribers.list();
// Explicit provisioning example; requires a working verified endpoint:
await admin.subscribers.create('health-updates', {
  endpointUri: 'https://your-host.example/health/webhook',
  authorizationSecret: hostWebhookAuthorizationHeader,
  configs: [{ dataTypes: ['steps', 'sleep'], policy: 'MANUAL' }],
});
await admin.subscriptions.create(
  'health-updates',
  linkedHealthUserId,
  ['steps', 'sleep'],
  'person-link',
);
```

Subscriber mutations can return an Operation envelope; preserve its status/errors and do not assume it is complete just because a request succeeded. No undocumented operation-polling endpoint is invented. Manual subscription names/automatic generated names must be entered into the verifier's allowlist using the actual values delivered by Google's configuration contract. Endpoint changes and secret rotation require the documented handshake and explicit host action.

User-facing logs (sleep/exercise/nutrition/hydration, metadata/quality flags, device sync) remain available through raw data reads. Google Cloud Audit/Platform Logging and optional RISC account-security events are separate Google services, not health-data endpoints in this module. The machine audit records those boundaries. The coordinator supplies sanitized operational status for quotas, auth, leases and retries. The host owns Cloud log configuration, retention, callback queue logs and secret redaction; no telemetry or sharing is enabled here.

## Primary sources

- [REST reference and Discovery](https://developers.google.com/health/reference/rest), [data-type operation/scope table](https://developers.google.com/health/data-types), [current v4 Discovery](https://health.googleapis.com/$discovery/rest?version=v4)
- [Cloud/OAuth setup](https://developers.google.com/health/setup), [Google server OAuth](https://developers.google.com/identity/protocols/oauth2/web-server), [scopes](https://developers.google.com/health/scopes), [Fitbit migration](https://developers.google.com/health/migration)
- [Webhook protocol, signature, handshake and retries](https://developers.google.com/health/webhooks), [quotas](https://developers.google.com/health/rate-limits)

Google guides credit CC BY 4.0 and code examples Apache 2.0. This implementation uses independent code and protocol facts. API availability, scopes and contracts can change; source hashes/revision and the above validation limits accompany the coverage claim.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · googleHealthDevice

`health-codec/api/sources/google-health` · [Type declarations](../../../dist/integrations/google-health/device.d.ts) · [Client types](../../../dist/cloud/google-health.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createGoogleHealthDataClient(clientOptions)` | The client to pass to `googleHealthDevice`. |
| `googleHealthDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep()` | `result.data.sleep` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getHrv()` | `result.data.hrv` |
| `await device.getSteps()` | `result.data.steps` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getGlucose()` | `result.data.glucose` |
| `await device.getWeight()` | `result.data.weight` |
| `await device.getNutrition()` | `result.data.nutrition` |
| `await device.getHydration()` | `result.data.hydration` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `identity`, `profile`, `settings`, `irnProfile`, `list`, `reconcile`, `get`, `rollUp`, `dailyRollUp` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createGoogleHealthDataClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof googleHealthDevice>;
type ClientOptions = Parameters<typeof createGoogleHealthDataClient>[0];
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
  | 'activity'
  | 'glucose'
  | 'weight'
  | 'nutrition'
  | 'hydration'
  | 'profile'
  | 'devices'
>['data'];

type Native = Device['api'];
~~~

[Back to Health records and fitness services](../README.md#health-records-and-fitness-services) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
