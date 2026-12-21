# Samsung live watch acquisition

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal common workflow](#minimal-common-workflow)
- [Data and explicit inputs](#data-and-explicit-inputs)
- [Cancellation,ownership and efficiency](#cancellationownership-and-efficiency)
- [Remaining workflow and validation gates](#remaining-workflow-and-validation-gates)

</details>
<!-- end guide navigation -->

This guide covers Samsung's live-profile increment. The [final running workflow/audit](SAMSUNG-RUNNING.md) completes the selected software scope3/3 and adds the twelfth tracker route. On-demand oxygen, temperature, BIA and MF-BIA remain described here. Actual AAR/service/model/runtime acceptance is pending; [history](SAMSUNG-SOURCE.md) is a separate phone-store route. [Wear protocol](WEAR.md) covers clocks, queues, Data Layer and foreground operation.

## Minimal common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { wearDevice } from 'health-codec/api/local-sources';
import { createWearClient } from 'health-codec/local/wear';
import { createCapacitorWearBridge } from 'health-codec-wear';

const client = createWearClient(createCapacitorWearBridge());
const capabilities = await client.capabilities(nodeId, { signal });
// Select an advertised,permitted stream and arm the open watch companion first.
const watch = createHealthApi({
  watch: wearDevice(client, {
    bodyComposition: ['samsung.mf-bia'],
  }),
}).device('watch');
await watch.start({
  nodeId,
  source,
  streams: ['samsung.mf-bia'],
  signal,
  samsungUserProfile: {
    heightCm: 172.5,
    weightKg: 65.25,
    age: 30,
    gender: 0,
  },
});

try {
  await save(await watch.getBodyComposition({ signal }));
} finally {
  await watch.disconnect();
}
```

`source.deviceId` must equal the explicitly selected `nodeId`; targetUserId and connectionId come from the authorized host. Construction does no I/O. The watch must remain foreground/armed. Use one on-demand stream per session, at most 30 seconds; the native engine rejects mixtures with continuous streams. Capability discovery does not grant permissions or prove a particular watch model is supported.

For SpO₂ map `oxygenSaturation:['samsung.spo2']`; for temperature map `temperature:['samsung.skin-temperature-on-demand']`. Omit `samsungUserProfile` for both. The low-level client retains `devices`, capabilities, start, read and stop. Common native session access is `watch.api.connection()`; queue/close information is `watch.api.stats()` and `watch.api.lastCloseResult`. No `.specific` alias is introduced.

## Data and explicit inputs

Every read is a `WearBatch`:original integer SDK-millisecond timestamps as bigint, channel key/unit and Float64Array values, presence masks, ordered point extras, session/source and dropped/sample/batch counters. Missing values remain NaN with presence0. Presence is not physiological validity; inspect native STATUS/progress/quality fields. There is no HRV, diagnosis, interpolation or cross-clock alignment inferred from these measurements.

| Stream | Channels | Original extras |
| --- | --- | --- |
| `samsung.spo2` | `spo2` %, `heartRate` bpm | `STATUS`; completion/error codes are not collapsed into a boolean |
| `samsung.skin-temperature-on-demand` | `skin`, `ambient` in degC | `STATUS`; skin is not core body temperature |
| `samsung.bia` | `bodyFatMass` kg, `bodyFatRatio` %, `fatFreeMass` kg, `fatFreeRatio` %, `skeletalMuscleMass` kg, `skeletalMuscleRatio` %, `totalBodyWater` L, `basalMetabolicRate` kcal | `BODY_IMPEDANCE_DEGREE`, `BODY_IMPEDANCE_MAGNITUDE`, `PROGRESS`, `STATUS` |
| `samsung.mf-bia` | `magnitude5kHz`, `magnitude10kHz`, `magnitude50kHz`, `magnitude250kHz`, `phase5kHz`, `phase10kHz`, `phase50kHz`, `phase250kHz` | `PROGRESS`, `STATUS` |

All 12 BIA and 10 MF-BIA fields survive within the unchanged eight-channel limit. BIA impedance extras use the SDK's degrees/ohms. The reviewed MF-BIA reference identifies frequencies and magnitude/phase fields but does **not specify their units**; MF-BIA channels are labeled `native`, with no inferred conversion. BIA BMR stays the SDK's documented `kcal`, distinct from the Health Connect BMR record in watts. No unprovided time denominator is invented.

BIA/MF-BIA require all four explicit profile fields. The native Builder ranges are height20..300cm, weight2..500kg, integer age0..200, and native gender enum0=female/1=male. These are SDK input bounds, not a clinical eligibility assessment. No sex/gender, age, height or weight is inferred from an account. JavaScript rejects missing/extra/accessor fields and out-of-range values before sending a start. Native code validates the same values. The profile is copied, sent only for these measurements, not logged/persisted by the library, and cleared on stop. This necessarily shares the explicitly supplied measurement inputs with the selected watch/SDK.

The existing continuous accelerometer, heart rate/IBI, PPG, EDA and skin temperature, and on-demand PPG/ECG remain distinct. MF-BIA/EDA require supported models; the SDK's actual tracker discovery and native permission checks remain authoritative. Unknown SDK symbols fail explicitly rather than changing a data layout.

## Cancellation,ownership and efficiency

`createWearClient(bridge,{timeoutMs:8000,cleanupTimeoutMs:4000})` bounds each inventory/capability/start/read call and the independent stop attempt. Values may be1..60000 ms. Start accepts `signal`; aborting startup attempts one bounded cleanup if a start was sent. Aborting a returned session closes delivery and attempts stop once. `read({signal})` additionally supports a per-read signal. Common setup cancellation reaches the same native start path.

A host bridge receives AbortSignals and may cooperate. The Capacitor adapter strips them from JSON and relies on its separately bounded native RPC; already-sent watch messages cannot be recalled. If a custom bridge ignores abort, its actual promise retains one normal request slot until settlement. One separate cleanup slot allows stop without accumulating abandoned exchanges. Repeated timed-out reads cannot create unlimited host requests. A late read never advances the ACK index; after the real host promise settles, the same read index can be retried.

Stop closes JavaScript delivery immediately and is idempotent per session. Unconfirmed cleanup blocks another start on that client. Native unset failures are returned as errors, retained for actual retry, and block native restart. Activity disarm still fences callbacks and clears queues even when SDK teardown fails. The watch's five-second lease remains the final bound for unreachable sessions; it cannot prove the proprietary SDK released a failing subscription. A confirmed native recovery/new explicit client is required; there is no automatic reconnect or restart.

Reflection methods/keys are resolved once at subscription startup. Data is decoded synchronously on the SDK callback's thread and passed directly to the bounded native queue; no per-point Handler task or JavaScript message is created. Error delivery is coalesced once per tracker and late callbacks are fenced. Existing4096-point callback, 12 KB point-metadata, 256-point per-stream queue and 64-point/8-channel returned-batch bounds remain. Requested Android period does not silently change Samsung's SDK sampling rates. Native/source clocks, missing values and original metadata are retained for optional worker processing.

## Remaining workflow and validation gates

Sweat loss now has a [separate explicit running workflow](SAMSUNG-RUNNING.md):host-supplied profile/cadence, epoch timestamps, owned replay-safe start/feed/finish commands and final result before disconnect. It is not a passive stream. The selected public software review is complete3/3; direct phone Data SDK and actual proprietary runtime/device acceptance remain separate gates. Automatic Health Services acquisition is not bundled.

Native validation uses independent structural SDK doubles and synthetic points through the actual reflection adapter and queue/serializer. It does not compile or run Samsung's proprietary binary. The four exported synthetic pages traverse the real browser worker and an offline core-only package through common getters, retaining20 channels, eight metadata entries and exact19-digit clocks. Focused evidence is in [the live audit](../../evidence/audits/samsung-live-audit.json). Physical watch/SDK, paired transport throughput, battery, model/region and measurement acceptance stay priority 1, last. A phone emulator cannot supply Samsung sensor compatibility.

Primary contracts: [tracker specifications](https://developer.samsung.com/health/sensor/guide/data-specifications.html), [overload requirements](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/HealthTrackingService.html), [BIA](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.BiaSet.html), [MF-BIA](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.MfBiaSet.html), [SpO₂](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/ValueKey.SpO2Set.html), [profile Builder](https://developer.samsung.com/health/sensor/api-reference/com/samsung/android/service/health/tracking/data/TrackerUserProfile.Builder.html), [permissions](https://developer.samsung.com/health/sensor/guide/permission-request.html), [sweat-loss workflow](https://developer.samsung.com/health/sensor/guide/tracking-sweat-loss.html).
