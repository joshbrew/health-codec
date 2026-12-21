# Samsung Health: selected phone-store source

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Documented shared records](#documented-shared-records)
- [Native pages,types and checkpoints](#native-pagestypes-and-checkpoints)
- [Native host,workers and servers](#native-hostworkers-and-servers)
- [Current SDK boundaries and remaining steps](#current-sdk-boundaries-and-remaining-steps)
- [Evidence for this increment](#evidence-for-this-increment)

</details>
<!-- end guide navigation -->

**Priority 10 / Samsung step 1/3:** current access audit and typed phone-store workflow. `health-codec/local/samsung` exports `samsungHealthDevice` over the canonical Health Connect/source-profile coordinator. It is not the proprietary Samsung Health Data SDK or the live watch Sensor SDK. [Source observations](../../src/integrations/samsung/source.json) · [route matrix](SAMSUNG-HISTORY.md).

```js
import { createHealthApi } from 'health-codec/api';
import { samsungHealthDevice } from 'health-codec/local/samsung';

const phone = createHealthApi({
  phone: samsungHealthDevice({
    bridge,
    targetUserId,
    connectionId,
    deviceId: 'phone-store',
    originAppIds: [origin.appId], // selected from actual authorized native records
  }),
}).device('phone');
await phone.start({
  metrics: ['sleep', 'heartRate', 'exercise'],
  requestPermissions: true,
});

try {
  await savePage(await phone.getSleep({ fromTimeMs, toTimeMs }));
} finally {
  await phone.disconnect();
}
```

The application supplies the optional native host, authorized identities, time window and persistence. Defaults select only sleep and heart rate. Construction, setup and the static profile read no records; native prompts occur only when requested. The selected publisher IDs are mandatory and immutable. Select an entry's `.origin.appId` using [bounded source observation](../api/HEALTH-ORIGINS.md), not a guessed brand/package alias. One publisher may include several wearables, connected accessories or imported app data; it is not a ring/watch serial or model check.

## Documented shared records

Samsung's [published Health Connect mapping](https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect) establishes the selected17 native families. It also distinguishes exercise-associated records from its all-day activity tracker. This profile preserves that distinction; the native store/version and actual app writes determine available data. The library's broader33-family store catalog is not a promise that Samsung shares all 33.

| Getter | Native metric/shape | Limits |
| --- | --- | --- |
| `getSleep(query)` | `sleep`; stages and native codes | No sleep score or apnea interpretation inferred. |
| `getHeartRate(query)` | `heartRate`; bpm quantity/series | No raw PPG or implied resting-HR record. |
| `getSteps(query)` | `steps`; count | No manual reconstruction of a multi-source total. |
| `getOxygenSaturation(query)` | `bloodOxygen`;% | Actual shared records, not a live optical stream. |
| `getBloodPressure(query)` | `bloodPressure`; paired systolic/diastolic in mmHg | Native position/location/context stays attached. |
| `getGlucose(query)` | `bloodGlucose`; mg/dL | Native specimen/meal/context fields remain explicit. |
| `getWeight(query)` | `bodyMass`; kg | May come from a scale or app entry, not the wearable itself. |
| `getBodyComposition(query)` | `bodyFat`;% | No live BIA/MF-BIA measurement or derived full composition. |
| `getNutrition(query)` | `nutrition`; ordered components | Zeros/duplicate components and supported native fields retained. |
| `getPower(query)` / `getSpeed(query)` | `power` W / `speed` m/s | Exercise-associated records; no all-day synthesis. |
| `getActivity(query)` | Defaults `exercise`; native session | Preserves supported laps, segments and already-authorized route data. |
| `getActivity({...query,record})` | `totalEnergy` kcal, `distance` m, `basalMetabolicRate` W, or`vo2Max` mL/kg/min | BMR remains a power quantity, not calories. Exercise totals are not treated as all-day activity totals. |
| `getProfile()` | Static route/metric/publisher contract | No model detection or permission proof. |

`height` is available through `.api.historyPage({metric:'height',...query})` in meters. Select desired families in setup. A getter outside that selection returns unsupported before reading records. HRV, skin temperature, energy scores, raw ECG/PPG and private Samsung-only data are not advertised by this particular published mapping. The full Health Connect `.api` remains available for explicit authorized native queries, including additional record types actually observed in a newer app/store; their presence is not inferred here.

## Native pages,types and checkpoints

Common responses keep the canonical page locally as `{data:{sleep:page},raw:page}` and analogous metric keys. No Samsung-specific page/cursor format is added. Source identity, publisher scope, record IDs, native types, intervals, offsets, available origin/context metadata, ordered upserts/deletions and cursors survive. This `raw` is the supported bridge page, not the proprietary Data SDK object or every Samsung app field.

The canonical `HealthPage<Cursor,M>`, `HealthHistoryPage<M>` and `HealthRecordFor<M>` narrow native metric unions correctly. Direct `.api.historyPage()`, `.history()`, `.changesPage()` and `.changes()` also retain the selected metric's hints. For example, an activity upsert with `record.metric==='exercise'` has session fields; another declared activity metric has its own scalar shape. A height native query exposes scalar fields and a blood-pressure changes query exposes paired pressure. No extra wrapper, scalar temperature, HRV algorithm or energy quantity is invented.

The shared coordinator reuses the generic native availability/permission workflow and one canonical bounded page read. It adds no polling, prefetch, history cache, record index or hidden watch subscription. Native record/point/concurrency/deadline/cancellation budgets remain in force. Use `.api.history()` or `.api.historyPage()` for demand-driven pages. Obtain a Health Connect changes token before backfill, then drain `.api.changes()`; commit changes/deletions and the scoped cursor atomically in the host. Cursors cannot cross users, publishers, metrics or predicates.

Samsung's [FAQ](https://developer.samsung.com/health/health-connect-faq.html) describes indirect watch→Samsung Health→phone-store sharing. Watch/app sync timing is controlled by that ecosystem. This library does not create a direct Galaxy Ring radio session or force synchronization. Empty records do not prove denial, an absent device or empty vendor history.

The optional [Samsung Sheets publisher](../../../health-codec-zepp/GOOGLE.md#samsung-health-on-android) uses this scoped Health Connect route. It keeps its change checkpoint in the workbook’s hidden sync tab and projects observed device model and native form factor alongside timestamped readings. The Android development companion can publish steps, heart rate, sleep, blood oxygen, and nutrition into the Task Manager dashboard workflow.

## Native host,workers and servers

Build the optional [native phone host](../../../health-codec-native/README.md) and enable the relevant read categories in Samsung Health/Health Connect. Unsupported store features or source predicates produce a setup action before prompts. No cloud token, Samsung login, proprietary AAR or write/background permission is introduced by this profile.

Browser workers can use an explicit host-supplied bridge seam. Capacitor plugin calls normally live in the mobile app JavaScript context, so worker processing needs the host's RPC boundary. Existing [authenticated HTTP/socket registries](../../../health-codec-node/README.md) can pin the definition, setup, owner, resource and publisher. Remote callers must not supply arbitrary bridge objects, publisher IDs or permission-prompt settings. Local page budgets and transport response budgets remain separate.

The selected browser graph includes only this profile, the shared coordinator, canonical store and common API. It does not import RingConn, Circular, a watch bridge or a proprietary backend. Importing it installs or starts nothing.

## Current SDK boundaries and remaining steps

The separate [Data SDK release note](https://developer.samsung.com/health/data/release-note.html) lists1.1.0 with its phone/runtime requirements. [Its data catalog](https://developer.samsung.com/health/data/guide/features/data-types.html) includes record/changes, aggregate-only, associated-data and profile routes. Its steps aggregate, score types, device provenance and checkpoints must not be emulated with this Health Connect adapter. The proprietary binary/license and physical/runtime/distribution gates remain explicit; this increment accepts/downloads no SDK and implements no direct Data SDK provider.

The separate [live profiles](SAMSUNG-LIVE.md) and [running/final audit](SAMSUNG-RUNNING.md) now cover12 configured tracker routes, including explicit host-fed sweat loss. Original fields/units and owned lifecycle remain; actual AAR/physical validation is pending. No Galaxy Ring access is inferred from a Watch SDK.

Samsung's selected public software review is complete3/3; overall direct SDK/model/runtime gates remain explicit. The queue advances to Zepp/Amazfit/Helio. Physical/model/region/live-account acceptance stays priority 1, last.

## Evidence for this increment

Ten new checks plus 76 affected JavaScript checks cover the source and existing native-store/ring workflows. All 17 mappings traverse the canonical normalizer using original synthetic records generated by the official Android SDK fake; these are shape/unit checks, not real Samsung data. Strict positive/negative consumers cover exact sleep, pressure, nutrition and activity-union hints and reject guessed HRV/raw PPG/skin-temperature mappings. Browser module-worker, authenticated acquisition-worker HTTP and isolated offline core-only package proofs are recorded in [the step 1 audit](../../evidence/audits/samsung-history-audit.json). No native serializer or physical platform claim is added by this increment.
