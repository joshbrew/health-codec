# OPPO / OHealth / HeyTap Health

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/OPPO.md) · [API reference and types](#api-reference-and-types)

**Read sleep and activity that the watch app saved on the phone.** Use the phone store and source app IDs for your OHealth installation. Available records vary by region.

**External resources** · [OHealth app](https://apps.apple.com/nz/app/ohealth/id1508479031)

<details>
<summary>Supported formats and testing limits</summary>

Observed OHealth phone stores, selected Wear models and Strava handoff

Shared source/software baseline checked. Region/model differences, private BLE/cloud/export and physical acceptance remain.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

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

### Sleep · Phone health history · `oppoHealthDevice`

#### Setup

Sync the device to the phone’s health store first. Use the source app IDs from that store. Call from a permission button to request the last 24 hours of sleep. [Set up the phone bridge](../../../docs/wearables/OPPO.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `targetUserId`, `connectionId`, `bridge`, `deviceId`, `provider`, `originAppIds`, `records`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { oppoHealthDevice } from 'health-codec/local/oppo';

export async function runSensor({ input }) {
  const toTimeMs = Date.now();
  const request = { fromTimeMs: toTimeMs - 86_400_000, toTimeMs };
  const sensor = oppoHealthDevice(input);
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

[API reference and types for `oppoHealthDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Owned routes and common factory](integration.json) · [Setup/models/directions](../../../docs/wearables/OPPO.md) · [Primary-source matrix](source.json)

`health-codec/local/oppo` supplies one observed native-store profile over the existing canonical Health Connect/HealthKit client and common coordinator. Exact publisher/type observation is required. The iOS app listing documents steps written to Apple Health and calories read from it; pairing/in-app values do not imply every metric is exported. Getters retain concrete native types and full `.api`.

Global Wear OS models can use the independently selected existing Wear companion;supported OHealth workout transfer can use the separate existing Strava adapter. China/earlier/S/Free/Band/OEM models and private cloud/radio/archive routes remain distinct. No platform SDK,cloud client,Wear backend,radio or other profile is forced by the phone-history import.

<!-- generated driver guide -->

## OPPO / OHealth / HeyTap Health

Selected public software/source review **3/3 complete**, overall **partial/gated**. `oppoHealthDevice` reads actual publisher-scoped Health Connect or HealthKit records through the existing canonical native client/common coordinator. Selected international Wear OS watches use the existing optional foreground companion; documented OHealth→Strava workouts use the independent existing cloud adapter. No new private cloud/radio or archive format is invented.

## Few-line phone-history setup

```ts
import { createHealthApi } from 'health-codec/api';
import { oppoHealthDevice } from 'health-codec/local/oppo';

// In a separately selected native host:
import { createCapacitorHealthBridge } from 'health-codec-native';

const watch = createHealthApi({
  watch: oppoHealthDevice({
    provider: 'health-connect', // use 'healthkit' for actually published Apple records
    bridge: createCapacitorHealthBridge(),
    targetUserId: authorizedLocalParticipantId,
    deviceId: stableLogicalPhoneStoreId,
    connectionId: crypto.randomUUID(),
    originAppIds: observedOHealthOrHeyTapPublisherIds,
    records: { steps: 'steps' },
  }),
}).device('watch');

// Explicit user access flow; omit requestPermissions to check without prompting.
await watch.start({ requestPermissions: true });
const steps = await watch.getSteps({ fromTimeMs, toTimeMs });
if (steps.status === 'ok') consume(steps.data.steps); // canonical native page
await watch.disconnect();
```

The participant/store/publisher variables belong to your host; they are not hidden library helpers or defaults. Obtain source-app identifiers and record types from actual native store observations. An App Store/Play package name is not automatically a HealthKit/Health Connect publisher ID. The store belongs to its local owner: `targetUserId` is an authorized routing label, not a query for another person's watch or account. A publisher profile does not authenticate a physical watch serial/model; native source metadata stays optional/unverified.

Setup checks platform availability, source-filter support and native read access. It prompts only on explicit request and reads no records, logs into no vendor account, starts no polling and downloads no SDK. OHealth pairing, enabling its sharing flow and granting your app native-store access are separate steps. An older bridge that cannot confirm source-app filtering returns setup guidance before prompting/reading. The [optional native plugin](../../../../health-codec-native/README.md) is separately installed; any conforming host bridge can be used. Browser JS alone cannot access a phone health store.

## Apple sharing has a direction

The OPPO developer's [current iPhone OHealth listing](https://apps.apple.com/nz/app/ohealth/id1508479031) explicitly describes **steps written to Apple Health and calories read from Apple Health**. Its version history records the HeyTap Health→OHealth rename. Reading calories does not mean OHealth writes calorie records to the store, so selecting steps does not create an activity/calorie getter. The profile never merges unrelated native publishers to fill a missing category.

The same listing's general sleep/HR/workout UI descriptions are not an exhaustive Apple export matrix. Configure another getter only after observing that native type from the selected publisher in your actual app/model/region. The profile permits explicit provider-compatible native mappings without asserting that every OPPO model publishes them. On iOS, read authorization remains `unknown`, including after a completed permission prompt; empty results are not proof of denial or absent health events. The Android/iOS JS contract is tested synthetically; no new Swift build or actual Apple publisher capture is claimed.

Global Watch X-series Android/GMS requirements do not disappear because an iPhone OHealth app exists. Conversely, Watch S/Free/other devices' iOS pairing does not prove Google Wear Data Layer compatibility or complete Apple Health sharing. OnePlus and OPPO remain separate device profiles/model reviews even where a companion app or underlying hardware resembles another product.

## Concrete getters, original native data

Only keys configured in `records` generate common getters. Unknown/accessor-backed configuration, empty maps, credentials and provider-incompatible native kinds fail before IO. The exported `OppoHealthRecords<P>`, `OppoHealthOptions<P,R>`, `OppoHealthMetric<R>` and `OppoHealthProfile<P,R>` retain concrete editor hints through `createHealthApi().device()`.

| Key / generated getter | Explicit observed native mapping | Native meaning retained |
| --- | --- | --- |
| `steps` / `getSteps` | `steps` | Count/interval, including zero; explicitly documented Apple write route |
| `sleep` / `getSleep` | `sleep` | Session/stage intervals and original native stage codes |
| `heartRate` / `getHeartRate` | `heartRate` or `restingHeartRate` | Native series versus scalar; no raw RR reconstruction |
| `oxygenSaturation` / `getOxygenSaturation` | `bloodOxygen` | Percentage points, not a fractional saturation |
| `activity` / `getActivity` | `exercise`, `activeEnergy`, `distance`; Android also `totalEnergy` | Explicit selected kind, not an automatic merged total or inferred vendor calorie write |
| `weight` / `getWeight` | `bodyMass` | Native kg if actually published |
| `bodyComposition` / `getBodyComposition` | `bodyFat` or `leanBodyMass` | Native percentage versus mass stays distinct |
| `respiration` / `getRespiration` | `respiratoryRate` | Native breaths/min if actually published |
| `hrv` / `getHrv` | Apple `hrvSdnn`; Android `hrvRmssd` | Distinct native statistic in ms; not an in-app stress score or raw IBI |
| `temperature` / `getTemperature` | `bodyTemperature`, `basalBodyTemperature`; Android also `skinTemperature` | Scalar and skin-delta series remain different; missing baseline not fabricated |

This is a selectable native-store vocabulary, not a list of promised OHealth outputs. In-app ECG, vascular/health scores, sleep-risk estimates, optical sensor counts and workout features are not source-native records simply because a device advertises them. Raw PPG/ECG/RR or other waveform getters are not generated.

The common getter's metric data and raw value reference the same canonical `HealthHistoryPage<selected-native-type>`. Original IDs/types, units, intervals, supplied zone offsets, native stages, optional source metadata and update/deletion semantics survive. Irregular/repeated times and zeros remain unchanged; native series use their existing typed arrays. `.api` is the full source-scoped native client for exact history/change/cursor tools; Android `beginChanges` remains absent from Apple client types. `getProfile()` reports selected contracts without reading records.

Existing native source filtering and version 2 cursor scope prevent a cursor/page from broadening publishers. Out-of-scope native data fails the whole page without returning its cursor or partial content. Record/point/concurrency/byte/time bounds and acknowledged cancellation stay in the existing client. Disconnect closes it and fences late completions. No new vendor record format, timezone substitution, physiological conversion or per-brand store runtime is added. See [history](../../../docs/health-services/HEALTH-HISTORY.md), [publisher ownership](../../../docs/api/HEALTH-ORIGINS.md) and [native plugin](../../../../health-codec-native/README.md) for platform declarations and limits. Any later backend/Google Drive sharing must apply host ownership/access policy to these pages; it cannot broaden local native ownership.

## Existing live Wear OS path

Selected documented international Watch X/X2/X2 Mini/X3 models can use the existing [Wear client/optional companion](../../../docs/wearables/WEAR.md), subject to actual runtime compatibility. Import `createWearClient` from `health-codec/local/wear` and `wearDevice` from the isolated `health-codec/local/wear/device`; install `health-codec-wear` only for that chosen native route. There is no `oppoWearDevice` alias or new native backend.

Select a nearby node explicitly, inspect capabilities/grants, arm the foreground companion and choose only actual supported streams. The Android provider discovers accelerometer (including gravity), separate linear acceleration, gyro, magnetometer, pressure and HR estimates. Existing code chooses earlier/body versus API36/target36 granular HR permission, uses a HandlerThread and copies Android's reused event values once into bounded queues. Sensor availability/permission is not implied by a model name. The companion's actual minimum is Android API30; original Wear OS2-era pairing does not establish compatibility with this current companion.

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { wearDevice } from 'health-codec/local/wear/device';

// native is your explicitly created Wear client; nodeId/capabilities were selected/checked.
const live = createHealthApi({
  live: wearDevice(native, {
    accelerometer: ['android.accelerometer'],
  }),
}).device('live');
await live.start({
  nodeId,
  streams: ['android.accelerometer'],
  source: authorizedSource,
});
await consumeHealthStream(
  live.stream('accelerometer', { signal }),
  async (result) => {
    if (result.status === 'ok')
      await consumeNativeBatch(result.data.accelerometer);
  },
);
await live.disconnect();
```

Use one native `.api.connection().read()` dispatcher when every batch of multiple streams must be retained. Common metric filtering consumes/skips unrelated batches and reports `.api.stats().ignored`; don't compete with another native reader. Awaited callbacks preserve demand/backpressure. Native bigint elapsed-realtime-nanosecond ticks, source channel units, validity/accuracy/extras, sequence/drop counters and original stop reports are retained; they are not HealthKit/Health Connect wall-clock intervals. Normal stream return does not automatically stop the native session; disconnect explicitly. Requested sample periods are not guaranteed hardware rates.

No Samsung-only proprietary trackers, private optical/ECG/temperature/SpO2 SDK, RTOS/power-saver execution or background/reboot continuity is inferred. The existing generic Wear route is reused unchanged; no native backend rebuild or OPPO paired-watch acceptance occurred here. Existing native API36 permission/stream code and generic awaited-callback/stop proofs remain valid software evidence, separate from OPPO hardware.

## Model/app/region matrix

| Selected family | Documented route and boundary |
| --- | --- |
| International Watch X | OHealth Health Connect; Wear OS4+RTOS. Android 8+/GMS23.45.23+, no iOS/Go. Actual source records and companion capabilities still required |
| International Watch X2 | OHealth Health Connect/Strava; Wear OS5/ColorOSWatch7. Android 9+/GMS23.45.23+, no iOS/Go. ECG/temperature features do not establish third-party raw data access |
| International X2 Mini | Separate sensors/features; Health Connect/Strava and Wear OS+RTOS. Model/region note requires OHealth4.20.23+ for Health Connect; don't inherit larger-model sensor APIs |
| International Watch X3 | Health Connect/Strava; Wear OS6/ColorOSWatch8. Current OS/target permission selection already exists; exact firmware/region/app data remains an acceptance step |
| Watch S | Android 9+/iOS14+pairing and dual-phone notification/call behavior documented separately. No inherited X-series Wear/HealthKit/raw-sensor compatibility |
| Original Watch / Watch Free / Band / Band Style / Band2 | Separate old/current app, source, region and runtime contracts. Historical HeyTap/iOS or Google Wear pairing is not a current companion or full sharing matrix |
| China Watch S/S2, X2/X3, Watch3/4Pro and other variants | China OPPO Health/ColorOS ecosystem is separate from international OHealth/GMS. Do not assume Google Data Layer, same publishers, Apple sharing or cloud entitlement |

ECG feature availability/activation/certification varies by market; an old OTA schedule or in-app feature does not supply a callable raw-data API. Model-specific source notes are in [the matrix](source.json). No Bluetooth/node display name or publisher metadata authenticates a physical watch.

## Cloud, private protocols and archives

For models with documented OHealth→Strava workout sharing, the user may enable it and separately authorize `health-codec/cloud/strava`. Its existing cloud engine handles scoped owner/target/token/polling policy for Strava's own API. It is an indirect workout path, not all OHealth sleep/history/waveforms or verified OPPO model provenance. The phone profile imports none of that cloud client/scheduler.

This review did not establish approved direct OHealth/HeyTap/China OPPO Health login/refresh/read/user-scoping/polling or authenticated notification contracts. No scraper, token harvest, guessed endpoint or unauthenticated ingest is supplied. Advertised BLE/SPP and optical sensor channel counts do not define an acquisition wire. Native/private history/PPG/RR/ECG/SpO2/temperature needs exact authorized model/protocol/SDK evidence. Account privacy/download rights don't define archive members/fields/units/clocks; no guessed CSV/JSON/FIT/TCX vendor parser is advertised. Existing standard codecs remain independently available for actual supported files.

Core profile imports have zero third-party runtime dependency and force no Apple/Android/Capacitor/Wear SDK, cloud adapter, radio or other vendor. Optional native/history/Wear/server/persistence routes are selected independently. JS proofs use synthetic bridges, not simulated signals presented as hardware. No phone/Zepp simulator, proprietary SDK download, Swift/native build, live account or physical-device acceptance is claimed. Selected review closes partial/gated and advances to Aranet; physical/accounts remain priority 1, last. [Audit](../../../evidence/audits/oppo-audit.json).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Sleep · Phone health history · Core · oppoHealthDevice

`health-codec/local/oppo` · [Type declarations](../../../dist/local/oppo.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `oppoHealthDevice(input)` | The driver to register as `sensor`. |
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
  input: Parameters<typeof oppoHealthDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof oppoHealthDevice>;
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

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
