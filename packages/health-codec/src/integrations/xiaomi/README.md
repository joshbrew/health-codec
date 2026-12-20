# Xiaomi / Redmi

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../docs/wearables/XIAOMI.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Observed phone stores, selected HR broadcast/Wear and TCX route**

Shared software/profile checks. Exact model/firmware, private BLE/cloud/export and actual device acceptance remain.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · Phone health history · Live Bluetooth. Expand the other options below for their setup and examples.

### Phone health history · `xiaomiHealthDevice`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/wearables/XIAOMI.md) for the accepted values. Pass the [connection or input settings](../../../docs/wearables/XIAOMI.md) as `setup`.

`input` uses `XiaomiHealthOptions { targetUserId, connectionId, bridge, deviceId, provider, originAppIds, records }`. Use `{ fromTimeMs, toTimeMs }` for `request`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { xiaomiHealthDevice } from 'health-codec/local/xiaomi';

const toTimeMs = Date.now();
const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };

const sensor = xiaomiHealthDevice(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getSleep(request);

  if (result.status === 'ok') {
    console.log(result.data.sleep);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `xiaomiHealthDevice` |
| --- | --- |
| Read once | `getSleep(request)`, `getHeartRate(request)`, `getSteps(request)`, `getOxygenSaturation(request)`, `getActivity(request)`, `getWeight(request)`, `getBodyComposition(request)`, `getRespiration(request)`, `getHrv(request)`, `getTemperature(request)`, `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes` |

| Metric | Fields inside `result.data[metric]` |
| --- | --- |
| `sleep`, `heartRate`, `steps`, `oxygenSaturation`, `activity`, `weight`, `bodyComposition`, `respiration`, `hrv`, `temperature` | `changes`, `hasMore`, `nextCursor` |
| `profile` | `kind`, `brand`, `provider`, `originAppIds` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>xiaomiHeartRateDevice · Live Bluetooth · health-codec/local/xiaomi/heart-rate</summary>

### Live Bluetooth · `xiaomiHeartRateDevice`

#### Setup

Supply `model` when creating the driver. See the [driver guide](../../../docs/wearables/XIAOMI.md) for the accepted values. Include `targetUserId`, `connectionId` in `setup` (`XiaomiHeartRateSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  xiaomiHeartRateDevice,
} from 'health-codec/local/xiaomi/heart-rate';

const sensor = xiaomiHeartRateDevice(model);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getHeartRate();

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

| While connected | `xiaomiHeartRateDevice` |
| --- | --- |
| Read once | `getHeartRate()` |
| Stream names | `heartRate` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `heartRate` | `hr`, `rrIntervalsMs`, `sensorContact`, `timestamp`, `energyExpendedKj` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 5 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**heartRate** · Each notification adds one BPM value at host receipt time. Keep the full reading for RR intervals, contact and energy.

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

</details>

<!-- end overview -->

Owned routes: [integration.json](integration.json). [Setup, native I/O and scope](../../../docs/wearables/XIAOMI.md). [Current source observations](source.json).

Selected review **3/3 complete**,overall partial/gated:[final model/access matrix](../../../docs/wearables/XIAOMI-FINAL.md). [TCX finite replay](../../../docs/files/TCX.md) uses the existing canonical reader in its own format folder;[final observations](final-source.json) retain account-archive,partner-cloud and exact-model gates.

`xiaomiHealthDevice` from `health-codec/local/xiaomi` uses exact observed publisher IDs and explicitly observed native record types. Only configured keys produce common getters. Native pages/changes/cursors stay canonical and complete native methods remain on `.api`; no alternative Xiaomi record envelope is created.

Step2: `xiaomiHeartRateDevice` from `health-codec/local/xiaomi/heart-rate` adds exact documented-model broadcast guidance over the existing standard HRS probe/decoder. [Local sources](local-source.json) and [usage/model/export boundaries](../../../docs/wearables/XIAOMI-LOCAL.md). Existing Wear companion/common implementation stays in its owned Wear folder, with an isolated `health-codec/local/wear/device` entry. No duplicate brand-specific Wear runtime is created.

Mi Fitness, Zepp Life imports, model, phone platform, app version and region are separate scope questions. App/store access is not hardware identity, a proprietary radio protocol or a general cloud entitlement. TCX is documented for a specific route export, but its reader and actual Xiaomi file acceptance remain separate. No native/cloud backend is downloaded or loaded by these entries.

<!-- generated driver guide -->

## Xiaomi / Redmi

Selected review **3/3 complete**,overall partial/gated:[model/access matrix](../../../docs/wearables/XIAOMI-FINAL.md). `xiaomiHealthDevice` provides typed publisher-scoped phone history with observed native mappings. The separate [local guide](../../../docs/wearables/XIAOMI-LOCAL.md) covers selected-model HR broadcast and the isolated existing Wear common entry. [TCX replay](../../../docs/files/TCX.md) reuses the existing canonical parser with a finite common handle. [Owned routes](integration.json), [history sources](source.json), [local sources](local-source.json).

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

Each getter returns `status:'ok'`, `data.<metric>` and `raw` pointing to the same typed canonical `HealthHistoryPage<selectedNativeType>`. It retains upserts/deletions, exact publisher metadata, native type, native units, record/sample clocks and offsets, `hasMore` and the scoped version2 `nextCursor`. It does not return an unbounded original SDK object or reshape records into a new Xiaomi schema. Empty data cannot establish a denied read grant, unsupported wearable or absent account history. Apple read access remains `unknown` even after a successful permission prompt.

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

All three selected review increments are complete. The [final matrix](../../../docs/wearables/XIAOMI-FINAL.md) keeps exact-model and approved-access gates explicit;TCX route replay remains separate from the still-unspecified account archive. Physical devices,real native-store ingestion and live accounts remain priority1,last. Xiaomi fixtures are synthetic,not Mi Fitness captures. HealthKit Swift still needs Apple compilation/device acceptance. Next queued target:HONOR.

Validation: 50 focused JavaScript checks (11 new and 39 affected),strict concrete positive/negative consumer hints,core build,real browser module-worker,authenticated acquisition-worker HTTP and isolated offline core-only install pass. The selected browser graph is43,200 bytes across the Xiaomi entry,canonical store client,common API and shared profile coordinator. It contains no other device,cloud client,native SDK or Capacitor runtime.
