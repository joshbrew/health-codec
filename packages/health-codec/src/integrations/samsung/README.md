# Samsung Health

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../docs/wearables/SAMSUNG-HISTORY.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Samsung phone-store mappings and optional Wear Sensor SDK bridge**

Health Connect/emulator and selected 12-tracker software checks. Proprietary AAR/watch and direct phone SDK approval pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

Choose phone history through Health Connect or the paired watch bridge. The watch route uses health-codec-wear. Check separate Samsung SDK access before enabling its sensors.

## Set up and read once

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

Supply `input` when creating the driver. See the [driver guide](../../../docs/wearables/SAMSUNG-HISTORY.md) for the accepted values. Pass the [connection or input settings](../../../docs/wearables/SAMSUNG-HISTORY.md) as `setup`.

`input` uses `SamsungHealthOptions { targetUserId, connectionId, bridge, deviceId, originAppIds }`. Use `{ fromTimeMs, toTimeMs }` for `request`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { samsungHealthDevice } from 'health-codec/local/samsung';

const sensor = samsungHealthDevice(input);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getSleep(request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `samsungHealthDevice` |
| --- | --- |
| Read once | `getSleep(request)`, `getHeartRate(request)`, `getSteps(request)`, `getOxygenSaturation(request)`, `getBloodPressure(request)`, `getGlucose(request)`, `getWeight(request)`, `getNutrition(request)`, `getBodyComposition(request)`, `getPower(request)`, `getSpeed(request)`, `getActivity(request)`, `getProfile()` |
| Streaming | No stream on this handle. Request each update explicitly. |
| `device.api` | `close`, `availability`, `readAccess`, `requestReadAccess`, `historyPage`, `changesPage`, `history`, `changes`, `beginChanges` |

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

### Other ways to connect or read

<details>
<summary>samsungRunningDevice · health-codec/local/samsung/running</summary>

Supply `client` when creating the driver. See the [driver guide](../../../docs/wearables/SAMSUNG-HISTORY.md) for the accepted values. Include `nodeId`, `source`, `samsungUserProfile` in `setup` (`SamsungRunningSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { samsungRunningDevice } from 'health-codec/local/samsung/running';

const sensor = samsungRunningDevice(client);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getActivity();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `samsungRunningDevice` |
| --- | --- |
| Read once | `getActivity()` |
| Stream names | `activity` |
| Commands | `device.command('beginRunning')`, `device.command('feedCadence', input)`, `device.command('finishRunning')`, `device.command('retryExercise')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stop`, `read`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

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

Reviewed2026-11-01. Samsung exposes distinct phone-store,Watch SDK and direct phone SDK routes. [Typed history](../../../docs/wearables/SAMSUNG-SOURCE.md),[live profiles](../../../docs/wearables/SAMSUNG-LIVE.md) and [explicit running/final audit](../../../docs/wearables/SAMSUNG-RUNNING.md) complete the selected public software review3/3. Overall Samsung remains partial/gated for direct phone SDK and actual SDK/watch acceptance. `samsungHealthDevice` offers the full Health Connect `.api`,not a direct Watch/Data SDK.

| Route | Current health-codec support | Limits |
| --- | --- | --- |
| Samsung Health data shared into Android Health Connect | [Typed Samsung source](../../../docs/wearables/SAMSUNG-SOURCE.md),17 documented native record mappings | Reads only records the app actually shares,subject to model/app/region,permissions and history window;publisher scope does not authenticate a wearable model |
| Galaxy Watch live Health Sensor Service | [Wear companion and optional Samsung sensor adapter](../../../docs/wearables/WEAR.md) | Separate sensor SDK, supported watch/service, per-sensor measurement rules; no Samsung history access implied |
| Samsung Health Data SDK | Public documentation audited; direct adapter deferred | Owner-accepted SDK agreement, native compilation and compatible physical phone required; distribution requires Samsung registration/approval |

Direct-SDK audit snapshot refreshed2026-11-01. The [release notes](https://developer.samsung.com/health/data/release-note.html) identify1.1.0,released2026-03-12. The [Samsung overview](https://developer.samsung.com/health/data/overview.html) requires Samsung Health6.30.2+,Android10+ and Java17+,and excludes emulators. Its download requires an owner-accepted Samsung Health Partner Service & SDK License Agreement. No agreement was accepted,proprietary SDK downloaded or direct native implementation claimed in this increment. These gates are separate from the implemented phone-store profile and from physical acceptance.

The [Samsung Health Connect mapping](https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect) covers17 native families. Total calories,distance,power,speed and VO2max in that reference are exercise-associated;do not reconstruct all-day totals from them. BMR stays watts. Generic store support for additional types does not establish Samsung sharing of HRV,skin temperature,energy scores or raw PPG/ECG. The [FAQ](https://developer.samsung.com/health/health-connect-faq.html) describes indirect watch→Samsung Health→phone synchronization;this route cannot force watch synchronization or establish a direct ring radio session.

The current [data-type reference](https://developer.samsung.com/health/data/guide/features/data-types.html) separates raw reads/changes from aggregate-only access. A future direct read-only adapter should cover:

- Record/changes families: glucose, oxygen, blood pressure, body composition, body temperature, energy score, exercise, floors, heart rate, irregular-rhythm notifications, nutrition, skin temperature, sleep, sleep-apnea and water intake.
- Aggregate families: activity summary, daily steps and the activity/energy/nutrition/sleep/step/water goals; selected record families also expose aggregate properties. Do not emulate Samsung's multi-source step aggregation by summing raw records.
- Associated sleep data and explicit exercise-location access, plus read-only profile/device provenance. Preserve native score definitions and association IDs rather than equating them to Health Connect metrics.

Use a separate native provider identity and cursors. SDK change checkpoints, local/UTC filters, associated-data paging, permission state and source/device identity require native contracts and actual SDK tests. Unknown/private fields must stay explicit. The existing `NativeHealthBridge` union currently names HealthKit/Health Connect only; it deliberately does not masquerade as a Samsung implementation.

Development and distribution are different gates: Samsung documents developer-mode testing for development, while [app verification](https://developer.samsung.com/health/data/guide/app-verification.html) requires registered package/signature for public distribution. Developer mode is not an end-user onboarding workaround. After the owner supplies an accepted SDK locally, a physical-device implementation can be compiled and validated independently without changing existing Health Connect or live Wear handles.

The separate [Sensor SDK release notes](https://developer.samsung.com/health/sensor/release-note.html) identify1.4.1. All12 documented tracker types now have configured software routes,including the [host-fed running/cadence/final-result workflow](../../../docs/wearables/SAMSUNG-RUNNING.md). [Live inputs/units](../../../docs/wearables/SAMSUNG-LIVE.md),permissions and bounded owned lifecycle remain distinct from phone history. Real SDK/model acceptance is pending;no Galaxy Ring access is inferred from a Watch SDK. Selected software audit3/3 is complete;physical/account acceptance stays priority1,last.
