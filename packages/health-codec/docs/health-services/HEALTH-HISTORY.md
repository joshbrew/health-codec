# Native health history

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Apple Health / HealthKit](../../src/integrations/apple-health/README.md) · [Android Health Connect](../../src/integrations/health-connect/README.md)

**External resources** · [HealthKit permissions](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data) · [HealthKit data types](https://developer.apple.com/documentation/healthkit/data-types) · [Health Connect records](https://developer.android.com/health-and-fitness/health-connect/data-types) · [Sync changes](https://developer.android.com/health-and-fitness/health-connect/sync-data)

<details>
<summary>On this page</summary>

- [Record coverage](#record-coverage)
- [Structured output and loss boundaries](#structured-output-and-loss-boundaries)
- [Bounded reads and checkpoints](#bounded-reads-and-checkpoints)
- [Validation and platform limits](#validation-and-platform-limits)
- [Feature-gated skin temperature](#feature-gated-skin-temperature)

</details>
<!-- end guide navigation -->

[Source selection](../api/HEALTH-ORIGINS.md) now binds native publisher IDs across history, changes and scoped cursors. Android predicates and actual bridge capabilities are tested; Apple source queries remain platform-validation pending.

`health-codec/local/health` reads local HealthKit or Health Connect through the optional [Capacitor native host](../../../health-codec-native/README.md). Imports and construction are inert. Setup, read authorization, history and incremental changes are separate operations. The common [device API](../api/LOCAL-API.md) exposes this store through `nativeHealthDevice` in `health-codec/api/sources`.

## Record coverage

`supportedHealthMetrics(provider)` returns the implemented catalog; `await store.availability()` reports the native platform's available subset. Query that subset before setup. The catalog contains **32 Health Connect families** and **66 HealthKit families**, including 38 individual dietary quantity types. Platform versions may support fewer. These numbers describe this implementation, not every record type in either SDK.

| Family | Metrics / shape | Important differences |
| --- | --- | --- |
| Heart and breathing | heartRate, restingHeartRate, bloodOxygen, respiratoryRate | Stored summaries/series, not raw PPG |
| HRV | hrvRmssd (Health Connect), hrvSdnn (HealthKit) | Both milliseconds; different statistics remain distinct |
| Energy | activeEnergy, totalEnergy (HC), basalEnergy (HK), basalMetabolicRate (HC) | Energy is kcal; metabolic rate is W and cannot be summed as kcal |
| Body | bodyMass, height, bodyFat, leanBodyMass; boneMass/bodyWaterMass (HC) | kg, m and percentage points |
| Temperature | bodyTemperature, basalBodyTemperature | Celsius, native measurement-location enum where supplied |
| Glucose / pressure | bloodGlucose, bloodPressure | mg/dL with native specimen/meal context; paired mmHg systolic/diastolic |
| Food / water | nutrition, hydration; 38 dietary quantities (HK) | Nutrients are grams or kcal; hydration is liters |
| Activity | steps, distance, floorsClimbed, wheelchairPushes, vo2Max; elevationGained (HC), cyclingDistance/swimmingDistance (HK) | Native definitions remain distinct; HK distance means walking/running |
| Recorded series | power, speed; stepsCadence/cyclingCadence (HC) | W, m/s, 1/min. HK power requires iOS 17 and is cycling power; HK speed is walking speed |
| Sleep | sleep | Stage intervals plus original native codes |
| Exercise | exercise | Native activity type, title/notes, available session structure below |

`healthMetrics` supplies each canonical unit and exact native record identifier. Unsupported provider/metric combinations fail before native I/O. Common getters select a family; use their typed `record` option or `.api.historyPage()` for the exact subtype. For example, `getNutrition({record:'dietaryProtein',fromTimeMs,toTimeMs})` is a HealthKit quantity query, while `record:'nutrition'` reads correlated food records.

```js
import { createHealthApi } from 'health-codec/api';
import { nativeHealthDevice } from 'health-codec/api/sources/native-health';

const phone = createHealthApi({ phone: nativeHealthDevice(store) }).device(
  'phone',
);
await phone.setup({ metrics: ['bloodPressure', 'nutrition', 'exercise'] });
const result = await phone.getNutrition({
  record: 'nutrition',
  fromTimeMs,
  toTimeMs,
});
if (result.status === 'ok') {
  // result.data.nutrition and result.raw retain the actual page and its cursor.
}
await phone.disconnect();
```

Setup validates availability and runs the explicit native authorization flow. Permission completion does not establish HealthKit read access; Apple deliberately reports it as unknown. A common call returns unsupported when its metric is outside the selected available setup. The specific store API remains available for explicit queries.

## Structured output and loss boundaries

`HealthRecord` is a discriminated union: `quantity`, `series`, `sleep`, `nutrition`, `blood-pressure`, `exercise`, `skin-temperature`. Every shape keeps record ID, native type, source app, parent interval, provider and immutable participant/device identity. Optional source/device/offset/modification metadata remains optional. Native enum integers are preserved rather than interpreted across platforms.

Nutrition uses an ordered `nutrients` array, not a map that overwrites duplicates. Each entry has `name`, `value`, `unit` and optional component ID/native type. Health Connect serializes all 42 nullable SDK nutrient fields; a real zero is retained and absent fields are omitted. HealthKit reads its 38 known dietary quantity types in food correlations and separately; unknown correlation types are listed in `unsupportedNativeTypes`. This is not an arbitrary HealthKit metadata dump. No nutrient totals, meal equivalence or missing values are inferred.

Blood pressure remains one paired record. Health Connect preserves body position and location. HealthKit requires exactly one systolic and one diastolic component and retains their IDs; it does not expose independent component timestamps/source metadata in this normalized shape.

Health Connect workouts preserve native laps, segments, repetitions and authorized route locations with per-point time, latitude/longitude and optional altitude/accuracy. `routeState` distinguishes available, consent-required and absent. The adapter never prompts automatically for route consent. HealthKit preserves native workout type, duration, supplied earlier distance/energy and native event intervals/codes. Its route state is `not-requested`; this implementation does not query HealthKit workout routes, all workout statistics or arbitrary workout metadata. It does not fabricate Health Connect laps/segments from Apple events.

Series use owned Float64 value/timestamp arrays, retain duplicate times and original sample order (native Android serializers sort by sample time). Record intervals are not clipped to the query. IDs identify updates/deletions; overlapping records from separate apps remain separate. The `raw` field of the common handle is the typed native-store page, not a complete proprietary SDK object.

## Bounded reads and checkpoints

History is pulled page by page, only when the consumer advances. Record and point budgets reject an entire oversized response before accepting its cursor. Points include nutrient components, paired pressure, workout nested structures/routes/events, series samples and sleep stages. Native calls run off the UI thread and support cancellation with reserved capacity until native acknowledgement. No background polling is installed.

Use one version 2 cursor per participant, logical store, provider, metric, canonical origin-app selection and query. Old unscoped checkpoints require explicit reconciliation. Commit ordered changes and checkpoints atomically. Health Connect: begin a changes token before backfill, then drain changes after history. HealthKit: keep the anchored predicate fixed. Expired native cursors require explicit reconciliation. See the [native host guide](../../../health-codec-native/README.md) for full lifecycle and permission setup.

## Validation and platform limits

Android serializers compile against **Health Connect 1.1.0**. Twelve native instrumentation tests pass on Android 17/API 37 using the official FakeHealthConnectClient; every one of the 32 record families is exported into the synthetic [SDK wire fixture](../../tests/fixtures/android-health-mainstays.json) and read through the public JavaScript normalizer. Native tests also cover units, nullable/zero nutrients, paired pressure, routes and whole-response point budgets. Ten focused expansion tests, 19 earlier store regressions and six common-source regressions pass. Public positive/negative type consumers pass.

HealthKit Swift source is implemented but **not compiled or run in this Windows environment**. Xcode/device validation, provider-specific permissions, real watch/app ingestion and physical data validation remain explicit follow-up requirements. Emulator synthetic fixtures establish serializer/API compatibility, not physical sensor accuracy.

References: [Android data types](https://developer.android.com/health-and-fitness/health-connect/data-types), [Android synchronization](https://developer.android.com/health-and-fitness/health-connect/sync-data), [Apple data types](https://developer.apple.com/documentation/healthkit/data-types), [Apple authorization](https://developer.apple.com/documentation/healthkit/authorizing-access-to-health-data).

## Feature-gated skin temperature

The current Health Connect catalog has 33 record families. SkinTemperatureRecord is a separate structured shape:optional baselineCelsius, native measurementLocation, and owned timestampsMs/deltasCelsius arrays. No absolute/core temperature is synthesized. Android feature availability is checked before permission/history/change operations; every delta counts toward whole-page limits. The earlier 32-family SDK fixture stays intact and a separate new SDK fixture covers skin records. Two new SDK-fake emulator tests and three actual app bridge smoke checks pass without personal records or health prompts. Rebuild/sync the native and JavaScript pieces together. See [RingConn](../wearables/RINGCONN.md) for the selected source workflow and documented app4.5.0 additions.
