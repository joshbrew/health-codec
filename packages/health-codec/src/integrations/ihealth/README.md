# IHealth cloud and selected native SDK

<!-- generated overview -->

[Driver directory](../README.md#home-health-and-sleep) · [Guide](../../../docs/home-health/IHEALTH.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**OpenAPI v2 cloud and selected supplied mobile SDK**

BP3L/BP5S/HS2/PO3 and cloud contracts checked. Host SDK, native platform, device and account acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · Cloud request · Host session. Expand the other options below for their setup and examples.

### Cloud request · `iHealthDevice`

#### Setup

**Account data** · Run the client on a trusted host. Keep credentials there and handle renewals in the app.

Use the authorized account and check the [provider guide](../../../docs/home-health/IHEALTH.md) for grants and query limits.

Pass `clientId`, `clientSecret`, `redirectUri`, `sc`, `sv`, `accessToken`, `providerUserId`, `apiNames`, `request`, `authorizeRead` in `clientOptions`. Supply the HTTP request function from your host.

~~~js
import { createHealthApi } from 'health-codec/api';
import { iHealthDevice } from 'health-codec/api/sources/ihealth';
import { createIHealthDataClient } from 'health-codec/cloud/ihealth';

const client = createIHealthDataClient(clientOptions);
const sensor = iHealthDevice(client);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor');

  const result = await device.getBloodPressure();

  if (result.status === 'ok') {
    console.log(result.data.bloodPressure);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `iHealthDevice` |
| --- | --- |
| Read once | `getBloodPressure()`, `getWeight()`, `getGlucose()`, `getOxygenSaturation()`, `getActivity()`, `getSleep()`, `getNutrition()`, `getTemperature()`, `getHeartRate()`, `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `measurements`, `pages`, `profile` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `bloodPressure`, `weight`, `glucose`, `oxygenSaturation`, `activity`, `sleep`, `nutrition`, `temperature`, `heartRate` | `length` |
| `profile` | `HeightUnit`, `WeightUnit`, `dateofbirth`, `gender` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>iHealthSdkDevice · Host session · health-codec/local/ihealth</summary>

### Host session · `iHealthSdkDevice`

#### Setup

Supply `model`, `input` when creating the driver. See the [driver guide](../../../docs/home-health/IHEALTH.md) for the accepted values. Include `targetUserId`, `connectionId` in `setup` (`IHealthSdkSetup`).

`model` uses `IHealthSdkModel`. `input` uses `IHealthSdkDeviceOptions { deviceId }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { iHealthSdkDevice } from 'health-codec/local/ihealth';

const sensor = iHealthSdkDevice(model, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `iHealthSdkDevice` |
| --- | --- |
| Read once | `getEvents()` |
| Stream names | `events` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `getDeviceInfo`, `startMeasurement`, `getBattery`, `begin`, `close` |

Choose one SDK model. Its model-specific events and measurements share the same adapter. Keep the event type and original native payload.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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
| `bloodPressure` / `getBloodPressure` | `bp` / `BPDataList` / `OpenApiBP` | HP/LP/HR,BPL,IsArr;page BPUnit |
| `weight` / `getWeight` | `weight` / `WeightDataList` / `OpenApiWeight` | WeightValue,BMI,BoneValue,DCI,FatValue,MuscaleValue,WaterValue,VFR;page WeightUnit |
| `glucose` / `getGlucose` | `glucose` / `BGDataList` / `OpenApiBG` | BG,DinnerSituation,DrugSituation,Carbs,MedicineList,InsulinList;page BGUnit |
| `oxygenSaturation` / `getOxygenSaturation` | `spo2` / `BODataList` / `OpenApiSpO2` | BO,HR |
| `activity` / `getActivity` | `activity` / `ARDataList` / `OpenApiActivity` | Calories,DistanceTraveled,Steps;page DistanceUnit |
| `sleep` / `getSleep` | `sleep` / `SRDataList` / `OpenApiSleep` | Awaken,EndTime,FallSleep,HoursSlept,SleepEfficiency,StartTime,start_time,end_time |
| `food` / `getNutrition` | `food` / `FoodDataList` / `OpenApiFood` | Amount,Calories,FoodKind,FoodName;page FoodUnit |
| `sport` / native access | `sport` / `SPORTDataList` / `OpenApiSport` | Calories,SportEndTime,SportName,SportStartTime,start_time,end_time |
| `temperature` / `getTemperature` | `temperature` / `TemperatureDataList` / `OpenApiT` | Result;page TemperatureUnit |
| `heartRate` / `getHeartRate` | `heartrate` / `HeartRateDataList` / `OpenApiHR` | HeartRate |

Each common result has the selected native array under `data.<metric>` (`data.nutrition` for food) and its native page under `raw`. Native sport reports remain available on `.api.measurements('sport', query)` and `.api.pages('sport', query)`.

`getProfile({ locale? })` / `.api.profile()` uses `OpenApiUserInfo` and the exact configured user's profile path. It validates returned `userid`, retaining height/weight unit codes,dateofbirth,gender,height,logo,nickname and weight. Encoded portrait URLs remain data; no image is downloaded.

Shared record hints include DataID,MDate,LastChangeTime,DataSource,TimeZone,time_zone,measurement_time,Lat,Lon and Note where supplied. Source schemas vary: fields absent from a record stay absent. Unknown extensions remain `unknown`. Types describe expected provider output;runtime checks focus on routing,identity,envelopes and pagination rather than exhaustive clinical-field validation. Medication/insulin item schemas are not specified by the public tables and deliberately remain unknown rather than receiving invented types. `MuscaleValue` is the documented field spelling,with no alternate alias.

BP uses HP for systolic and LP for diastolic. `IsArr: -1` means unavailable rather than false;zero BP/HR values and `Lat/Lon: -1` are preserved. Body-composition negative values,unit preferences,manual source and native dates likewise remain untouched. Large numeric IDs survive as decimal strings when the host honors `numericMode: 'lossless-integers'`.

`iHealthUnitCodes` provides the documented code labels for HeightUnit,WeightUnit,BPUnit,BGUnit,FoodUnit,DistanceUnit and TemperatureUnit. It does not convert records or assign a unit when none is present. Prefer actual returned unit fields over assumptions about the requested locale. Source epoch timestamps and formatted text coexist; no formatted source time is parsed into UTC or used to overwrite another clock. Sleep summary fields are not relabeled as inferred stages or normalized durations.

## Bounded pagination and response handling

Queries accept `startTime`/`endTime` in Unix **seconds**, `pageIndex` starting at one, `count` from 1 to 1000 (local default 100), and locale `default`, `en_US`, `en_UK` or `user`. Omitted history bounds accept provider defaults;they do not request all historical data. Count is a local bound,not a claim about plan entitlement or the provider's maximum.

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

The iterator retains one page and authorizes each read. `maxPages` defaults to 100 (maximum 1000),then rejects visibly if continuation remains. Next/previous links must use the fixed HTTPS origin/port,exact user/metric path,unambiguous permitted parameters and consistent credentials/query bounds. Next pages must advance by one. Requests are reconstructed from pinned credentials and the original query;arbitrary response URLs are never followed. Empty pages cannot advertise more data. Count/page metadata is checked when supplied,and contradictory missing continuations reject rather than claiming a complete archive.

Known credential fields are removed recursively from returned JSON. Pagination URLs have their credential/redirect parameters removed after validation. This is the intentional difference from an entirely unedited provider envelope;native measurement fields,unit codes,source timestamps,unknown noncredential fields and page metadata otherwise survive. Do not forward the injected transport's original response directly to another client. Sanitization has depth/node bounds and does not accumulate history.

HTTP-success bodies can still contain provider errors. Rate-limit bodies become `CloudError('rate-limited')`;expired/revoked tokens become `reauthorization-required`;other documented provider failures become sanitized errors without upstream URLs/messages/secrets. There is no implicit retry,regional fallback or guessed backoff. Documented plan quotas differ,and the portal's older sections disagree on some limits: configure your host's actual assigned quota and honor throttling.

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

The documented callback mechanism allows query parameters inside the redirect URI. The helper puts state there and returns the exact URI for subsequent exchanges. It does not assume undocumented top-level state echo or PKCE support. Use a registered HTTPS base redirect with no preexisting `state`;persist the generated callback,bind it to the initiating session,verify returned state yourself,and consume it before exchanging a code. The helper does not authenticate callbacks or store transactions. Callback acceptance by the assigned live application still needs priority-1 account validation.

Token exchange uses the documented native GET flow with `grant_type=authorization_code`. Refresh uses `response_type=refresh_token`,not a substituted OAuth field. Native APIName,AccessToken,RefreshToken,Expires,UserID,client_para and token_type remain unchanged. Exchange requires UserID;refresh rejects a returned conflicting UserID. Serialize refreshes and atomically replace the host's stored grant. If refresh omits UserID,retain the already verified stored account binding. Do not log token request URLs.

`oauth.unbind({ accessToken, providerUserId })` explicitly POSTs form data to the separately documented port-443 unbinding endpoint. The host transport must allow that exact endpoint as well as the data/token origin on port 8443. Unbinding does not delete your archive or establish that every token is invalidated. Archive deletion/revocation policy belongs to the host.

## Notifications,polling and optional backends

`parseIHealthNotifications(body)` parses up to 1000 native collection hints. UserID,SubscriptionId,CollectionType and MDate survive;comma-separated heart-rate time strings are not turned into a guessed chronology. This parser provides **no** sender authentication,replay protection,account selection or verified deletion event. The public PubSub section does not establish a complete signature/replay contract. Your registered endpoint must apply its approved sender policy,match already verified accounts and enqueue authorized bounded reads. A hint is not a measurement to ingest blindly.

For polling,run the client in your host's authorized per-account jobs with saved watermarks,overlap/reconciliation and an assigned quota. Each job may iterate pages explicitly. This entry supplies request/response handles,not a CloudEngine provider,token vault,scheduler or HTTP server. It can run inside an existing Node worker/server;network-bound JSON reads do not create an additional worker or timer. SDKs,React Native,Bluetooth libraries and mobile backends are not package dependencies or implicit downloads.

## Separate local SDK route

The selected BP3L,BP5S,HS2 and PO3 native SDK baseline is now implemented in the optional `health-codec/local/ihealth` entry. It supplies model-specific common getters,live waves/results/history/metadata,explicit platform side effects and bounded ownership/cleanup over a host-linked SDK. See [the full native guide](../../../docs/home-health/IHEALTH-NATIVE.md). No browser-native proprietary GATT codec or SDK binary is included.

The current React Native v2 guide requires Android license authentication and native permissions/build setup;it says iOS does not require SDK license authentication. This package loads neither runtime implicitly. Other SDK models,broader concurrency and physical/platform acceptance remain explicit follow-ups.

## Sources and validation

Reviewed 2026-10-28: [official public OpenAPI portal](https://developer.ihealthlabs.com/documentation), [vendor reference client linked by that portal](https://github.com/ihealth-webmaster/OpenAPI-V2), [current native SDK quickstart](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/quickstart/), [current SDK repository](https://github.com/MyVitals/iHealth-rn-sdk), [BP native workflow](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/blood_pressure/bp3l/), [scale native workflow](https://chenxuewei-ihealth.github.io/ihealthlabs-sdk-docs/docs/react-native/scale/hs2/). Public documentation-bundle/reference hashes and exact coverage limits are in [ihealth-coverage.json](../../../evidence/coverage/ihealth-coverage.json). No vendor source,SDK,binary,example credentials or user tokens are redistributed.

20 focused synthetic tests plus 21 relevant shared checks pass,with strict public consumer hints. Tests exercise all ten lists/profile,common/native use,authorization,SC/SV/grant snapshots,continuation bounds/retarget rejection,credential removal,provider errors,OAuth callbacks/refresh/unbinding and unverified notification shapes. No live account,cloud entitlement,real callback,physical hardware or mobile SDK was used. Account/device acceptance stays priority 1. [Integration folder](README.md), [route manifest](integration.json).
