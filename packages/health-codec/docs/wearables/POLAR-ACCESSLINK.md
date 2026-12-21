# Polar AccessLink cloud

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Setup and account ownership](#setup-and-account-ownership)
- [OAuth details and current validation limit](#oauth-details-and-current-validation-limit)
- [Automatic polling is explicit](#automatic-polling-is-explicit)
- [Data branches and preserved fields](#data-branches-and-preserved-fields)
- [History, dates, identities and updates](#history-dates-identities-and-updates)
- [Explicit client, exports and earlier transactions](#explicit-client-exports-and-earlier-transactions)
- [Client-wide notifications and webhook administration](#client-wide-notifications-and-webhook-administration)
- [Logs, tests and next validation](#logs-tests-and-next-validation)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/polar-cloud.svg" width="30" alt="Polar cloud acquisition"> <img src="../../assets/icons/nodedotjs.svg" width="30" alt="Node.js">

Independent, dependency-free **Polar AccessLink V3** integration at
`health-codec/cloud/polar`. This is the cloud account/history API. It is separate
from [local Polar BLE PMD ECG/ACC/PPG streaming](POLAR.md). No earlier package or
vendor SDK is reused. Private/unpublished; release naming/licensing remain separate.

The dated [operation/field audit](../../evidence/coverage/polar-accesslink-coverage.json) covers all **61
operations** in Polar's official schema plus authorization/token exchange, across
**76 data schemas / 367 declared field paths**. Every declared route has an
independent client implementation and a synthetic route-matrix test. This does
not establish acceptance by a live Polar app, account, watch or firmware.

## Setup and account ownership

Create an AccessLink application with your Polar Flow login at the
[official application administrator](https://admin.polaraccesslink.com). Register
the exact server callback URL, save the client ID/secret in the host's secret
store, and obtain the intended user's consent. Polar requires mandatory account
consents and an application registration before data is available. No real
credentials, application or account have been used for this implementation.

```js
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createPolarAccessLinkProvider } from 'health-codec/cloud/polar';

const provider = createPolarAccessLinkProvider({
  clientId: serverSecrets.polarClientId,
  clientSecret: serverSecrets.polarClientSecret,
  redirectUri: 'https://your-host.example/oauth/polar',
  historyStartDate: '2026-10-01',
  // Optional, explicit permission to create a missing application registration.
  // Account IDs must be stable, opaque, and unique within this Polar application.
  registerMemberId: (target) => target.id,
  // Optional after explicit webhook creation; the secret is returned only once.
  webhookSigningSecret: serverSecrets.polarWebhookSigningKey,
});
const store = await createNodeCloudStore({
  path: './private/polar.sqlite',
  encryptionKey: serverSecrets.healthDataEncryptionKey, // 32 bytes, retained securely
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  authorize: (access) => hostPolicy.authorizeHealthAccess(access),
  onEvent: (event) => hostDiagnostics.record(event),
});
const started = await engine.beginAuthorization({
  principalId: authenticatedOwner.id,
  target: {
    id: stableAccountId,
    providerId: 'polar-accesslink',
    ownerId: authenticatedOwner.id,
    targetUserId: authorizedParticipant.id,
    environment: 'production',
  },
});
// Redirect the user to started.authorizationUrl.
// In the validated callback, use the original state/code exactly once:
await engine.completeAuthorization({
  principalId: authenticatedOwner.id,
  providerId: 'polar-accesslink',
  state: callback.state,
  code: callback.code,
});
```

The host supplies its authenticated principal, authorization policy, secrets and
approved participant relationship. These are not browser-supplied identities.
The provider verifies Polar's authenticated `x_user_id`, retains int64 identifiers
as decimal strings, binds token/subject metadata with a server HMAC, then verifies
the registered user. An expected `target.providerUserId` is checked before any
registration write. With `registerMemberId`, the returned member ID must match the
host's stable binding; a 409 is followed by a matching user read, never reassignment.
Without that callback, a missing registration fails instead of creating one.

Polar grants a broad `accesslink.read_all` scope. The host still authorizes each
metric/action/owner/participant independently. A task share, support role or Google
Drive grant does not itself grant health access. Client secrets and access tokens
belong on the server; the default SQLite implementation encrypts provider fields
and credentials in its worker, including private token-binding metadata.

## OAuth details and current validation limit

Authorization uses `https://flow.polar.com/oauth2/authorization`; token exchange
uses `https://polarremote.com/v2/oauth2/token`, with HTTP Basic client credentials,
form-encoded authorization code and the identical redirect URI. The engine binds
one-time state to owner/participant/account and uses **S256 PKCE by default**.

Polar's published parameter table does **not advertise PKCE support**. Its live
acceptance must be checked with the registered app before production use. There
is no automatic retry/downgrade with the same code. If Polar's confirmed contract
requires confidential-client OAuth without PKCE, an explicit `oauthPkce:
{ unsupportedReason: 'verified provider restriction and reference' }` can be supplied
by the host. State and Basic client authentication remain enforced. Do not invent
a reason merely to bypass an authorization failure.

Polar says codes are valid for ten minutes, single-use, and replay can invalidate
issued tokens. Never retry an uncertain code exchange: start a fresh flow. No
refresh-token grant is advertised or implemented. The documentation also contains
both an `expires_in` response lifetime and a statement that tokens do not expire
until revoked. This adapter conservatively honors an actual returned lifetime;
if omitted, it leaves expiry unknown. Expiry/401 moves the account to
reauthorization-required; it never treats an authorization code as a refresh token.
Callback replay, reconnect generations and encrypted token persistence use the
existing [cloud engine](../api/CLOUD.md).

## Automatic polling is explicit

Construction/imports do not register, fetch, schedule, start timers or upload.
After linking an account, enqueue one read or configure only the schedules needed:

```js
await engine.enqueue({ principalId: ownerId, accountId, metric: 'sleep' });
await engine.runDue();
await engine.schedule({
  principalId: ownerId,
  accountId,
  metric: 'continuous-heart-rate',
  everyMs: 60 * 60 * 1000,
});
engine.start(); // explicit server scheduler, using current host policy
// On shutdown:
await engine.stop();
await store.close();
```

Default minimum interval is 15 minutes per metric, configurable down to one second
for controlled testing/host policy. The adapter permits one concurrent job; the
engine owns bounded global workers, request/response/page budgets, leases, durable
cursors, cancellation and retries. It uses no per-account busy-poll loop. Cloud
SQLite requires Node 22.18+ and currently emits Node's experimental SQLite warning.

The default app budget uses Polar's conservative zero-user floors: 500 requests
per 15 minutes / 5000 per day. `registeredUsers` can configure the documented
`500 + 20*N` / `5000 + 100*N` formula from the host's known app count. Floors remain
safe when that count is unknown. The authoritative usage/limit/reset headers have
**two comma-separated windows**. Successful exhaustion defers all work for that
provider; 429 waits for the exhausted window(s), respecting Retry-After as well.
Missing/malformed headers retain bounded engine retry/backoff. Use one provider ID
and shared durable store for the same Polar app; separate apps need distinct IDs.
Static config is not a daily automatic discovery of Polar's registered-user count.

## Data branches and preserved fields

`polarAccessLinkMetrics` exports the following 17 pollable metric names. `events`
is a notification-only log metric. Every record preserves the **complete original
JSON**, including unknown future fields, unit-bearing names, quality/status flags,
zeros, nulls, sparse values, original strings and sample offsets. No clinical result
or missing sample is synthesized.

| Metric | Data retained / polling behavior |
| --- | --- |
| `profile` | Registered Polar/member IDs, registration/name/demographic/extra fields; one current identity snapshot |
| `physical-info` | Weight/height, birthday/gender, HR max/resting, thresholds, VO2max, source/training/day/sleep-goal fields; current snapshot |
| `exercises` | Exercise/device/sport, duration/distance/energy, HR, macronutrients/running index, Training Load Pro, sample data, zones and route/GPS; includes samples/zones/route explicitly |
| `activities` | Full daily activity/active/inactive durations, calories, steps/distance, alert counts, step/zone/inactivity samples |
| `activity-samples` | Original date, interval_ms, individual timestamped step/zone data and inactivity stamps |
| `continuous-heart-rate` | Date and every native heart_rate/sample_time; intervals may vary; no inferred RR/HRV or evenly spaced raw waveform |
| `sleep` | Stages/durations, score/charge/continuity/components, interruption/rating/goal fields, hypnogram and HR samples |
| `available-sleep` | Provider's available date/start/end summaries |
| `nightly-recharge` | HR, beat-to-beat/HRV/breathing averages, charge/status and original HRV/breathing sample maps |
| `cardio-load` | Date, load/status/level/ratio, strain/tolerance including unavailable/null states |
| `alertness` | SleepWise grade/classification/validity, sleep inertia/type, period/sleep times, offsets and hourly predictions |
| `circadian-bedtime` | Validity/quality/type, preferred sleep period/gate times and original timezone offsets |
| `body-temperature` | Device, measurement type/location, start/end/modified times, all temperature_celsius and millisecond sample deltas |
| `skin-temperature` | Sleep date, absolute sleep skin temperature and deviation from baseline |
| `skin-contacts` | Device/period/revision and all boolean contact changes with original millisecond offsets |
| `ecg` | Wrist test time/device/offset, HR/HRV/RRI, pulse transit metrics, every amplitude_mv/recording_time_delta_ms and quality_measurement |
| `spo2` | Device/test/offset, test_status, oxygen/class/baseline/quality, HR/HRV and altitude including failed/unknown outcomes |

The cloud fields are not equivalent to the local raw PMD stream. Hardware capability,
sensor mode, firmware, Flow synchronization and mandatory consent determine which
records exist. Polar does not expose every device's internal debug logs via this API.

## History, dates, identities and updates

`historyStartDate` is an explicit calendar boundary for ranged metrics. Windows
are inclusive, at most 28 dates; the next page starts the following calendar day.
Completed cycles revisit seven days by default (`reconciliationDays` is configurable).
Activity history is clamped to the last 365 calendar dates as documented. Other
server availability/retention restrictions are not bypassed.

Exercises are snapshots of uploads from the last 30 days **after application
registration**. Sleep/Nightly Recharge and SleepWise default snapshots cover 28
days. Ranged reads cover activity, samples, continuous HR, cardio load and biosensing;
the explicit client additionally exposes every single-date/default/historical
variant. `cardioLoadDays(1..180)` and `cardioLoadMonths(1..6)` expose the historical
period routes. Older Flow data is not automatically made accessible by choosing an
earlier start date. Missing list items are never inferred to be remote deletions.

Subject-bearing fields are checked against the linked account, including canonical
Polar user URLs; no provider-returned URL is followed. IDs use provider exercise IDs,
calendar dates for daily records, or stable compound hashes of native device/period
identity for records without IDs. Re-fetches update those stable keys. Exact int64
tokens remain strings. Local date/time strings and offsets remain original values.
Only body-temperature/contact fields explicitly documented as UTC are interpreted
as UTC when their string omits `Z`; test_time units and unqualified device times are
not guessed into Unix timestamps. This preserves ECG sample offsets and avoids
inventing sample synchrony or timezones.

If an unpaginated response exceeds configured byte/record limits, the job fails
visibly without advancing its cursor. Reduce `windowDays` or use explicit date
reads; the adapter does not silently truncate records. Large samples/routes/ECG
can require a smaller window. Snapshots cannot be server-paginated if Polar offers
no pagination. The base engine's default response budget is 1 MiB, configurable to
4 MiB, and 1000 records per page. Original raw data is never retained in an
unbounded in-memory history.

## Explicit client, exports and earlier transactions

`createPolarAccessLinkClient({ request, accessToken, userId, requestBytes? })` returns
plain methods for every user route. `request` is a trusted host boundary equivalent
to `CloudContext.request`: it must enforce origin, current participant/owner policy,
app quotas, deadlines, JSON byte limits, redirects/cookies restrictions and redacted
errors. These methods are server helpers, not an authenticated HTTP proxy for a
browser. The engine supplies that boundary to its provider jobs; standalone hosts
must supply their own equally bounded route.

Methods: `user`, `register`, `unregister`, `physicalInfo`, `exercises`, `exercise`,
`activities`, `activity`, `activitySamples`, `activitySamplesForDate`, `sleep`,
`sleepForDate`, `availableSleep`, `nightlyRecharge`, `nightlyRechargeForDate`,
`continuousHeartRate`, `continuousHeartRateForDate`, `cardioLoad`, `cardioLoadForDate`,
`cardioLoadRange`, `cardioLoadDays`, `cardioLoadMonths`, `alertness`, `circadianBedtime`,
`bodyTemperature`, `skinTemperature`, `skinContacts`, `ecg`, `spo2`.
Date/range/boolean flags are validated locally; missing range bounds, invalid dates,
oversize windows and path traversal are rejected before a request.

`exportExercise(id, 'fit'|'tcx'|'gpx')` implements all three modern file routes.
`export(tx, id, format, includePauseTimes?)` implements their transaction
variants, including the GPX pause flag. Binary/XML files are returned as owned bytes
and contentType through explicit `requestBytes`, with an 8-MiB default / 32-MiB
maximum declared export budget. No parser flattens FIT or XML data into guessed
metrics. A standalone export hook must independently enforce authorization before
and after the fetch, status/content type, the exact allowed API origin/path,
streaming byte limit, AbortSignal/deadline, no redirects/cookies, shared app quota
reservation and rate-limit deferral. No export hook means a clear unsupported-call
error, not a fallback to an unbounded global fetch. Tests use a synthetic host hook;
real exported files/downloads remain unverified. Exported bytes are never persisted
or shared by construction.

The reference still documents deprecated transactions; they remain explicitly
available on the transaction client: `create(kind)`, `list(kind, tx)`, `read(kind, tx,id)`,
`commit(kind,tx)`, `activitySteps`, `activityZones`, `heartRateZones`,
`availableSamples`, `sample`, `export`. Kind is `exercise`, `activity` or `physical`.
Original URLs, data strings, recording rates, sample types and zone values remain
raw JSON; no arbitrary returned URLs are fetched. These methods cover all earlier
data surfaces without depending on the old SDK.

**Commit acknowledges consumption and deletes transaction data upstream.** It is
never used by automatic polling; persist every desired resource durably before
calling it explicitly. Commit/activation endpoints can return empty HTTP 200;
only those declared acknowledgement requests opt into empty-body handling.
Ordinary data reads still require valid JSON. `unregister()` explicitly de-registers
the Polar app user and revokes its token. That remote operation is separate from
`engine.disconnect`, which manages local account state; neither is silently used
as a workaround for a read error.

## Client-wide notifications and webhook administration

`createPolarAccessLinkAdministration({ request, clientId, clientSecret })` has
`notifications`, `webhook`, `createWebhook`, `updateWebhook`, `activateWebhook`,
`deactivateWebhook`, `deleteWebhook`. It uses **Basic application credentials**,
separate from participant Bearer tokens. The host must authorize these app-wide
actions; pull notifications can describe multiple registered subjects. The poller
does not automatically enumerate/ingest every notification as a selected user.
`updateWebhook` uses the real PATCH route; the bounded engine now permits PATCH.

Polar permits one webhook per application. Create/update/activate can send a PING
to the configured HTTPS endpoint and require HTTP 200. The signing key is returned
**only on creation**; save it in the host secret store. It is not the OAuth client
secret. Changing URL/events, activation/deactivation and deletion are explicit.
After repeated delivery failure Polar can deactivate the webhook after seven days;
the host can inspect status and reactivate it explicitly.

`verifyPolarAccessLinkWebhook({ headers, body, nowMs, signingSecret })` snapshots
exact raw bytes, verifies hex HMAC-SHA256, checks the event header against the
signed JSON and validates its signed timestamp. It accepts lowercase header keys
(the engine normalizes headers). Default maximum signed age is eight days to allow
bounded delayed delivery; future skew is at most five minutes. Hosts can choose a
tighter age. Payloads are bounded to 64 KiB. Timestamp is event/delivery metadata,
not a raw sample timestamp or invented deletion revision.

For `PING`, call that helper and acknowledge only a verified `ping: true` result;
it has no participant and must not be passed to `engine.ingestWebhook`. On initial
creation the new secret may not yet have been returned: answer the provider's
setup challenge under an explicitly controlled, one-time provisioning route and
do not ingest unsigned challenge data as health records. Do not invent a key or
reuse the client secret. Validate the complete provisioning sequence with the
registered app before enabling live ingestion.

For normal events, configure `webhookSigningSecret` and pass the original bytes
to `engine.ingestWebhook('polar-accesslink', { headers, body })`. The engine binds
verified subject to a current account/generation, applies policy per metric and
atomically deduplicates/stores event logs plus queues:

| Event | Follow-up |
| --- | --- |
| EXERCISE | Exact exercise read, with all samples/zones/route |
| SLEEP | Exact sleep-date read |
| CONTINUOUS_HEART_RATE | Exact date read |
| ACTIVITY_SUMMARY | Exact activity and sample-date reads |
| PHYSICAL_INFORMATION | Current physical-info reconciliation |
| SLEEP_WISE_ALERTNESS / SLEEP_WISE_CIRCADIAN_BEDTIME | Full last-28-day snapshot reconciliation; original from/to retained in event log |

The event's URL is retained as data and **never followed**. A targeted 404/204 is
retryable, not a tombstone. Polar documents no deletion events. Replayed events
deduplicate on subject/event/resource/date/range/timestamp; no single delivery ID
is fabricated from an unsigned header. Delayed events beyond the default snapshot
retention remain in logs; explicitly use range helpers if the provider makes older
data available. Webhook-only flows do not replace periodic reconciliation.

## Logs, tests and next validation

Read original signed notifications with `engine.read({ principalId, accountId,
metric: 'events' })`. These logs contain health metadata and use the same host
authorization/retention policy as records. Read job/account status with
`engine.status({ principalId, accountId })`; `onEvent` supplies redacted lifecycle,
quota, retry, scope and upstream status codes. No upstream error message, access
token, client secret or signing secret is included in diagnostics. Provider schema
errors are not presented as successful empty health results.

Build/test from the repository with `npm run build:health-codec` and
`npm run test:health-codec`. Run `node examples/polar-accesslink.mjs` inside the
package for an entirely synthetic end-to-end SQLite example. No keys or external
account are needed for that replay. The audit can be reproduced from the official
swagger.yaml using `python scripts/audit-polar.py .temp/polar-swagger.yaml`
(development-only PyYAML; not a runtime/test dependency).

Validation includes all declared endpoint/method combinations, public TypeScript
imports, all 17 data branches, actual encrypted SQLite workers, account/member
binding, exact IDs, calendar-window boundaries, original units/status/quality,
token expiry, all event routes, HMAC freshness/deduplication, transient 404, host
policy, paired quotas, PATCH, binary copy/limits and empty acknowledgements.
Live OAuth/PKCE acceptance, consents, app registration/retention, webhook setup and
delivery, export transport/files and physical Polar devices are **unverified**.
The next live checks need a registered Polar client, consenting synced Flow user
and (for events) an HTTPS endpoint plus its saved signing key. No other cloud
provider is marked implemented by this increment.

Primary references: [official API and OAuth/security/retention guide](https://www.polar.com/accesslink-api/)
and [official machine-readable schema](https://www.polar.com/accesslink-api/swagger.yaml).
