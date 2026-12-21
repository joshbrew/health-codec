# Samsung Health

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/SAMSUNG-HISTORY.md) · [API reference and types](#api-reference-and-types)

**Read synced Samsung Health records or collect a watch exercise result.** Use Health Connect for phone history. The separate watch example needs a paired app and Samsung sensor access.

**External resources** · [Samsung Health Data SDK](https://developer.samsung.com/health/data/overview.html) · [Release notes](https://developer.samsung.com/health/data/release-note.html)

<details>
<summary>Supported formats and testing limits</summary>

Samsung phone-store mappings and optional Wear Sensor SDK bridge

Health Connect/emulator and selected 12-tracker software checks. Proprietary AAR/watch and direct phone SDK approval pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Records synced to the phone](#setup) | Phone health history · Core | Request records |
| [An exercise session on the paired watch](#option-1) | Paired watch session · Core | Read, subscribe, collect samples |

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

Choose phone history through Health Connect or the paired watch bridge. The watch route uses health-codec-wear. Check separate Samsung SDK access before enabling its sensors.

### Sleep · Phone health history · `samsungHealthDevice`

#### Setup

Sync the device to the phone’s health store first. Use the source app IDs from that store. Call from a permission button to request the last 24 hours of sleep. [Set up the phone bridge](../../../docs/wearables/SAMSUNG-HISTORY.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `bridge`, `deviceId`, `originAppIds`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { samsungHealthDevice } from 'health-codec/local/samsung';

export async function runSensor({ input }) {
  const toTimeMs = Date.now();
  const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };
  const sensor = samsungHealthDevice(input);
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
| Blood pressure | `device.getBloodPressure(request)` | `result.data.bloodPressure` | `changes`, `hasMore`, `nextCursor` |
| Glucose | `device.getGlucose(request)` | `result.data.glucose` | `changes`, `hasMore`, `nextCursor` |
| Weight | `device.getWeight(request)` | `result.data.weight` | `changes`, `hasMore`, `nextCursor` |
| Nutrition | `device.getNutrition(request)` | `result.data.nutrition` | `changes`, `hasMore`, `nextCursor` |
| Body composition | `device.getBodyComposition(request)` | `result.data.bodyComposition` | `changes`, `hasMore`, `nextCursor` |
| Power | `device.getPower(request)` | `result.data.power` | `changes`, `hasMore`, `nextCursor` |
| Speed | `device.getSpeed(request)` | `result.data.speed` | `changes`, `hasMore`, `nextCursor` |
| Activity | `device.getActivity(request)` | `result.data.activity` | `changes`, `hasMore`, `nextCursor` |
| Profile or device status | `device.getProfile()` | `result.data.profile` | `kind`, `brand`, `provider`, `originAppIds` |

Call a getter again to refresh the data. This connection has no live subscription.

When switching readings, request access to the new record type at startup. The sleep example uses the past 24 hours.

Use `result.data` for the decoded reading and `result.raw` for the original response.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes`, `beginChanges` |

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

[API reference and types for `samsungHealthDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>An exercise session on the paired watch · Paired watch session · Core · samsungRunningDevice</summary>

### Activity · Paired watch session · `samsungRunningDevice`

#### Setup

Start the authorized running session, feed cadence and finish the exercise before waiting for the sweat result. See the [running sequence](../../../docs/wearables/SAMSUNG-LIVE.md).

[Find the connection settings and examples](../../../docs/wearables/SAMSUNG-HISTORY.md).

| Pass in | Where it comes from |
| --- | --- |
| `client` | The connected client for this device or account. |
| `setup` | The value passed to the connection function when the driver starts. Include `nodeId`, `source`, `samsungUserProfile`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ client, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { samsungRunningDevice } from 'health-codec/local/samsung/running';

export async function runSensor({ client, setup }) {
  const sensor = samsungRunningDevice(client);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getActivity();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `activity`. Look for `channels`, `timestamps`, `stream`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `channels`, `timestamps`, `stream`, `extras`, `sequence` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('beginRunning')`, `device.command('feedCadence', input)`, `device.command('finishRunning')`, `device.command('retryExercise')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stop`, `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Activity** · Keep the Samsung millisecond clock separate from Android elapsed nanoseconds. Skip invalid points and keep the full packets for status and drop counters.

~~~js
const recording = device.record('activity', {
  capacity: 4096,
  batchSize: 5,
  maxWaitMs: 1000,

  select(data) {
    if (data.clock !== 'samsung-sdk-ms') {
      throw new Error('Expected the Samsung millisecond clock');
    }

    const { key, unit, values } = data.channels[0];
    const mask = data.valid[0];
    const times = data.timestamps.filter((_, i) => mask[i] === 1);
    if (!times.length) return;

    return {
      clockId: data.clockId,
      timestampsMs: Float64Array.from(times, Number),
      channels: [{ key, unit, values: values.filter((_, i) => mask[i] === 1) }],
    };
  },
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
const recording = device.record('activity', {
  capacity: 4096,
  batchSize: 5,
  maxWaitMs: 1000,

  select(data) {
    if (data.clock !== 'samsung-sdk-ms') {
      throw new Error('Expected the Samsung millisecond clock');
    }

    const { key, unit, values } = data.channels[0];
    const mask = data.valid[0];
    const times = data.timestamps.filter((_, i) => mask[i] === 1);
    if (!times.length) return;

    return {
      clockId: data.clockId,
      timestampsMs: Float64Array.from(times, Number),
      channels: [{ key, unit, values: values.filter((_, i) => mask[i] === 1) }],
    };
  },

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
  for await (const reading of device.stream('activity')) {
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
const live = device.subscribe('activity', {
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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Disconnect the session to release watch sampling. Finish an active exercise first if you need its result.

[API reference and types for `samsungRunningDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID: `samsung`. [Full guide](../../../docs/wearables/SAMSUNG-HISTORY.md). [Machine-readable routes](integration.json).

Samsung selected software reviewed3/3: [typed history](../../../docs/wearables/SAMSUNG-SOURCE.md),[live profiles](../../../docs/wearables/SAMSUNG-LIVE.md) and [running/final audit](../../../docs/wearables/SAMSUNG-RUNNING.md). Twelve configured tracker routes;overall partial/gated for direct phone SDK and real SDK/watch acceptance.

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native / explicit RUNNING | host-fed profile/cadence/start/finish/final result;SDK/device acceptance pending | [running.ts](running.ts),[final source observations](final-source.json) | `health-codec/local/samsung/running` → `samsungRunningDevice` |
| native-history / Health Connect | selected software workflow implemented;physical ingestion pending | [history.ts](history.ts),[types](history-types.ts),[source audit](source.json) | `health-codec/local/samsung` → `samsungHealthDevice` |
| native | sdk-and-device-validation-required | [SamsungSensors.kt](../../../../health-codec-wear/core/src/main/java/org/healthcodec/wear/SamsungSensors.kt) | `health-codec/local/wear` |
| native-history | approval-required | [SAMSUNG-HISTORY.md](../../../docs/wearables/SAMSUNG-HISTORY.md) | Approval required |

Shared implementations: [Shared family](../health-connect).

Wear live streams and Health Connect history; direct Samsung SDK agreement/physical validation remains gated.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Samsung history routes

Reviewed2026-11-01. Samsung exposes distinct phone-store, Watch SDK and direct phone SDK routes. [Typed history](../../../docs/wearables/SAMSUNG-SOURCE.md), [live profiles](../../../docs/wearables/SAMSUNG-LIVE.md) and [explicit running/final audit](../../../docs/wearables/SAMSUNG-RUNNING.md) complete the selected public software review 3/3. Overall Samsung remains partial/gated for direct phone SDK and actual SDK/watch acceptance. `samsungHealthDevice` offers the full Health Connect `.api`, not a direct Watch/Data SDK.

| Route | Current health-codec support | Limits |
| --- | --- | --- |
| Samsung Health data shared into Android Health Connect | [Typed Samsung source](../../../docs/wearables/SAMSUNG-SOURCE.md), 17 documented native record mappings | Reads only records the app actually shares, subject to model/app/region, permissions and history window; publisher scope does not authenticate a wearable model |
| Galaxy Watch live Health Sensor Service | [Wear companion and optional Samsung sensor adapter](../../../docs/wearables/WEAR.md) | Separate sensor SDK, supported watch/service, per-sensor measurement rules; no Samsung history access implied |
| Samsung Health Data SDK | Public documentation audited; direct adapter deferred | Owner-accepted SDK agreement, native compilation and compatible physical phone required; distribution requires Samsung registration/approval |

Direct-SDK audit snapshot refreshed2026-11-01. The [release notes](https://developer.samsung.com/health/data/release-note.html) identify1.1.0, released2026-03-12. The [Samsung overview](https://developer.samsung.com/health/data/overview.html) requires Samsung Health6.30.2+, Android 10+ and Java17+, and excludes emulators. Its download requires an owner-accepted Samsung Health Partner Service & SDK License Agreement. No agreement was accepted, proprietary SDK downloaded or direct native implementation claimed in this increment. These gates are separate from the implemented phone-store profile and from physical acceptance.

The [Samsung Health Connect mapping](https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect) covers17 native families. Total calories, distance, power, speed and VO2max in that reference are exercise-associated; do not reconstruct all-day totals from them. BMR stays watts. Generic store support for additional types does not establish Samsung sharing of HRV, skin temperature, energy scores or raw PPG/ECG. The [FAQ](https://developer.samsung.com/health/health-connect-faq.html) describes indirect watch→Samsung Health→phone synchronization; this route cannot force watch synchronization or establish a direct ring radio session.

The current [data-type reference](https://developer.samsung.com/health/data/guide/features/data-types.html) separates raw reads/changes from aggregate-only access. A future direct read-only adapter should cover:

- Record/changes families: glucose, oxygen, blood pressure, body composition, body temperature, energy score, exercise, floors, heart rate, irregular-rhythm notifications, nutrition, skin temperature, sleep, sleep-apnea and water intake.
- Aggregate families: activity summary, daily steps and the activity/energy/nutrition/sleep/step/water goals; selected record families also expose aggregate properties. Do not emulate Samsung's multi-source step aggregation by summing raw records.
- Associated sleep data and explicit exercise-location access, plus read-only profile/device provenance. Preserve native score definitions and association IDs rather than equating them to Health Connect metrics.

Use a separate native provider identity and cursors. SDK change checkpoints, local/UTC filters, associated-data paging, permission state and source/device identity require native contracts and actual SDK tests. Unknown/private fields must stay explicit. The existing `NativeHealthBridge` union currently names HealthKit/Health Connect only; it deliberately does not masquerade as a Samsung implementation.

Development and distribution are different gates: Samsung documents developer-mode testing for development, while [app verification](https://developer.samsung.com/health/data/guide/app-verification.html) requires registered package/signature for public distribution. Developer mode is not an end-user onboarding workaround. After the owner supplies an accepted SDK locally, a physical-device implementation can be compiled and validated independently without changing existing Health Connect or live Wear handles.

The separate [Sensor SDK release notes](https://developer.samsung.com/health/sensor/release-note.html) identify1.4.1. All 12 documented tracker types now have configured software routes, including the [host-fed running/cadence/final-result workflow](../../../docs/wearables/SAMSUNG-RUNNING.md). [Live inputs/units](../../../docs/wearables/SAMSUNG-LIVE.md), permissions and bounded owned lifecycle remain distinct from phone history. Real SDK/model acceptance is pending; no Galaxy Ring access is inferred from a Watch SDK. Selected software audit3/3 is complete; physical/account acceptance stays priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Records synced to the phone · Phone health history · Core · samsungHealthDevice

`health-codec/local/samsung` · [Type declarations](../../../dist/local/samsung.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `samsungHealthDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', { metrics: ['sleep'], requestPermissions: true })` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getSleep(request)` | `result.data.sleep` |
| `await device.getHeartRate(request)` | `result.data.heartRate` |
| `await device.getSteps(request)` | `result.data.steps` |
| `await device.getOxygenSaturation(request)` | `result.data.oxygenSaturation` |
| `await device.getBloodPressure(request)` | `result.data.bloodPressure` |
| `await device.getGlucose(request)` | `result.data.glucose` |
| `await device.getWeight(request)` | `result.data.weight` |
| `await device.getNutrition(request)` | `result.data.nutrition` |
| `await device.getBodyComposition(request)` | `result.data.bodyComposition` |
| `await device.getPower(request)` | `result.data.power` |
| `await device.getSpeed(request)` | `result.data.speed` |
| `await device.getActivity(request)` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.api` | Driver members · `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes`, `beginChanges` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof samsungHealthDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof samsungHealthDevice>;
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
  | 'bloodPressure'
  | 'glucose'
  | 'weight'
  | 'nutrition'
  | 'bodyComposition'
  | 'power'
  | 'speed'
  | 'activity'
  | 'profile'
>['data'];

type Native = Device['api'];
~~~

<a name="api-2"></a>

<details>
<summary>An exercise session on the paired watch · Paired watch session · Core · samsungRunningDevice</summary>

`health-codec/local/samsung/running` · [Type declarations](../../../dist/local/samsung-running.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `samsungRunningDevice(client)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `SamsungRunningSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity()` | `result.data.activity` |
| `device.subscribe('activity', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('activity')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('activity', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `await device.command('beginRunning')` | Check `status` before using the command’s `data`. |
| `await device.command('feedCadence', input)` | Check `status` before using the command’s `data`. |
| `await device.command('finishRunning')` | Check `status` before using the command’s `data`. |
| `await device.command('retryExercise')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `stop`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof samsungRunningDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  client: Parameters<typeof samsungRunningDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ client, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof samsungRunningDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getActivity']>;
type Reply = Awaited<ReturnType<Device['getActivity']>>;
type ActivityData = typeof result.data.activity;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
