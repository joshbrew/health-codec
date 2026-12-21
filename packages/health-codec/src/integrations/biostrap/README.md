# Biostrap

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/BIOSTRAP.md) · [API reference and types](#api-reference-and-types)

**Review sleep, activity and heart rate from synced sessions.** Use a permitted Biostrap account or a supported export. Access to raw signals depends on your plan.

**External resources** · [Sensor Bio developer portal](https://developers.sensorbio.com/) · [Partnerships](https://biostrap.com/partnerships/)

<details>
<summary>Supported formats and testing limits</summary>

Biostrap/Sensor Bio REST, OAuth/org access and selected exports

Synthetic/SQLite and actual HTTP/2 loopback evidence. Current account entitlements and newer raw-device exports pending.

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

### Sleep · Cloud request · `biostrapDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/wearables/BIOSTRAP.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `authentication`. |
| `date` | The day to request in YYYY-MM-DD format. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, date })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { biostrapDevice } from 'health-codec/api/sources/biostrap';
import { createBiostrapDataClient } from 'health-codec/cloud/biostrap';

export async function runSensor({ clientOptions, date }) {
  const client = createBiostrapDataClient(clientOptions);
  const request = { date };
  const sensor = biostrapDevice(client);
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

**What you should see** · The console shows the reading under `sleep`. Look for `data`. The connection closes after the read.

To try heart rate, change `device.getSleep(request)` to `device.getHeartRate(request)` in the task. Check the request options for this reading. Look under `result.data.heartRate`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep(request)` | `result.data.sleep` | `data` |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `data`, `links` |
| Beat intervals or variability (HRV) | `device.getHrv(request)` | `result.data.hrv` | `data`, `links` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `data`, `links` |
| Devices | `device.getDevices()` | `result.data.devices` | `devices` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `read`, `identity`, `user`, `biometrics`, `activities`, `steps`, `devices`, `scores`, `insights`, `monitoring`, `calories`, `stepDetails`, `recovery` |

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

[API reference and types for `biostrapDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `biostrap`. [Full guide](../../../docs/wearables/BIOSTRAP.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| cloud | implemented | [biostrap-admin.ts](cloud/biostrap-admin.ts), [biostrap-data.ts](cloud/biostrap-data.ts), [biostrap-node.d.ts](cloud/biostrap-node.d.ts), [biostrap-node.mjs](cloud/biostrap-node.mjs), [biostrap-routes.ts](cloud/biostrap-routes.ts), [biostrap.ts](cloud/biostrap.ts), [expected-biostrap.ts](cloud/expected-biostrap.ts), [device.ts](device.ts) | `health-codec/cloud/biostrap` |

Common handles: [biostrapDevice](device.ts) (`health-codec/api/sources/biostrap`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Biostrap / Sensor Bio

Independent current Sensor Bio cloud acquisition, including older Biostrap/EVO data where the current API permits it. No Biostrap SDK, MCP server, earlier decoder, HTTP client dependency or background collection is imported. The browser-compatible data client uses a host transport; organization credentials and confidential OAuth remain on the server.

```js
import {
  createBiostrapProvider,
  createBiostrapDataClient,
  assembleBiostrapWindows,
  biostrapReads,
  biostrapReadCapability,
} from 'health-codec/cloud/biostrap';
import {
  createBiostrapExportClient,
  createBiostrapSdkTokenClient,
} from 'health-codec/cloud/biostrap-admin';
import { createBiostrapHttp2Transport } from 'health-codec/cloud/biostrap-node';
```

## Current access and migration

[Biostrap now links to Sensor Bio](https://biostrap.com/partnerships/). The [current developer reference](https://developers.sensorbio.com/) specifies `https://api.sensorbio.com` and `https://auth.sensorbio.com`; old `getsensr.io` domains were scheduled for retirement on **September 30, 2026**. The historical `api-beta.biostrap.com` reference is retained only in the audit. This adapter never retries an older hostname or guesses a version after an error.

Organization administrators with the developer feature enabled obtain a key from [the current dashboard](https://platform.sensorbio.com). A key can read authorized organization members, but application consent, participant ownership, support roles and task/Drive sharing still require your own host authorization. Never ship organization keys or OAuth client secrets in a browser/mobile bundle or shareable task record. No credentials are needed for the tests and offline example.

The current detailed reference documents **organization API keys and individual OAuth**. Its older [official MCP example](https://github.com/Biostrap/sensr-mcp-server) says external authorization-code grants are unsupported. This implementation follows the newer detailed reference and downloadable OAuth examples; actual client enablement must be confirmed with Sensor Bio. It does not treat the conflicting example as live compatibility evidence.

## HTTP/2 and efficient Node transport

The current API explicitly requires **HTTP/2** and documents HTTP 464 for HTTP/1 clients. Node's default `fetch` is not sufficient to assume HTTP/2. The optional Node entry uses built-in `node:http2`, verified TLS and ALPN, with **zero runtime SDK/HTTP-client dependencies**.

```js
const transport = createBiostrapHttp2Transport();
const provider = createBiostrapProvider({
  authentication: { kind: 'organization-key' },
  authorizeMember: async (userId) => {
    await permissions.requireParticipantConsent(userId);
  },
  // Can also be userId => your saved IANA timezone for that participant.
  calendarTimeZone: 'America/Los_Angeles',
  metrics: ['profile', 'devices', 'biometrics', 'sleep', 'scores'],
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  authorize: yourHostOwnershipPolicy,
  fetch: transport.fetch,
});

try {
  // Link, explicitly enqueue/schedule, then explicitly start the scheduler as needed.
} finally {
  await engine.stop();
  await store.close();
  await transport.close();
}
```

The transport opens no connections until a request. It pools one HTTP/2 session per current API/auth origin, multiplexes up to four active requests with a queue of 32, and idles sessions out after 30 seconds. Configuration ceilings are 32 active / 256 queued. A 30-second deadline includes queue time; abort and close detach pending work. Responses are bounded **during reception**, with a 1 MiB default / 32 MiB transport maximum. The cloud coordinator separately defaults to a 1 MiB limit, configurable up to 4 MiB. Keep both budgets aligned; the smaller one wins.

Only string/URL fetch inputs and string request bodies are supported. Request bodies are capped at 64 KiB; headers, URLs and response headers are bounded. No cookies, redirect following, server push, transparent retry or background ping loop is enabled. Requests advertise identity encoding; unexpected compressed responses fail visibly. A completed response is buffered within its byte budget and returned as a standard `Response`; it is not an unbounded streaming/download API. TLS verification cannot be disabled. The loopback CA/origin options are solely for real local TLS fixtures and cannot add another remote host.

The coordinator owns durable quotas, Retry-After, backoff and job leases. Transport connection pooling is separate from polling schedules and authorization. Network work is asynchronous; encrypted persistence already runs in the cloud store worker. There is no per-sample network/DSP worker dispatch or busy polling.

## Linking, ownership and OAuth

```js
await engine.link({
  principalId: currentPrincipal.id,
  target: {
    id: 'sensorbio-selected-account',
    providerId: 'biostrap',
    environment: 'production',
    ownerId: participantOwner.id,
    targetUserId: participant.id,
    providerUserId: selectedSensorBioUserId,
  },
  credential: {
    kind: 'organization-key',
    accessToken: serverSecrets.sensorBioKey,
    scopes: [biostrapReadCapability],
  },
});
```

The provider has one current production realm; no sandbox URL is invented. An organization key requires an explicit selected `providerUserId`, host `authorizeMember`, and an authenticated exact `/v1/user?user_id=...` proof with matching `data.id`. This is rechecked on every polling page. Polling does not discover or automatically import everyone in an organization. A missing/forbidden member stops acquisition and never produces a health-data tombstone. The cloud core independently checks owner, participant, principal, metric, generation and environment at linking, scheduled reads and commit.

For per-user consent, configure `authentication:{kind:'oauth2',clientId,clientSecret,redirectUri}` and use the core's `beginAuthorization` / `completeAuthorization`. Exchange and refresh use confidential form POSTs to `/token`. OAuth reads never send `user_id`; the credential's authenticated `/v1/user` selects the subject. One-use state is enforced by the coordinator. PKCE is not documented, so no server S256 enforcement is claimed.

`biostrap:read` is **our local coarse capability label**, not an upstream permission scope. Current docs explicitly say OAuth scopes are not enforced and consent is all-or-nothing, so the authorization URL omits `scope`. Host metric selection remains separate from that broader upstream grant. The freshly received token and verified profile are HMAC-sealed with expiry/refresh metadata, app/configuration and subject. Unsigned caller JWT claims are not accepted as identity proof. Fresh HTTPS token `exp` is documented as the authoritative six-hour expiry even though `expires_in` may say one hour; opaque responses fall back to `expires_in`.

Refresh supports rotating or omitted refresh tokens. The core persists a replacement before re-verifying its profile, permits one forced refresh after HTTP 401 and marks revoked grants for reauthorization. Client-secret/acquisition-config changes need deliberate migration or relinking. No remote revoke endpoint is documented here. Local disconnect/purge remain explicit core operations; remote grant/key revocation is managed in the vendor dashboard.

## Complete read coverage

[biostrap-coverage.json](../../../evidence/coverage/biostrap-coverage.json) accounts for all **33 current operations / 33 paths**, **97 current schemas / 344 property entries**, the historical **25 paths / 90 schemas**, source checksums, date/device restrictions, source conflicts and excluded writes. `biostrapReads` exports fixed metadata; `api.read(operation, parameters)` provides all **21 JSON reads**, including two explicitly gated retired reads. Parameter names, scalar enums, bounds and declarations are available without a runtime schema compiler.

| Area | Client tree / data preserved |
| --- | --- |
| User | `user()` / `identity()`: native profile, goals, exact ID, centimetres/kilograms and future fields |
| Devices | `devices()`: device type, battery, last upload/battery timestamps and source offset |
| Biometrics | `biometrics(lastTimestamp,limit)`: HR, rMSSD HRV, SpO₂, respiration, source state and optional licensed arterial/peripheral metrics |
| Workouts | `activities(...)`: sessions, detected movements, reps, form, weight/unit, equipment, cardio/swim fields and correction flags |
| Steps | `steps(...)` and `stepDetails(date,granularity)`: native minute records and day/week/month/year details |
| Sleep | `sleep.sessions(date)`, `sleep.day(date)`, `sleep.trend(date,week/month/year)`: stages, source intervals, biometrics, disturbances, accounting, score, surveys and quality/meta |
| Scores/insights | `scores(date)`, `recovery(date,granularity)`, `insights(date)`: source scores, units, graphs, text and sparse fields |
| Calories | `calories(date,granularity,offsetMinutes)`: resting/workout/active details and native time series |
| Monitoring | `monitoring()`: explicit monitored-user relationships; separate host policy required, including for OAuth |
| Organization | `organization.users(page,size,q)`, `.userIds()`: explicit directory reads with native `pagination.availabe_pages` spelling preserved |
| Subscriptions | `.subscriptions(page,limit,status)`, `.subscription(lookup)`: metadata by ID, selected user, client ID or purchaser email; activation credentials redacted |
| Existing exports | `.jobStatus(jobId)`: explicit selected-job diagnostics, status and native timestamp; earlier EVO export flow only |
| Retired series | `timeseries.biometrics(from,to,metric)` and `.activity(from,to,offset)`: explicit opt-in only; no automatic polling |

```js
const api = createBiostrapDataClient({
  request: boundedQuotaAccountedHostRequest,
  authentication: {
    kind: 'organization-key',
    apiKey: serverKey,
    userId: selectedId,
  },
  authorizeMember: (id) => permissions.requireParticipantConsent(id),
});
const native = await api.sleep.sessions('2026-10-21');
const devices = await api.devices();
```

Direct clients share profile proof only within that instance. Create a fresh instance per host request/job. Organization-wide directory, subscription and job reads require an additional `authorizeOrganization(operation)` policy and an organization key; directory discovery can run without a selected member. Neither a directory entry nor a monitored relationship automatically links another participant. Subscription update/purchase/provisioning and credential-bearing QR PNG/PDF exports are deliberately absent. Activation-code lookup is also absent. Some safe subscription lookup parameters and `job_id` occur in descriptions/examples but are missing from the converted parameter list; the audit records that supplementation.

## Raw values, clocks and device restrictions

All native sensor/quality/unit/source fields remain JSON. No fabricated common score, HRV algorithm, waveform scaling, missing-value interpolation or magnitude-based timestamp conversion is applied. Zero/null, duplicate readings, unknown fields and ordered source data survive. SpO₂ values are percentages; explicitly named `*_ms` interval/HRV fields remain milliseconds, sleep `*_mins` fields remain minutes, and normalized movement values are unitless. Preserve the native property/unit alongside any host-derived view.

The current reference declares response timestamps UTC milliseconds and query dates **the user's local calendar date**. Some old schema examples, including step/sleep timestamps, still look like seconds. Direct reads preserve them exactly; the paginated poller follows the current millisecond contract and refuses out-of-range/nonadvancing checkpoints instead of guessing a conversion. Source offsets remain attached. No guessed `observedTimeMs` is added to stored windows/snapshots.

Data availability depends on upload from the companion app. Empty results may reflect unsynced hardware; use device `last_data_uploaded_at_ts` to understand freshness. EVO-only arterial/peripheral fields require the vendor's Heart Health entitlement and may occur only on the main sleep aggregate. Availability differs for newer Sensor Bio devices. A device type in metadata is not proof that every metric is supported on that firmware.

Both continuous timeseries routes were explicitly scheduled for **September 30, 2026 retirement**. They are disabled by default. A direct client can set `retiredTimeseriesAccess:true` only when its host has confirmed ongoing access. Each call enforces the documented six-hour maximum, past timestamps and metric enum. There is no automatic fallback, provider polling branch or claim of current general availability for those routes. Descriptive long channel names and response-schema short names differ; all returned names stay intact.

## Polling and snapshots

There are **14 current polling branches**: `profile`, `devices`, `biometrics`, `activities`, `steps`, `sleep`, `sleep-details`, `sleep-trends`, `scores`, `recovery`, `calories`, `step-details`, `insights`, `monitoring`. The default five are shown above. Retired continuous streams, org-wide directories, subscriptions, email exports and SDK token minting are never scheduled by the provider.

Defaults: six-hour minimum, one job/provider at a time, 50 rows/page, 10,000 page acquisitions/cycle, seven days of initial history, three-day recent overlap and a full history pass every 30 days from the **saved initial floor**. Set `historyStartMs` for an older backfill. No published vendor quota was established; 30 requests/minute plus 500 ms spacing is a conservative local policy, not a claimed vendor allowance. Override only for an approved workload. The coordinator enforces durable shared rate budgets and bounded retry/jitter.

Calendar branches require a host IANA `calendarTimeZone`, either a string or per-user resolver. The poller retains the resolved zone in its cursor and refuses to reuse that cursor if it changes; deliberately migrate/relink for a new calendar interpretation. Calendar history starts on the local date containing `historyStartMs`. Current resting-calorie queries include the participant's current offset, including DST. Sleep trends poll the native weekly aggregate; wider granularities remain explicit direct reads.

Biometrics/workout/step pages are sliced into **UTC-day windows**. The first checkpoint precedes the requested start; records remain in native order and retain duplicates. The canonical next checkpoint comes from `links.next`, never guessed from page length. Only the current fixed origin/path, expected member and limit, unique known parameters and an advancing matching final timestamp are accepted. The raw URL is never fetched. The daily slice records its selection/query checkpoint; rows beyond the window are revisited in the next day. Direct client responses retain the complete native envelope.

Strict timestamp-only pagination cannot disambiguate every possible tie. A repeated timestamp at a continuing page boundary is rejected visibly rather than skipped. Other server consistency/retention limitations remain upstream; no gap-free or immutable snapshot guarantee is made. Do not infer that an empty day means the participant recorded nothing.

Stored pages have completed-window manifests. Use `assembleBiostrapWindows(records)` to select matching active parts and exclude stale trailing pages after a smaller replacement; an incomplete replacement is `updating`. Native duplicate points remain duplicated. Empty 204/null and valid minimal 200 envelopes are supported without accepting error-shaped bodies as empty health records. There are no synthetic object deletions or callback-based deletion paths.

Raw window/snapshot payloads are bounded to 512 KiB, cursors to 8 KiB, and responses to the aligned host/core byte budgets. Dense unpageable data or excessive history fails visibly. Profile/devices/monitoring are current snapshots; sleep/insights/score/details are dated native snapshots. Host charts should use the manifest-selected windows, native units and upload freshness rather than merge every historical page blindly.

## Earlier EVO raw export and job diagnostics

The published asynchronous raw-download route is **deprecated and EVO-only**. It does not support Sensor Bio v1/v2 or newer devices; the current reference says support is planned and directs developers to the vendor for newer-device raw data. Do not treat this helper as new-device waveform coverage.

```js
// Pass the EVO access setting only after the organization approves it.
const exports = createBiostrapExportClient({
  ...approvedEvoOptions,
  request: boundedHostRequest,
  apiKey: serverKey,
  authorize: async (operation) => {
    await permissions.requireExplicitExportApproval(operation);
  },
});
// Explicit application action only: requestRaw(...) causes a vendor email.
// exports.requestRaw({userIds, targetEmail, from, to, sensors, formats});
// exports.status(jobId);
```

Every request validates 1–10 unique authorized user IDs, one recipient, RFC3339 start/end and at most one week, `ppg | accel | gyro` and `csv | parquet`. Anonymization defaults to true here; upstream defaults to false. `authorize` receives the frozen complete request, or a selected job for status, before any network call. The documented OpenAPI query encoding is used; partner examples also show JSON-body variants, so live wire acceptance remains unvalidated and no retry with a second encoding is attempted.

The vendor emails a ZIP download link on success; current docs say it expires after five hours. Status preserves job ID/type, status and source timestamp. No email/export request was made in this increment. No emailed link is followed, account token forwarded, archive parsed, storage path created or PPG sample-rate/unit calibration guessed by this package. A host must explicitly authorize downloading and parsing a received artifact under its own recipient/ownership policy.

## Backend bridge for the native SDK

Current public [iOS/Android SDK documentation](https://developers.sensorbio.com/sdk/) describes a backend-minted single-use SDK token. `createBiostrapSdkTokenClient` implements that backend exchange without installing proprietary native SDKs:

```js
const sdkTokens = createBiostrapSdkTokenClient({
  request: boundedHostRequest,
  authentication: { kind: 'sdk-key', key: serverSecrets.sdkKey },
  organizationId: configuredOrganizationId,
  authorize: (principalId) =>
    permissions.requireAuthenticatedAppUser(principalId),
});
// Explicit sign-in action: const credential = await sdkTokens.mint({principalId});
```

`SDKKey` is preferred; `APIKey` can select `sdkKeyId` when the org has several usable keys. Never ship either long-lived key to the device. Validate your own app user before minting. The helper checks the returned organization, token, key ID and expiry and returns a credential explicitly marked `singleUse:true`. Do not cache it, put it into the health-data store or share it through Drive. It is consumed by the vendor SDK for one registration/sign-in; this helper does not register accounts or stream hardware itself. Revoking a vendor SDK key invalidates its SDK sessions per current docs. Actual native SDK builds, radio protocols, physical sensors and throughput remain separate unvalidated coverage.

## Evidence and remaining requirements

The audit explicitly records incomplete converted OpenAPI security/server metadata, reference/example OAuth disagreement, parameter omissions, timestamp examples, current domain migration, device entitlements and retired routes. All seven account/provisioning/device-subscription/association mutation routes and three credential-bearing QR exports are excluded. No webhook signing/delivery contract or registration route was found, so none is invented. Keys, OAuth secrets, activation codes and signed URL credential parameters are redacted from normal records; arbitrary free-text notes are not promised secret-free. Treat all vendor text, filenames and URLs as untrusted display data.

```sh
npm run build
node --test --test-reporter=spec tests/biostrap.test.mjs tests/biostrap-http2.test.mjs
node examples/biostrap.mjs
npm run check:package
```

**44 focused checks pass:** 35 API/auth/polling/real encrypted-SQLite checks and nine real TLS HTTP/2 checks, including an end-to-end coordinator/store/transport loopback. TLS tests generate and remove a synthetic loopback certificate using OpenSSL (Git for Windows supplies it here). No real account key is used. Both current public API/auth hosts also negotiated verified TLS/ALPN `h2` in a handshake-only check, with zero account HTTP requests.

Approved organization/OAuth/SDK credentials, current app enablement, real grants/rotation, physical data/firmware, timezone and paging behavior, earlier EVO export wire acceptance/delivery and newer-device raw access still need vendor validation. The full older test suite was not rerun. Core ownership, local disconnect/purge, backups, exports and previously shared copies remain host responsibilities; no sharing permission follows automatically from vendor access.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · biostrapDevice

`health-codec/api/sources/biostrap` · [Type declarations](../../../dist/integrations/biostrap/device.d.ts) · [Client types](../../../dist/cloud/biostrap.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createBiostrapDataClient(clientOptions)` | The client to pass to `biostrapDevice`. |
| `biostrapDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getHrv(request)` | `result.data.hrv` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `read`, `identity`, `user`, `biometrics`, `activities`, `steps`, `devices`, `scores`, `insights`, `monitoring`, `calories`, `stepDetails`, `recovery` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createBiostrapDataClient>[0];
  date: string;
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, date }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof biostrapDevice>;
type ClientOptions = Parameters<typeof createBiostrapDataClient>[0];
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
  | 'activity'
  | 'devices'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
