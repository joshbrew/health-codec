# Withings

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/WITHINGS.md) · [API reference and types](#api-reference-and-types)

**Sync scale, blood pressure and other account records.** Register the server app, connect a Withings account and choose where to save sync progress.

**External resources** · [Withings API](https://developer.withings.com/api-reference/) · [Integration guide](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/data-api/all-available-health-data/)

<details>
<summary>Supported formats and testing limits</summary>

Cloud OAuth/REST, raw/history/log records and subscriptions

Native read/poll/storage fixtures checked. Live account, scopes, subscription and device acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

**Sync an authorized account**
1. On your Node server, set the two Withings environment variables and the callback URL registered for your app. Choose where to save sync progress. Connect one test account before scheduling regular updates.
2. Open the [code example](../../../docs/health-services/WITHINGS.md#access-and-setup) and supply those inputs.
3. Check the result. The first sync stores the records that account has granted access to.

## Setup

### Run the import or sync job

Register createWithingsProvider in CloudEngine with host authorization, credentials/store and scheduling; consume typed provider records. No configured-client common factory exists for this ingestion-only route.

[Requirements and supported operations](../../../docs/health-services/WITHINGS.md)

Entry points · `health-codec/cloud/withings`

<!-- end overview -->

Integration ID: `withings`. [Full guide](../../../docs/health-services/WITHINGS.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-withings.ts](cloud/expected-withings.ts), [withings-models.ts](cloud/withings-models.ts), [withings-raw.ts](cloud/withings-raw.ts), [withings.ts](cloud/withings.ts) | `health-codec/cloud/withings` |

Typed provider, polling engine and metric-specific archive outputs; host controls retrieval/authentication, not a configured direct-client handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Withings cloud adapter

Import `createWithingsProvider` from `health-codec/cloud/withings` and pass the
returned object to `createCloudEngine`. This is an independent implementation of
the documented Withings Health Data API, with no Withings/earlier wrapper dependency.
The core [cloud guide](../../../docs/api/CLOUD.md) covers host authorization, encryption, workers,
leases, schedules and storage. The dated, endpoint-by-endpoint audit is
[withings-coverage.json](../../../evidence/coverage/withings-coverage.json).

**Validation:** synthetic provider responses, actual Node SQLite workers and public
consumer typechecking. No real Withings credentials, demo account, physical device,
contracted research endpoint or public callback has been exercised. Those are
explicit validation gaps, not confirmed production compatibility. All relevant
documented health-read endpoints have an implementation or a stated access/scope
restriction in the audit; app administration, logistics and device-control APIs are
listed separately. This adapter does not automatically activate sensors or upload data.

## Access and setup

Register a Withings developer application and its exact callback URI. Keep its
client ID/secret on the server. Default scopes are `user.info`, `user.metrics` and
`user.activity`. Add `user.sleepevents` for bed-event notifications. Survey reads
require the contract-specific `user.data` grant; its availability is not implied by
the public OAuth scope list. Request only the access your application actually has.

As reviewed **2026-10-21**, Withings' published free-plan rules require Withings+
for end-user accounts created after **October 12, 2026**; older accounts retain
their previous sharing access. The initial ten-user limit needs app review to
increase. Advanced biomarkers/research and some regions/features require a separate
agreement. See the current [API plans](https://static.withings.com/content/api/plans/plans.html).
Do not treat a membership, plan or regional denial as an empty sensor history.

```js
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createWithingsProvider } from 'health-codec/cloud/withings';

const withings = createWithingsProvider({
  clientId: process.env.WITHINGS_CLIENT_ID,
  clientSecret: process.env.WITHINGS_CLIENT_SECRET,
  redirectUri: 'https://your-host.example/oauth/withings',
  historyStartMs: Date.UTC(2025, 0, 1), // explicit earliest wanted record date
});
const store = await createNodeCloudStore({
  path: absoluteDatabasePath,
  encryptionKey: stable32ByteKeyFromYourSecretManager,
});
const cloud = createCloudEngine({
  providers: [withings],
  store,
  authorize: yourCurrentParticipantAndSupportPolicy,
  onEvent: (event) => yourRestrictedDiagnosticSink(event),
});

const { authorizationUrl } = await cloud.beginAuthorization({
  principalId: authenticatedUserId,
  target: {
    id: 'withings-grant-01',
    providerId: 'withings',
    ownerId: authenticatedUserId,
    targetUserId: authorizedParticipantId,
    environment: 'production',
  },
});
// Redirect the authenticated user to authorizationUrl; persist their server session.
// Your callback validates that session and supplies only its principal:
const account = await cloud.completeAuthorization({
  principalId: authenticatedUserId,
  providerId: 'withings',
  state: callbackState,
  code: callbackCode,
});

await cloud.schedule({
  principalId: authenticatedUserId,
  accountId: account.id,
  metric: 'measurements',
  everyMs: 60 * 60 * 1000,
});
cloud.start(); // one explicit durable scheduler for all linked accounts
const page = await cloud.read({
  principalId: authenticatedUserId,
  accountId: account.id,
  metric: 'measurements',
  after: savedReadSequence,
  limit: 100,
});
// Process every page.records entry, then persist page.after for the next read.
```

Withings' code expires after 30 seconds; exchange it immediately. The authorization
URL uses **comma-separated scopes**. `demo: true` adds Withings' documented demo
login mode; it still uses production hosts and `environment: 'production'`.
There is no fabricated sandbox URL or automatic demo login.

The published Withings authorization/token schemas do not document PKCE, so this
adapter explicitly declares that restriction and uses the confidential server flow
with single-use principal-bound state. `tokenAuth: 'client-secret'` is the default
documented token-exchange option; `tokenAuth: 'signature'` uses a fresh nonce and
HMAC-SHA256 for each exchange/refresh. Both use POST through the engine's bounded
origin-scoped request route. Signed partner reads also obtain a fresh nonce each
time. No Withings HTTP error text or token is emitted to diagnostic observers.

## Identity, ownership and reconnect

The token endpoint's `userid` is the authoritative grant identity. Public OAuth
users cannot generally call the partner-owned-account `User get` endpoint, so it
is not used as an invented public introspection endpoint. The adapter binds the
authenticated token response's user ID, tokens, scopes, expiry and CSRF value to
its client/provider identity with a server-secret HMAC. That bounded `providerData`
is encrypted with the credential by the store and verified after restarts. It is
never included in public account/status or health records. No in-memory token map
is required. Arbitrary manually supplied bearer tokens have no issuer binding and
are rejected: link using this adapter's OAuth exchange instead.

Refresh persists the rotated token before further reads, checks the returned user
against the stored participant, and retains the previous scope set only when a
refresh response omits scope. New grant responses must include scope. Token rotation
uncertainty requires reconnect, following the engine contract. Client-secret changes
invalidate this adapter's old HMAC bindings; reconnect those grants. There is no
automatic binding migration/key-rotation utility.

Support/sharing rights remain the host's policy, separately from the Withings
grant. Sharing a task/Drive file does not share tokens or authorize a different
Withings user. Reconnect uses `beginAuthorization({ ..., replaceGeneration })`
for the same inactive account, owner, participant and provider user. Local
`disconnect` stops ingestion and removes credentials/jobs; it does not invoke the
vendor's remote OAuth revocation service or delete stored history.

## Data branches

All names below are `metric` values for `enqueue`, `schedule` and `read`. The base
adapter declares fourteen branches. Contract and notification branches appear only
when explicitly configured. A declaration describes the implemented route; actual
access still depends on the granted scopes, plan, model, country and data availability.

| Metric | Endpoint/action | Grant and contents |
| --- | --- | --- |
| `measurements` | `/measure`, `getmeas`, category 1 | `user.metrics`; all returned measure types, with complete measure groups |
| `measurement-objectives` | `/measure`, `getmeas`, category 2 | `user.metrics`; measurement objectives, kept separate from actual measurements |
| `daily-activity` | `/v2/measure`, `getactivity` | `user.activity`; daily totals, zones, source/tracker/brand fields |
| `intraday-activity` | `/v2/measure`, `getintradayactivity` | `user.activity`; all returned high-frequency activity/vital fields |
| `workouts` | `/v2/measure`, `getworkouts` | `user.activity`; workout IDs/category, source, timing and full optional summary fields |
| `sleep-series` | `/v2/sleep`, `get` | `user.activity`; stages plus requested timestamp-keyed vital/HRV/movement series |
| `sleep-summary` | `/v2/sleep`, `getsummary` | `user.activity`; complete requested summary fields, including night-event logs |
| `heart-recordings` | `/v2/heart`, `list` | `user.metrics`; ECG/stethoscope IDs, classifications, BP, timestamps, device metadata |
| `ecg-signals` | `/v2/heart`, `list` then `get` | `user.metrics`; actual signal arrays and all returned frequency/position/filter/interval/status fields |
| `stethoscope-recordings` | `/v2/stetho`, `list` | `user.metrics`; recording IDs, device, timezone and classification metadata |
| `stethoscope-signals` | `/v2/stetho`, `list` then `get` | `user.metrics`; original signal/format/channel/resolution/frequency fields |
| `devices` | `/v2/user`, `getdevice` | `user.info`; complete device inventory, battery, timezone, connection fields; some firmware/network/MAC fields are advanced-partner-only |
| `goals` | `/v2/user`, `getgoals` | Either `user.info` or `user.metrics`; steps, sleep and scaled-weight goals |
| `subscriptions` | `/notify`, `list` | Any applicable info/metrics/activity/sleep-event scope; subscription configuration with callback queries redacted |

No measurement-type filter is sent: future/unknown returned types are preserved.
This covers weight/height, body composition and segments, hydration/bone/muscle,
blood pressure, pulse, temperature, oxygen, vascular/nerve/metabolic measurements,
ECG-derived intervals/classifications and urine chemistry **when the service grants
them**. A scale's pulse is not an optical waveform. Permission to read measurements
does not imply entitlement to every advanced biomarker.

`withingsFields` exports the dated optional field sets for activity, workouts,
sleep and sleep summaries. Defaults request every field in those sets, including
late additions such as core-temperature status, HRV quality, sleep movements and
night events. Intraday omits `data_fields`, which the current reference says returns
all available fields. Raw measurements likewise omit `meastype`/`meastypes`.
Override individual sets with `fields: { sleep: ['hr','rr'], ... }` if your approved
use or API plan requires a subset. Unknown returned fields are preserved even when
they are absent from the TypeScript field catalog.

Regulated fields can be missing or denied by plan/region. The adapter never
silently substitutes a wellness score for a regulated score, or retries by removing
fields behind the caller's back. Sleep's `sdnn_1`, intraday `sdnn1`, RMSSD and vendor
quality fields retain their original names and values. Their calculation windows
are vendor-specific; they are not interchangeable with raw RR or other vendors' HRV.

### Record shapes and units

Ordinary row records retain `{ data: { record: originalRow, meta: pageMetadata } }`.
Their identity uses the upstream ID or an unambiguous composite of documented
identity fields, with a hash fallback for unusually long composites. ECG/stethoscope
details use `data: { ...originalBody, signalid }` and the signal ID as record ID.
Devices/goals/profile are complete `current`-style snapshots rather than individual
rows whose disappearance would be missed. Source routing is added by the store.

Intraday activity, sleep series and survey answers are whole-window snapshots:
`data: { response: originalBody, requestWindow: { startdate, enddate } }`. This retains
sparse dictionaries, body metadata, stage arrays and status fields without assuming
the documentation's occasionally inconsistent object/array series shape. A later
fetch replaces the same anchored window, including items removed from that window.
Raw research records are page/window snapshots with the selected device also in
`requestWindow`; all original packet metadata and original string/object data remain.
The wrapper separates request metadata from provider keys, including future fields.

Measurement values retain `{ value, unit, type, position?, ... }`. Their physical
value is `value * 10 ** unit`; enum classifications still require their documented
type-specific meaning. Groups retain attribution flags, category, IDs, device,
creation/modification times and timezone. Unix timestamps remain seconds inside
provider data. The outer optional `observedTimeMs` is explicitly milliseconds; local
daily dates remain local dates rather than guessed UTC instants. Receipt time is
separate. Unsafe JSON integer tokens become decimal strings before Number rounding;
fraction/exponent tokens retain normal JavaScript numeric behavior.

ECG signal values are documented in microvolts; use the returned sampling frequency.
Known documented examples include 500 Hz BPM Core and 300 Hz Move ECG/ScanWatch,
but the adapter does not override device metadata. Stethoscope values preserve
their declared format/resolution/channels and frequency, commonly 4 kHz; no audio
format or physical calibration is guessed. Filtered ECG/intermediate intervals can
be requested with `ecg: { withFiltered: true, withIntervals: true }`.

The nested ECG response `heart_rate.is_deleted` describes that nested heart-rate
measurement. It is retained without deleting the ECG waveform. The public API does
not document a universal deleted-record change feed; absence is not converted into
an invented tombstone. The shared engine supports explicit tombstones, but this
adapter cannot promise historical deletion reconciliation beyond what each endpoint
actually returns and what its revisited snapshots cover.

## Incremental reads and scheduling

`historyStartMs` is required. Initial row backfills use bounded seven-day windows;
intraday and sleep-series requests never exceed 24 hours. Raw windows default to
60 seconds to keep research arrays within JSON/page/node bounds. The upper time
bound is captured for a cycle and retained through pagination. Overlapping boundary
dates can repeat provider rows; stable IDs make those upserts idempotent.

Measurements/objectives, daily activity, workouts and sleep summaries switch to
`lastupdate` after backfill. The watermark is the cycle start minus the configurable
overlap (default 300 seconds), not the largest returned modified timestamp. No
incompatible date-range parameters are sent with `lastupdate`. Pagination must have
an advancing offset or it fails without advancing storage. The sleep-summary
reference returns `more`/`offset` but omits offset from its parameter table; the
implementation follows the response continuation with an offset parameter. This
documentation inconsistency still needs authenticated validation.

Window-only endpoints revisit `reconciliationDays` (default 7, allowed 1–365) after
initial backfill. Their window anchors remain stable across cycles; a partial latest
window is replaced as it grows. Edits outside that lookback are not automatically
discovered. A changed history/field/partner configuration invalidates old cursors
explicitly; it does not silently mix datasets. To re-backfill with different
configuration, reconnect the inactive same account to reset its checkpoints, or
use a deliberately separate authorized account ID. No public cursor-reset API is
provided. Previously stored history remains subject to host retention policy.

ECG/stethoscope detail retrieval queues up to 64 IDs in its checkpoint and fetches
one signal per page. Larger list pages are revisited only for the next ID batch;
the whole page is not fetched again for every signal. Listing metadata has its own
branches; schedule/read both the recording and signal branches when both are wanted.
All provider data remains page-transactional with storage. A live list changing
between offset reads is not a provider snapshot; overlap/reconciliation reduces
misses but cannot supply an undocumented consistency guarantee.

The adapter defaults to 100 requests/minute and 600 ms app spacing, below the
documented standard 120/minute ceiling. Short spacing waits are abortable and total
at most two seconds per request; longer gates return durable retry times. Body
status 601 also sets an app-wide gate. Use one provider ID per credential/quota pool,
with identical policy on every host. Enterprise limits are explicit `rate` overrides,
not automatically inferred. Poll overnight summaries hourly or less often, and use
notifications plus periodic reconciliation where possible. Backfilling months of
minute-sized research windows is intentionally many bounded requests; choose the
needed start date and do not mistake it for a real-time local stream.

## Optional contracted data

```js
const withings = createWithingsProvider({
  ...baseOptions,
  scopes: [
    'user.info',
    'user.metrics',
    'user.activity',
    'user.sleepevents',
    'user.data',
  ],
  partner: {
    profile: true,
    answers: true,
    surveyIds: ['approved-survey-id'],
    surveyLanguage: 'en',
    featureModels: [93],
    rawDevicesByUser: {
      'verified-withings-user-id': ['linked-device-hash'],
    },
    rawWindowSeconds: 60,
  },
});
```

Use actual numeric-string user/survey IDs in that example. `profile` reads the
partner-owned account profile (`/v2/user get`); `survey-answers` reads only the
verified target's answers; `survey-catalog` lists your app's survey metadata and
`survey-definitions` fetches explicitly selected definitions. `device-features`
reads feature status for explicitly selected model IDs and the verified participant.
These are signed partner routes and do not manufacture a public entitlement.
No all-participant survey list is pulled into an individual participant's records.

`raw-ppg` and `raw-accelerometer` require the separate ScanWatch research contract
and previously captured data. Every selected hash is checked against that user's
linked-device inventory at the start of a cycle. Unlinked/unselected devices fail
before raw requests. Firmware/sensor/format version, all channels, gain/LED settings,
sample counters and timestamps remain in the stored packets. Other accounts cannot
be selected by simply changing a provider user ID in a read request.

`decodeWithingsRawPacket(packet, { units: 'native' | 'physical' })` is a separate
pure format-2 helper. It returns owned Float64 channel/time arrays, exact string
sample IDs and auxiliary fields. Native units are counts. Physical conversion is
restricted to the documented `ADXL362_RAW` (~0.002 g/count) and
`MAX8614X_PPG_AGC` (count × 2^ADC-range × 7.8125e-6 µA); original stored data stays
unchanged. Missing/misaligned channels, unsupported formats/calibration and invalid
numbers fail explicitly. String-form JSON packets preserve large counters too.

The nominal vendor rate is about **24.824 Hz**. Timestamp arrays can repeat at
integer-second resolution. The helper does not invent subsecond sample times,
convert LED drive current into a physiological measurement, or assert a uniform
clock for DSP. If you reconstruct nominal-rate blocks for the existing processing
workers, make that timing assumption explicit and retain counters/original clocks.
Cloud HRV estimates remain separate from such derived waveform processing.

## Notifications and logs

Configure a separate random callback secret and explicit categories:

```js
const withings = createWithingsProvider({
  ...baseOptions,
  scopes: [
    'user.info',
    'user.metrics',
    'user.activity',
    'user.sleepevents',
  ],
  notifications: {
    secret: secretFromHostSecretManager, // 32–256 random printable ASCII characters
    callbackUrl: 'https://your-host.example/webhooks/withings', // no query
    categories: [1, 2, 4, 16, 44, 46, 50, 51, 52, 54, 55, 58, 61, 62, 63],
  },
});
// Per grant, only when you explicitly want the remote subscriptions:
await cloud.enqueue({
  principalId,
  accountId,
  metric: 'subscriptions-create',
});
await cloud.runDue(); // or let the explicitly started scheduler process it
```

`subscriptions-create` subscribes each configured category; `subscriptions-remove`
removes them from this configured callback; `subscriptions-detail` reads each
category's last matching subscription. No subscription call occurs merely by
constructing/linking/scheduling health metrics. Avoid recurring create/remove jobs.
The callback query is `?token=<secret>`. List/detail records redact callback queries
so callback tokens never enter shareable health records. Original non-secret
configuration and event fields remain available. Existing subscription URL/category
updates are a separate host migration; the adapter does not mutate unknown callbacks.

Your server must support Withings' unauthenticated HEAD reachability check with
2xx, then authenticate every POST. Read exact raw POST bytes before form parsing;
enforce body size limits. At the ingress, validate Withings source ranges using its
published DNS TXT records and your trusted proxy chain, extract the query token,
and **replace** any caller-supplied internal token header:

```js
// Inside your server's authenticated/network-checked Withings POST route:
const url = new URL(request.url, yourConfiguredPublicOrigin);
const headers = {
  'content-type': request.headers['content-type'] ?? '',
  'x-health-codec-withings-token': url.searchParams.get('token') ?? '',
};
const result = await cloud.ingestWebhook('withings', {
  headers,
  body: exactRawBytes,
});
// Only after its durable transaction succeeds, return HTTP 2xx.
```

This example is framework-neutral pseudocode: resolve the origin/path yourself,
use your server's raw-body facility and trusted source-IP middleware, and never log
the callback query or internal secret header. Withings does not document a signed
delivery timestamp/HMAC for these notifications. A shared callback secret alone
does not cryptographically bind a payload to a delivery time; the network ingress
checks remain necessary. Do not trust arbitrary forwarded-for headers. The current
DNS names and securing instructions are linked in the audit/official overview.

The adapter validates the secret with Web Crypto, content type, UTF-8/form encoding,
unique bounded fields, numeric user/category and the configured category allowlist.
It stores notification-only events even when there is no subsequent read endpoint.
Every matching account/log/follow-up metric also passes the host's current `sync`
policy and scope checks; the atomic store rechecks generation and grant state.
Events and follow-up enqueue commit together or roll back together on capacity.
Canonical form-field hashes deduplicate retries for 24 hours. The API supplies no
unique event ID for these payloads; two truly different events with identical fields
within that interval are indistinguishable. Original `date`/range fields are retained
but are data timestamps, not invented proof of delivery freshness.

| Log metric | Categories and access |
| --- | --- |
| `events-metrics` | 1, 2, 4, 54, 55, 58, 61, 62, 63; `user.metrics` |
| `events-activity` | 16, 44; `user.activity` |
| `events-account` | 46 with update/delete/unlink action; `user.info` |
| `events-sleep` | 50, 51, 52 bed/inflation events; 98, 99,100 Live Sync events; `user.sleepevents` |
| `events-survey` | 60 answers event; `user.data`, partner answer route enabled |

Read these with ordinary authorized `cloud.read({ ..., metric: 'events-sleep' })`.
They are notification-only; enqueueing their log names as provider reads is invalid.
Categories 55/50/51/52/98/99/100 are retained even without a history endpoint.
Live Sync categories 98–100 require their separate contract/device activation; this
adapter only receives them. Category 53 is unassociated cellular provisioning and
has no participant user ID; it is excluded from participant health ingestion.
No generic device debug/firmware log endpoint is documented; the available device
connection fields, subscription state, provider events and sensor quality fields
are the relevant exposed logs, not a claim of access to private Withings app logs.

Profile unlink/delete events are retained for the host to act on; apply your own
grant-disconnect/retention policy. The adapter does not interpret a task-share change
as permission to disconnect a vendor account or delete a participant's history.

`onEvent` exposes the metric, safe engine code and numeric `upstreamStatus` for failed requests;
Withings body statuses such as 601, 214, 522 or 2554 are available without their
possibly sensitive error messages. Authentication failures trigger the engine's
single refresh/reconnect path; permission denials block rather than silently drop
data; 522 retries as transient; 601 gates the app. Unknown statuses are explicit
provider errors. `status.jobs` stores current state/code, not full historical traces;
persist sanitized diagnostics through the host's sink if needed.

## Coverage and validation checklist

The machine-readable audit accounts for every operation in the retrieved official
reference, including excluded app creation/recovery/admin, all-user lists,
dropshipping/orders, nudges/campaign management, account/device mutations and raw
capture activation. These are not hidden implemented health reads. Contracted US
Medical Cloud/custom host deployments also need their own verified endpoint setup;
this implementation uses the documented EU/public `wbsapi.withings.net` origin.
No undocumented mobile/private endpoint, PDF/report download or guessed export URL
is called. No automated provider-side revocation or history purge is implemented.
The [available-biomarker catalog](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/data-api/all-available-health-data/)
also advertises forthcoming Intelligence and Scores APIs. Their insight, vitality,
health-improvement and risk-score surfaces are labeled coming soon and have no
callable endpoint in the retrieved reference; they are recorded as unavailable,
not implemented by inventing private routes or computing substitute scores.

Before live acceptance, exercise the demo/authorized account token flow and scopes,
actual default optional field sets, sleep-summary offset behavior, list/detail
shapes, recent edits, 601/permission behavior, refresh rotation, and public
HEAD/POST callback delivery. Advanced biomarker, survey and raw routes need the
corresponding contract and compatible captured data. Capture sanitized fixtures
from those validations without publishing tokens or personal records.

Commands: `npm run build:health-codec`, `npm run test:health-codec`; a no-network
example is `node packages/health-codec/examples/withings.mjs`. The tests use synthetic
wire responses with an unquoted >2^53 ID, independent Node-crypto HMAC checks, actual
SQLite workers, 66-signal batching, complete configured read branches, ownership,
scope alternatives, raw scaling, notification logs/secret redaction and status codes.
They establish implementation behavior, not authenticated service compatibility.

Primary references, reviewed 2026-10-21:
[API reference](https://developer.withings.com/api-reference/),
[authorization/scopes](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/get-access/oauth-authorization-url/),
[request signatures](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/get-access/sign-your-requests/),
[token lifecycle](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/get-access/access-and-refresh-tokens-no-recover/),
[raw sensor format](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/data-api/raw-data/),
[notification security](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/data-api/notifications/notification-overview/),
[notification categories](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/data-api/notifications/notification-content/).

## Cleanup

Finish pending writes before saving the sync position. Stop any scheduled jobs you started and close the store or file reader you opened.

<!-- generated API reference -->

## API reference and types

`health-codec/cloud/withings` · [Type declarations](../../../dist/cloud/withings.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `createWithingsProvider` | Client ID, secret, redirect URI and history settings | A provider for the cloud engine. |

`health-codec/cloud` · [Type declarations](../../../dist/cloud/index.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `createCloudEngine` | Providers, storage and scheduler settings | Use beginAuthorization and completeAuthorization before read or schedule. |

`health-codec/cloud/node` · [Type declarations](../../../dist/cloud/node.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `createNodeCloudStore` | Database path and encryption key | Persistent storage on the server. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  createWithingsProvider,
} from 'health-codec/cloud/withings';
import type {
  createCloudEngine,
} from 'health-codec/cloud';
import type {
  createNodeCloudStore,
} from 'health-codec/cloud/node';

type ProviderArgs = Parameters<typeof createWithingsProvider>;
type Provider = Awaited<ReturnType<typeof createWithingsProvider>>;

type CloudArgs = Parameters<typeof createCloudEngine>;
type Cloud = Awaited<ReturnType<typeof createCloudEngine>>;

type StoreArgs = Parameters<typeof createNodeCloudStore>;
type Store = Awaited<ReturnType<typeof createNodeCloudStore>>;

type Page = Awaited<ReturnType<Cloud['read']>>;
~~~

[Back to Health records and fitness services](../README.md#health-records-and-fitness-services) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
