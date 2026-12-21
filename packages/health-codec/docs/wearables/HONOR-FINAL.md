# HONOR selected review and access matrix

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Typed data without guessed collection names](#typed-data-without-guessed-collection-names)
- [Native SDK is a separate access route](#native-sdk-is-a-separate-access-route)
- [Models, phone stores, exports and notification gates](#models-phone-stores-exports-and-notification-gates)
- [Selected review closure](#selected-review-closure)

</details>
<!-- end guide navigation -->

Selected public software review **3/3 complete**; overall **partial/gated**. Signed cloud reads, account/refresh/polling and all separately documented sample/statistic row projections are implemented. A compiled native Android SDK acquisition backend, authenticated vendor push, actual archive grammar, phone-store sharing contracts and physical/live-account acceptance are not claimed. The next queue target is OnePlus.

## Typed data without guessed collection names

HONOR's endpoint examples name `heartRateData` and `stepData`. Its separate web data-type pages document all nine sample row contracts and eight daily-statistic row contracts, but do not name the remaining top-level JSON collections. The original raw calls still return the entire native body. New typed readers require the exact collection name observed in an approved response; there is no fabricated `weightData`/`bloodGlucoseData` convention.

```ts
// client is the existing createHonorClient(...) host-configured read client.
const weight = await client.sampleRecords('WEIGHT', {
  fromMs,
  toMs,
  field: observedWeightCollection,
  maxRecords: 10000,
});
weight.data?.[0]?.detail?.weightKilo; // number | null | undefined, native kg
weight.data?.[0]?.detail?.bodyFatRate; // native percentage, e.g. 20.5
weight.raw; // same original CloudResponse, including body/header identity

const temperature = await watch.getTemperature({
  fromMs,
  toMs,
  field: observedTemperatureCollection,
});
if (temperature.status === 'ok') {
  const native = temperature.data.temperature?.[0]?.detail;
  // Native temperatureType:1 Celsius /2 Fahrenheit; no conversion.
}
```

`watch` is the same `honorDevice(client)` through `createHealthApi`; there is one canonical common factory. It now additionally provides `getGlucose`, `getBloodPressure`, `getOxygenSaturation`, `getWeight`, `getBodyComposition`, `getTemperature`. Those six getters require `{fromMs,toMs,field,maxRecords?}`. The original HR/sleep/steps/activity getters retain their existing native response shapes. Weight/body-composition both read the same native weight record, so use one call when you need kg/BMI/fat fields together. PPG/ECG/HRV and unestablished waveform methods remain absent.

Native `.api.sampleRecords(type,q)` and `.api.statisticRecords(type,q)` expose all published row kinds. They reuse the existing signed `sampleSets`/`statistics` calls and return the canonical `{data,raw}` payload. `honorSampleRecords(type,response,field,maxRecords?)` / `honorStatisticRecords(...)` can project an already downloaded response without another request. Each returns the original array and row objects; a null collection stays null, empty stays empty and a missing collection fails explicitly. Exact own collection keys only: no prototypes, dotted paths or metadata-array fallback. Bind the observed key in trusted host configuration when exposing a public request handler; a string spelling alone is not vendor provenance evidence.

The row budget defaults to 10000, configurable 1–100000, and rejects oversized arrays without truncation. Helpers check known row/detail/container/numeric/clock types. Network reads additionally retain the original client's iterative whole-response entry/depth and transport byte/time bounds. Pure projection helpers do not recursively walk arbitrary unknown extension trees; they inspect the selected array and documented fields without cloning. Unknown native extensions stay untouched. No clinical validity/range clipping, missing-to-zero replacement, source-time conversion, semantic unit inference or device-model availability is added.

| Row selector | Documented native fields and units |
| --- | --- |
| `HEART_RATE` | `detail.dynamicHeartRate`, `restingHeartRate`; existing endpoint example |
| `BLOOD_GLUCOSE` | `detail.measureValue` mmol/L, `timeRange` code, `measureTime` milliseconds |
| `BLOOD_PRESSURE` | `detail.highPressure`, `lowPressure` mmHg; `pulse` per minute |
| `BLOOD_OXYGEN` | `detail.bloodOxygen` percent |
| `HEIGHT` | `detail.height` centimeters; web page does not specify endTime |
| `WEIGHT` | `detail.weightKilo` kg, `bmiAverage`, `bodyFatRate` percent; web page does not specify endTime |
| `STRESS` | `detail.score`, `grade`, `measureType`; native scoring, not HRV or a diagnosis |
| `OXYGEN_MAX` | `detail.maxVO2`; public web table does not specify units |
| `TEMPERATURE` | `detail.temperature`, `temperatureType`, `measureType`, `tempKind`; retain body/ear and C/F distinctions |
| Daily `STEPS` | `steps`; existing endpoint example |
| Daily `STRENGTH` | `walkDuration`, `runDuration`, `rideDuration`, `trainDuration`, `otherDuration`, seconds |
| Daily `DISTANCE` | `distanceRun`, `distanceWalk`, `distanceClimb`, `distanceOther`, meters |
| Daily `CALORIES` | `calorieRun`, `calorieWalk`, `calorieRide`, native `calorieExcise`, `calorieOther`, kcal |
| Daily `ALTITUDE` | `altitudeValue`, decimeters; distinct from distanceClimb meters |
| Daily `HEART_RATE` | `maxValue`, `minValue`, `averageValue`, `maxRestingValue`, `minRestingValue`, `restingAveValue` |
| Daily `STRESS` / `BLOOD_OXYGEN` | `maxValue`, `minValue`, `averageValue`; category-specific scores/percentages remain native |

All published fields remain optional/nullable in the projection, consistent with unavailable/permission-filtered native data. Native integer clocks can remain decimal strings to avoid precision loss. Exported row interfaces and selector-to-row maps provide concrete editor hints for every kind. Unspecified collection names and future vendor fields remain unknown, and no new HONOR wire or archive format is introduced. [Cloud read guide](HONOR.md), [account/polling guide](HONOR-ACCOUNT.md).

## Native SDK is a separate access route

The current [version page](https://developer.honor.com/cn/docs/11005/guides/version-history) lists `com.hihonor.mcs:fitness-health:1.1.0.300`, with published SHA256 `9755bfdb089aff737d84332b27b51bef42d36222aaf28bec6d60a6b5c759f0b7`, and Health app **17.5.0.302+**. The SDK-download page still names older 1.0.0.302. This discrepancy is recorded; no binary has been downloaded, hash-verified, compiled or substituted silently. Native API references describe availability since 1.0.0.300, which is not proof of every later binary's exact ABI.

[Setup](https://developer.honor.com/cn/docs/11005/guides/intergrate) requires the host's registered/signed Android app and `mcs-services.json`, optional configured asplugin, the documented Maven repository `https://developer.hihonor.com/repo/`, a matching Health app and account/Health-app authorization. [Permission application](https://developer.honor.com/cn/docs/11005/guides/permission-apply) specifies enterprise developers, app SHA256 fingerprints, per-scope review; [agreement signing](https://developer.honor.com/cn/docs/11005/guides/agreement-sign) is a separate account step. No agreements are signed or app registration created by this library.

The [supported-device page](https://developer.honor.com/cn/docs/11005/guides/support-devices) specifies **Android 8+ phones/tablets**, the matching Health app, signed-in account and allowed background authorization UI. It is not a watch compatibility matrix. The [supported-region page](https://developer.honor.com/cn/docs/11005/guides/support-regions) lists **mainland China**. Global hardware marketing and wider Health app availability do not establish Health Kit entitlement in those regions.

| Documented native API | Exact shape / ownership concern |
| --- | --- |
| `HealthKit.getRealTimeDataClient(context)` | Android SDK client, not browser Bluetooth or a cloud stream |
| `registerRealTimeDataListener(account,type,listener)` | `Task<Void>` acknowledgement; listener `onResult(SampleData)` and `onFail(int,String)` can fire during/after registration |
| `unregisterRealTimeDataListener(account,type)` | `Task<Void>` acknowledgement; **no listener argument**, so a host must exclusively own the app/account/type tuple before registering and retain cleanup ownership until acknowledgement |
| `DataType.SAMPLE_HEART_RATE_REALTIME` | 21; do not substitute ordinary history HR type4 |
| `DataType.SAMPLE_HEART_RATE_AND_STEP` | 23 |
| `DataType.SAMPLE_STEPS_REALTIME` | 26 |
| `SampleData.getData(name)` | Native `AtomicPointValue`; named realtime keys `heartRate` and `steps`; no raw PPG/RR/ECG map inferred |
| `AtomicPointValue` | Boxed Integer/Long/Float/Double getters; exact actual stored variant/null behavior requires compiled binary/device acceptance |
| `HealthData` | `getStartTime()/getEndTime()` Java long, `getDataType()` int, `getId()` String; realtime reference does not specify clock units/epoch/rate, so no millisecond or wall-clock conversion is justified |

The realtime guide uses scope `urn:hihonor:hcs:healthkit:realtimeheartrate.read`, while the permissions table names `https://www.hihonor.com/healthkit/realtimeheart.read`. Approval/binary-specific resolution is required; these are not automatically interchangeable. The SampleData summary calls `dataMap` a field, but its detailed declaration is private: a future binding must use documented getters, not reflection. A proper backend also needs rollback after partial registration, stale-callback fencing, serialized callbacks/backpressure, cancellation until native unregister acknowledgement, retryable failed cleanup and source status/loss/clock semantics. No rate, reboot continuity, background monitoring guarantee or raw optical decoder can be inferred from these docs.

**No native SDK acquisition backend is shipped in this selected implementation.** It remains access-gated by the registered enterprise app/configuration and exact approved runtime contract; this review records the concrete callable surface and unresolved points instead of advertising a stub as live support. Only the selected backend should acquire SDK dependencies when that route is implemented/installed. Core/account/read imports download nothing. No mobile simulator or Zepp simulator was started.

## Models, phone stores, exports and notification gates

The [current global catalogue](https://www.honor.com/global/wearables/) lists the families below. They are review candidates, not protocol acceptance. There is no all-model inheritance from the HONOR brand or Huawei history adapter.

| Family candidates in current catalogue | Supported access claim |
| --- | --- |
| Watch6, Watch5 Ultra, Watch5, Watch4 Pro/4, Watch Fit, X5 Play/X5i | Existing cloud/API reads may retrieve only what an approved account/app actually supplies. No raw sensor matrix, private GATT or native app entitlement inferred |
| GS3, GS Pro, ES, MagicWatch2 46/42mm, Watch Magic | Earlier app/brand generations require their own actual publisher/app/account evidence; neither Huawei nor current HONOR compatibility is inherited |
| Band10/9/7/6/5i/5/4 Running | Same account/app/firmware/region distinction; a feature brochure does not specify a direct BLE wire |
| Scale4/3; CHOICE/InfoWear and other partner-branded hardware | Different app/publisher/OEM contract must be identified; no weight/body-composition decoder or all-brand API access claim |

No authoritative universal Health Connect/Apple Health publisher/type matrix or source identifiers were established in this review. Existing canonical HealthKit/Health Connect tools can read records actually present with their original provenance/permission constraints; no dedicated HONOR profile is added merely to suggest sharing exists. Community reports are not used as protocol or model-compatibility authority. An account privacy download is not a recording schema: actual archive members/fields/units/clocks and versioned examples are required before a parser. No guessed account JSON/CSV import is supplied.

The public [workout push page](https://developer.honor.com/cn/docs/11005/guides/code-guide/web/order-sport-record) gives notification fields `datatype`, `startTime` (ms), `openId` and `{code:'200',message}` acknowledgement. It does **not** supply signature/key transport, authenticated origin, freshness/replay, registration/removal and lifecycle contracts. No unauthenticated webhook is wired into targeted-user jobs; use existing authorized polling until an approved authenticity contract is provided.

## Selected review closure

Steps1–3 are reviewed and the selected public cloud software paths are implemented. Native SDK, model/region/app entitlement, phone-store/export/push contracts and real data remain explicit gates. Focused typed projection/getter checks, original read/auth/cloud checks, strict editor hints, module-worker, isolated install and selected bundle proofs cover software only. Physical accounts/phones/watches/firmware remain priority 1, last. Authoritative queue advances to OnePlus; [final source matrix](../../src/integrations/honor/final-source.json) and [audit](../../evidence/audits/honor-final-audit.json).
