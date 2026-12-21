# Ultrahuman

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/ULTRAHUMAN.md) · [API reference and types](#api-reference-and-types)

**Compare sleep, activity and ring readings for a day.** Use the authorized cloud connector. Check which measurements the account can return.

**External resources** · [Developer guide](https://vision.ultrahuman.com/developer-docs) · [OAuth](https://vision.ultrahuman.com/developer-docs?type=oauth)

<details>
<summary>Supported formats and testing limits</summary>

Authorized cloud connector

Typed adapter and fixtures implemented. Live account, entitlements, ring and data acceptance pending.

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

### Sleep · Cloud request · `ultrahumanDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/wearables/ULTRAHUMAN.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `request`, `token`. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. `UltrahumanDayQuery`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ultrahumanDevice } from 'health-codec/api/sources/ultrahuman';
import {
  createUltrahumanPersonalClient,
} from 'health-codec/cloud/ultrahuman';

export async function runSensor({ clientOptions, request }) {
  const client = createUltrahumanPersonalClient(clientOptions);
  const sensor = ultrahumanDevice(client);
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

**What you should see** · The console shows the reading under `sleep`. Look for `types`, `days`. The connection closes after the read.

To try heart rate, change `device.getSleep(request)` to `device.getHeartRate(request)` in the task. Check the request options for this reading. Look under `result.data.heartRate`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep(request)` | `result.data.sleep` | `types`, `days` |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `types`, `days` |
| Beat intervals or variability (HRV) | `device.getHrv(request)` | `result.data.hrv` | `types`, `days` |
| Steps | `device.getSteps(request)` | `result.data.steps` | `types`, `days` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `types`, `days` |
| Temperature | `device.getTemperature(request)` | `result.data.temperature` | `types`, `days` |
| Glucose | `device.getGlucose(request)` | `result.data.glucose` | `types`, `days` |
| Oxygen saturation | `device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` | `types`, `days` |
| Optical pulse (PPG) | `device.getPpg()` | `result.data.ppg` | `data`, `error`, `status` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `daily`, `home`, `ppgRecordings`, `bloodReports`, `bloodReport` |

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

[API reference and types for `ultrahumanDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `ultrahuman`. [Full guide](../../../docs/wearables/ULTRAHUMAN.md). [Machine-readable routes](integration.json).

- cloud: implemented; live account validation pending. Sources: [cloud/client.ts](cloud/client.ts), [cloud/provider.ts](cloud/provider.ts), [cloud/models.ts](cloud/models.ts), [device.ts](device.ts). Imports: `health-codec/cloud/ultrahuman`, `health-codec/api/sources`.

Common typed handle: [ultrahumanDevice](device.ts) from `health-codec/api/sources`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## Ultrahuman

Independent access to the published Vision/UltraSignal APIs. No vendor SDK or old health-codec/device-decoder package is loaded. Import `health-codec/cloud/ultrahuman`; the common factory is `ultrahumanDevice` from `health-codec/api/sources`. The package remains private/unpublished.

```ts
const ring = await createHealthApi({
  ring: ultrahumanDevice(
    createUltrahumanPersonalClient({ token, request: authorizedTransport }),
  ),
}).start('ring');
const reading = await ring.getSleep({ date: '2026-10-22' });
// reading.data.sleep: selected native sleep objects by date; reading.raw: whole daily response.
await ring.api.ppgRecordings({ status: 'completed', limit: 50 });
```

`authorizedTransport` implements `CloudContext['request']`: the host enforces fixed origins, authorization, request/response byte limits, quotas, timeouts and cancellation. Direct clients retain their native transport policy. Common authorization/deadlines apply to common handle calls; native `.api` calls use the supplied client's policy.

## Personal-token reads

The personal token is sent verbatim in `Authorization`, without an invented Bearer prefix. Optional `targetEmail` is fixed when creating the client; individual read queries cannot change the participant. Upstream sharing permission is also required. The token owner can omit the email. This is separate from task/Drive sharing and host participant authorization.

| Native method | Route suffix under `/api/v1/partner/` | Parameters and retained data |
| --- | --- | --- |
| `daily` | `daily_metrics` | Either local `date:YYYY-MM-DD` or both `start_epoch/end_epoch` seconds; at most seven days. Native metric objects are grouped by upstream date. |
| `home` | `home_metrics` | MAC address and selected metric names; optional start date or epoch range. Own Home device timezone and original environmental units. |
| `ppgRecordings` | `ppg_recordings` | Status `all/completed/recording`, optional complete epoch range and limit 1–50. Session status, device firmware/platform/MAC, samples/rate/duration and loss/extension fields retained. |
| `bloodReports` | `blood_test_reports` | Start/end calendar dates, up to 365 days, optional source `all/purchased/external`. |
| `bloodReport` | `blood_test_report_details` | Exact report ID from the list; ID is checked before returning native biomarkers, units/ranges/status/category/sample collection context. |

Metric types include HR, temperature, HRV, steps/motion, sleep and sleep stages/graphs, recovery/movement indexes, SpO2, VO2max, activity minutes and permitted glucose/metabolic measurements. Native glucose and estimates such as HbA1c are not equated to laboratory measurements. Vendor HRV/recovery algorithms are not reinterpreted. Unknown/future metric names and fields remain available in `daily` and `raw`.

Common getters cover sleep, heart rate, HRV, steps, activity, temperature, glucose and oxygen saturation. They select native objects with `selectUltrahumanMetrics`; native objects share identity with raw. Each getter requests the full daily envelope once. `getData` makes sequential calls; call `ring.api.daily` once when you need many metrics from a single response. `getPpg` returns recording metadata, not a fabricated live PPG stream. Home metrics and blood reports remain native tools.

## PPG recordings and files

Recording starts/stops in the vendor app's Developer Mode. Personal token `ring` access is required. This integration does not remotely start an acquisition. The docs both show an optional shared-user email and describe own recordings only: targeted PPG eligibility is unvalidated, not a promise of all partner-user recordings.

The list reports `has_more` without a documented cursor/offset. It cannot be treated as a complete archive when saturated; reconcile explicit time ranges, preserve boundary duplicates by session ID and stop visibly when the smallest interval remains saturated. No invented `page` or offset is sent.

Completed sessions may include a one-hour presigned download URL. That URL is a credential: retain list responses in memory, exclude them from logs/Drive/persistent polling records, and never attach account Authorization to the file host. `createUltrahumanPpgDownloader` requires explicit allowed HTTPS origins and a host authorization callback, checks expiry/status, enforces a byte limit and authorizes again after the download. The supplied byte transport must refuse redirects and enforce the host's egress policy. No automatic download occurs. File-host origins are configured from an authorized current session, not guessed globally.

Files are documented as gzip-compressed NDJSON. Decompress with a bounded streaming gzip stage (browser/Node `DecompressionStream('gzip')` or a host worker) then pass chunks to `readUltrahumanPpg`. The parser has total-byte, line-byte and samples-per-record limits, strict UTF-8/JSON/finite numeric validation, AbortSignal checks and upstream iterator cleanup. It yields `{raw,text}` retaining unknown fields and the original line. `ts` is a Unix millisecond record timestamp; the parser does not invent per-sample timestamps, scale, units or an inter-record continuity guarantee. Run large decompression/parsing work in the existing host worker or a dedicated application worker; the parser imports no worker/SDK by itself.

## OAuth

`createUltrahumanOAuthClient` is a separate Bearer-authenticated client with `metrics({date})` and `userInfo()`. Exact OAuth resource paths differ from personal-token paths. Scopes are `profile`, `ring_data`, `cgm_data`; methods enforce their applicable grant before calling upstream. The public OAuth page does not publish response schemas for these resources, so those native bodies are explicitly open records. Personal-endpoint response types are not falsely attached to OAuth reads.

`ultrahumanAuthorizationUrl` requires host-managed state, a registered redirect and selected scopes. `createUltrahumanOAuth` provides confidential form code exchange, refresh and explicit revoke. The host/cloud engine owns one-use state and refresh serialization/storage. Persist every rotated refresh token before another read. The docs conflict between a week and one day for expiry; the implementation uses the actual `expires_in` response. An absent rotated refresh token fails rather than silently retaining the old token against the stated rotation requirement. Scope expansion is rejected by the provider. Revoke does not automatically purge local records; engine disconnect/purge is separate.

The public contract has no PKCE fields and requires a client secret. The cloud provider explicitly declares that documentation gap; it does not silently retry without PKCE or pretend to support public/browser secret-bearing OAuth. Tokens and client secrets remain host-side.

## Durable daily polling

`createUltrahumanProvider` plugs into the existing CloudEngine/encrypted worker store. It schedules only daily snapshots, with calendar-date IDs, explicit source calendar metadata, content revisions, persisted bounded history cursors, overlap reconciliation and conservative per-app/account budgets. Home, blood and PPG list/file reads are explicit native operations until their complete archive contracts are established. No webhook API is invented. Polling starts only when the host schedules the engine.

Two host hooks are required because the public identity/calendar contracts are incomplete:

- `verifyIdentity(context)` must independently verify the credential-to-consenting-account binding. A supplied email or target ID is not proof. Personal routes have no public identity read; OAuth user_info fields are undocumented. Use approved identity documentation/current authenticated responses or a trusted host account-link verification. Never implement this hook by echoing `target.providerUserId`.
- `calendarDate(context)` supplies the account's known current timezone policy. `ultrahumanCalendarDate(timeZone,nowMs)` is provided. Calendar stepping never converts sleep/sample clocks into UTC or guesses the user's timezone.

Without a verified identity hook, use explicitly authorized direct reads; do not claim a verified multi-user polling account. The generic engine continues to own scopes/owner checks, rotating credentials, revocation, retries/429, cancellation, encrypted persistence and shutdown. Personal-token daily reads use a fresh access probe and do not invent OAuth scope grants. Configurable polling floors/overlap cannot prove vendor retention, latency or complete deletion history.

## Audit and validation

The [machine-readable audit](../../../evidence/coverage/ultrahuman-coverage.json) records all seven read endpoints plus code/refresh/revoke and public conflicts. Native models cover all five personal response families and the published metric objects. Fields inferred from examples are optional/nullable, null-only/unpublished fields remain unknown, and integer IDs may be lossless decimal strings. Models are expected contracts, not complete runtime schema validation.

Focused synthetic protocol, parser, authorization/download, common type and real encrypted-worker engine tests are used. No personal account/OAuth token, ring/PPG recording, Home device, blood report, live sharing grant, actual file download or provider quota has been validated. No account keys or source examples are distributed.

Primary sources reviewed 2026-10-22: [Vision personal documentation](https://vision.ultrahuman.com/developer-docs), [OAuth documentation](https://vision.ultrahuman.com/developer-docs?type=oauth). Client-side tabs were audited from their public documentation bundle; its hash is in the coverage report. The older Notion documentation has a different earlier path and is not used as a fallback endpoint.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Cloud request · Core · ultrahumanDevice

`health-codec/api/sources/ultrahuman` · [Type declarations](../../../dist/integrations/ultrahuman/device.d.ts) · [Client types](../../../dist/cloud/ultrahuman.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createUltrahumanPersonalClient(clientOptions)` | The client to pass to `ultrahumanDevice`. |
| `ultrahumanDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getHrv(request)` | `result.data.hrv` |
| `await device.getSteps(request)` | `result.data.steps` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getTemperature(request)` | `result.data.temperature` |
| `await device.getGlucose(request)` | `result.data.glucose` |
| `await device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` |
| `await device.getPpg()` | `result.data.ppg` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `daily`, `home`, `ppgRecordings`, `bloodReports`, `bloodReport` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Driver = ReturnType<typeof ultrahumanDevice>;

type SensorInputs = {
  clientOptions: Parameters<typeof createUltrahumanPersonalClient>[0];
  request: Parameters<Driver['getSleep']>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof ultrahumanDevice>;
type ClientOptions = Parameters<typeof createUltrahumanPersonalClient>[0];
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
  | 'temperature'
  | 'glucose'
  | 'oxygenSaturation'
  | 'ppg'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
