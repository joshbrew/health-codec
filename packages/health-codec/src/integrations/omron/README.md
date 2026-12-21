# Omron US Partner API

<!-- generated overview -->

[All drivers](../README.md) / [Home health and sleep](../README.md#home-health-and-sleep) · [Detailed guide](../../../docs/home-health/OMRON.md) · [API reference and types](#api-reference-and-types)

**Look up uploaded blood pressure, weight or activity records.** Use the approved US partner app and the account that shared the readings.

**External resources** · [OMRON developer guide](https://omron-connect-create.readme.io/docs/omron-partner-api)

<details>
<summary>Supported formats and testing limits</summary>

US Partner cloud measurement API

OAuth/native/common and notification-triggered reads implemented. Partner/live-account acceptance and direct SDK access pending/gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read blood pressure once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Blood pressure · Cloud request · `omronUsDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/home-health/OMRON.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `environment`, `request`, `accessToken`, `providerUserId`, `authorizeRead`. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { omronUsDevice } from 'health-codec/api/sources/omron';
import { createOmronUsDataClient } from 'health-codec/cloud/omron';

export async function runSensor({ clientOptions, request }) {
  const client = createOmronUsDataClient(clientOptions);
  const sensor = omronUsDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getBloodPressure(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `bloodPressure`. Look for `length`. The connection closes after the read.

To try activity, change `device.getBloodPressure(request)` to `device.getActivity()` in the task. Look under `result.data.activity`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Blood pressure | `device.getBloodPressure()` | `result.data.bloodPressure` | `length` |
| Activity | `device.getActivity()` | `result.data.activity` | `length` |
| Weight | `device.getWeight()` | `result.data.weight` | `length` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `measurements`, `pages` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getBloodPressure(request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  bloodPressure: undefined,
  activity: undefined,
});

console.log(batch.results.bloodPressure);
console.log(batch.results.activity);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `omronUsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `omron`. [Full guide](../../../docs/home-health/OMRON.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| US Partner API cloud | implemented, registered account required | [client.ts](cloud/client.ts), [expected records](cloud/types.ts), [device.ts](device.ts) | `health-codec/cloud/omron` |

Common handle: `omronUsDevice` from `health-codec/api/sources`. Native tools use `.api`; common getters retain native arrays and full raw responses. Server-side injected transport, fixed verified subject, mandatory per-page authorization and notification-driven reads. No timer, SDK installation or direct Bluetooth claim. Approval-gated SDK and regional follow-ups are documented in the guide.

<!-- generated driver guide -->

## Omron — US Partner API

Server-side, notification-triggered blood-pressure, activity and weight access. The implementation is independent JavaScript with typed native records, OAuth helpers and common device getters. It installs no SDK, starts no scheduler and makes no requests on import or construction. Real staging/production access requires registered application credentials and user consent; no account or physical monitor was used for the focused checks.

## Minimal device use

```ts
import { createOmronUsDataClient } from 'health-codec/cloud/omron';
import { createHealthApi } from 'health-codec/api';
import { omronUsDevice } from 'health-codec/api/sources/omron';

// These values come from your server's verified account and authorized job.
const native = createOmronUsDataClient({
  environment: 'sandbox',
  accessToken,
  providerUserId,
  request,
  authorizeRead: ({ providerUserId, type }) =>
    job.authorize(providerUserId, type),
});
const device = createHealthApi({ omron: omronUsDevice(native) }).device(
  'omron',
);
await device.start();
const result = await device.getBloodPressure({
  since: '2026-01-01',
  limit: 100,
});
if (result.status === 'ok') {
  consume(result.data.bloodPressure, result.raw);
}
await device.disconnect();
```

`request` is the existing `CloudContext['request']` host transport contract from `health-codec/cloud`: `{ url, method, headers, body, numericMode?, allowEmptyResponse? } → Promise<{ data, headers }>`. Supply your bounded server transport with a job abort signal/deadline, response-byte limit, JSON integer preservation, HTTPS-origin policy, successful-HTTP-status enforcement and quota handling. The client does not supply an HTTP server, token vault or CloudEngine provider/scheduler. Do not put its token or OAuth secret in a browser bundle. Disconnect ends the common handle; cancellation of an in-flight request belongs to the injected transport's job signal.

Account identity is fixed at construction. `start()` does not select another user or login implicitly. Rebuild the client after verified token refresh. The required `authorizeRead` callback runs before **every** page and must verify your host principal, consent, account binding and permitted notification job. An empty callback is appropriate only in synthetic examples/tests. Never select credentials from an unverified webhook body or decoded JWT.

## Typed native access

| Handle | Result |
| --- | --- |
| `getBloodPressure(query)` | `data.bloodPressure`: native BP array; full envelope on `raw` |
| `getActivity(query)` | `data.activity`: daily records, optional hourly values; full envelope on `raw` |
| `getWeight(query)` | `data.weight`: native weight/body-composition records; full envelope on `raw` |
| `.api.measurements({ type, ...query })` | `{ providerUserId, type, records, nextKey, raw }`; records narrow from the literal type |
| `.api.pages(query, { maxPages })` | Explicit async page iterator; no accumulated history or timer |

Queries accept `since` as a valid `YYYY-MM-DD`, `limit` from 1 to 1000 (local bound, default 100), `sortOrder` (`asc` default or `desc`) and a numeric/decimal-string `paginationKey`. `includeHourlyActivity` is permitted only for activity. Pagination follows the selected metric key even if native `truncated` is false. Missing key or empty page ends iteration; repeated keys, malformed envelopes, oversized pages and exhausted `maxPages` reject. `maxPages` defaults to 100 and is bounded to 1000. There is no guessed date-based continuation, automatic retry or silent partial-success result.

All three record types expose native `id`, date/time strings, offset and device type. BP adds systolic/diastolic, pulse, units and optional `possibleAfib`; flagged zero values remain zero. Activity includes steps, aerobic steps, calories/units, `dailyDistance`, `distanceUnits` and hourly records. Weight includes `idExt`, weight/preference, resting metabolism, visceral fat, skeletal muscle, body fat and BMI. Unknown extensions stay available as `unknown`. Numeric strings remain strings, negative body-composition sentinels remain negative, and unsafe integer IDs stay decimal strings when the host honors `numericMode: 'lossless-integers'`.

Source date strings may lack a zone; offset examples differ in representation. No UTC conversion or unit conversion is inferred. App-entered `deviceType: 'manual'` readings remain distinguishable. Activity daily totals may be replaced by subsequent uploads: reconcile by native identity rather than summing repeated daily records. Runtime checks cover structural routing and key fields, not full clinical/schema validation of every extension.

## Login, refresh and notifications

`createOmronUsOAuth({ environment, clientId, clientSecret, redirectUri, request })` exposes:

- `authorizationUrl({ state, scopes, nonce? })`: consent URL without the secret. Scope values are `bloodpressure`, `activity`, `weight`, `openid`, `offline_access`.
- `exchangeCode({ code, scopes })`: native token response.
- `refresh(refreshToken)`: native rotated tokens; atomically replace the host's stored grant.
- `revoke(refreshToken)`: explicit consent revocation request. Existing access-token validity is not inferred from its result.

Redirect URIs must be HTTPS and registered. Bind state to the initiating login session, verify it on callback and consume it once. The host verifies ID-token signature, issuer, audience, lifetime and nonce against its approved Omron configuration before trusting the subject. No JWT-decoding shortcut is provided. Returned camel-case/snake-case expiry/token-type fields remain native; conflicting expiry values reject. Token storage, refresh serialization, authorization-code lifetime and revocation policy belong to your server.

`omronUsEndpoints(environment)` returns fixed US staging/production authorization, token, measurement and revocation URLs. It does not accept arbitrary origins or silently switch regions. `parseOmronUsNotification(value)` returns only an `{ id, timestamp, type }` wakeup hint, accepting documented numeric/string timestamps. It does **not** authenticate the sender, verify replay protection or authorize account selection. Use your registered endpoint and approved sender policy, reconcile against already verified accounts, then enqueue a bounded authorized read. The vendor calls for notification-triggered measurement reads, so this adapter has no periodic polling helper.

## Coverage and access limits

| Route | State |
| --- | --- |
| Public US server-to-server Partner API | Implemented with 13 synthetic tests and strict public-type checks; live-account acceptance deferred |
| Direct Bluetooth / Connectivity SDK / Data Sharing Platform | Approval/commercial SDK routes; no wire adapter or vendor binary included |
| Europe temperature/oxygen and other regional contracts | Not implemented by this US client; no inferred regional compatibility |
| Physical model identification, all monitor/scale models, raw waveform access | Not claimed by cloud records or common getters |

The selected cloud implementation is complete at this boundary. Unavailable direct SDK specifications remain an access follow-up; they do not block work on the next vendor. See [machine-readable coverage](../../../evidence/coverage/omron-coverage.json), [route manifest](integration.json) and [integration folder](README.md).

## Sources and checks

Reviewed 2026-10-28: [Omron registration requirements](https://omron-connect-create.readme.io/docs/omron-partner-api), [public US Partner API contract](https://omronhealthcare-ohi.atlassian.net/wiki/spaces/API/pages/2480308225/Omron%2BPartner%2BAPI%2Bfor%2BUS), [integration products/SDK](https://www.digitalhealth.omronconnect.com/omron-connect-create). Example credentials/tokens from source documentation are not included in this package.

Focused checks: `node --test packages/health-codec/tests/omron.test.mjs`; public hints compile through `tests/tsconfig.cloud.json`. Checks exercise notification gates, fixed subjects/endpoints, native preservation, page bounds/repetition, OAuth token rotation/revocation and common/native handles. They do not contact Omron or validate an account.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Blood pressure · Cloud request · Core · omronUsDevice

`health-codec/api/sources/omron` · [Type declarations](../../../dist/integrations/omron/device.d.ts) · [Client types](../../../dist/cloud/omron.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createOmronUsDataClient(clientOptions)` | The client to pass to `omronUsDevice`. |
| `omronUsDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getBloodPressure(request)` or `await device.getBloodPressure()` | `result.data.bloodPressure` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getWeight()` | `result.data.weight` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `measurements`, `pages` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Driver = ReturnType<typeof omronUsDevice>;

type SensorInputs = {
  clientOptions: Parameters<typeof createOmronUsDataClient>[0];
  request: Parameters<Driver['getBloodPressure']>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof omronUsDevice>;
type ClientOptions = Parameters<typeof createOmronUsDataClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getBloodPressure']>;
type Reply = Awaited<ReturnType<Device['getBloodPressure']>>;
type BloodPressureData = typeof result.data.bloodPressure;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'bloodPressure'
  | 'activity'
  | 'weight'
>['data'];

type Native = Device['api'];
~~~

[Back to Home health and sleep](../README.md#home-health-and-sleep) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
