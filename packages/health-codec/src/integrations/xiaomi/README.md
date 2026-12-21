# Xiaomi / Redmi

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/XIAOMI.md) · [API reference and types](#api-reference-and-types)

**Read synced phone records or listen for live heart rate.** Choose a phone health store for history. Live heart rate requires a model with Bluetooth broadcast enabled.

**External resources** · [Xiaomi support](https://www.mi.com/global/support/faq/details/KA-243012/)

<details>
<summary>Supported formats and testing limits</summary>

Observed phone stores, selected HR broadcast/Wear and TCX route

Shared software/profile checks. Exact model/firmware, private BLE/cloud/export and actual device acceptance remain.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Sleep](#setup) | Phone health history · Core | Request records |
| [Heart rate](#option-1) | Live Bluetooth · Core | Read, subscribe, collect samples |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read sleep once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Save changes](#save-a-page-of-changes)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Sleep · Phone health history · `xiaomiHealthDevice`

#### Setup

Sync the device to the phone’s health store first. Use the source app IDs from that store. Call from a permission button to request the last 24 hours of sleep. [Set up the phone bridge](../../../docs/wearables/XIAOMI.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `bridge`, `deviceId`, `provider`, `originAppIds`, `records`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { xiaomiHealthDevice } from 'health-codec/local/xiaomi';

export async function runSensor({ input }) {
  const toTimeMs = Date.now();
  const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };
  const sensor = xiaomiHealthDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      metrics: ['sleep'],
      requestPermissions: true,
    });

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

**What you should see** · The console shows the reading under `sleep`. Look for `changes`, `hasMore`, `nextCursor`. The connection closes after the read.

To try heart rate, change `device.getSleep(request)` to `device.getHeartRate(request)` in the task. Also request permission for `heartRate` in `metrics`. Check the request options for this reading. Look under `result.data.heartRate`.

**No data?** Check the selected date range, the source app and the phone’s read permissions. An empty page can be valid.

#### Readings and data fields

| Reading | Read once | Where to find it | Data fields |
| --- | --- | --- | --- |
| Sleep | `device.getSleep(request)` | `result.data.sleep` | `changes`, `hasMore`, `nextCursor` |
| Heart rate | `device.getHeartRate(request)` | `result.data.heartRate` | `changes`, `hasMore`, `nextCursor` |
| Steps | `device.getSteps(request)` | `result.data.steps` | `changes`, `hasMore`, `nextCursor` |
| Oxygen saturation | `device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` | `changes`, `hasMore`, `nextCursor` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `changes`, `hasMore`, `nextCursor` |
| Weight | `device.getWeight(request)` | `result.data.weight` | `changes`, `hasMore`, `nextCursor` |
| Body composition | `device.getBodyComposition(request)` | `result.data.bodyComposition` | `changes`, `hasMore`, `nextCursor` |
| Respiration | `device.getRespiration(request)` | `result.data.respiration` | `changes`, `hasMore`, `nextCursor` |
| Beat intervals or variability (HRV) | `device.getHrv(request)` | `result.data.hrv` | `changes`, `hasMore`, `nextCursor` |
| Temperature | `device.getTemperature(request)` | `result.data.temperature` | `changes`, `hasMore`, `nextCursor` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `kind`, `brand`, `provider`, `originAppIds` |

Call a getter again to refresh the data. This connection has no live subscription.

When switching readings, request access to the new record type at startup. The sleep example uses the past 24 hours.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Save a page of changes

Use the same time range, metric and source for the next page. Your app supplies `saveBatch` to apply upserts and deletions. Only advance the cursor after the write succeeds.

~~~js
const page = await device.getSleep(request);
if (page.status !== 'ok') throw page;

const sleep = page.data.sleep;
await saveBatch(sleep.changes);
if (sleep.hasMore) {
  const nextRequest = { ...request, cursor: sleep.nextCursor };
  console.log(nextRequest);
}
~~~

#### Cleanup

1. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
2. Save the cursor only after storing its page. Closing the handle leaves the phone’s permission settings unchanged.

[API reference and types for `xiaomiHealthDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Heart rate · Live Bluetooth · Core · xiaomiHeartRateDevice</summary>

### Heart rate · Live Bluetooth · `xiaomiHeartRateDevice`

#### Setup

[Find the connection settings and examples](../../../docs/wearables/XIAOMI.md).

| Pass in | Where it comes from |
| --- | --- |
| `model` | The exact model you are using. |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Call it from your Connect button with `await runSensor({ model, targetUserId })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  xiaomiHeartRateDevice,
} from 'health-codec/local/xiaomi/heart-rate';

export async function runSensor({ model, targetUserId }) {
  const sensor = xiaomiHeartRateDevice(model);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `hr`, `rrIntervalsMs`, `sensorContact`. The connection closes after the read.

**No data?** Wake the device, check that another app is not using it, then pair from a button on HTTPS or localhost.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `hr`, `rrIntervalsMs`, `sensorContact`, `timestamp`, `energyExpendedKj` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.hr, data?.rrIntervalsMs);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart rate** · Each notification adds one BPM value at host receipt time. Keep the full reading for RR intervals, contact and energy.

~~~js
const recording = device.record('heartRate', {
  capacity: 4096,
  batchSize: 5,
  maxWaitMs: 1000,
});

try {
  const batch = await recording.getBatch();
  if (batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  }
} finally {
  await recording.stop();
}
~~~

Call `await recording.getBatch()` again before stopping to get the next unread group. After the last group it returns `undefined`. [Set a deadline or read several devices](../../../docs/api/RECORDING.md#wait-for-a-batch).

#### Record numeric samples in batches

Use this for automatic updates. This example runs for up to ten seconds and keeps the latest 4,096 samples per channel in memory. Replace the log with your storage call to keep each group.

~~~js
const recording = device.record('heartRate', {
  capacity: 4096,
  batchSize: 5,
  maxWaitMs: 1000,

  onBatch(batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
  console.log(recording.latest(10));
} finally {
  clearTimeout(timer);
}
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('heartRate')) {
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

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('heartRate', {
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `xiaomiHeartRateDevice`](#api-2)

</details>

<!-- end overview -->

Owned routes: [integration.json](integration.json). [Setup, native I/O and scope](../../../docs/wearables/XIAOMI.md). [Current source observations](source.json).

Selected review **3/3 complete**,overall partial/gated:[final model/access matrix](../../../docs/wearables/XIAOMI-FINAL.md). [TCX finite replay](../../../docs/files/TCX.md) uses the existing canonical reader in its own format folder;[final observations](final-source.json) retain account-archive,partner-cloud and exact-model gates.

`xiaomiHealthDevice` from `health-codec/local/xiaomi` uses exact observed publisher IDs and explicitly observed native record types. Only configured keys produce common getters. Native pages/changes/cursors stay canonical and complete native methods remain on `.api`; no alternative Xiaomi record envelope is created.

Step2: `xiaomiHeartRateDevice` from `health-codec/local/xiaomi/heart-rate` adds exact documented-model broadcast guidance over the existing standard HRS probe/decoder. [Local sources](local-source.json) and [usage/model/export boundaries](../../../docs/wearables/XIAOMI-LOCAL.md). Existing Wear companion/common implementation stays in its owned Wear folder, with an isolated `health-codec/local/wear/device` entry. No duplicate brand-specific Wear runtime is created.

Mi Fitness, Zepp Life imports, model, phone platform, app version and region are separate scope questions. App/store access is not hardware identity, a proprietary radio protocol or a general cloud entitlement. TCX is documented for a specific route export, but its reader and actual Xiaomi file acceptance remain separate. No native/cloud backend is downloaded or loaded by these entries.

<!-- generated driver guide -->

## Xiaomi / Redmi

Selected review **3/3 complete**, overall partial/gated:[model/access matrix](../../../docs/wearables/XIAOMI-FINAL.md). `xiaomiHealthDevice` provides typed publisher-scoped phone history with observed native mappings. The separate [local guide](../../../docs/wearables/XIAOMI-LOCAL.md) covers selected-model HR broadcast and the isolated existing Wear common entry. [TCX replay](../../../docs/files/TCX.md) reuses the existing canonical parser with a finite common handle. [Owned routes](integration.json), [history sources](source.json), [local sources](local-source.json).

Xiaomi documents Mi Fitness → Apple Health sharing and, for selected current models, Health Connect sharing. Those instructions do not specify a complete native field matrix for every app/version/region/model. Select the publisher from real authorized records and configure only native types you actually observe. This library checks that scope and type; it cannot certify the host's observation or identify a physical watch from a publisher name. [iOS sharing](https://www.mi.com/global/support/faq/details/KA-243012/), [Smart Band11 Active sharing](https://www.mi.com/global/support/faq/details/KA-728033/).

## Small workflow

```js
import { createHealthApi } from 'health-codec/api';
import { xiaomiHealthDevice } from 'health-codec/local/xiaomi';

const band = createHealthApi({
  band: xiaomiHealthDevice({
    ...storeOptions, // Your native bridge, authorized participant, connection and logical phone-store IDs.
    provider: 'health-connect', // Use 'healthkit' with the Apple bridge.
    originAppIds: [selectedOrigin.appId], // Actual observed publisher, not a guessed brand/package alias.
    records: { sleep: 'sleep', heartRate: 'heartRate', steps: 'steps' }, // Only if observed.
  }),
}).device('band');
await band.start({ requestPermissions: true });

try {
  const sleep = await band.getSleep({ fromTimeMs, toTimeMs });
  if (sleep.status === 'ok')
    await save(sleep.data.sleep, sleep.raw.nextCursor);
} finally {
  await band.disconnect();
}
```

`storeOptions`, `selectedOrigin`, the history window and `save` are host-owned. See [publisher discovery/selection](../../../docs/api/HEALTH-ORIGINS.md) and [native setup](../../../docs/health-services/HEALTH-HISTORY.md) for the actual Android/Apple bridge. `observeHealthOrigins(page).origins` contains entries with `.origin`; select that native origin object for `selectedOrigin`. Discover through a bounded authorized page and inspect its actual metric/native type rather than scanning all history. The profile supports either an observed Mi Fitness or other explicitly selected Xiaomi-related publisher; it does not assume Mi Fitness, Zepp Life and imported records are interchangeable.

Setup defaults to the native types explicitly declared in `records`; pass `metrics` to narrow them further. Setup checks availability, filtering capability and permission state, and requests native permissions only when `requestPermissions: true`. It reads no health records. An outdated bridge gets an actionable update state before a permission prompt or data access. Mi Fitness's own pairing, cloud synchronization and Apple/Health Connect sharing must be enabled by its user beforehand; this handle does not log in or enable those settings.

Only configured keys generate getters and editor hints. `{steps:'steps'}` exposes `getSteps()` and `getProfile()`, with no pretend sleep/HRV/PPG getter. A profile configuration is an explicit host assertion of observed types, not a discovery result or vendor guarantee. Invalid keys/types, empty mappings and cloud credential fields reject before native work. Native sample/record/time/concurrency limits and cancellation remain available through `storeOptions` and common requests.

## Typed output and native access

Each getter returns `status:'ok'`, `data.<metric>` and `raw` pointing to the same typed canonical `HealthHistoryPage<selectedNativeType>`. It retains upserts/deletions, exact publisher metadata, native type, native units, record/sample clocks and offsets, `hasMore` and the scoped version 2 `nextCursor`. It does not return an unbounded original SDK object or reshape records into a new Xiaomi schema. Empty data cannot establish a denied read grant, unsupported wearable or absent account history. Apple read access remains `unknown` even after a successful permission prompt.

| Configured key / generated getter | Explicit observed native choice | Shape/meaning |
| --- | --- | --- |
| `sleep` / `getSleep` | `sleep` | Native sleep stages and boundaries |
| `heartRate` / `getHeartRate` | `heartRate` or `restingHeartRate` | Native series/quantity in bpm; repeated timestamps and zero retained |
| `steps` / `getSteps` | `steps` | Count quantity; no inferred daily total |
| `oxygenSaturation` / `getOxygenSaturation` | `bloodOxygen` | Native percent quantity |
| `activity` / `getActivity` | `exercise`, `activeEnergy`, `distance`; Android also `totalEnergy` | Exercise/laps/segments/authorized route state, kcal or distance remain distinct |
| `weight` / `getWeight` | `bodyMass` | Native mass quantity |
| `bodyComposition` / `getBodyComposition` | `bodyFat` or `leanBodyMass` | Native percent or mass; no BMI/body-composition calculation |
| `respiration` / `getRespiration` | `respiratoryRate` | Native rate quantity |
| `hrv` / `getHrv` | Apple `hrvSdnn`; Android `hrvRmssd` | Distinct native statistics in ms; not interchangeable |
| `temperature` / `getTemperature` | `bodyTemperature` or `basalBodyTemperature`; Android also `skinTemperature` | Native scalar or skin delta series; absent baseline remains absent |

This table lists allowed **host-observed store contracts**, not fields Xiaomi promises to export. No HRV, temperature, raw PPG, ECG, proprietary score or feature is inferred from hardware marketing. The provider-specific generic types reject incompatible mappings and preserve the exact output type in editor hints.

The complete concrete store client remains on `.api`: native history pages/iteration, changes and Android change-token methods, actual availability, permissions and cancellation. Use those native methods for additional authorized types or a second native category behind one common metric, without broadening publisher scope or pretending two categories have the same meaning. Common getters cannot retarget through an untyped `record` override. Each getter reads one bounded page; request the next cursor explicitly and save data/deletions with its checkpoint atomically. Disconnect closes this owned store client and fences pending callbacks; construct a new profile/client for a new session. [Native client contract](../../../docs/health-services/HEALTH-HISTORY.md).

## Model, export and cloud boundaries

Mi Fitness sharing and record availability vary with model, app, region and phone platform. Xiaomi's [Watch2 reference](https://www.mi.com/global/support/faq/details/KA-235636/) identifies Wear OS on that model; it does not make Smart Band, Redmi or S-series watches Wear OS devices. Existing [Wear source tools](../../../docs/wearables/WEAR.md) are a separate potential live route, requiring exact sensor enumeration, native permissions and model acceptance. No Xiaomi-specific Wear/proprietary Bluetooth decoder is added in this step.

Xiaomi documents a user-owned [account download](https://www.mi.com/sg/support/article/KA-11566/), but that page does not publish the archive's actual schema. [Redmi Smart Band2 export guidance](https://www.mi.com/uk/support/faq/details/KA-229079/) distinguishes device/app capabilities; general CSV wording does not define column, clock or unit contracts. No filename/CSV/JSON parser is guessed. Existing Apple XML, Strava and FIT tools remain separate format-specific routes when those actual files/records are available.

The [older Health Cloud SDK page](https://dev.mi.com/docs/micloud/health/android_sdk/) describes partner/ecosystem access and app registration, not unrestricted current Mi Fitness access. Current entitlement, API/auth/refresh/scopes/subject routing, delivery/polling limits and actual expected responses must be established before a cloud client is implemented. No token extraction, login automation or universal polling is added. [Zepp Life transfer](https://www.mi.com/uk/support/faq/details/KA-231328/) can bring historical categories into Mi Fitness; keep source provenance rather than authenticating a physical model from the app.

All three selected review increments are complete. The [final matrix](../../../docs/wearables/XIAOMI-FINAL.md) keeps exact-model and approved-access gates explicit; TCX route replay remains separate from the still-unspecified account archive. Physical devices, real native-store ingestion and live accounts remain priority 1, last. Xiaomi fixtures are synthetic, not Mi Fitness captures. HealthKit Swift still needs Apple compilation/device acceptance. Next queued target:HONOR.

Validation: 50 focused JavaScript checks (11 new and 39 affected), strict concrete positive/negative consumer hints, core build, real browser module-worker, authenticated acquisition-worker HTTP and isolated offline core-only install pass. The selected browser graph is 43,200 bytes across the Xiaomi entry, canonical store client, common API and shared profile coordinator. It contains no other device, cloud client, native SDK or Capacitor runtime.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Phone health history · Core · xiaomiHealthDevice

`health-codec/local/xiaomi` · [Type declarations](../../../dist/local/xiaomi.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `xiaomiHealthDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', { metrics: ['sleep'], requestPermissions: true })` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getSteps(request)` | `result.data.steps` |
| `await device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getWeight(request)` | `result.data.weight` |
| `await device.getBodyComposition(request)` | `result.data.bodyComposition` |
| `await device.getRespiration(request)` | `result.data.respiration` |
| `await device.getHrv(request)` | `result.data.hrv` |
| `await device.getTemperature(request)` | `result.data.temperature` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof xiaomiHealthDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof xiaomiHealthDevice>;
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
  | 'steps'
  | 'oxygenSaturation'
  | 'activity'
  | 'weight'
  | 'bodyComposition'
  | 'respiration'
  | 'hrv'
  | 'temperature'
  | 'profile'
>['data'];

type Native = Device['api'];
~~~

<a name="api-2"></a>

<details>
<summary>Heart rate · Live Bluetooth · Core · xiaomiHeartRateDevice</summary>

`health-codec/local/xiaomi/heart-rate` · [Type declarations](../../../dist/local/xiaomi/heart-rate.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `xiaomiHeartRateDevice(model)` | The driver to register as `sensor`. |
| `await health.start('sensor', { targetUserId, connectionId: crypto.randomUUID() })` | The connected `device`. Settings use `XiaomiHeartRateSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('heartRate', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  model: Parameters<typeof xiaomiHeartRateDevice>[0];
  targetUserId: string;
};
~~~

The typed function starts with `export async function runSensor({ model, targetUserId }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof xiaomiHeartRateDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
