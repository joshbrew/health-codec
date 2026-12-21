# Nightscout

<!-- generated overview -->

[All drivers](../README.md) / [Home health and sleep](../README.md#home-health-and-sleep) · [Detailed guide](../../../docs/home-health/NIGHTSCOUT.md) · [API reference and types](#api-reference-and-types)

**Review glucose readings and events from a Nightscout site.** Use the site address and authorized session. Optional change notices tell your app when to refresh.

**External resources** · [Nightscout server](https://github.com/nightscout/cgm-remote-monitor/tree/c6a0d8ed65637bc90d3090e6e7a0f752041c57fd)

<details>
<summary>Supported formats and testing limits</summary>

User-owned REST plus optional Socket.IO hints

Typed incremental reads and actual local Socket.IO proof. Actual deployment, uploader, CGM and account acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read glucose once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Glucose · Cloud request · `nightscoutDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/home-health/NIGHTSCOUT.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `session`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nightscoutDevice } from 'health-codec/api/sources/nightscout';
import { createNightscoutDataClient } from 'health-codec/cloud/nightscout';

export async function runSensor({ clientOptions }) {
  const client = createNightscoutDataClient(clientOptions);
  const sensor = nightscoutDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getGlucose();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `glucose`. Look for `status`, `result`. The connection closes after the read.

To try events, change `device.getGlucose()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Glucose | `device.getGlucose()` | `result.data.glucose` | `status`, `result` |
| Events | `device.getEvents()` | `result.data.events` | `status`, `result` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `status`, `result` |
| Devices | `device.getDevices()` | `result.data.devices` | `status`, `result` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `search`, `get`, `history`, `historySinceHeader`, `version`, `status`, `lastModified` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getGlucose();
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  glucose: undefined,
  events: undefined,
});

console.log(batch.results.glucose);
console.log(batch.results.events);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `nightscoutDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `nightscout`. [Full guide](../../../docs/home-health/NIGHTSCOUT.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [expected-nightscout-v1.ts](cloud/expected-nightscout-v1.ts), [expected-nightscout-v3.ts](cloud/expected-nightscout-v3.ts), [nightscout-storage.ts](cloud/nightscout-storage.ts), [nightscout.ts](cloud/nightscout.ts), [device.ts](device.ts) | `health-codec/cloud/nightscout` |

Common handles: [nightscoutDevice](device.ts) (`health-codec/api/sources/nightscout`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## User-owned Nightscout

Independent read-only health acquisition for a host-approved Nightscout installation. Imports have no networking, timers or third-party runtime dependencies. Nothing uploads health data, edits treatments, changes a pump/loop or shares an account automatically.

```js
import { createNightscoutProvider } from 'health-codec/cloud/nightscout';

