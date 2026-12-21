# Ridewithgps

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/RIDEWITHGPS.md) · [API reference and types](#api-reference-and-types)

**Inspect a ride and its saved sensor readings.** Use a permitted Ride with GPS account or a supported activity export.

**External resources** · [Ride with GPS API](https://ridewithgps.com/api/v1/openapi.yaml)

<details>
<summary>Supported formats and testing limits</summary>

REST, recorded streams, exports, Basic/OAuth and hints

Typed/polling/storage/signature fixtures checked. Actual user/org account, scopes and device exports pending.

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

### Activity · Cloud request · `rideWithGpsDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/health-services/RIDEWITHGPS.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `authentication`. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { rideWithGpsDevice } from 'health-codec/api/sources/ridewithgps';
import {
  createRideWithGpsDataClient,
} from 'health-codec/cloud/ridewithgps';

export async function runSensor({ clientOptions, request }) {
  const client = createRideWithGpsDataClient(clientOptions);
  const sensor = rideWithGpsDevice(client);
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

**What you should see** · The console shows the reading under `activity`. Look for `trips`, `meta`. The connection closes after the read.

To try events, change `device.getActivity(request)` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Activity | `device.getActivity()` | `result.data.activity` | `trips`, `meta` |
| Events | `device.getEvents()` | `result.data.events` | `events`, `meta` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | See format below |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `read`, `user`, `sync`, `task` |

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
  events: undefined,
});

console.log(batch.results.activity);
console.log(batch.results.events);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `rideWithGpsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `ridewithgps`. [Full guide](../../../docs/health-services/RIDEWITHGPS.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-ridewithgps.ts](cloud/expected-ridewithgps.ts), [ridewithgps-routes.ts](cloud/ridewithgps-routes.ts), [ridewithgps.ts](cloud/ridewithgps.ts), [device.ts](device.ts) | `health-codec/cloud/ridewithgps` |

Common handles: [rideWithGpsDevice](device.ts) (`health-codec/api/sources/ridewithgps`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Ride with GPS

Independent module: `health-codec/cloud/ridewithgps`. Zero third-party runtime
dependencies; no imports or wrappers from the earlier acquisition packages. JSON,
OAuth and HMAC primitives work in browser-capable runtimes; durable polling uses
the existing host coordinator and encrypted SQLite worker. Importing the module
does not connect, poll, upload a track, modify a route or send a message.

## Coverage and reference audit

Reviewed **2026-10-21** against the official [OpenAPI specification](https://ridewithgps.com/api/v1/openapi.yaml),
[overview](https://ridewithgps.com/api/v1/doc),
[authentication](https://ridewithgps.com/api/v1/doc/authentication),
[sync/webhook guidance](https://ridewithgps.com/api/v1/doc/webhooks),
[track-point reference](https://ridewithgps.com/api/v1/doc/reference/track_points),
[route/trip reference](https://ridewithgps.com/api/v1/doc/reference/routes_and_trips)
and [API terms](https://ridewithgps.com/api/v1/doc/terms).

[ridewithgps-coverage.json](../../../evidence/coverage/ridewithgps-coverage.json) inventories all **61 schema
operations across 34 paths**, **41 schemas / 405 schema field entries**, referenced
and inline responses, parameters, request bodies, exclusions and three additional
OAuth operations. `allOf` references retain their schema names rather than
recursively duplicating the same fields. The source YAML checksum is recorded.

**24 reads** are implemented: **22 JSON operations** and **two export endpoints**,
each supporting four formats. The frozen `rideWithGpsRoutes` registry enumerates
them, and `RideWithGpsParameters` gives individual operation parameter types.

| Resource | Coverage |
| --- | --- |
| Identity | Current authenticated user |
| Routes | Owned library pagination/filtering, archived routes, exact full route, track points, course cues, POIs and simplified polyline |
| Recorded trips | Owned library pagination/filtering, stationary activities, exact full trip, sensor points, device/gear/source fields and simplified polyline |
| Synchronization | Authenticated change feed with server watermark, created/updated/deleted and pin membership actions |
| Libraries | Collections, exact collection and pinned collection, retaining nested resource authors |
| Calendar | Accessible event list and exact event, dates/timezone, attached routes and owner-authorized participants |
| Organization content | Experiences, exact experience, guide pages, published-package metadata and POIs; explicit opt-in and actual entitlements required |
| Task status/logs | Existing task status, asset items and diagnostic errors/codes; no upload or task creation |
| Files | Route GPX/TCX/FIT/KML and recorded-trip GPX/TCX/FIT/KML, explicit bounded opaque bytes |

Seven GETs remain separate management/communication capabilities: club members,
experience access codes, guest contact/access directories and guest messages.
All 30 non-GET schema operations are inventoried but excluded from this read
adapter, including uploads, edits, deletes, publishing, invitations, messages and
password-based token creation. OAuth revocation is exposed as a distinct explicit
account-control function. No remote message, membership or sharing action runs.

## Authentication, identity and permissions

Create an API client in Ride with GPS developer settings. For single-user or
organization use, supply an existing authentication token from the account's API
client setup. **Basic is `base64(api_key + ':' + auth_token)`**: the username is the
actual API key, unlike Intervals.icu's literal `API_KEY`. OAuth uses a Bearer token.
No key/token is placed in a URL by the authentication helpers.

```js
import { createRideWithGpsProvider } from 'health-codec/cloud/ridewithgps';

const provider = createRideWithGpsProvider({
  authentication: { kind: 'personal-token', apiKey: apiKeyFromHostStore },
});
// Register in createCloudEngine({providers: [provider], store, authorize, ...}).
await engine.link({
  principalId,
  target: {
    id: accountId,
    providerId: 'ridewithgps',
    environment: 'production',
    ownerId,
    targetUserId,
    providerUserId: expectedRideWithGpsUserId,
  },
  credential: {
    kind: 'personal-token',
    accessToken: authTokenFromHostStore,
    scopes: ['user'],
  },
});
await engine.enqueue({ principalId, accountId, metric: 'trips' });
await engine.runDue();
```

`GET /api/v1/users/current.json` proves the subject at link. The expected upstream
ID can be omitted when linking an account whose current identity is not yet known;
the verified returned subject is then bound by the coordinator. Host `ownerId` and
`targetUserId` remain separate ownership/participant identifiers. An organization
token grants that organization's API access; it does not establish access to all
members' personal sensor history. Drive/task sharing does not share this grant.

Multi-user applications use a confidential OAuth app:

```js
const provider = createRideWithGpsProvider({
  authentication: {
    kind: 'oauth2',
    clientId,
    clientSecret,
    redirectUri: 'https://host.example/callback',
  },
});
// Use engine.beginAuthorization / engine.completeAuthorization for one-use state.
```

The fixed documented grant scope is **`user`**, which is broader than this
adapter's read-only behavior. No fictional upstream read scopes are assigned.
Authorization omits a custom scope parameter as the current guide does. Code
exchange is JSON to `/oauth/token.json`, verifies Bearer type/scope/returned
`user_id`, seals the credential, and checks that ID against the current user.
State and S256 are sent and the retained verifier is required locally. **The
upstream guide does not advertise PKCE or demonstrate state echo; actual server
support/enforcement is unverified.** There is no retry without state/S256 and no
browser-public-client claim. Keep client secrets on the host.

No refresh/expiry lifecycle appears in the current token contract. No refresh
method or expiry is invented; unexpected expiry/refresh fields fail explicitly
until that lifecycle is implemented. HMAC-sealed grant metadata binds app,
redirect, token, scopes and user identity, preventing a stored metadata edit from
granting access. 401 requires reconnect; 403 blocks the request. Basic auth-token
creation through email/password is not implemented; keep credentials out of chat
and configure them through the host's secure store.

## Direct object-tree client

```js
import { createRideWithGpsDataClient } from 'health-codec/cloud/ridewithgps';

const client = createRideWithGpsDataClient({
  request: boundedHostRequest,
  authentication: { kind: 'oauth2', accessToken },
  providerUserId: verifiedUserId,
});
const trips = await client.trips.list({
  page: 1,
  page_size: 50,
  stationary: 'false',
});
const fullTrip = await client.trips.get(tripId);
const fullRoute = await client.routes.get(routeId);
const geometry = await client.routes.polyline(routeId);
const pins = await client.collections.pinned();
const events = await client.events.list({ archived: 'true' });
const changes = await client.sync(lastServerWatermark, 'routes,trips');
const task = await client.task(existingTaskId);
const raw = await client.read('getTrip', { id: tripId }); // {data, headers}
```

Convenience methods return complete JSON envelopes, including unknown future
fields and metadata. Generic `read` returns `{data, headers}`. `boundedHostRequest`
must satisfy [CloudContext.request](../../../docs/api/CLOUD.md): fixed HTTPS origin, no redirects or
cookies, account/app authorization and quotas, bounded bytes/nodes/depth/deadline,
and lossless JSON integers. The coordinator supplies those controls. Direct
clients deliberately have no hidden unbounded `fetch`.

IDs may be exact decimal strings; unsafe Number IDs are rejected. Query parameter
names match the reference. Pagination is 20–200 records; min/max filters reject
reversed bounds. Unknown operation names, arbitrary URLs, unknown parameters,
traversal IDs and malformed dates are rejected before requests. The guide describes
organization visibilities `members_only` / `managers_only` omitted from the shared
filter enum; the local registry includes them, while actual filter acceptance is
still subject to upstream validation.

The default asset policy is **owned**. Exact trips, routes, collections, events
and tasks require a matching verified `providerUserId` and resource `user_id`.
Polyline reads first check the corresponding full parent and then verify the
polyline's parent type/ID. Lists can contain accessible event/collection metadata
with other authors; the polling provider imports only owned outer resources.
Nested pinned/library authors are preserved without becoming participant owners.

For an explicitly authorized shared/public route workflow, a host can construct
a separate client with `assetAccess: 'visible'`. Exact privacy-code parameters
remain available through generic reads. This uses the upstream account's actual
visibility permissions, not a workaround. It is never enabled by an item URL,
callback or foreign pinned author. The durable provider always uses owned mode;
tasks always require the connected owner.

`organizationContent: true` additionally enables experiences/POIs. Their API is
organization/entitlement scoped; experiences lack a returned owner ID, so actual
upstream organization permission checks remain essential. Guide/package children
are checked against their requested `experience_id`. Package responses are build
metadata, not downloaded archives. Guide text, blocks, photo/link/route references
and PDF file metadata remain inert; no referenced page, image or script is opened.

## Polling and efficient synchronization

Six default branches: `profile`, `pinned`, `routes`, `trips`, `collections`,
`events`. Organization opt-in adds `experiences` and `points-of-interest`.
Routes/trips contain full detail including tracks; the provider does not claim
that list summaries contain sensor samples. Polylines, task diagnostics, guides,
package histories and files remain explicit direct reads.

Defaults: one-hour minimum cycle, weekly full reconciliation, 50 records per
collection page, 10,000 page reads per cycle, five-minute sync overlap and at most
200 sync notifications per response. Host overrides are bounded; `maxSyncChanges`
can be increased to 250 within the durable cursor limit. One provider job runs at
a time. No polling starts until the host enqueues/schedules and runs the engine.

Initial route/trip acquisition:

1. Request sync near the host's current time minus overlap and retain its returned
   **`meta.rwgps_datetime` server anchor**. Initial account history is still empty;
   the following baseline supplies the current library.
2. Paginate the owned library, queueing one exact full detail per durable step.
   Routes include separate active and archived passes. Events/experiences also
   include separate archived passes where applicable.
3. Request sync from the anchor minus overlap immediately after the baseline,
   catching changes made while pages/details were being acquired.
4. Re-fetch each changed owned item from its fixed endpoint; advance the watermark
   only after all pending work commits.

Later route/trip cycles use the last committed **server** watermark minus overlap.
They read only the incremental sync response and the changed exact objects.
Repeated notifications for an ID coalesce into one fetch. A periodic full scan
keeps the previous watermark and then replays changes since it, rather than
skipping edits made during the scan. Retry/restart resumes the saved pending ID
without repeating discovery. Other branches reconcile their paginated/snapshot
content because the documented change feed covers routes/trips, not every resource.

Numeric pages and fixed endpoints are reconstructed locally. `next_page_url`,
`next_sync_url`, callback `item_url`, photos and asset URLs are never followed.
Pagination metadata is validated when supplied; the collection schema omits it,
so a bounded full-page/next-page fallback is supported. Duplicate IDs, repeated
pages, invalid metadata, regressing watermarks and configured caps fail visibly.
The guide's general HTTP namespace and older unversioned callback URLs do not
change the fixed `https://ridewithgps.com/api/v1` request origin.

**The sync endpoint has no documented pagination.** An oversized incremental
backlog fails with `capacity` before a watermark advances; items are not dropped.
An exceptionally large initial sync anchor response is also subject to host
response limits. Hosts with larger libraries/backlogs can use controlled direct
reads and their own durable bounded work queue, then explicitly establish a new
baseline/account generation after handling the history they need. This adapter
does not silently reset an old checkpoint to bypass a failed backlog. Accurate
host time is needed for the initial near-current anchor request; live behavior
with clock skew is unverified.

Pin actions are membership changes, not original-asset deletion. Foreign pinned
owners never trigger automatic physiology downloads. Collection snapshots retain
membership and source owner metadata; the snapshot is authoritative only for what
that authenticated request returned. Missing rows during a full scan do not
delete historical records. Exact rechecks are available for list-backed branches:

```js
await engine.enqueueObject({
  principalId,
  accountId,
  metric: 'trips',
  objectId: tripId,
});
```

Only a fresh authenticated exact 404 produces a tombstone, meaning the item is no
longer available at that owned endpoint; it cannot always distinguish deletion
from lost access. A callback/sync `deleted` claim alone cannot delete a record.
403 and foreign-owner responses never become tombstones. Object rechecks retain
the history cursor, obey host policy/minimum intervals, and reuse the shared
coalescing/capacity/generation/version fencing. Local purge fences in-flight data.

## Sensor fields, native units, clocks and limits

Trip points retain `x/y` coordinates, `d/e` distance/elevation, `t` time, `s` speed,
`T` temperature, `h` HR, `c` cadence, `p` power, `pb` power balance, `lap`,
exclude-from-metrics `k` and user-modified `m`. Route points retain surface/highway
`S/R`. Course cues retain index/type/text/edited fields. Unknown fields, nulls,
zeroes, irregular/duplicate timestamps, privacy-zone null coordinates, gear,
recording-device, native activity/FIT sport codes, quality and source context
survive. No interpolation, filtering, normalization or unit conversion occurs.

`rideWithGpsTrackUnits` exposes the documented distinctions: distance/elevation
metres, trip-point `t` **Unix seconds**, speed **km/h**, temperature Celsius, HR bpm,
cadence rpm and power watts. Course-point `t` is a **cue string**, not a timestamp.
Durations/moving time are seconds. Calories remain the source's documented
`calories` field; no extra interpretation is imposed. The prose uses
`is_stationary` while the schema uses `stationary`; either raw field is retained
without renaming. Planned-route samples are geometry, not recorded physiology.

An explicitly zoned `departed_at` can populate `observedTimeMs`; `time_zone` and
the original timestamp are preserved. Event dates/times and creation/update times
are not recast as physiological observations. The vendor describes historical
device points at best around 1 Hz; this module makes no universal cadence or
browser-live-stream guarantee. Raw EEG/EMG/PPG, beat-to-beat RR, sleep, glucose and
vendor diagnostic-device logs are not advertised by this reference. Existing task
diagnostic errors are available via `client.task` without creating a task.

The shared engine defaults to 1 MiB responses (configurable to 4 MiB) and a 65,536
JSON-node limit. **Long/high-field-count tracks can exceed these bounds.** They
fail visibly; points are never trimmed or replaced with a summary. For larger
data use a deliberately bounded direct transport or an explicit FIT export and
the independent FIT worker. This adapter does not add a fake track-pagination API,
cache a huge track in a cursor, or repeatedly refetch each chunk of a long track.
Runtime acquisition has no charting dependency; use
uplot-webgpu separately if presenting acquired data.

Known credential/access fields are removed recursively before JSON is returned or
stored: `api_key`, `auth_token`, `access_token`, `refresh_token`, `client_secret`,
`password`, `privacy_code`, `guest_code`, `guide_code`, `invite_url`. Known secret
query parameters are also removed from absolute HTTP(S) URLs in returned JSON.
`rideWithGpsRedactedKeys` exposes the field list. Other raw fields, including task
error `code`, stay intact. Credentials remain in the encrypted host grant store.

## Files, webhook security, quotas and lifecycle

```js
import { createRideWithGpsFileClient } from 'health-codec/cloud/ridewithgps';

const files = createRideWithGpsFileClient({
  ...clientOptions,
  requestBytes,
});
const fit = await files.download('trip', tripId, 'fit');
const cues = await files.download('route', routeId, 'tcx');
```

Every export first checks its current parent with the selected owned/visible
policy. The byte transport must enforce fixed HTTPS origin, no redirects/cookies,
authorization/quota and deadline/byte limits **before** buffering. Returned bytes
are checked and copied again. Default maximum is 8 MiB, configurable to 32 MiB.
The file client does not execute CSV/XML, expand archives, open media, trust a
server filename as a local path or automatically ingest/upload the result.

The official export guide distinguishes route FIT/TCX courses and recorded-trip
activities. Route cues can be placed ahead of turns according to subscription.
A trip's original unedited FIT can be returned when available; other files can
be generated. Privacy-zone behavior follows the authenticated viewer's actual
permissions. No byte-identical original, original quality or unhidden location
is promised for every export. A file 404 alone is not an activity tombstone.

`verifyRideWithGpsWebhook({body, headers, apiKey, clientSecret})` copies a maximum
64 KiB raw body before asynchronous work, checks the client header and verifies
the documented HMAC-SHA256 signature with Web Crypto. It returns body SHA256,
actor/owner/type/ID/action and cleaned collection context for at most 100
notifications. Request URLs in the body are ignored. Owned create/update/delete
actions require actor = owner; pin actions can have a different owner.

**Authenticity is not freshness:** the documented signed payload has no timestamp
or unique event ID. The helper returns `freshness: 'not-provided'` and
`authoritative: false`. No `provider.verifyWebhook` is registered as an
authoritative engine event. The host must bind known consenting accounts, apply
bounded durable replay/deduplication and rate controls, enqueue a sync or exact
authenticated recheck, and return HTTP200 promptly. The official guide expects
acknowledgment within one second and documents no retry mechanism, so regular
incremental reconciliation remains necessary. Replays can request rechecks; they
cannot insert health data or establish that an asset was deleted. Pin changes
should refresh the connected actor's pinned snapshot, not delete the author's data.

The September 2026 terms state no fixed upstream request quota and ask developers
to cache appropriately, prefer webhooks and back off. The default local budget is
60 requests/minute, 2,000/sliding day, 150 ms spacing and one concurrent job. These
are host limits, not a claim about vendor capacity. HTTP429 `Retry-After` uses the
shared durable gate. Direct JSON/file transports must enforce equivalent policy;
host logs can capture safe request IDs without persisting authentication headers.

`revokeRideWithGpsAccess({request, clientId, clientSecret, accessToken})` explicitly
POSTs JSON to `/oauth/revoke.json`. Coordinate this with local
`engine.disconnect`/`engine.purgeAccount` when the user removes their connection.
Local disconnect retains health records; an explicitly authorized purge removes
live rows and pending work. Neither silently invokes an upstream action. Basic
tokens are managed in the account's developer settings. Backups/WAL/external
exports and previously shared copies remain host retention responsibilities.

## Validation

**29 focused tests pass**, using synthetic wire responses and actual encrypted
SQLite workers. They cover Basic/OAuth and sealed identity, all polling branches,
server anchors/overlap, baseline edits, archives, exact changes, pin semantics,
pagination caps, retries/restarts, foreign ownership, HMAC/tampering/mutable-body
snapshots, quotas, export combinations, redaction, oversized tracks and purge races.
Strict ESM/public consumer declarations and the offline
[example](../../../examples/ridewithgps.mjs) pass with zero runtime dependencies.

```text
node --test tests/ridewithgps.test.mjs
node examples/ridewithgps.mjs
```

No real API client/account, OAuth/state/S256 acceptance, raw device track, actual
export, pagination/sync wire behavior, organization entitlement or webhook
delivery was validated. Public docs/schema were inspected; fixtures are not
captured hardware conformance data. Only focused tests were run this increment;
the prior full 553-test suite was not rerun. Nothing was published or connected
to automatic task-manager/Drive collection or sharing.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Cloud request · Core · rideWithGpsDevice

`health-codec/api/sources/ridewithgps` · [Type declarations](../../../dist/integrations/ridewithgps/device.d.ts) · [Client types](../../../dist/cloud/ridewithgps.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createRideWithGpsDataClient(clientOptions)` | The client to pass to `rideWithGpsDevice`. |
| `rideWithGpsDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity(request)` or `await device.getActivity()` | `result.data.activity` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `read`, `user`, `sync`, `task` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Driver = ReturnType<typeof rideWithGpsDevice>;

type SensorInputs = {
  clientOptions: Parameters<typeof createRideWithGpsDataClient>[0];
  request: Parameters<Driver['getActivity']>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof rideWithGpsDevice>;
type ClientOptions = Parameters<typeof createRideWithGpsDataClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getActivity']>;
type Reply = Awaited<ReturnType<Device['getActivity']>>;
type ActivityData = typeof result.data.activity;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'activity'
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
~~~

[Back to Health records and fitness services](../README.md#health-records-and-fitness-services) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
