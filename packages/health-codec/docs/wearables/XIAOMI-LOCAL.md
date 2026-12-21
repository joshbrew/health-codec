# Xiaomi local access and exports

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The selected Xiaomi review is now **3/3 complete**, overall partial/gated; [final model/access matrix](XIAOMI-FINAL.md). Local access includes isolated `xiaomiHeartRateDevice` at `health-codec/local/xiaomi/heart-rate` and the small `wearDevice` entry for the existing companion runtime. Phone history remains separately imported from `health-codec/local/xiaomi`. [Local source observations](../../src/integrations/xiaomi/local-source.json) record exact model/settings; the [TCX guide](../files/TCX.md) covers the current isolated canonical replay route. These are software routes with synthetic checks, not physical model/firmware acceptance.

## Bluetooth heart-rate broadcast

```js
import { createHealthApi } from 'health-codec/api';
import { xiaomiHeartRateDevice } from 'health-codec/local/xiaomi/heart-rate';

const band = createHealthApi({
  band: xiaomiHeartRateDevice('smart-band-10'),
}).device('band');
await band.start({ targetUserId, connectionId, broadcastEnabled: true });

try {
  for await (const result of band.stream('heartRate', { signal })) {
    if (result.status === 'ok') await onHeartRate(result.data.heartRate);
  }
} finally {
  await band.disconnect();
}
```

The host owns `targetUserId`, `connectionId`, `signal` and `onHeartRate`. Start explicitly opens the standard-service chooser when no selected `device` or injected Bluetooth transport is provided. Browsers may require a user gesture; put the start call on the user's Connect action. A missing/false `broadcastEnabled` first returns model-specific Bluetooth guidance without chooser/radio I/O. The flag asserts that the user enabled broadcasting; it does not detect a watch setting or authenticate a model. The selector still probes the actual Heart Rate service/measurement. No guessed device-name filter or private pairing write is used.

| Model identifier | Documented on-device enablement |
| --- | --- |
| `smart-band-10` | Settings → Share HR → Turn on |
| `smart-band-11` | Settings → Share HR → On |
| `smart-band-10-pro` | Settings → Workout settings → HR broadcast |
| `smart-band-10-pro-nfc` | Settings → Workout settings → HR broadcast |
| `smart-band-10-pro-ceramic` | Workout → Workout settings → HR broadcast |
| `watch-s4-41mm` | HR broadcast in watch settings |