const provider = createNightscoutProvider({
  id: 'nightscout-family',
  serverUrl: trustedConfiguration.nightscoutUrl,
  collections: ['entries', 'treatments', 'devicestatus', 'profile', 'food'],
});
// Supply provider to createCloudEngine with an authorized owner/participant policy.
await engine.link({
  principalId: authenticatedOwner.id,
  target: {
    id: 'nightscout-account',
    providerId: provider.id,
    environment: 'production',
    ownerId: authenticatedOwner.id,
    targetUserId: consentingParticipant.id,
  },
  credential: {
    kind: 'personal-token',
    accessToken: secretStore.nightscoutReadSubjectToken,
    scopes: [
      'entries',
      'treatments',
      'devicestatus',
      'profile',
      'food',
    ].map((collection) => `api:${collection}:read`),
  },
});
await engine.schedule({
  principalId: authenticatedOwner.id,
  accountId: 'nightscout-account',
  metric: 'entries',
  everyMs: 300000,
});
// Explicit host scheduler start is required; see CLOUD.md for lifecycle and persistence.
```

The example above assumes a configured coordinator and host secret store. The runnable [offline example](../../../examples/nightscout.mjs) uses the actual encrypted SQLite worker and coordinator with synthetic responses, exercises all five collections, updates/deletes an entry, then purges all live records. Run `node examples/nightscout.mjs` after building. It makes no network requests or persistent health files.

## Reference and validation

Reviewed 2026-10-21 against Nightscout **15.0.9**, source commit [c6a0d8e](https://github.com/nightscout/cgm-remote-monitor/tree/c6a0d8ed65637bc90d3090e6e7a0f752041c57fd). The [machine audit](../../../evidence/coverage/nightscout-coverage.json) inventories all **29 operations** in the v1/v3 OpenAPI specifications, **52 schemas / 195 schema-property entries**, complete declared operation parameters/responses, plus additional food/activity, v2 derived/auth and Socket.IO protocol surfaces. Inline response schemas remain in operation definitions. Example credentials are omitted from this inventory. No Nightscout source code is bundled; its upstream license is AGPL-3.0.

Validation uses synthetic HTTP fixtures, the real encrypted SQLite worker and an actual Socket.IO **4.8.3** client/server pair on loopback, including a reverse-proxy mount path, partial grant and forced transport reconnect. A real Nightscout/MongoDB deployment, actual subject credentials, uploader/CGM data, browser CORS and production proxy configuration remain unvalidated. This is an acquisition API, not a direct Dexcom/Libre hardware integration or a clinical decision system.

## Credentials, identity and deployment

The owner creates a dedicated **security subject token** in Nightscout Admin Tools with only the selected `api:<collection>:read` permissions. This is the long-lived subject token, **not** `API_SECRET`, its SHA-1 hash, a Google token, an OAuth grant or a previously minted JWT. Do not put it in browser bundles, ordinary application config, logs or this package. A consenting owner can run an entirely local browser client, but a shared web app should hold credentials and polling on its authorized server.

Nightscout's documented exchange is `GET /api/v2/authorization/request/{accessToken}`. It returns a JWT, `sub`, `iat`, `exp` and permission groups. **The long-lived token appears in this documented request path: disable/redact URL logging at the HTTP client, proxies and server.** JWTs also embed sensitive subject material. The adapter sends only `Authorization: Bearer <JWT>` to health-data endpoints; it never adds a token query parameter. It caches the derived JWT in memory, mints again 30 seconds before expiry and coalesces concurrent mint requests. A data HTTP 401 permits one forced exchange and retry; failures retain sanitized error codes. No OAuth/refresh endpoint is invented. A mint still consumes the host request quota and job budget.

The provider has at most eight cached credential sessions and exposes `clearSessions()`. Clear it when the host disconnects/removes the provider, in addition to stopping any storage stream. No session persists a request function, abort signal or an expired job context. The coordinator encrypts the long-lived credential through its normal store. Remote revocation is an owner operation in Admin Tools; local `disconnect`/`purgeAccount` does not revoke a remote subject. Purge removes live rows, not backups, WAL copies, logs or host exports.

Nightscout exposes no patient identity endpoint. JWT `sub` names a security subject, which could represent a caregiver/uploader. The provider's `providerUserId` is `ns-` plus SHA-256 of the canonical installation URL **including its mount path**. The host must associate this installation with the consenting `targetUserId`; the hash does not prove patient ownership. Select a separate provider ID for each configured instance. Expected instance IDs can be generated with `nightscoutInstanceId(url)` and pinned in the link target.

At link, selected collections are probed independently with `limit=1`; 403/404 narrow the available scopes and no granted collection fails the link. Other failures are not hidden. `/status` is available as raw metadata, but is not a grant or patient-identity proof: the pinned implementation's `permsForCol` accesses `colName` while its caller iterates collection keys, so `apiPermissions` can be incomplete. Actual read probes determine this adapter's grant ceiling.

Only a trusted, host-approved **HTTPS** installation URL is accepted. Credentials, query strings, fragments, percent/dot path traversal and `/api` endpoint suffixes are rejected; optional installation mounts are supported. The host must enforce DNS/egress rules against SSRF before construction and during connection, since a public HTTPS hostname can resolve to private infrastructure. The coordinator allows the configured origin only, disables redirects/cookies and bounds deadlines/bodies. Never accept a server URL from an arbitrary callback, record, request or participant without the host's endpoint approval. `allowHttpLoopback:true` permits literal `127.0.0.1`/`[::1]` **only for local simulation**, not arbitrary HTTP or `localhost`.

## Data and units

| Polling collection | Retained content |
| --- | --- |
| `entries` | SGV/manual BG/calibration types, original dates/offsets, direction/noise, RSSI, filtered/unfiltered uploader fields, native units and unknown future properties |
| `treatments` | Carbs/protein/fat, insulin/bolus/duration/temp settings, events/notes/enteredBy, profile/target changes and original timing; read only |
| `devicestatus` | Dynamic uploader battery/status, pump battery/reservoir, OpenAPS/Loop diagnostics, device clocks, forecasts/flags and unknown nested fields |
| `profile` | Dynamic named profiles, timezone/units, basal/carb-ratio/sensitivity/target schedules and native local wall times |
| `food` | Portion/unit, carbs/protein/fat/fibre, **energy in kJ** per upstream schema, quick-pick metadata and native additions |

No field selection is applied during polling. Complete sanitized JSON documents and exact string identifiers are stored. Zero, null, booleans, quality values and duplicate observation clocks remain distinct. Core HTTP's lossless-integer mode retains oversized integer tokens as strings. Known credential keys and credential URL parameters are removed recursively; unknown log text is not guaranteed secret-free, so the host must still treat records/exports as private. Free text is never executed. Unknown native data isn't silently converted into a new health metric.

V3 `date` is a millisecond timestamp. `srvCreated`/`srvModified` are server lifecycle clocks; they are not physiological observation clocks. `created_at` retains its source ISO string; only explicitly zoned, parseable timestamps can supply a common observation clock. Unzoned local timestamps/profile schedules do not acquire an invented UTC zone. No SGV mmol/L↔mg/dL conversion, calibration, dose calculation or forecast-as-measurement conversion occurs. CGM `filtered`/`unfiltered` are uploader data, **not a PPG waveform**. Device-status fields depend on the uploader/loop and have no universal guaranteed sensor schema.

## Polling, history and reconciliation

Defaults: page size **50**, history expansion ceiling **200**, poll floor **5 minutes**, full reconciliation **24 hours**, overlap **1 second**, maximum **10,000** list/history requests per cycle. The default 120 requests/minute plus 100 ms spacing is a **host budget**, not a vendor quota. Deployments can set their own budget. History is low-rate JSON; no DSP worker or continuous polling timer is started by import. The coordinator has one concurrent job per provider and its existing bounded scheduler/backoff/lease machinery. Reads, scopes, owner/target, version and generation remain checked at enqueue/commit.

An initial cycle gets `/lastModified`'s `srvDate` before a full identifier-sorted paginated baseline. It then reads history from the anchor minus overlap to catch edits/deletes during the scan. Later cycles resume the saved watermark with overlap; periodic full scans reread raw documents. Pending history identifiers are checkpointed and fetched **one exact object per coordinator page**, so a stale history deletion followed by a newer edit cannot delete the newer server object. Exact GET 404/410 yields a tombstone; 403 never means deletion. A later failure preserves the last committed cursor and retries the pending ID. A host-authorized `engine.enqueueObject` can request the same exact recheck without replacing the history cursor; it obeys the configured minimum collection interval, so immediate live preview and durable polling have different latency; socket arrival time or payload is not accepted as durable truth.

The path-history timestamp is **exclusive**, and upstream sorts by `srvModified` without an offset parameter. The adapter retains the final millisecond boundary and doubles the bounded page limit when needed to include a whole tie. A batch that fills the configured maximum at the same timestamp reports `capacity`; it never skips ahead by one millisecond. Exact GETs may repeat while a tie expands; revisions deduplicate stored content. Dense imports can require the host to partition/reconcile manually or improve the server cursor protocol. Do not bypass capacity by changing a saved timestamp. Default server `API3_MAX_LIMIT` is 1000; requesting above a deployment's configured limit can return 400. Set both `pageSize` and `maxHistoryLimit` within the server limit; the provider maximum is 200 and the explicit direct client maximum is 1000.

Cursors bind instance/configuration/metric and have a 14 KB adapter budget under the coordinator's 16 KB ceiling. Pending IDs, page count and response sizes fail visibly rather than silently truncating. Configuration changes require a host-managed fresh cursor/account flow; never splice cursors across participants. The coordinator's default eight requests per job accommodates one mint + five grant probes and staged reads. Large individual profile/loop documents may need an explicitly larger bounded `maxResponseBytes`; oversize data remains an error.

These APIs are not a database snapshot. Offset baselines can race concurrent writes; source versions/uploaders may not consistently stamp earlier/direct MongoDB modifications, retain tombstones or emit socket events. Full scans catch present documents but cannot prove deletion of a hard-removed record without history. Server clock rollback is a visible protocol error. No gap-free or transactionally consistent mirror is claimed. The host should monitor capacity, blocked/auth jobs, server upgrades and uploader behavior; retain periodic REST reconciliation even with sockets.

## Explicit raw and earlier clients

```js
import {
  createNightscoutSession,
  createNightscoutDataClient,
  createNightscoutFileClient,
} from 'health-codec/cloud/nightscout';

