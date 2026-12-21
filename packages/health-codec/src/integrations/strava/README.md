# Strava

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/STRAVA.md) · [API reference and types](#api-reference-and-types)

**Inspect your own activity and its recorded samples.** Use a signed-in athlete’s account for the requested activity. The reader handles requests on demand.

**External resources** · [Register an app](https://www.strava.com/settings/api) · [Authentication](https://developers.strava.com/docs/authentication/) · [Rate limits](https://developers.strava.com/docs/rate-limits/)

<details>
<summary>Supported formats and testing limits</summary>

Transient own-account REST/streams and explicit events

Typed native/OAuth/signature fixtures checked. Live app/policy acceptance required. Durable aggregator polling is excluded.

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

### Activity · Cloud request · `stravaDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/health-services/STRAVA.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `credential`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { stravaDevice } from 'health-codec/api/sources/strava';
import { createStravaClient } from 'health-codec/cloud/strava';

export async function runSensor({ clientOptions }) {
  const client = createStravaClient(clientOptions);
  const sensor = stravaDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getActivity();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `activity`. Look for `length`. The connection closes after the read.

To try profile or device status, change `device.getActivity()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Activity | `device.getActivity()` | `result.data.activity` | `length` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `id`, `resource_state`, `firstname`, `lastname` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `athlete`, `stats`, `zones`, `activities`, `activity`, `laps`, `activityZones`, `activityStreams`, `starredSegments`, `segment`, `segmentStreams`, `segmentEfforts`, `segmentEffort`, `segmentEffortStreams`, `gear`, `routes`, `route`, `routeStreams`, `routeGPX`, `routeTCX`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getActivity();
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `stravaDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `strava`. [Full guide](../../../docs/health-services/STRAVA.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-strava.ts](cloud/expected-strava.ts), [strava.ts](cloud/strava.ts), [device.ts](device.ts) | `health-codec/cloud/strava` |

Common handles: [stravaDevice](device.ts) (`health-codec/api/sources/strava`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Strava: direct, transient own-account client

Reviewed **2026-10-21**. Import `health-codec/cloud/strava`. This is an independent,
private implementation with no Strava SDK or other runtime dependencies. It is
fixture-tested, not an approved production integration. No live account or keys
were used. The machine audit is [strava-coverage.json](../../../evidence/coverage/strava-coverage.json).

## Product fit and retention

The [June 2026 API Policy](https://www.strava.com/legal/api_policy) restricts
aggregation/combination with other customer data (§5.4), persistent archives
(§5.5), re-exposing the API through intermediaries (§5.16) and AI uses (§5.3).
It permits only a transient cache of at most seven days (§6.2), requires removal
of unavailable resources immediately and propagation of deletions within 48 hours
(§6.3), and requires deletion following revocation/user requests (§7.4).
Own-user display is the conservative choice: §2.3 and §6.1 contain differing
wording about smaller applications. The host must resolve its actual approved use.

Consequently **this module is not a `CloudProvider`**, does not connect to the
durable health history/SQLite engine, and provides no background harvest, shared
support dashboard, cross-provider analytics or AI data path. A direct client
embedded in a registered application's own host does not itself establish that
the application is permitted. Confirm product fit with Strava before deployment.
Its own-user bulk export tool is a separate user-facing route, not this API.

No health response is cached by this module. The host owns returned values,
browser state, logs, backups, exports, any transient cache and deletion handling;
closing a client cannot erase copies the host already retained. A memory-only
client is not a compliance certificate.

## Setup and object composition

Register the actual application at [Strava API settings](https://www.strava.com/settings/api).
Keep its client secret, refresh/access tokens and webhook secrets on the host.
Do not ship the authorization helper with a secret in a browser bundle, mobile
app or public proxy. The data client and verification primitives compile for
Web Crypto/ES2022; browser networking/CORS and mobile OAuth are not validated.

```js
import {
  createStravaTransport,
  createStravaAuthorization,
  createStravaClient,
} from 'health-codec/cloud/strava';

const transport = createStravaTransport();
const auth = createStravaAuthorization({
  request: transport.request,
  clientId: process.env.STRAVA_CLIENT_ID,
  clientSecret: process.env.STRAVA_CLIENT_SECRET,
  redirectUri: 'https://your-registered-host.example/strava/callback',
});
// Bind this flow to the signed-in host user/session. Store flow.state there;
// compare it before calling complete. Never accept a callback for another user.
const flow = auth.begin({ scopes: ['read', 'activity:read'] });
// Redirect that user to flow.url. In their authenticated callback handler:
// const credential = await auth.complete(actualCallbackUrl);
// Encrypt/save credentials atomically in a host-only credential store.
// const client = createStravaClient({request: transport.request, credential});
// const firstPage = await client.activities({page: 1, perPage: 30});
// Render only to the authenticated owner; enforce host retention/deletion policy.
```

The runnable [synthetic example](../../../examples/strava.mjs) uses real built modules and
the bounded transport with an in-process fake fetch. It opens no server, makes no
network requests, writes no files and requires no keys:
`node examples/strava.mjs` after a build.

## Authorization and credentials

The five accepted grants are `read`, `read_all`, `profile:read_all`,
`activity:read`, `activity:read_all`. Request the narrow subset needed. Write
grants are deliberately rejected. The client checks its local ceiling; Strava
still decides actual visibility, subscription and application entitlements.

`begin({scopes, expectedAthleteId?, approvalPrompt?})` creates a 256-bit state
with a ten-minute lifetime. At most 32 outstanding flows exist per helper.
State is in memory and is lost on restart. Use session affinity and bind each
flow to its authenticated host user; there is no cross-process flow store.
The helper alone does not provide host authentication, CSRF cookies or login UI.
`expectedAthleteId` adds an explicit subject check when known. `complete(url)`
checks the exact configured callback origin/path, rejects duplicate security
parameters, consumes state once, checks callback and token scope ceilings,
requires the current documented token `scope`, and independently reads `/athlete`
to confirm the token's exact subject. The athlete profile is not kept in credentials.

The [documented confidential OAuth contract](https://developers.strava.com/docs/authentication/)
does not advertise PKCE parameters. This helper implements that host-only flow,
without claiming PKCE support. HTTPS callbacks are required except literal local
development hosts; query strings/fragments/userinfo are rejected. Native app OAuth,
custom schemes and automatic public-client fallback are excluded.

`StravaCredential` contains only `accessToken`, `refreshToken`, `expiresAtMs`,
decimal-string `athleteId` and the confirmed `scopes`. Expiry uses the earlier of
the returned absolute expiry and relative lifetime; clients refuse expired grants.
`auth.refresh(previous)` returns a replacement without changing a live client.
It accepts unchanged tokens and retains the prior scope ceiling when refresh
omits scope. The host must serialize refresh per account, atomically save the
returned grant **before subsequent reads**, then construct a new client. Do not
blindly retry an uncertain refresh or replay an older refresh token. No hidden
refresh retries, credential store or rotation locks are supplied by this module.

`auth.revoke(token, 'access_token' | 'refresh_token'?)` explicitly calls the
current `/oauth/revoke` endpoint with HTTP Basic app authentication and a form
body token. Empty HTTP 200 is accepted. The older `/oauth/deauthorize` is audited
as superseded, not used as an automatic fallback. Stop reads and erase host
credentials/cached data on disconnect regardless of transient revocation failure;
any later remote retry must be an explicitly secured host operation.

## All implemented data operations

Methods return provider-preserving JSON, or raw GPX/TCX text. No units are
converted, sample times synthesized, gaps filled or summary values derived.
Numeric integer IDs outside JS's safe range remain decimal strings. Pass IDs as
strings; unsafe numeric arguments fail. New unknown JSON fields remain intact.

| Client method | Surface / relevant data | Local access and ownership checks |
| --- | --- | --- |
| `athlete()` | Own profile, preferences, equipment inventory and available body/profile fields | Exact credential athlete ID |
| `stats()` | Own activity totals, distances, durations, elevation and totals windows | `read` or `read_all`; only credential athlete ID in URL |
| `zones()` | Athlete-defined HR and power zone definitions | `profile:read_all` |
| `activities({before?, after?, page?, perPage?})` | Summaries, source/device flags, sport, clocks, HR/power/cadence/energy, privacy and geometry where supplied | Activity read grant; every row belongs to credential athlete |
| `activity(id, includeAllEfforts = false)` | Full detail, available splits/laps/segment efforts, tags, equipment, photos/map/attribution fields | Activity read grant; returned activity ID and athlete verified |
| `laps(id)` | Lap timing, distance, speed, HR/power/cadence and index fields | Fresh owned-activity check, then each lap owner |
| `activityZones(id)` | Reported zone distributions and sensor flags | Subscriber opt-in plus fresh owned-activity check |
| `activityStreams(id, keys)` | Requested activity series | Fresh owned-activity check |
| `starredSegments({page?, perPage?})` | Own starred segment list | `read` or `read_all` |
| `segment(id)` | Segment geometry/elevation/grade and available athlete-specific metadata | `read` or `read_all`; response segment ID |
| `segmentStreams(id, keys)` | Segment distance/coordinates/altitude | `read` or `read_all`; those three keys only |
| `segmentEfforts({segmentId, startDateLocal?, endDateLocal?, perPage?})` | Own efforts for one segment | Subscriber opt-in, activity grant, each owner |
| `segmentEffort(id)` | One own effort, timings and parent activity/segment | Subscriber opt-in, activity grant, response ID and owner |
| `segmentEffortStreams(id, keys)` | Own effort series | `read_all`, subscriber/activity checks, fresh owned effort |
| `gear(id)` | Own bike/shoe details, distance and equipment metadata | `profile:read_all`; own detailed profile inventory proves membership first |
| `routes({page?, perPage?})` | Own routes, paths, distance/elevation, waypoints and sport metadata | `read` or `read_all`; credential athlete URL and each owner |
| `route(id)` | Own route details | `read` or `read_all`; response ID and owner |
| `routeStreams(id)` | Route series in the original returned shape | Fresh owned-route check |
| `routeGPX(id)` / `routeTCX(id)` | Two distinct bounded, on-demand route export operations | Fresh owned-route check; opaque XML text, no XML entity parsing or bulk export loop |

`allowSubscriberEndpoints: true` explicitly enables calls which may require the
athlete's subscription. It does not confer an entitlement. `read_all` is still
needed for private routes/segments; `activity:read_all` for Only You activities and
privacy-zone data. Gear deliberately requires the detailed profile even though the
raw gear route has no documented owner field. No persistent ownership cache is
kept; child calls spend an extra parent request to prove the current owner.

The eleven activity/effort stream selectors are `time`, `distance`, `latlng`,
`altitude`, `velocity_smooth`, `heartrate`, `cadence`, `watts`, `temp`, `moving`,
`grade_smooth`. Retain each stream's `data`, `series_type`, `resolution` and
`original_size`. JSON arrays and keyed stream objects are both returned unchanged.
Series can have different availability and resolution. Use returned `time` values
when appropriate; do not assume a fixed sample rate or identical index domains.
Typical reference units are seconds, metres, metres/second, degrees, bpm, rpm,
watts, Celsius and percent; retain activity fields' own semantics (including
sport-dependent cadence and workout energy) rather than globally rescaling them.

This is not live watch/PPG/ECG/EEG/EMG acquisition or a beat-interval HRV source.
No standalone sleep, stress/recovery, glucose, nutrition, medical/device diagnostic
log or continuous daily sensor API is established by this catalog. Comments,
kudos, club feeds/details and segment exploration are outside this own-health
scope. Upload status requires a write grant and is excluded along with all five
write operations. All exclusions and every public response model are inventoried.

## Pagination, limits and polling

Each method makes one explicitly requested page/object, plus documented ownership
checks. Defaults: page 1, page size 30, maximum 200. Activities use epoch-second
`before`/`after`; segment-effort bounds are local ISO date-time strings preserved
without UTC conversion. Pagination is not a snapshot and no synthetic cursor is
invented. Efforts expose no page parameter in the public contract. Split a known
needed window deliberately if its one-page result is truncated; this module does
not start a background backfill or harvest loop. Laps allow up to 10,000 rows
within the byte cap. Activity edits/deletions can happen outside a time filter.

The [rate-limit reference](https://developers.strava.com/docs/rate-limits/) currently
lists default read budgets of 100/15 minutes and 1,000/day and overall budgets of
200/15 minutes and 2,000/day. Windows reset at natural quarter hours and UTC
midnight. New apps start at one athlete; capacity and increased limits depend on
the application's dashboard/review, not this package.

`createStravaTransport()` is single-flight with no queue and no retries. It counts
every call conservatively against the read budget, including control calls.
Successful and failed responses can close the gate using both overall and read
header pairs. `stravaRetryAt(headers, nowMs, status?)` computes a retry deadline;
429 without reset information waits until the next quarter hour, with longer
header/Retry-After deadlines taking precedence. No waiting timer or busy loop is
started. A 403/subscription failure is not retried as a lesser privacy scope.

Transport limits: 15 seconds per request/body by default (10 ms–120 s configurable),
1 MiB response cap (up to 4 MiB), at most 65,536 body chunks, fixed HTTPS origin and only implemented routes,
no redirects/cookies/cache, strict UTF-8/JSON, discarded error bodies and sanitized
`CloudError` codes/status/deadlines. Only content type and rate headers escape.
`close()` aborts its active request; client `close()` suppresses late delivery but
does not abort a custom shared request hook. There is no unbounded pending queue.

A custom `request: CloudContext['request']` may replace this transport. The host
then owns all byte/deadline, route, authorization, rate and no-log guarantees.
The built-in quota counters are per transport/in memory, not a distributed app
reservation. Reuse the transport; multi-host apps need shared app-wide reservation
in the supplied hook. Do not multiplex credentials across unrelated applications.
No health data is routed through the existing durable engine to achieve this.

## Webhooks, privacy and deletion

[The primary webhook example](https://developers.strava.com/docs/webhookexample/)
now documents a timestamped `X-Strava-Signature` HMAC. `verifyStravaWebhook({body,
signature, signingSecret, nowMs, subscriptionId, expectedAthleteId})` verifies the
**exact bytes before JSON parsing**, checks a 300-second timestamp window and
expected subscription/owner, preserves exact IDs and raw updates, and returns a
stable event hash, time and action. Maximum body 16 KiB; canonicalization bounds
depth/node counts. Newly signed/reordered identical events get the same identity.
The separate POST signing secret's provisioning is not established by the public
subscription reference; obtain the actual app setup before live deployment. Do
not substitute the OAuth secret or GET verify token, and do not accept unsigned
POSTs as trusted events merely because they came to an obscure URL.

The host must deduplicate verified event IDs, enforce per-object event order and
host user authorization, and keep the acknowledgement path under two seconds.
The verifier does not start durable jobs or execute deletion callbacks. Actions:

- `refresh-activity`: fetch that owned object only if still needed; remove old
  cached values if unavailable or access is lost.
- `evict-activity`: immediately stop displaying and remove cached object/children.
  Deletes and any privacy-change update take this conservative path.
- `purge-account`: stop requests and remove credentials, browser state and all host
  copies/derived values for that athlete. Deauthorization is not a request to poll.
- `athlete-update`: invalidate any cached profile and recheck grants only through
  the authenticated host workflow if appropriate.

The main [webhook guide](https://developers.strava.com/docs/webhooks/) describes
activity create/update/delete, privacy-driven create/delete changes and athlete
revocation, with one app subscription covering consenting athletes. Delivery can
retry; signature freshness alone is not deduplication or deletion ordering. A
short-lived event watermark/dedupe facility must obey the host retention policy.
Do not archive full webhook payloads as permanent health logs.

`stravaWebhookChallenge(URLSearchParams, expectedVerifyToken)` verifies the GET
subscription handshake and returns the JSON challenge. Send that JSON promptly;
it does not authenticate POST events. `createStravaSubscriptionClient({request,
clientId, clientSecret})` exposes explicit `list()`, `create(httpsCallbackUrl,
verifyToken)` and `delete(id)` only. GET/DELETE app credentials must be query
parameters in the current public subscription contract: redact complete URLs in
host/network/access logs. Creation uses a form body. Nothing is subscribed or
unsubscribed automatically.

## Validation and known gaps

Thirty new synthetic checks cover all twenty read routes, declared channels,
unknown fields/exact IDs, ownership/scopes, subscriber gating, code state,
rotation/revocation, signed raw event tampering/freshness/privacy/deletions,
subscription control, actual Web Streams byte/deadline cancellation, quota windows
and error redaction. Strict declarations and public import consumers compile.

Live authorization, token response fields, app-specific scope/subscription access,
signed delivery/key provisioning, query-secret administration, exports, actual
Strava HTTP behavior and device-generated streams remain unverified. This module
does not claim permission to ship a general health aggregator using Strava data.
The [full audit](../../../evidence/coverage/strava-coverage.json) records source mismatches: omitted route ID
parameter, keyed-stream response examples and scope/callback differences. Fix
those against the real approved app contract before changing strict defaults.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Cloud request · Core · stravaDevice

`health-codec/api/sources/strava` · [Type declarations](../../../dist/integrations/strava/device.d.ts) · [Client types](../../../dist/cloud/strava.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createStravaClient(clientOptions)` | The client to pass to `stravaDevice`. |
| `stravaDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `athlete`, `stats`, `zones`, `activities`, `activity`, `laps`, `activityZones`, `activityStreams`, `starredSegments`, `segment`, `segmentStreams`, `segmentEfforts`, `segmentEffort`, `segmentEffortStreams`, `gear`, `routes`, `route`, `routeStreams`, `routeGPX`, `routeTCX`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createStravaClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof stravaDevice>;
type ClientOptions = Parameters<typeof createStravaClient>[0];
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