The product scope is explicit; a related model/name/region/firmware is not automatically accepted. Vendor support describes [Band10](https://www.mi.com/global/support/faq/details/KA-579104/), [Band11](https://www.mi.com/my/support/faq/details/KA-731992/), [Pro](https://www.mi.com/global/support/faq/details/KA-703579/), [Pro NFC](https://www.mi.com/uk/support/faq/details/KA-703616/), [Ceramic](https://www.mi.com/uk/support/faq/details/KA-705108/) and [S4 41mm](https://www.mi.com/sg/product/xiaomi-watch-s4-41mm/) separately. These pages are not captured GATT/service dumps or firmware compatibility certificates. Models outside this list can use the generic standard tools only after their own protocol/source review.

`getHeartRate()` and `stream('heartRate')` deliver the existing `HeartRateReading`: `hr` in native bpm, `rrIntervalsMs: Float64Array` in transmitted order, `sensorContact`, optional `energyExpendedKj`, host receipt `timestamp` and bound source identity. `data.heartRate` and `raw` are the same decoded standard measurement, not raw packet bytes. RR/contact/energy exist only when supplied; an empty RR list does not mean a zero HRV statistic. Receipt time is not a sensor/beat acquisition timestamp. No raw PPG, sleep/history, inferred HRV or proprietary score is produced. Full native connection/buffer tools remain on `.api`.

The canonical standard decoder and callback lifecycle are shared with other HRS sources. Notifications cannot be backpressured physically: configurable reading/byte bounds fail explicitly and close the owned link on overflow. `maxBufferedReadings`/`maxBufferedBytes` are passed to the factory's second argument. Returning from an iterator leaves the session owned until disconnect; abort/fault closes it. Old callbacks are fenced. Native status and public origin identity remain source data, not authentication of a particular model.

For mobile, explicitly create `createCapacitorBluetooth(hostBleClient)` from `health-codec/local/capacitor`, await `bluetooth.initialize()`, pass it as `bluetooth`, and close it after disconnect. The Xiaomi entry never imports or installs the plugin. The [backend installation map](../start/BACKENDS.md) describes its host-supplied native requirement. Browser or injected transport, native expected fields and setup hints use the same handle. Module-worker proofs inject a synthetic GATT boundary; actual browser radio selection stays on a supported secure-context main thread with a user gesture.

## Watch2 / Watch2 Pro: existing Wear companion

Xiaomi identifies [Watch2](https://www.mi.com/global/support/faq/details/KA-235636/) and [Watch2 Pro](https://www.mi.com/global/product/xiaomi-watch-2-pro/) as Wear OS. That does not establish Wear app support on Smart Band, S-series or Redmi products; for example, [Redmi Watch5](https://www.mi.com/br/product/redmi-watch-5/specs/) lists HyperOS. Exact OS/API, app installation, node pairing, sensor enumeration and grants must be checked on the selected watch.

Use the existing optional [phone/watch companion](../../../health-codec-wear/README.md), with matching app IDs/signing certificates. Open and arm its foreground watch screen; health grants are separate. No Xiaomi cloud key or Samsung SDK is involved in the Android SensorManager route. Native packages/build tools are installed only by the host that chooses this route.

```js
import { createWearClient } from 'health-codec/local/wear';
import { wearDevice } from 'health-codec/local/wear/device';
import { createCapacitorWearBridge } from 'health-codec-wear';

const wear = createWearClient(createCapacitorWearBridge());
const node = await chooseWatch(await wear.devices()); // Explicit nearby selection, not a guessed name.
const capability = await wear.capabilities(node.id);
const streamId = 'android.accelerometer';
const found = capability.streams.find((s) => s.id === streamId);
if (!capability.armed || !found || found.permission !== 'granted') {
  throw new Error(
    'Open/arm the watch companion and grant the selected sensor permission',
  );
}
const watch = createHealthApi({
  watch: wearDevice(wear, { accelerometer: [streamId] }),
}).device('watch');
await watch.start({
  nodeId: node.id,
  streams: [streamId],
  androidPeriodUs: 20000,
  source: {
    targetUserId,
    connectionId,
    deviceId: node.id,
    transport: 'wear-data-layer',
  },
});

try {
  for await (const result of watch.stream('accelerometer', { signal })) {
    if (result.status === 'ok') await onMotion(result.data.accelerometer);
  }
} finally {
  await watch.disconnect();
}
```

This snippet continues the imports/host variables above; `chooseWatch` and callbacks belong to the application. The Android companion can discover accelerometer (including gravity), separate linear acceleration, gyroscope, magnetometer, pressure and heart-rate estimates when actually available. A watch marketing SpO₂, sleep, BIA or optical monitoring does not expose those as generic SensorManager streams. Existing SensorManager acquisition is distinct from [Health Services](https://developer.android.com/health-and-fitness/health-services); this increment adds no Health Services or proprietary Xiaomi SDK.

The exact `WearBatch` keeps bigint Android elapsed-realtime nanoseconds, native Float64Array channels/units, presence masks, per-point extras, sample/batch sequences and loss counters. It does not infer UTC, uniform sampling or physiological quality from presence. Native session tools remain on `watch.api.connection()`; `lastCloseResult` retains discarded queued versus unacknowledged sample counts. The [Wear guide](WEAR.md) specifies foreground limits, bounded batch/read leases, native failure/stop behavior and explicit DSP timing.

One common reader owns a Wear session. A getter filters for its requested stream and counts discarded unrelated batches in `api.stats().ignored`; do not concurrently call several getters expecting lossless multiplexing. For complete multi-stream dispatch, use one `api.connection().read()` loop and route each returned batch to your callbacks by `batch.stream`; keep explicit idle backoff for null reads, one read in flight and bounded host queues. Do not combine this native loop with a common reader. No background drain, per-sample bridge message, resampling or automatic restart is added. A stopped/failed Data Layer link is not silently replaced by a browser radio route.

## Export contracts

The [S5 46mm FAQ](https://www.mi.com/global/support/faq/details/KA-703529/) names **TCX** for Mi Fitness → Profile → My route → Export. Use [the existing canonical TCX parser and new finite common replay](../files/TCX.md), isolated at `health-codec/files/tcx`. Its synthetic activity/course fixture passes the public Garmin schemas; the runtime remains a bounded projection reader rather than a full XSD validator. This is not a full health-history archive or an actual captured Xiaomi file. Do not infer absent HR/sleep samples from a route extension.

The separate [account download flow](https://www.mi.com/sg/support/article/KA-11566/) still has no established member/column/unit/clock schema here. [Redmi Band2 support](https://www.mi.com/sg/support/faq/details/KA-229079/) distinguishes app and device export, but general CSV prose is insufficient for a parser. Apple XML, Strava records and FIT readers remain their own existing actual-format routes. No account login automation or speculative CSV/JSON decoder is added. Actual Xiaomi file/schema/firmware acceptance and physical/paired native operation remain deferred.
