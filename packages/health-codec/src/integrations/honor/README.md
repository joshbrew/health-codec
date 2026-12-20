# HONOR Health Kit

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../docs/wearables/HONOR.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected signed Health Kit cloud reads and notifications**

Public-spec/software baseline checked. Enterprise/region grants, live account and native SDK remain gated.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Cloud request · `honorDevice`

#### Setup

Supply `client` when creating the driver. See the [driver guide](../../../docs/wearables/HONOR.md) for the accepted values.

Use `HonorTimeRange { fromMs, toMs }` for `request`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { honorDevice } from 'health-codec/cloud/honor';

const sensor = honorDevice(client);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor');

  const result = await device.getHeartRate(request);

  if (result.status === 'ok') {
    console.log(result.data.heartRate);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `honorDevice` |
| --- | --- |
| Read once | `getHeartRate(request)`, `getSleep(request)`, `getSteps(request)`, `getGlucose(request)`, `getBloodPressure(request)`, `getOxygenSaturation(request)`, `getWeight(request)`, `getBodyComposition(request)`, `getTemperature(request)`, `getActivity(request)` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `sampleSets`, `statistics`, `sampleRecords`, `statisticRecords`, `healthRecords`, `sportRecords` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `heartRate`, `sleep`, `steps`, `activity` | `data`, `headers` |
| `glucose`, `bloodPressure`, `oxygenSaturation`, `weight`, `bodyComposition`, `temperature` | `length` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Save a response

Call this from your sync job or Refresh button. Supply `saveBatch` to persist the decoded data, original response and receipt time. Use source record IDs and timestamps to handle repeated or late uploads.

~~~js
const page = await device.getHeartRate(request);
if (page.status !== 'ok') throw page;
await saveBatch([page]);
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Stop any poller you started and close your own store or HTTP client. Closing the handle leaves the account grant in place.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

[Owned routes and factory](integration.json) · [Usage, contracts and access limits](../../../docs/wearables/HONOR.md) · [Primary-source review](source.json)

`health-codec/cloud/honor` exports the isolated host-only signed cloud client and `honorDevice`. Protocol: HONOR HTTPS JSON POST, not Huawei. The common handle exposes HR/sleep/steps/workouts and observed-collection glucose/BP/oxygen/weight/body-composition/temperature getters. `.api` exposes all four read routes and typed sample/statistic row tools. No native SDK, account connection, timer or other integration loads on import.

Public documentation establishes row fields but not most top-level sample/statistic collection names or every app/platform entitlement. Those gaps stay explicit. The optional `health-codec/cloud/honor/account` entry supplies confidential OAuth and canonical CloudEngine polling; see [account setup](../../../docs/wearables/HONOR-ACCOUNT.md). [Selected3/3 final review](../../../docs/wearables/HONOR-FINAL.md) records the native SDK/mainland-China/enterprise,model,store,archive and notification gates; no native acquisition backend is claimed. Account/hardware acceptance stays last.

<!-- generated driver guide -->

## HONOR Health Kit

Selected public software review **3/3 complete**, overall partial/gated: four signed cloud reads, concrete public output types and a common handle, the separately selected [account login/refresh and polling pipeline](../../../docs/wearables/HONOR-ACCOUNT.md), and [published row projections/model/access matrix](../../../docs/wearables/HONOR-FINAL.md). Production entitlement, native acquisition and physical/account validation remain separate.

Import only `health-codec/cloud/honor`. It exports `createHonorClient`, `honorDevice`, request/response types and selector/scope tables. No Huawei package, HTTP server, database, scheduler, native SDK or other device is required or downloaded. The implementation lives in [its own folder](integration.json).

## Minimal host use

```ts
import { createHealthApi } from 'health-codec/api';
import { createHonorClient, honorDevice } from 'health-codec/cloud/honor';

// Your privileged host resolves the authorized owner/account and a fresh token.
// Its CloudContext transport must honor signal, allowed origins, bytes, deadlines,
// quota policy and lossless-integer JSON. Do not construct it from public input.
const client = createHonorClient(
  ({ signal }) => authorizedHonorContext({ signal }),
  { appId: serverConfig.honorAppId, secretId: serverSecrets.honorSecretId },
);
const watch = createHealthApi({ watch: honorDevice(client) }).device(
  'watch',
);
await watch.start(); // Inert activation of the configured client.
const result = await watch.getHeartRate({ fromMs, toMs });
if (result.status === 'ok') {
  const rows = result.data.heartRate.data.data.heartRateData;
  // result.raw is the same CloudResponse: native envelope and headers untouched.
}
await watch.disconnect();
```

`authorizedHonorContext` above is your host function, not an exported utility. This entry is the low-level read client; select the [account adapter](../../../docs/wearables/HONOR-ACCOUNT.md) for the existing engine's login/refresh/polling workflow. Direct reads use an already authorized OAuth2 credential and target `{providerId:'honor',providerUserId:openId,environment:'production'}`; its owner/user authorization belongs to the host. `environment:'sandbox'` selects the separately documented test host and requires a matching context. The context factory is called on each request, enabling host-managed token replacement without recreating a device. It receives the operation abort signal; link that signal into the real transport. An uncooperative callback cannot be forcibly stopped, but late aborted results are discarded.

The app signing secret **belongs on a trusted server/worker**, never a public page/mobile bundle, public metadata or request parameter. API keys alone do not grant user access. Requests use Base64 HMAC-SHA256 of the user's `openId` with the app's `secretId`, exactly as HONOR documents; this is not encryption of a whole request. The key is lazily imported once per client through WebCrypto. Factory/import/start do not perform IO or start timers. A browser module-worker proof establishes language/runtime portability only; it does not make browser-distributed app secrets acceptable.

## Read coverage and native shapes

All four endpoints are JSON `POST /health/data/bridge/open/<endpoint>` under production `https://health-api.cloud.hihonor.com` or sandbox `https://healthsvc-test-drru.platform.hihonorcloud.com`. Bodies contain `startTime`, `endTime`, `dataTypes`, `openId`, `appId`, `accessToken`, `secretData`. Caller queries cannot override identity, app, token, host or signature.

| Native `.api` method | Endpoint / selectors | Common handle | Documented public output |
| --- | --- | --- | --- |
| `sampleSets(q)` | `sampleSets`; exactly one of `HEART_RATE`, `BLOOD_GLUCOSE`, `BLOOD_PRESSURE`, `BLOOD_OXYGEN`, `WEIGHT`, `HEIGHT`, `STRESS`, `OXYGEN_MAX`, `TEMPERATURE` | `getHeartRate(q)`; six more getters with an observed collection key | `heartRateData[].detail.dynamicHeartRate/restingHeartRate`; all nine separately published row types through `sampleRecords(type,{...q,field})`. Other top-level collection names stay unknown |
| `statistics(q)` | `sportStat`; one or more of `STEPS`, `CALORIES`, `STRENGTH`, `DISTANCE`, `ALTITUDE`, `HEART_RATE`, `STRESS`, `BLOOD_OXYGEN` | `getSteps(q)` | `stepData[].steps`; all eight separately published row types through `statisticRecords(type,{...q,field})`. Other top-level collection names stay unknown |
| `healthRecords(q)` | `healthRecord`; `SLEEP`, `MENSTRUAL_CYCLE` | `getSleep(q)` | `sleepData[]` with durations, quality, segments and clocks; `menstrualCycleData[]` with status, flow and pain |
| `sportRecords(q)` | `sportRecord`; five documented workout kinds below | `getActivity({...q,dataTypes})` | `sportRecord[]`, preview, summary, trace points, pace, sample batches, workout sections, extra metadata |

Workout kinds are `RECORD_RUNNING_OUTDOOR`, `RECORD_RUNNING_INDOOR`, `RECORD_WALKING_OUTDOOR`, `RECORD_RIDING`, `RECORD_JUMP_ROPE`. Callers select kinds explicitly; no default silently excludes other kinds. Additional workout HR/location/speed/elevation/steps data requires the corresponding grants; requesting the workout scope alone does not imply every sensor field. [Typed row tools](../../../docs/wearables/HONOR-FINAL.md) add published sample/statistic row hints without inventing top-level collection names. The common factory also provides glucose/BP/oxygen/weight/body-composition/temperature getters with explicit observed `field` inputs and canonical `{data,raw}` payloads.

Native results retain `{data:{code:'200',message?,data:{scopes?,...}},headers}`; the common coordinator adds the familiar metric key without altering this body. Published fields have optional/nullable hints because permission-filtered or unavailable data is not a zero measurement. Unknown extensions survive. Only the response examples define structures; interfaces are documented projections, not a guarantee every record contains every field. Unsafe integer timestamp tokens remain strings through the host's `lossless-integers` transport. Source values, zero, null, missing, scope names and ordering remain unchanged. No new vendor data format or computed physiology is introduced.

Mixed clocks/units matter: queries and outer health/sample/daily intervals use milliseconds; sleep stages and sleep/wake instants use seconds; workout record/preview/sample/trace instants use seconds. Sleep durations are minutes. Workout preview distance is meters and speed decimeters/second, trace altitude meters and speed meters/second, section distance/stride/rise/descent centimeters and speed km/h. Detail sample `elevation` is signed decimeters; pace units are carried by their native code. Some power/altitude/derived sample units are not specified in the public REST example and are deliberately not guessed. `.api` exposes the native structures, including HONOR's `trashFrequency` spelling. No raw PPG, ECG, EEG, RR/HRV, device inventory or per-watch identity is inferred from these history endpoints.

## Request bounds, failures and permissions

Supply explicit safe integer `{fromMs,toMs}` with increasing bounds, both before the context's `nowMs`. Sample/statistic/workout requests are limited to seven elapsed days and health records to 30. Larger reads must be split by the host; no silent truncation and no synthetic pagination/cursor. Documented history horizons are sample 180 days, workouts 90, daily statistics seven including today, health records 30 including today; **health first authorization is today only**. Calendar/timezone and original authorization constraints remain provider policy, rather than an invented UTC retention filter. Optional `endTime` is part of HONOR's wire API, but this client requires it explicitly to avoid implicit windows or future clipping.

Input types reject unknown/duplicate selectors and public subject injection before transport. Credential scopes are checked against the endpoint's documented scope URIs. HONOR requires app approval plus user consent and a way to revoke all/some permissions. **Its scope table marks some health categories Android-only while REST pages document them**, including sleep/stress/temperature/VO2/cycles; the scope table also omits sample weight/height entries. Use only the paths/scopes approved for your app/platform/region. Availability of a JS method is not entitlement evidence. These inconsistencies remain a documented access gate; no automatic fallback or Huawei substitution occurs.

The host's existing `CloudContext.request` is the sole network route: enforce allowed origins, no redirects/cookies, response-byte/time limits, owner isolation and quotas there. No public quota rate was established, so this read layer does not invent one. It neither persists records nor logs secrets. Service code `10012` maps to `reauthorization-required`; `10022/10023` to `forbidden`; `999/10100` to `transient`; other service failures to `provider-error`. Native failure messages and host exception text do not enter public errors. Transport `CloudError` identity is shared with `health-codec/cloud`; its existing rate/deadline details survive. Common getters report sanitized source errors; success bodies remain native.

Runtime checks validate the successful envelope and documented field/container kinds, including nested workouts. Iterative traversal covers unknown extensions too, with default 100000 value entries, maximum 64 nested levels and configurable `maxEntries` (1–1000000). This is additional to host byte/time bounds, not full vendor-schema or clinical validation. Schema descriptions are shared across calls; no per-poll schema compilation, JSON clone, backend thread or repeated SDK import.

## Sources and acceptance

[Samples](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-sampleData), [statistics](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-statisticdata), [health records](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-health-record), [workouts](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-sports-record), [permissions](https://developer.honor.com/cn/docs/11005/guides/scope), [app availability](https://www.honor.com/uk/support/content/en-us15824237/), [cloud-sync settings](https://www.honor.com/uk/support/content/en-us15824238/). Review date: 2026-11-02; machine-readable notes are in [source.json](source.json).

Focused synthetic tests cover requests/signatures, native response shapes, identity/scope/window gates, malformed payloads, budgets, cancellation, errors and common getters; strict positive/negative TypeScript consumers cover editor hints. Browser-worker, isolated install and selected bundle proofs do not claim a real account, model, phone app, GATT protocol or SDK build. [Account login/verification/refresh and scheduler integration](../../../docs/wearables/HONOR-ACCOUNT.md) is implemented separately. [Final native/model/store/export/push review](../../../docs/wearables/HONOR-FINAL.md) records enterprise/mainland-China/native SDK and other unresolved access contracts. Physical/live accounts remain priority1,last.