const session = createNightscoutSession({
  serverUrl,
  accessToken: readSubjectToken,
});
const api = createNightscoutDataClient({
  request: boundedHostRequest,
  session,
});
const envelope = await api.search('entries', {
  limit: 100,
  sort: 'date',
  descending: true,
  filters: [{ field: 'date', operator: 'gte', value: sinceMs }],
});
await api.get('profile', exactIdentifier);
await api.history('treatments', sinceMs, 100); // exclusive milliseconds
await api.historySinceHeader('treatments', sinceMs); // inclusive, floors to seconds
await api.version();
await api.status();
await api.lastModified();

// Explicit compatibility reads only; there is no v3→v1 fallback.
await api.earlier.read('activity', { limit: 100 });
await api.earlier.read('entries-spec', { limit: 100 }, 'sgv');
await api.derived.properties(['iob', 'bgnow']);
await api.derived.summary(24);

const files = createNightscoutFileClient({
  request: boundedHostRequest,
  session,
  requestBytes: boundedHostByteRequest,
});
const csv = await files.download('entries', 'csv', { limit: 100 });
const xml = await files.get('profile', exactIdentifier, 'xml');
await files.history('treatments', sinceMs, 'csv', 100);
session.clear();
```

`request` is the `CloudContext.request` contract: the host enforces fixed allowed origin, no redirects/cookies, deadlines, bounded body/JSON, authentication policy and quota. Direct calls outside the coordinator require the host's equivalent transport; **do not pass plain unbounded `fetch`**. Search supports limit/skip, field projection, sort/descending and typed `eq/ne/gt/gte/lt/lte/in/nin` filters; string values are quoted for v3 type preservation. Duplicate filter keys, arbitrary URLs/Mongo code, regex, prototype fields and unbounded queries are rejected. Direct JSON calls return full sanitized upstream envelopes, not only arrays. History/get retain all fields; conditional ETag/304 caching is not implemented.

V1 reads: `entries`, `entries-spec` (sgv/mbg/cal), `treatments`, `profile`, `status`, `devicestatus`, `food`, `food-quickpicks`, `food-regular`, `activity`. Native find/count/skip semantics vary by version/route; **without an explicit date filter, earlier entries/treatments can default to a short recent window**. These helpers aren't a claim of complete historical enumeration. Earlier regex/slicing/echo/time-debug routes and administrative settings are excluded. Derived properties/summary are explicit UI/plugin calculations, remain separate from raw measurements and can require broader read permissions (summary uses `api:*:read`). The additional derived `ddata/at` projection is not implemented; raw entries/treatments/profile plus properties/summary supply acquisition coverage. No treatment/control, alarm/notification acknowledgment or subject/role administration is exposed.

Byte requests use the same fixed server and cached bearer, default **8 MiB**, maximum **32 MiB**, with an additional result-length check and owned output copy. The byte transport must enforce the bound while streaming, plus no redirects/cookies/deadline/origin/quota rules. Downloads support v3 search/read/path-history CSV/XML as opaque files. CSV formulas are not evaluated, XML entities are not parsed and files aren't automatically ingested or shared. Files are not JSON-sanitized and may contain upstream private text or credential-bearing fields; the host controls their storage/access. JSON uses the data client. No history-header file helper or automatic conditional-cache retry is claimed.

## Optional live Socket.IO storage channel

```js
import { io } from 'socket.io-client'; // optional host dependency; not bundled by health-codec
import { createNightscoutStorageStream } from 'health-codec/cloud/nightscout-storage';

