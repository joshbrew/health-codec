# IHealth cloud and selected native SDK

<!-- generated overview -->

[All drivers](../README.md) / [Home health and sleep](../README.md#home-health-and-sleep) · [Detailed guide](../../../docs/home-health/IHEALTH.md) · [API reference and types](#api-reference-and-types)

**Read saved measurements or connect a supported monitor through your app.** Use the iHealth cloud account for history or supply the mobile SDK for a supported model.

**External resources** · [iHealth developer guide](https://developer.ihealthlabs.com/documentation)

<details>
<summary>Supported formats and testing limits</summary>

OpenAPI v2 cloud and selected supplied mobile SDK

BP3L/BP5S/HS2/PO3 and cloud contracts checked. Host SDK, native platform, device and account acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Blood pressure](#setup) | Cloud request · Core | Request records |
| [Events](#option-1) | Host session · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read blood pressure once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Blood pressure · Cloud request · `iHealthDevice`

#### Setup

Run on your server. Use an authorized account. `clientOptions.request` is your HTTP function. It takes a request object and returns `{ data, headers }`. Keep account tokens on the server. [Account setup](../../../docs/home-health/IHEALTH.md).

| Pass in | Where it comes from |
| --- | --- |
| `clientOptions` | The connection and authorization settings for this account. Include `clientId`, `clientSecret`, `redirectUri`, `sc`, `sv`, `accessToken`, `providerUserId`, `apiNames`, `request`, `authorizeRead`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ clientOptions })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { iHealthDevice } from 'health-codec/api/sources/ihealth';
import { createIHealthDataClient } from 'health-codec/cloud/ihealth';

export async function runSensor({ clientOptions }) {
  const client = createIHealthDataClient(clientOptions);
  const sensor = iHealthDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getBloodPressure();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `bloodPressure`. Look for `length`. The connection closes after the read.

To try weight, change `device.getBloodPressure()` to `device.getWeight()` in the task. Look under `result.data.weight`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Blood pressure | `device.getBloodPressure()` | `result.data.bloodPressure` | `length` |
| Weight | `device.getWeight()` | `result.data.weight` | `length` |
| Glucose | `device.getGlucose()` | `result.data.glucose` | `length` |
| Oxygen saturation | `device.getOxygenSaturation()` | `result.data.oxygenSaturation` | `length` |
| Activity | `device.getActivity()` | `result.data.activity` | `length` |
| Sleep | `device.getSleep()` | `result.data.sleep` | `length` |
| Nutrition | `device.getNutrition()` | `result.data.nutrition` | `length` |
| Temperature | `device.getTemperature()` | `result.data.temperature` | `length` |
| Heart rate | `device.getHeartRate()` | `result.data.heartRate` | `length` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `HeightUnit`, `WeightUnit`, `dateofbirth`, `gender` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `measurements`, `pages`, `profile` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getBloodPressure();
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Read two metrics together

Read two metrics in sequence. Check the result for each metric separately.

~~~js
const batch = await device.getData({
  bloodPressure: undefined,
  weight: undefined,
});

console.log(batch.results.bloodPressure);
console.log(batch.results.weight);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

[API reference and types for `iHealthDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Events · Host session · Core · iHealthSdkDevice</summary>

### Events · Host session · `iHealthSdkDevice`

#### Setup

[Find the connection settings and examples](../../../docs/home-health/IHEALTH.md).

| Pass in | Where it comes from |
| --- | --- |
| `model` | The exact model you are using. `IHealthSdkModel`. |
| `input` | The data or connection your app gives the driver. Include `deviceId`. |
| `setup` | The value passed to the connection function when the driver starts. Include `targetUserId`, `connectionId`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ model, input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { iHealthSdkDevice } from 'health-codec/local/ihealth';

export async function runSensor({ model, input, setup }) {
  const sensor = iHealthSdkDevice(model, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | See format below |

Choose one SDK model. Its model-specific events and measurements share the same adapter. Keep the event type and original native payload.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `getDeviceInfo`, `startMeasurement`, `getBattery`, `begin`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `iHealthSdkDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID: `ihealth`. [Full guide](../../../docs/home-health/IHEALTH.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| Selected BP3L/BP5S/HS2/PO3 native SDK | implemented with injected Android/iOS bindings;physical acceptance pending | [client](native/client.ts), [types](native/types.ts), [runtime](native/runtime.ts), [codec](native/codec.ts), [device](native/device.ts) | `health-codec/local/ihealth` |
| Global OpenAPI V2 user cloud | implemented:ten measurement lists,profile,OAuth helpers and explicit unbinding | [client.ts](cloud/client.ts), [expected types](cloud/types.ts), [device.ts](device.ts) | `health-codec/cloud/ihealth` |

Common handle: `iHealthDevice` from `health-codec/api/sources`. Native tools use `.api`;native records/units/source clocks and credential-stripped page envelopes accompany familiar getters. Per-user ownership,grants,SC/SV and per-request host authorization are explicit. No automatic polling,regional fallback,SDK dependency or binary download. The selected mobile SDK adapter uses `iHealthSdkDevice` from `health-codec/local/ihealth`;[native guide](../../../docs/home-health/IHEALTH-NATIVE.md). Android license and iOS permission/build requirements differ;other models and broader concurrency remain follow-ups. See the guide for the exact access and acceptance boundaries.

<!-- generated driver guide -->

## iHealth — OpenAPI V2 cloud

Independent server-side JavaScript client for the documented global OpenAPI V2 user routes. Ten measurement families, user profile, native OAuth exchange/refresh and explicit consent unbinding are implemented. Expected record/envelope types and common getters preserve native fields, unit codes and source clocks. Cloud data is separate from live Bluetooth/device SDK streams.

## Account-bound use

```ts
import {
  createIHealthDataClient,
  parseIHealthApiNames,
} from 'health-codec/cloud/ihealth';
import { createHealthApi } from 'health-codec/api';
import { iHealthDevice } from 'health-codec/api/sources/ihealth';

// grant is from your server's completed OAuth flow,stored under a verified account.
const native = createIHealthDataClient({
  clientId,
  clientSecret,
  redirectUri,
  sc,
  sv,
  accessToken: grant.AccessToken,
  providerUserId: grant.UserID,
  apiNames: parseIHealthApiNames(grant.APIName),
  request,
  authorizeRead: (input) => job.authorizeIHealthRead(input),
});
const device = createHealthApi({ iHealth: iHealthDevice(native) }).device(
  'iHealth',
);
await device.start();
const result = await device.getBloodPressure({ startTime: 0, count: 100 });
if (result.status === 'ok') consume(result.data.bloodPressure, result.raw);
await device.disconnect();
```

`sc` and the per-API `sv` values are assigned to your registered application. `sv` is a map such as `{ OpenApiBP: assignedBpValue, OpenApiWeight: assignedWeightValue }`; do not reuse one API's value for another. Missing grant/SV rejects before a request. `parseIHealthApiNames()` selects only this adapter's known API names; the full native grant string remains on the OAuth response. The common getter surface does not confer consent or entitlement.

`request` is the existing `CloudContext['request']` transport contract from `health-codec/cloud`. It receives `{ url, method, headers?, body?, numericMode? }` and returns `{ data, headers }`. Inject your server's bounded HTTPS transport with HTTP-status checking, no redirects/cookies, byte/deadline/abort limits, integer-preserving JSON parsing and quota policy. The provider requires credentials in query URLs for these reads/token flows: redact complete URLs and credential values from logs, traces, errors and frontend responses. Keep this client and its secrets on your server.

`authorizeRead({ providerUserId, apiName })` is required before every page/profile read. Bind it to your host principal, account ownership, consent, quotas and scheduled/notification job. The client snapshots configured identity, credentials and SV/grant maps. `start()` does not retarget the account, acquire consent, refresh tokens or start a polling timer. Construct another client after rotating a grant. The host transport owns cancellation of in-flight network calls; disconnect ends the common handle without revoking consent implicitly.

## Coverage and expected results

`native.measurements(metric, query)` returns `{ providerUserId, metric, records, nextPageIndex, raw }`. A literal metric narrows its record/envelope type. Native fields remain native; there is no second normalized measurement schema or alias.

| Metric / common getter | Path / native array / grant | Expected fields beyond shared record metadata |
| --- | --- | --- |
| `bloodPressure` / `getBloodPressure` | `bp` / `BPDataList` / `OpenApiBP` | HP/LP/HR, BPL, IsArr; page BPUnit |
| `weight` / `getWeight` | `weight` / `WeightDataList` / `OpenApiWeight` | WeightValue, BMI, BoneValue, DCI, FatValue, MuscaleValue, WaterValue, VFR; page WeightUnit |
| `glucose` / `getGlucose` | `glucose` / `BGDataList` / `OpenApiBG` | BG, DinnerSituation, DrugSituation, Carbs, MedicineList, InsulinList; page BGUnit |
| `oxygenSaturation` / `getOxygenSaturation` | `spo2` / `BODataList` / `OpenApiSpO2` | BO, HR |
| `activity` / `getActivity` | `activity` / `ARDataList` / `OpenApiActivity` | Calories, DistanceTraveled, Steps; page DistanceUnit |
| `sleep` / `getSleep` | `sleep` / `SRDataList` / `OpenApiSleep` | Awaken, EndTime, FallSleep, HoursSlept, SleepEfficiency, StartTime, start_time, end_time |
| `food` / `getNutrition` | `food` / `FoodDataList` / `OpenApiFood` | Amount, Calories, FoodKind, FoodName; page FoodUnit |
| `sport` / native access | `sport` / `SPORTDataList` / `OpenApiSport` | Calories, SportEndTime, SportName, SportStartTime, start_time, end_time |
| `temperature` / `getTemperature` | `temperature` / `TemperatureDataList` / `OpenApiT` | Result; page TemperatureUnit |
| `heartRate` / `getHeartRate` | `heartrate` / `HeartRateDataList` / `OpenApiHR` | HeartRate |

Each common result has the selected native array under `data.<metric>` (`data.nutrition` for food) and its native page under `raw`. Native sport reports remain available on `.api.measurements('sport', query)` and `.api.pages('sport', query)`.

`getProfile({ locale? })` / `.api.profile()` uses `OpenApiUserInfo` and the exact configured user's profile path. It validates returned `userid`, retaining height/weight unit codes, dateofbirth, gender, height, logo, nickname and weight. Encoded portrait URLs remain data; no image is downloaded.

Shared record hints include DataID, MDate, LastChangeTime, DataSource, TimeZone, time_zone, measurement_time, Lat, Lon and Note where supplied. Source schemas vary: fields absent from a record stay absent. Unknown extensions remain `unknown`. Types describe expected provider output; runtime checks focus on routing, identity, envelopes and pagination rather than exhaustive clinical-field validation. Medication/insulin item schemas are not specified by the public tables and deliberately remain unknown rather than receiving invented types. `MuscaleValue` is the documented field spelling, with no alternate alias.

BP uses HP for systolic and LP for diastolic. `IsArr: -1` means unavailable rather than false; zero BP/HR values and `Lat/Lon: -1` are preserved. Body-composition negative values, unit preferences, manual source and native dates likewise remain untouched. Large numeric IDs survive as decimal strings when the host honors `numericMode: 'lossless-integers'`.

`iHealthUnitCodes` provides the documented code labels for HeightUnit, WeightUnit, BPUnit, BGUnit, FoodUnit, DistanceUnit and TemperatureUnit. It does not convert records or assign a unit when none is present. Prefer actual returned unit fields over assumptions about the requested locale. Source epoch timestamps and formatted text coexist; no formatted source time is parsed into UTC or used to overwrite another clock. Sleep summary fields are not relabeled as inferred stages or normalized durations.

## Bounded pagination and response handling

Queries accept `startTime`/`endTime` in Unix **seconds**, `pageIndex` starting at one, `count` from 1 to 1000 (local default 100), and locale `default`, `en_US`, `en_UK` or `user`. Omitted history bounds accept provider defaults; they do not request all historical data. Count is a local bound, not a claim about plan entitlement or the provider's maximum.

```ts
for await (const page of device.api.pages(
  'sleep',
  {
    startTime,
    endTime,
    count: 100,
    locale: 'user',
  },
  { maxPages: 50 },
)) {
  await persist(page.records, page.raw);
}
```

The iterator retains one page and authorizes each read. `maxPages` defaults to 100 (maximum 1000), then rejects visibly if continuation remains. Next/previous links must use the fixed HTTPS origin/port, exact user/metric path, unambiguous permitted parameters and consistent credentials/query bounds. Next pages must advance by one. Requests are reconstructed from pinned credentials and the original query; arbitrary response URLs are never followed. Empty pages cannot advertise more data. Count/page metadata is checked when supplied, and contradictory missing continuations reject rather than claiming a complete archive.

Known credential fields are removed recursively from returned JSON. Pagination URLs have their credential/redirect parameters removed after validation. This is the intentional difference from an entirely unedited provider envelope; native measurement fields, unit codes, source timestamps, unknown noncredential fields and page metadata otherwise survive. Do not forward the injected transport's original response directly to another client. Sanitization has depth/node bounds and does not accumulate history.

HTTP-success bodies can still contain provider errors. Rate-limit bodies become `CloudError('rate-limited')`; expired/revoked tokens become `reauthorization-required`; other documented provider failures become sanitized errors without upstream URLs/messages/secrets. There is no implicit retry, regional fallback or guessed backoff. Documented plan quotas differ, and the portal's older sections disagree on some limits: configure your host's actual assigned quota and honor throttling.

## OAuth,rotation and unbinding

```ts
import { createIHealthOAuth } from 'health-codec/cloud/ihealth';

const oauth = createIHealthOAuth({
  clientId,
  clientSecret,
  redirectUri,
  request,
});
const login = oauth.authorizationRequest({
  apiNames: ['OpenApiBP'],
  state: oneUseNonce,
});
// Store login and nonce server-side;send login.url to the user's browser.
// On callback,verify session/nonce/consent/error and consume the transaction once.
const grant = await oauth.exchangeCode({
  code,
  redirectUri: login.redirectUri,
});
const rotated = await oauth.refresh({
  refreshToken: grant.RefreshToken,
  providerUserId: grant.UserID,
  redirectUri: login.redirectUri,
});
```

The documented callback mechanism allows query parameters inside the redirect URI. The helper puts state there and returns the exact URI for subsequent exchanges. It does not assume undocumented top-level state echo or PKCE support. Use a registered HTTPS base redirect with no preexisting `state`; persist the generated callback, bind it to the initiating session, verify returned state yourself, and consume it before exchanging a code. The helper does not authenticate callbacks or store transactions. Callback acceptance by the assigned live application still needs priority-1 account validation.

Token exchange uses the documented native GET flow with `grant_type=authorization_code`. Refresh uses `response_type=refresh_token`, not a substituted OAuth field. Native APIName, AccessToken, RefreshToken, Expires, UserID, client_para and token_type remain unchanged. Exchange requires UserID; refresh rejects a returned conflicting UserID. Serialize refreshes and atomically replace the host's stored grant. If refresh omits UserID, retain the already verified stored account binding. Do not log token request URLs.

`oauth.unbind({ accessToken, providerUserId })` explicitly POSTs form data to the separately documented port-443 unbinding endpoint. The host transport must allow that exact endpoint as well as the data/token origin on port 8443. Unbinding does not delete your archive or establish that every token is invalidated. Archive deletion/revocation policy belongs to the host.

## Notifications,polling and optional backends

`parseIHealthNotifications(body)` parses up to 1000 native collection hints. UserID, SubscriptionId, CollectionType and MDate survive; comma-separated heart-rate time strings are not turned into a guessed chronology. This parser provides **no** sender authentication, replay protection, account selection or verified deletion event. The public PubSub section does not establish a complete signature/replay contract. Your registered endpoint must apply its approved sender policy, match already verified accounts and enqueue authorized bounded reads. A hint is not a measurement to ingest blindly.

For polling, run the client in your host's authorized per-account jobs with saved watermarks, overlap/reconciliation and an assigned quota. Each job may iterate pages explicitly. This entry supplies request/response handles, not a CloudEngine provider, token vault, scheduler or HTTP server. It can run inside an existing Node worker/server; network-bound JSON reads do not create an additional worker or timer. SDKs, React Native, Bluetooth libraries and mobile backends are not package dependencies or implicit downloads.

## Separate local SDK route

The selected BP3L, BP5S, HS2 and PO3 native SDK baseline is now implemented in the optional `health-codec/local/ihealth` entry. It supplies model-specific common getters, live waves/results/history/metadata, explicit platform side effects and bounded ownership/cleanup over a host-linked SDK. See [the full native guide](../../../docs/home-health/IHEALTH-NATIVE.md). No browser-native proprietary GATT codec or SDK binary is included.

The current React Native v2 guide requires Android license authentication and native permissions/build setup; it says iOS does not require SDK license authentication. This package loads neither runtime implicitly. Other SDK models, broader concurrency and physical/platform acceptance remain explicit follow-ups.

## Sources and validation

Reviewed 2026-10-28: [official public OpenAPI portal](https://developer.ihealthlabs.com/documentation), [vendor reference client linked by that portal](https://github.com/ihealth-webmaster/OpenAPI-V2), [current native SDK quickstart](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/quickstart/), [current SDK repository](https://github.com/MyVitals/iHealth-rn-sdk), [BP native workflow](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/blood_pressure/bp3l/), [scale native workflow](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/scale/hs2/). Public documentation-bundle/reference hashes and exact coverage limits are in [ihealth-coverage.json](../../../evidence/coverage/ihealth-coverage.json). No vendor source, SDK, binary, example credentials or user tokens are redistributed.

20 focused synthetic tests plus 21 relevant shared checks pass, with strict public consumer hints. Tests exercise all ten lists/profile, common/native use, authorization, SC/SV/grant snapshots, continuation bounds/retarget rejection, credential removal, provider errors, OAuth callbacks/refresh/unbinding and unverified notification shapes. No live account, cloud entitlement, real callback, physical hardware or mobile SDK was used. Account/device acceptance stays priority 1. [Integration folder](README.md), [route manifest](integration.json).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Blood pressure · Cloud request · Core · iHealthDevice

`health-codec/api/sources/ihealth` · [Type declarations](../../../dist/integrations/ihealth/device.d.ts) · [Client types](../../../dist/cloud/ihealth.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `createIHealthDataClient(clientOptions)` | The client to pass to `iHealthDevice`. |
| `iHealthDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getBloodPressure()` | `result.data.bloodPressure` |
| `await device.getWeight()` | `result.data.weight` |
| `await device.getGlucose()` | `result.data.glucose` |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getSleep()` | `result.data.sleep` |
| `await device.getNutrition()` | `result.data.nutrition` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `measurements`, `pages`, `profile` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  clientOptions: Parameters<typeof createIHealthDataClient>[0];
};
~~~

The typed function starts with `export async function runSensor({ clientOptions }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof iHealthDevice>;
type ClientOptions = Parameters<typeof createIHealthDataClient>[0];
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getBloodPressure']>;
type Reply = Awaited<ReturnType<Device['getBloodPressure']>>;
type BloodPressureData = typeof result.data.bloodPressure;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'bloodPressure'
  | 'weight'
  | 'glucose'
  | 'oxygenSaturation'
  | 'activity'
  | 'sleep'
  | 'nutrition'
  | 'temperature'
  | 'heartRate'
  | 'profile'
>['data'];

type Native = Device['api'];
~~~

<a name="api-2"></a>

<details>
<summary>Events · Host session · Core · iHealthSdkDevice</summary>

`health-codec/local/ihealth` · [Type declarations](../../../dist/local/ihealth.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `iHealthSdkDevice(model, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `IHealthSdkSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `getDeviceInfo`, `startMeasurement`, `getBattery`, `begin`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof iHealthSdkDevice>[0];
type Definition = ReturnType<typeof iHealthSdkDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  model: Parameters<typeof iHealthSdkDevice>[0];
  input: Parameters<typeof iHealthSdkDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ model, input, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof iHealthSdkDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Home health and sleep](../README.md#home-health-and-sleep) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
