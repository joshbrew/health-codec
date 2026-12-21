# Concept2

<!-- generated overview -->

[All drivers](../README.md) / [Health records and fitness services](../README.md#health-records-and-fitness-services) · [Detailed guide](../../../docs/health-services/CONCEPT2.md) · [API reference and types](#api-reference-and-types)

**List recorded rowing workouts and inspect a result.** Use a connected Logbook account or the supported workout exports.

**External resources** · [Developer portal](https://log.concept2.com/developers/home)

<details>
<summary>Supported formats and testing limits</summary>

Logbook REST, personal tokens/OAuth and CSV/FIT/TCX

Public catalogs read live. Private accounts, results, exports and hardware remain fixture-validated.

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

### Activity · Cloud request · `concept2Device`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/health-services/CONCEPT2.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `environment`, `request`, `accessToken`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { concept2Device } from 'health-codec/api/sources/concept2';
import { createConcept2DataClient } from 'health-codec/cloud/concept2';

export async function runSensor({ clientOptions }) {
  const client = createConcept2DataClient(clientOptions);
  const sensor = concept2Device(client);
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

**What you should see** · The console shows the reading under `activity`. Look for `data`, `meta`. The connection closes after the read.

To try profile or device status, change `device.getActivity()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Activity | `device.getActivity()` | `result.data.activity` | `data`, `meta` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `data` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `user`, `results`, `result`, `strokes` |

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

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `concept2Device`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `concept2`. [Full guide](../../../docs/health-services/CONCEPT2.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [concept2.ts](cloud/concept2.ts), [expected-concept2.ts](cloud/expected-concept2.ts), [device.ts](device.ts) | `health-codec/cloud/concept2` |

Common handles: [concept2Device](device.ts) (`health-codec/api/sources/concept2`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Concept2 Logbook

Reviewed **2026-10-21**. Independent `health-codec/cloud/concept2` implementation,
zero third-party runtime dependencies. All **11 published data GETs** are covered:
four private JSON routes, one CSV/FIT/TCX export route and six public challenge/event
routes. The full **23-operation** inventory includes OAuth and explicitly excluded
writes/account messages: [concept2-coverage.json](../../../evidence/coverage/concept2-coverage.json).

## Access and setup

Register the application through the [Concept2 developer portal](https://log.concept2.com/developers/home).
The [official reference](https://log.concept2.com/developers/documentation/) allows
read-only development against production. Writes require the development server
first and separate production approval; this implementation does no remote writes.
`environment: 'sandbox'` uses `https://log-dev.concept2.com`; `'production'` uses
`https://log.concept2.com`. Development data can be reset. Never substitute one
environment's account/credentials or result IDs for the other.

Two explicit authentication modes are available:

- `authentication: {kind: 'oauth2', clientId, clientSecret, redirectUri}` for a
  registered application's authorization-code/refresh flow.
- `authentication: {kind: 'personal-token'}` for the long-lived own-account bearer
  token generated under **Edit Profile → Applications → Concept2 Logbook API**.
  The API registration key/client identifier is not substituted for this token.

The separate public catalog client needs no bearer token. The library creates no
accounts, sends no reset/reminder email and never asks for a user's password.
Concept2's [terms](https://log.concept2.com/terms) distinguish user content from
other Logbook contents and require prior consent for commercial use of the latter.
Registration, permitted product use, consent, privacy and retention remain host
responsibilities; technical route coverage does not confer those rights.

```js
import { createConcept2Provider } from 'health-codec/cloud/concept2';
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';

const provider = createConcept2Provider({
  environment: 'production',
  authentication: { kind: 'personal-token' },
  scopes: ['user:read', 'results:read'],
});
const store = await createNodeCloudStore({
  path: hostConfig.absoluteDatabasePath,
  encryptionKey: hostSecrets.databaseKey32Bytes,
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  authorize: hostAuthorizationPolicy,
}); // caller, owner/participant, action,
// current consent and permitted use
const target = {
  id: 'own-concept2',
  providerId: 'concept2',
  environment: 'production',
  ownerId: signedInOwnerId,
  targetUserId: participantId,
};
await engine.link({
  principalId: signedInOwnerId,
  target,
  credential: {
    kind: 'personal-token',
    accessToken: hostSecrets.concept2PersonalToken,
    scopes: ['user:read', 'results:read'],
  },
});
await engine.schedule({
  principalId: signedInOwnerId,
  accountId: target.id,
  metric: 'results',
  everyMs: 3600000,
});
// engine.start() explicitly starts scheduling. Stop engine and close store at exit.
```

The runnable [offline example](../../../examples/concept2.mjs) uses built modules, synthetic
responses and a real encrypted in-memory SQLite worker. It reads all four branches,
rechecks one result and purges the fixture account. After building, run
`node examples/concept2.mjs`; no keys or real Logbook requests are used.

## OAuth, read capabilities and refresh

Request only `user:read` and, if needed, `results:read`. Write scopes are deliberately
excluded even though the upstream treats them as including read permission. An
omitted upstream scope can default to `results:write`, so the provider **always**
sends the explicit comma-separated read scope on authorization, token exchange
and refresh. It never relies on that earlier default.

OAuth uses the shared single-use ten-minute state transaction bound to the host
principal/account/redirect, a confidential host secret and S256 parameters. The
public Concept2 guide does not advertise PKCE; actual upstream acceptance and
enforcement remain unverified. There is no silent downgrade/retry without S256.
Use the separately documented personal-token route for an explicitly chosen
own-account integration; do not ship client secrets in browser/mobile bundles.
Native custom-scheme/public-client OAuth and password/client-credentials grants
are not implemented by this read adapter.

The published token example omits a scope response field. When it is omitted, the
provider retains only the explicit requested read ceiling and verifies access by
reading the protected own profile and, if claimed, one result page. An empty
successful result page is valid proof of endpoint access, not of any workout.
If token scope is returned it must be a known subset, and resource access is still
checked. A denied read fails linking/verification; it never grants write access or
silently promotes scopes. Subject comes from authenticated `/api/users/me` and is
compared to the expected provider subject when supplied. All returned result owners
must match that verified subject.

Actual `expires_in` determines access lifetime. Refresh uses the latest stored
refresh token and the original/current narrower read ceiling. The replacement is
encrypted and saved before identity/read-access verification; throttled verification
resumes the new grant without refreshing twice. Missing replacement refresh token
or uncertain refresh failure requires reauthorization. The one-year refresh lifetime
described by the guide is not fabricated into an unreturned expiry timestamp.
Personal tokens have no invented refresh operation and do not require app secrets.

Host-secret HMAC binds OAuth token strings, expiry, scopes, app, environment and
grant metadata. Caller-edited capability/expiry metadata fails verification. The
host's encrypted credential store and owner/participant policy are independent
controls. A Drive/task share cannot authorize access to another Logbook account.

## Every read method

`createConcept2DataClient({environment, request, accessToken, providerUserId?,
metadataHeaders?})` returns full JSON envelopes, including `meta` and unknown
fields. All private paths use `/api/users/me`, never a caller-selected user path.
The host request hook owns authorization, exact origin, quotas, error redaction,
bytes and deadlines. Supplying the verified subject checks profile/result owners.

| Method | Route | Behavior |
| --- | --- | --- |
| `user()` | `GET /api/users/me` | Profile/privacy, optional/age-restricted fields preserved |
| `results({page?, number?, from?, to?, type?, updatedAfter?})` | `GET /api/users/me/results` | Paginated raw results; all documented filters |
| `result(id, include?)` | `GET /api/users/me/results/:id` | Optional `['strokes', 'metadata', 'user']` inclusions |
| `strokes(id)` | `GET /api/users/me/results/:id/strokes` | Original stroke envelope/rows; no interval joining or sample synthesis |
| `files.download(id, 'csv' \| 'fit' \| 'tcx')` | `GET /api/users/me/results/:id/export/:type` | Explicit bounded export after authenticated parent/owner check |

Known machine filters are `rower`, `skierg`, `bike`, `dynamic`, `slides`, `paddle`,
`water`, `snow`, `rollerski`, `multierg`. Unknown future resource type values are
preserved rather than relabelled. `number` defaults to 50 and accepts 1–250 in the
direct private client; provider pages default to 25 with a local maximum of 100.
Date filters accept strict `YYYY-MM-DD` or `YYYY-MM-DD HH:mm:ss`, preserving the
calendar meaning. `updatedAfter` becomes the documented GMT `updated_after` field.

Optional outbound metadata headers are exactly `X-Client-Version`, `X-PM-Version`,
`X-Firmware-Version`, `X-Device`, `X-Device-OS`, `X-Device-OS-Version`,
`X-Erg-Model-Type`, `X-Other`. Only actual caller-supplied facts are sent; arbitrary
headers cannot override authorization. Returned monitor metadata remains raw,
including serial number, firmware, PM version, HR source and future fields. These
are source metadata, not a hardware diagnostics/log download service.

## Scheduled branches and native data semantics

The four independent metrics are `profile`, `results`, `result-details`, `strokes`.
They are defined without starting a timer. Default minimum cycle interval is one
hour; the host chooses which to schedule. Profile needs `user:read`; the other
three need both read capabilities. Detail reads request `metadata,user` and keep
the complete result object. Stroke records use the parent result ID and data
`{resultId, availability, response}`; `response` is the original stroke envelope.

Native data remains intact:

- Result `time`/`rest_time` are tenths of a second. Work/rest are separate for
  intervals; result/split distances are metres. Calories and watt-minutes remain
  their own quantities. No global rescaling or derived score is added.
- Stroke `t` is tenths of a second, `d` is decimetres, and `p` is tenths of a
  second per 500 m for RowErg/SkiErg or per 1,000 m for BikeErg. `spm` and `hr`
  retain their original values, including zero. Time/distance reset for intervals;
  repeated zeroes are not dropped or stitched into a fake continuous clock.
- Monitor-local `date` is the workout **end**, not start. `date_utc` provides an
  observed UTC timestamp only when actually present. Missing UTC/timezone stays
  missing; the machine's local date is never guessed into the host timezone.
- Split/interval trees, machine changes for MultiErg, targets, HR min/max/average/
  ending/rest/recovery, drag factor, stroke counts, verification/ranking, comments,
  privacy, source and metadata stay available. No claimed live PPG, beat intervals,
  HRV, electrical data, force curve or missing device channel is synthesized.

Integer IDs beyond JS's safe range stay decimal strings. Pass IDs as strings;
unsafe numeric arguments fail. Original nulls, zeroes, decimal/string fields,
quality/verification flags and all unknown JSON fields remain distinct. Scheduled
records carry provider/account/user, owner/participant and environment identity.
Direct clients preserve the whole envelope; scheduled resource records retain
the item data, while pagination is held in the cursor.

## Incremental polling, bounds and missing data

The initial cycle fetches available history (optionally constrained by
`historyStart`). Later cycles use the **previous cycle's start time** minus the
default five-minute overlap as `updated_after`. That watermark stays fixed through
pagination and exact-object jobs; it advances only after the cycle completes.
It catches old workouts edited after their original activity date without repeatedly
fetching all historical stroke arrays. A default 24-hour full reconciliation omits
the incremental filter; configure overlap/full cadence for real use and budgets.

Each collection page and each pending result/detail/stroke read is a separate
durable job step. Pending IDs survive retries. Cursors are bound to subject,
metric, app, environment and configuration. Repeated pages/wrong metadata and the
default 10,000-page scan cap fail visibly. Pagination uses validated numeric page
metadata and reconstructs fixed HTTPS URLs; response `links.next` is never followed
(the guide itself shows HTTP links). Missing pagination falls back to a bounded
next-page test. Inconsistent sample `count` values are not treated as proof of a
particular array length.

There is no stable snapshot or documented upper update bound. Overlap/full passes
reduce gaps from concurrent edits; an empty page or absent item is not proof of
deletion. Exact authenticated 404 is needed for a result tombstone. A stroke 404
is different: the parent is rechecked, and if it still exists the stroke record
becomes `availability: 'unavailable'` with null response. Only parent 404 confirms
that result was removed; 403 never becomes a deletion or weaker-scope retry.

The guide currently publishes no fixed rate quota. The default **local host
budget** is 60 requests/minute and 2,000/day with one concurrent job per account;
this is not a vendor guarantee. Configure shared budgets responsibly. Standard
429/Retry-After/backoff applies. No one-second polling or idle-token refresh loop
starts on import.

The shared engine defaults to 1 MiB per HTTP/page (up to 4 MiB), 65,536 JSON nodes,
depth 32 and 16 KiB cursors. A long stroke array may exceed those bounds; it fails
without clipping or invented pagination. A tested 12,000-row five-field response
exceeds the node cap. Use an explicitly controlled direct request hook for a
larger JSON response or an explicit CSV/FIT/TCX export, rather than repeatedly
retrying a blocked engine job. Monitor memory/size requirements at the host.

## Targeted rechecks and untrusted callbacks

New `engine.enqueueObject({principalId, accountId, metric, objectId})` asks an
opted-in provider to re-read **one** resource under current host `enqueue` policy.
For Concept2, `results`, `result-details` and `strokes` support it; profile does
not. It accepts no callback payload, event timestamp or deleted flag. Work goes
through the existing bounded encrypted queue, quotas, identity/scope checks and
version fencing, with the history cursor unchanged. Duplicate pending IDs coalesce;
a recheck honors the metric's minimum interval after a history checkpoint and may
wait until that due time. The host also rate-limits callback-triggered requests;
a newer request arriving in flight fences the old response. No webhook-event log
is created merely by a manual recheck. Custom stores must implement atomic
`CloudStoreOperations.enqueueObject`; providers must explicitly opt in via
`CloudMetric.objectReconciliation` and return one matching resource.

The official callback payloads are `result-added`, `result-updated`,
`result-deleted`. `parseConcept2WebhookHint(bytes)` parses at most 64 KiB and
returns the type/ID and, for add/update only, a **claimed** provider user ID. It
is tagged `authentication: 'none-documented'`, `authoritative: false`. Delete
payloads contain no owner. No shared token, HMAC, timestamp, retry contract or
subscription-management API is documented; none is invented. Generic
`engine.ingestWebhook` is disabled for this provider.

Use a host-controlled callback route with the actual approved portal setup. The
host must authenticate any protection available in that setup, bind to an already
authorized local account, rate-limit/coalesce hints and enqueue an authenticated
recheck for known relevant IDs. A claimed owner does not authorize account access.
Never fan a delete ID out across every connected user, execute a deletion from
the callback body, archive raw callback health data or display it as verified.
To remove related cached views, recheck the known result ID in each subscribed
metric; an authenticated missing result produces its tombstone. User withdrawal
requires stopping schedules and purging host data, not a callback inference.

## Files and public catalogs

`createConcept2FileClient({...dataClientOptions, requestBytes, maxResponseBytes?})`
checks the owned parent via the JSON hook, then calls the fixed own-result export
route through the explicit byte hook. This request **does** carry the Logbook
bearer token and must stay on the selected exact API origin with no redirects or
cookies. The host must enforce byte/deadline/quota bounds before buffering.
Returned bytes are copied into caller ownership; default cap 8 MiB, maximum 32 MiB.
An export 404 can mean no stroke data and must not be treated as result deletion.

FIT bytes can go to the independent [FIT reader/worker](../../../docs/files/FIT.md), imported explicitly
from `health-codec/files/fit` or `/worker`. Its raw wire/semantic limits still apply.
CSV is returned as bytes without spreadsheet execution; TCX is opaque XML bytes,
with no entity parsing. No format is automatically downloaded, charted or uploaded.

`createConcept2PublicClient({request, environment?})` exposes `all(pageOptions?)`,
`current(pageOptions?)`, `upcoming(days = 30, pageOptions?)`, `recent(days = 30,
pageOptions?)`, `season(year, pageOptions?)`, `events(year, pageOptions?)`. These
return `{data, raw}`: `data` is the item list, `raw` preserves the exact upstream
envelope/root, pagination and future fields. No authorization header, image fetch,
HTML execution or automatic catalog polling occurs.

All six production public URLs were read anonymously. Observed results: all 20
items with pagination (despite `number=1`), current an empty object, upcoming two,
recent one, season 2026 eighteen, events 2026 three. These counts are a dated smoke
check, not fixed test expectations. The client handles empty root `{}`/`[]`, keeps
the raw shape, and does not assume requested page size was honored. Public images,
links and descriptions are metadata; app use must respect applicable rights.

## Disconnect, exclusions and validation

No remote revoke-token API is documented. Users can manage connected applications
or personal tokens in Logbook settings. Locally, `engine.disconnect` stops access
but retains records; `engine.purgeAccount` separately requires host `purge` policy
and removes live account records, credentials, jobs, cursor and pending object work.
The host must also handle browser/downloaded/derived copies, backups/WAL/free-page
remnants and already-running link flows. No complete physical-erasure claim is made.

Account creation, profile/image changes, adding/bulk editing/deleting workouts,
irreversible stroke deletion, password grants and reset/reminder messages are
excluded, with fields still audited where needed to interpret reads. This module
does not implement a local PM BLE/USB control protocol or claim physical hardware
compatibility merely from the Logbook cloud's machine types.

**32 new synthetic checks** cover private reads, all catalog methods, all three
export formats, both auth modes/scope access checks, sealed durable rotation,
incremental cursors, pending retries, raw units/clocks/metadata, missing strokes,
large-response bounds and real SQLite object queue/capacity/version/purge races.
Strict ESM/declarations/public consumers and the offline example are checked.
Only the six public catalogs have live validation. Private tokens/OAuth/S256
acceptance, actual read scopes, stroke/export data, portal callbacks and physical
devices remain unverified. No private Concept2 credentials were supplied or used.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Cloud request · Core · concept2Device

`health-codec/api/sources/concept2` · [Type declarations](../../../dist/integrations/concept2/device.d.ts) · [Client types](../../../dist/cloud/concept2.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createConcept2DataClient(clientOptions)` | The client to pass to `concept2Device`. |
| `concept2Device(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `user`, `results`, `result`, `strokes` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createConcept2DataClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof concept2Device>;
type ClientOptions = Parameters<typeof createConcept2DataClient>[0];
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