const stream = createNightscoutStorageStream({
  serverUrl,
  accessToken: readSubjectToken,
  targetUserId: consentingParticipant.id,
  collections: ['entries', 'treatments'],
  socketFactory: (url, options) =>
    io(url, { ...options, transports: [...options.transports] }),
  async onReconcile(grantedCollections) {
    for (const metric of grantedCollections)
      await engine.enqueue({
        principalId: authenticatedOwner.id,
        accountId,
        metric,
      });
  },
  async onChange(change) {
    // The coordinator generates its own notification time; server payload cannot inject health data.
    await engine.enqueueObject({
      principalId: authenticatedOwner.id,
      accountId,
      metric: change.collection,
      objectId: change.identifier,
    });
  },
  onError(error) {
    hostStatus.setLiveError(error.code);
  },
});

const actualCollections = await stream.start();
// Later: stream.stop(); provider.clearSessions(); then disconnect/purge per host policy.
```

Socket.IO is **not native WebSocket framing**. The application injects a compatible client in browser/Node; its native/library transport handles WebSocket framing/heartbeats. The logical namespace is `/storage`; the HTTP path is `<installation mount>/socket.io`. The factory receives a dedicated nonmultiplexed connection with `autoConnect:false`, WebSocket transport, five reconnect attempts and capped randomized 1–30 second backoff. These transport options must be honored by the host factory. No polling fallback or import-time connection is enabled.

`subscribe` uses the **long-lived subject token**, not the derived JWT. The acknowledged collection list can narrow the requested grant. Reconnection subscribes again and runs required `onReconcile`; no old acknowledgment can reactivate a stopped/replaced connection. `create/update` carry `{colName,doc}` and `delete` carries `{colName,identifier}`; none has a signed event ID/time. Arrivals preserve source instance and participant and use a separate local receive clock. By default changes contain only hints. `includeDocuments:true` adds a sanitized owned transient preview, never a durable source mutation.

The queue defaults to **64 events**, is configurable 1–4096, and has one async consumer. Default event JSON bound is 1 MiB (maximum 4 MiB), depth 32 / 65,536 nodes. An oversized/invalid/ungranted event, consumer error or queue overflow closes the connection, clears unsent events and reports a sanitized error. It does not silently drop data while pretending to remain synchronized. Start/subscription and reconciliation have bounded deadlines (default 10 seconds); reconnect exhaustion has an outer three-minute deadline. `AbortSignal` and explicit stop remove listeners/timers, disconnect and fence queued callbacks. An already-running host callback cannot be undone; host enqueue/commit generation/authorization checks still apply. Keep callbacks short and enqueue durable work rather than performing long processing inside them. The injected transport should enforce wire-size limits too.

The source socket documentation describes APIv3 modifications only; behavior differs across server releases, earlier writes and direct database writes. A dropped connection clears stale hints and requires REST catch-up; it is not a replay protocol. Retain periodic REST reconciliation. Closing a live stream doesn't disconnect the coordinator account or revoke a remote subject.

Primary protocol sources: [v3 OpenAPI](https://github.com/nightscout/cgm-remote-monitor/blob/c6a0d8ed65637bc90d3090e6e7a0f752041c57fd/lib/api3/swagger.yaml), [v1 OpenAPI](https://github.com/nightscout/cgm-remote-monitor/blob/c6a0d8ed65637bc90d3090e6e7a0f752041c57fd/lib/server/swagger.yaml), [authentication](https://github.com/nightscout/cgm-remote-monitor/blob/c6a0d8ed65637bc90d3090e6e7a0f752041c57fd/lib/api3/doc/security.md), [storage socket](https://github.com/nightscout/cgm-remote-monitor/blob/c6a0d8ed65637bc90d3090e6e7a0f752041c57fd/lib/api3/doc/socket.md), [deployment security](https://nightscout.github.io/nightscout/security/). Exact source hashes and additional routes are recorded in the machine audit.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Glucose · Cloud request · Core · nightscoutDevice

`health-codec/api/sources/nightscout` · [Type declarations](../../../dist/integrations/nightscout/device.d.ts) · [Client types](../../../dist/cloud/nightscout.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createNightscoutDataClient(clientOptions)` | The client to pass to `nightscoutDevice`. |
| `nightscoutDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getGlucose()` | `result.data.glucose` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `search`, `get`, `history`, `historySinceHeader`, `version`, `status`, `lastModified` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createNightscoutDataClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof nightscoutDevice>;
type ClientOptions = Parameters<typeof createNightscoutDataClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getGlucose']>;
type Reply = Awaited<ReturnType<Device['getGlucose']>>;
type GlucoseData = typeof result.data.glucose;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'glucose'
  | 'events'
  | 'profile'
  | 'devices'
>['data'];

type Native = Device['api'];
~~~

[Back to Home health and sleep](../README.md#home-health-and-sleep) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
