# Dexcom

<!-- generated overview -->

[Driver directory](../README.md#home-health-and-sleep) · [Guide](../../../docs/home-health/DEXCOM.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Official v3 REST with regional OAuth and incremental polling**

Six reads and upload-watermark logic fixture-checked. Approved live account, scopes and CGM acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Cloud request · `dexcomDevice`

#### Setup

**Account data** · Run the client on a trusted host. Keep credentials there and handle renewals in the app.

Use the authorized account and check the [provider guide](../../../docs/home-health/DEXCOM.md) for grants and query limits.

Pass `request`, `accessToken` in `clientOptions`. Supply the HTTP request function from your host. Use `DexcomWindow { startDate, endDate }` for `request`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { dexcomDevice } from 'health-codec/api/sources/dexcom';
import { createDexcomDataClient } from 'health-codec/cloud/dexcom';

const client = createDexcomDataClient(clientOptions);
const sensor = dexcomDevice(client);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor');

  const result = await device.getGlucose(request);

  if (result.status === 'ok') {
    console.log(result.data.glucose);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `dexcomDevice` |
| --- | --- |
| Read once | `getGlucose(request)`, `getEvents(request)`, `getDevices()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `egvs`, `events`, `calibrations`, `alerts`, `devices`, `dataRange` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `glucose`, `events`, `devices` | `recordType`, `recordVersion`, `records` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getGlucose(request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Integration ID: `dexcom`. [Full guide](../../../docs/home-health/DEXCOM.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [dexcom-node.d.ts](cloud/dexcom-node.d.ts), [dexcom-node.mjs](cloud/dexcom-node.mjs), [dexcom.ts](cloud/dexcom.ts), [expected-dexcom.ts](cloud/expected-dexcom.ts), [device.ts](device.ts) | `health-codec/cloud/dexcom` |

Common handles: [dexcomDevice](device.ts) (`health-codec/api/sources/dexcom`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Dexcom v3

Independent `health-codec/cloud/dexcom` acquisition client and optional scheduled cloud provider. No dependency on device-decoder, a Dexcom SDK, Share/Follow login packages or a cloud broker. Six data GETs, confidential OAuth and an optional built-in Node TLS 1.3 transport are implemented. [Machine-readable audit](../../../evidence/coverage/dexcom-coverage.json): eight method/path operations, nine logical operations including the two token grants, 21 schemas and 128 property entries. Reviewed 2026-10-21.

## Access and setup

Register an app in the [official developer portal](https://developer.dexcom.com/docs/dexcom/getting-started). Registered apps can use simulated sandbox accounts; production requires a separate upgrade. Dexcom documents an individual Limited Access option with up to five authorized users, a commercial Full Access review, and a separate research route. Each participating user must complete OAuth and consent. These limits and approvals apply to each app. See [Scopes & Access](https://developer.dexcom.com/docs/dexcom/scopes-access).

The sandbox supplies selectable synthetic users rather than requiring their passwords. It still needs your registered client and redirect URL. Its changing simulated data is not a validation dataset; see [Sandbox Data](https://developer.dexcom.com/docs/dexcom/sandbox-data). No credentials are included here. Authenticated sandbox/production acceptance remains untested.

Use a confidential host. Dexcom requires tokens on servers, including for mobile integrations. The single `offline_access` consent covers the available data; choosing fewer local metrics does not reduce the upstream grant. Authorization codes expire after one minute. Tokens are exchanged with form-encoded client credentials; refresh tokens rotate after each single use. The coordinator saves replacement credentials before verifying their subject. Missing/reused refresh tokens fail, refresh HTTP400 requires new authorization, and data HTTP401 permits one refresh. No PKCE support is asserted by the public contract. See [Authentication](https://developer.dexcom.com/docs/dexcom/authentication).

```js
import { createDexcomProvider } from 'health-codec/cloud/dexcom';
import { createDexcomTlsTransport } from 'health-codec/cloud/dexcom-node';

// Server secrets supplied by your host. These are not browser/mobile configuration.
const provider = createDexcomProvider({
  clientId: process.env.DEXCOM_CLIENT_ID,
  clientSecret: process.env.DEXCOM_CLIENT_SECRET,
  redirectUri: 'https://your-host.example/connect/dexcom/callback',
  environment: 'sandbox', // explicitly 'production' when approved
  // region: 'eu',       // production only: 'us' (default), 'eu', 'jp'
  metrics: [
    'egvs',
    'events',
    'calibrations',
    'alerts',
    'devices',
    'data-range',
  ],
});
const transport = createDexcomTlsTransport();
// Supply provider, transport.fetch, your encrypted store and authorize policy
// to createCloudEngine. Use beginAuthorization/completeAuthorization, then
// enqueue or schedule each selected metric. See CLOUD.md and examples/dexcom.mjs.
// On shutdown: await engine.stop(); await transport.close(); await store.close();
```

Default environment is sandbox; no host is inferred from an account name. Production regions resolve only to the US `.com`, EU/outside-US `.eu`, or Japan `.jp` origins. Browser login opens the corresponding OAuth URL; it is not followed by the data transport. Current regional routing, device availability, quotas, clocks and upload timing are documented in the [endpoint overview](https://developer.dexcom.com/docs/dexcomv3/endpoint-overview). Its TLS requirement is enforced by the optional Node transport. A different host transport must meet the same requirement; exporting a browser-compatible module does not permit client-side secret storage.

## Complete read surface

The [official reference and downloadable schema](https://developer.dexcom.com/docs/swaggerv3) define the following operations. `createDexcomDataClient({request, accessToken, providerUserId, environment, region})` exposes the named methods. Supply an authorized, bounded host request function, usually `CloudContext.request`. `providerUserId` is optional for initial discovery and should be pinned for subsequent acquisition.

| Method / polling branch | Input | Source data retained |
| --- | --- | --- |
| `egvs(window)` / `egvs` | `startDate`, `endDate` | Record ID, glucose value/status/trend/rate and units, transmitter ticks/opaque ID, generation/variant, display device/app, both source clocks |
| `events(window)` / `events` | Same window | Event type/subtype/status, native string value and unit, observation and recorded clocks, device/transmitter fields; created, updated and deleted logs remain rows |
| `calibrations(window)` / `calibrations` | Same window | Calibration value/unit, record ID, device/transmitter fields, ticks and both clocks |
| `alerts(window)` / `alerts` | Same window | Alert name/state, record ID, device/transmitter/app/generation and both clocks |
| `devices()` / `devices` | None | Upload date, display/transmitter fields and full nested alert schedules/settings |
| `dataRange({lastSyncTime?})` / `data-range` | Optional upload-sync timestamp | Nullable calibration/EGV/event start/end bounds and original envelope metadata |

All data responses retain `recordType`, `recordVersion`, client-scoped `userId`, unknown fields, nulls, zeros, arrays and repeated records. All list responses require a real `records` array. Empty arrays succeed; HTTP204/null/error-shaped bodies do not become empty histories. Unsafe JSON integer tokens remain exact decimal strings through the coordinator. The direct client trusts the caller's request parser to provide the same numeric preservation.

Device schedules retain `alertScheduleSettings` (`alertScheduleName`, enabled/default/active flags, start/end, days of week and nullable override) plus every `alertSettings` entry: name, threshold/unit, enabled, snooze, clocks, delay, secondary trigger, sound theme and output mode. Override enablement, mode and end are preserved. These are uploaded settings, not device-control operations.

Every schema field, required flag, nullable flag, enum, nested reference and published operation parameter/response shape is indexed in the audit. Native enums are not narrowed at runtime, allowing new source values without discarding data. Structural envelopes and subject bindings are checked. Unknown record versions remain available to the host.

## Clocks, glucose semantics and identity

`systemTime` is the device's nominal UTC clock; it can drift or be changed. `displayTime` preserves the user-facing clock and any offset. Mobile records may carry offsets while receiver records may be offsetless. DataRange bounds are documented as offsetless even for mobile sources. Query planning explicitly interprets an offsetless system clock as nominal UTC, without using the host's timezone. **Stored records have no fabricated `observedTimeMs`.** `receivedTimeMs` is the host receipt time. Transmitter ticks are relative sensor seconds, not Unix timestamps.

Glucose values 39/401 can represent out-of-range boundaries, rather than precise measurements at those values. Status, missing values and noncomputable trends stay intact. Returned glucose/rate units remain authoritative; no automatic conversion or interpolation occurs. Event values remain strings, including zero. Native deleted event markers are retained for interpreting the event log; they do not authorize account-wide erasure.

`userId` is scoped to the app/client. An ID from another client must not be assumed to identify the same person. Transmitter IDs are opaque transformed identifiers, not real device serial numbers. A fresh dataRange response establishes identity after code exchange. Every later read checks its envelope against that identity. Provider credentials are privately HMAC-bound to the client, region, configuration, subject, tokens, expiry and grant. A changed credential/configuration cannot silently reuse an old grant or cursor. Configure separate provider IDs for separate regional apps.

## Scheduled acquisition and bounds

Nothing polls on import, client construction or account linking. The host explicitly enqueues or schedules selected branches, with its own ownership policy. Defaults are one-hour cycles, a persisted 30-day initial history floor, five-minute upload-watermark overlap and full reconciliation every 30 days. Set `historyStartMs` explicitly for older permitted history; the floor does not slide forward on every poll. `minimumSyncIntervalMs` must be at least one minute, but the hourly default avoids needless collection. Changed provider settings require a new compatible grant/cursor.

EGVs, events and calibrations use `dataRange(lastSyncTime)` after the first full cycle. That timestamp records when the consumer synced uploads, never the newest measurement timestamp. Returned ranges re-query the affected complete nominal days, including old backfills and the day containing the inclusive latest bound. Null/missing delta ranges mean no new ranges, not deletion; previous completed windows stay active. A successful no-change cycle takes one request. Alerts have no dataRange member and instead use seven overlapping recent days (`recentAlertDays`), plus periodic full passes. Device/dataRange branches are current full snapshots, including when no health rows exist.

Temporal reads use half-open windows. Direct calls reject zero/reversed/invalid dates or spans over 30 days. Polling uses day roots with a fixed cycle anchor saved before data reads. HTTP413 and provider/optional-Node byte-cap errors split a range into smaller, durable parts. Each completed day has a manifest selecting its active part count/cycle; interrupted updates remain `updating`, and shrinking responses cannot expose stale tails. Empty complete days replace that day's active result without making global deletion claims. `assembleDexcomWindows(records)` assembles these results without deduplicating native rows. Supply all local read pages, not a truncated first page.

Bounds: default 512 KiB JSON per stored part (`maxPartBytes`, 1 KiB–3 MiB), 10,000 pages/cycle (`maxPagesPerCycle`, up to 100,000), 64 pending split intervals and minimum one-millisecond query resolution. Dense unsplittable responses fail visibly. The shared HTTP parser defaults to 1 MiB, up to 4 MiB explicitly; align that cap, the transport cap and the part budget. A generic core HTTP byte-overflow is a protocol failure, not an inferred splittable vendor response. No arrays or sensor fields are silently truncated.

The default quota is 60,000 calls/app/hour, shared durably across accounts. Multiple independent databases/apps need host-wide quota coordination. HTTP429/Retry-After defers work, transient failures retry the uncommitted plan, and restart preserves completed parts. No pagination tokens, exact-object GET, change webhook or server snapshot-isolation contract are published. Old alert changes outside the overlap wait for a full pass. Late visibility exceeding configured overlap, data beyond the history floor, upstream retention and clock movement can still cause gaps; configure reconciliation for your access contract.

## Optional Node transport

`createDexcomTlsTransport()` uses built-in `node:https`, certificate verification and mandatory TLS1.3, with keep-alive reuse. Defaults: two active sockets, 16 queued jobs, one-MiB response and 30-second queue-inclusive deadline. Set `maxConcurrent` (1–16), `maxQueued` (0–128), `maxResponseBytes` (1–4 MiB) or `timeoutMs` (50–120,000 ms). There is no background collection loop, dependency, decompression, automatic redirect or automatic retry. Requests accept only official data GET/token POST paths, bounded string bodies and safe headers. TLS1.2-only servers fail before an authenticated HTTP request. Cancellation/close settle pending work; `stats()` reports bounded work/socket counts. A pinned-CA HTTPS loopback option exists exclusively for synthetic tests. Browser data retrieval needs a separately authorized server gateway.

## Validation and boundaries

Run `node examples/dexcom.mjs` for the offline six-branch example with the actual coordinator and encrypted in-memory SQLite worker. It simulates consent, one rotating refresh, duplicate glucose records, old event backfill and empty full reconciliation, then purges live records. No cloud requests, emails or disk health data are produced. Node22's SQLite experimental notice is expected.

Forty focused checks cover the complete read surface, clocks/units/nulls/large integers, every polling branch, state/grant/subject/configuration binding, single-use rotation, backfill, empty ranges, manifests, adaptive capacity/retries, quota/purge and actual TLS1.3 loopback pooling/verification/queue bounds. Strict build/public consumer types and package checks also run; earlier provider suites are not rerun routinely.

No live OAuth, approved production app, regional account, actual CGM history, backfill, quota or latency acceptance has been validated. This adapter does not implement unpublished Share/Follow/mobile-password routes, uploads, health writes, binary exports, clinical alarms, treatment/device control or a remote revocation endpoint. Local `disconnect` stops collection, and authorized `purgeAccount` removes live stored rows; provider authorization is revoked separately in Dexcom account Permissions. Backups and external copies remain host responsibilities. Consent, task ownership, support delegation and Google Drive sharing require their own host policies; a shared task does not share an account token or grant health-history access.
