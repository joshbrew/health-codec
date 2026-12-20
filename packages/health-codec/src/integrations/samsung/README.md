# Samsung Health

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../SAMSUNG-HISTORY.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Samsung phone-store mappings and optional Wear Sensor SDK bridge**

Health Connect/emulator and selected 12-tracker software checks. Proprietary AAR/watch and direct phone SDK approval pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { samsungHealthDevice } from "health-codec/local/samsung"
import { samsungRunningDevice } from "health-codec/local/samsung/running"
~~~

<!-- end overview -->

Integration ID: `samsung`. [Full guide](../../../SAMSUNG-HISTORY.md). [Machine-readable routes](integration.json).

Samsung selected software reviewed3/3: [typed history](../../../SAMSUNG-SOURCE.md),[live profiles](../../../SAMSUNG-LIVE.md) and [running/final audit](../../../SAMSUNG-RUNNING.md). Twelve configured tracker routes;overall partial/gated for direct phone SDK and real SDK/watch acceptance.

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| native / explicit RUNNING | host-fed profile/cadence/start/finish/final result;SDK/device acceptance pending | [running.ts](running.ts),[final source observations](final-source.json) | `health-codec/local/samsung/running` → `samsungRunningDevice` |
| native-history / Health Connect | selected software workflow implemented;physical ingestion pending | [history.ts](history.ts),[types](history-types.ts),[source audit](source.json) | `health-codec/local/samsung` → `samsungHealthDevice` |
| native | sdk-and-device-validation-required | [SamsungSensors.kt](../../../../health-codec-wear/core/src/main/java/org/healthcodec/wear/SamsungSensors.kt) | `health-codec/local/wear` |
| native-history | approval-required | [SAMSUNG-HISTORY.md](../../../SAMSUNG-HISTORY.md) | Approval required |

Shared implementations: [Shared family](../health-connect).

Wear live streams and Health Connect history; direct Samsung SDK agreement/physical validation remains gated.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Samsung history routes

Reviewed2026-11-01. Samsung exposes distinct phone-store,Watch SDK and direct phone SDK routes. [Typed history](../../../SAMSUNG-SOURCE.md),[live profiles](../../../SAMSUNG-LIVE.md) and [explicit running/final audit](../../../SAMSUNG-RUNNING.md) complete the selected public software review3/3. Overall Samsung remains partial/gated for direct phone SDK and actual SDK/watch acceptance. `samsungHealthDevice` offers the full Health Connect `.api`,not a direct Watch/Data SDK.

| Route | Current health-codec support | Limits |
| --- | --- | --- |
| Samsung Health data shared into Android Health Connect | [Typed Samsung source](../../../SAMSUNG-SOURCE.md),17 documented native record mappings | Reads only records the app actually shares,subject to model/app/region,permissions and history window;publisher scope does not authenticate a wearable model |
| Galaxy Watch live Health Sensor Service | [Wear companion and optional Samsung sensor adapter](../../../WEAR.md) | Separate sensor SDK, supported watch/service, per-sensor measurement rules; no Samsung history access implied |
| Samsung Health Data SDK | Public documentation audited; direct adapter deferred | Owner-accepted SDK agreement, native compilation and compatible physical phone required; distribution requires Samsung registration/approval |

Direct-SDK audit snapshot refreshed2026-11-01. The [release notes](https://developer.samsung.com/health/data/release-note.html) identify1.1.0,released2026-03-12. The [Samsung overview](https://developer.samsung.com/health/data/overview.html) requires Samsung Health6.30.2+,Android10+ and Java17+,and excludes emulators. Its download requires an owner-accepted Samsung Health Partner Service & SDK License Agreement. No agreement was accepted,proprietary SDK downloaded or direct native implementation claimed in this increment. These gates are separate from the implemented phone-store profile and from physical acceptance.

The [Samsung Health Connect mapping](https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect) covers17 native families. Total calories,distance,power,speed and VO2max in that reference are exercise-associated;do not reconstruct all-day totals from them. BMR stays watts. Generic store support for additional types does not establish Samsung sharing of HRV,skin temperature,energy scores or raw PPG/ECG. The [FAQ](https://developer.samsung.com/health/health-connect-faq.html) describes indirect watch→Samsung Health→phone synchronization;this route cannot force watch synchronization or establish a direct ring radio session.

The current [data-type reference](https://developer.samsung.com/health/data/guide/features/data-types.html) separates raw reads/changes from aggregate-only access. A future direct read-only adapter should cover:

- Record/changes families: glucose, oxygen, blood pressure, body composition, body temperature, energy score, exercise, floors, heart rate, irregular-rhythm notifications, nutrition, skin temperature, sleep, sleep-apnea and water intake.
- Aggregate families: activity summary, daily steps and the activity/energy/nutrition/sleep/step/water goals; selected record families also expose aggregate properties. Do not emulate Samsung's multi-source step aggregation by summing raw records.
- Associated sleep data and explicit exercise-location access, plus read-only profile/device provenance. Preserve native score definitions and association IDs rather than equating them to Health Connect metrics.

Use a separate native provider identity and cursors. SDK change checkpoints, local/UTC filters, associated-data paging, permission state and source/device identity require native contracts and actual SDK tests. Unknown/private fields must stay explicit. The existing `NativeHealthBridge` union currently names HealthKit/Health Connect only; it deliberately does not masquerade as a Samsung implementation.

Development and distribution are different gates: Samsung documents developer-mode testing for development, while [app verification](https://developer.samsung.com/health/data/guide/app-verification.html) requires registered package/signature for public distribution. Developer mode is not an end-user onboarding workaround. After the owner supplies an accepted SDK locally, a physical-device implementation can be compiled and validated independently without changing existing Health Connect or live Wear handles.

The separate [Sensor SDK release notes](https://developer.samsung.com/health/sensor/release-note.html) identify1.4.1. All12 documented tracker types now have configured software routes,including the [host-fed running/cadence/final-result workflow](../../../SAMSUNG-RUNNING.md). [Live inputs/units](../../../SAMSUNG-LIVE.md),permissions and bounded owned lifecycle remain distinct from phone history. Real SDK/model acceptance is pending;no Galaxy Ring access is inferred from a Watch SDK. Selected software audit3/3 is complete;physical/account acceptance stays priority1,last.
