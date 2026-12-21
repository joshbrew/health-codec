# HONOR Health Kit

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/HONOR.md) · [API reference and types](#api-reference-and-types)

**Look up heart rate, steps or blood pressure in Health Kit.** Use an approved HONOR app and a signed request for the wearer’s region and account.

**External resources** · [HONOR Health API](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/request-sampleData)

<details>
<summary>Supported formats and testing limits</summary>

Selected signed Health Kit cloud reads and notifications

Public-spec/software baseline checked. Enterprise/region grants, live account and native SDK remain gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read heart rate once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save a response](#save-a-response)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Heart rate · Cloud request · `honorDevice`

#### Setup

[Find the connection settings and examples](../../../docs/wearables/HONOR.md).

| Pass in | Where it comes from |
| --- | --- |
| `client` | The connected client for this device or account. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ client })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { honorDevice } from 'health-codec/cloud/honor';

export async function runSensor({ client }) {
  const toMs = Date.now();
  const request = { fromMs: toMs - 86_400_000, toMs };
  const sensor = honorDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getHeartRate(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `data`, `headers`. The connection closes after the read.

To try sleep, change `device.getHeartRate(request)` to `device.getSleep(request)` in the task. Check the request options for this reading. Look under `result.data.sleep`.

**No data?** Check the signed-in account, the permissions it granted and the requested dates.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `data`, `headers` |
| Sleep | `device.getSleep(request)` | `result.data.sleep` | `data`, `headers` |
| Steps | `device.getSteps(request)` | `result.data.steps` | `data`, `headers` |
| Glucose | `device.getGlucose(request)` | `result.data.glucose` | `length` |
| Blood pressure | `device.getBloodPressure(request)` | `result.data.bloodPressure` | `length` |
| Oxygen saturation | `device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` | `length` |
| Weight | `device.getWeight(request)` | `result.data.weight` | `length` |
| Body composition | `device.getBodyComposition(request)` | `result.data.bodyComposition` | `length` |
| Temperature | `device.getTemperature(request)` | `result.data.temperature` | `length` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `data`, `headers` |

Call a getter again to refresh the data. This connection has no live subscription.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `sampleSets`, `statistics`, `sampleRecords`, `statisticRecords`, `healthRecords`, `sportRecords` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `honorDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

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

Focused synthetic tests cover requests/signatures, native response shapes, identity/scope/window gates, malformed payloads, budgets, cancellation, errors and common getters; strict positive/negative TypeScript consumers cover editor hints. Browser-worker, isolated install and selected bundle proofs do not claim a real account, model, phone app, GATT protocol or SDK build. [Account login/verification/refresh and scheduler integration](../../../docs/wearables/HONOR-ACCOUNT.md) is implemented separately. [Final native/model/store/export/push review](../../../docs/wearables/HONOR-FINAL.md) records enterprise/mainland-China/native SDK and other unresolved access contracts. Physical/live accounts remain priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Heart rate · Cloud request · Core · honorDevice

`health-codec/cloud/honor` · [Type declarations](../../../dist/cloud/honor.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `honorDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getSteps(request)` | `result.data.steps` |
| `await device.getGlucose(request)` | `result.data.glucose` |
| `await device.getBloodPressure(request)` | `result.data.bloodPressure` |
| `await device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` |
| `await device.getWeight(request)` | `result.data.weight` |
| `await device.getBodyComposition(request)` | `result.data.bodyComposition` |
| `await device.getTemperature(request)` | `result.data.temperature` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `sampleSets`, `statistics`, `sampleRecords`, `statisticRecords`, `healthRecords`, `sportRecords` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  client: Parameters<typeof honorDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ client }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof honorDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'heartRate'
  | 'sleep'
  | 'steps'
  | 'glucose'
  | 'bloodPressure'
  | 'oxygenSaturation'
  | 'weight'
  | 'bodyComposition'
  | 'temperature'
  | 'activity'
>['data'];

type Native = Device['api'];
~~~

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
