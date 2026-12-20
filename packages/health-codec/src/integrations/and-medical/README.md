# A&D Medical selected BLE models

<!-- generated overview -->

[Driver directory](../README.md#home-health-and-sleep) · [Guide](../../../AND-MEDICAL.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Selected SIG BLE BP, weight and temperature devices**

Four selected model profiles and browser/Capacitor paths implemented. Other models and physical acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { andMedicalDevice } from "health-codec/local/and-medical"
~~~

<!-- end overview -->

Integration ID: `and-medical`. [Full guide](../../../AND-MEDICAL.md). [Machine-readable routes](integration.json).

| Route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| Selected Bluetooth SIG BP/Weight/Thermometer | implemented at documented profile boundary;physical acceptance pending | [client.ts](client.ts), [types.ts](types.ts), [device.ts](device.ts) | `health-codec/local/and-medical` |

`andMedicalDevice(model)` uses canonical `.api` native tools and typed common getters. Explicit UA-651BLE/UA-656BLE/UC-352BLE/UT-201BLE-A models. The shared standard BLE and Capacitor paths own transport/lifecycle;no duplicate runtime or vendor SDK. Native fields and source clocks survive with exact packet bytes. Proprietary history/control,Classic/Plus/regional profiles and other models remain follow-ups described in the guide.

<!-- generated driver guide -->

## A&D Medical — selected standard Bluetooth devices

Independent JavaScript acquisition for explicitly documented Bluetooth SIG measurement profiles. Browser Web Bluetooth and an initialized [Capacitor BLE facade](../../../CAPACITOR-BLE.md) use the same ownership, feature-read, indication, deadline and cleanup code. No A&D SDK, native backend, scanner or timer is downloaded or started on import.

## A few lines to receive a reading

```ts
import { createHealthApi } from 'health-codec/api';
import { andMedicalDevice } from 'health-codec/local/and-medical';

const cuff = createHealthApi({
  cuff: andMedicalDevice('ua-651ble'),
}).device('cuff');
// Call start from a user gesture to open the browser chooser.
await cuff.start({
  targetUserId: 'participant-17',
  connectionId: 'visit-42',
});
const result = await cuff.getBloodPressure(); // next final indication
if (result.status === 'ok') save(result.data.bloodPressure, result.raw);
await cuff.disconnect();
```

The literal model selects the actual measurement/getter and its expected output. A factory definition for a scale has `getWeight`, a thermometer has `getTemperature`, and a cuff has `getBloodPressure`. A dynamic model remains a union of these definitions. The common coordinator retains its general vocabulary and reports `unsupported` for a metric absent from the selected definition; it does not invent another sensor. `device.capabilities()` exposes capabilities through the existing common API.

## Exact route matrix

| Model argument | Profile/service | Final indication | Feature read | Common output |
| --- | --- | --- | --- | --- |
| `ua-651ble` | Blood Pressure / `1810` | `2A35` | `2A49` | `bloodPressure` |
| `ua-656ble` | Blood Pressure / `1810` | `2A35` | `2A49` | `bloodPressure` |
| `uc-352ble` | Weight Scale / `181D` | `2A9D` | `2A9E` | `weight` |
| `ut-201ble-a` | Health Thermometer / `1809` | `2A1C` | None invented | `temperature` |

These are selected SIG-profile implementations, not physical compatibility certification for every region, firmware or product with a similar name. Plus, PBT/Classic, UA-1200BLE, UB-1100BLE, UC-421BLE, professional instruments and proprietary SDK extensions are not aliases for these four selections. `getAndMedicalModel(model)` returns the inert chosen profile/metric metadata; it does not discover or authenticate hardware. The host declares the model and verifies that the selected physical device is correct. No advertised-name matching is treated as proof.

## Native data and type hints

Common `data` contains the model's native SIG measurement plus an owned `rawBytes: Uint8Array`. `raw` contains that measurement, the declared model, source identity, selected characteristic, profile ID and per-profile sequence. No source units or unknown-user values are replaced. Unknown/reserved layout flags, short packets and extra unrecognized payload bytes are rejected by the shared decoder. `rawBytes` preserves the complete successfully decoded packet, including nonzero DataView offsets without retaining the underlying transport buffer.

- **BP:** flags, mmHg/kPa, systolic/diastolic/mean-arterial IEEE 11073 SFLOAT raw words and interpreted values/status; optional source calendar, pulse, device user slot and measurement-status word. Special numbers remain `value: null` with their explicit status. A device user slot (including 255) is distinct from `targetUserId`. Model-specific LCD-only indicators are not fabricated as transmitted fields.
- **Weight:** flags, raw weight and scaled kg/lb quantity, optional source calendar/user, BMI and height with source units. The unavailable weight sentinel remains raw with a null value/status, rather than becoming zero. Feature bits and resolution codes remain available separately.
- **Temperature:** flags, raw IEEE 11073 decimal32 value/status, degC/degF, optional source calendar and temperature-type byte. Decimal32 is not IEEE 754 float32. This route subscribes to final temperature indications, not an assumed intermediate stream.

Receipt time is host Unix milliseconds. Device calendar components remain `device-local-unspecified`; unknown date components and lack of timezone remain explicit. No timezone or live-versus-stored classification is inferred. Devices can upload stored readings over the final measurement characteristic, but these indications do not establish a complete history, an ordered snapshot, a device-native record ID or a successful history query. Persist packet/source metadata and use your application's reconciliation policy.

```ts
// Native callback mode; use instead of a common reader for this physical link.
const native = await connectAndMedical('uc-352ble', {
  targetUserId,
  connectionId,
  device: selectedDevice,
  expectedDeviceId: selectedDevice.id,
  onMeasurement: (reading) => writeReading(reading),
  onError: (error) => recordAcquisitionError(error),
});
native.feature; // typed WeightFeatures + rawBytes
await native.readAttribute(uuid); // explicit read in this selected service
await native.close();
```

Import `connectAndMedical` from `health-codec/local/and-medical`. On a common handle the native connection is `device.api.connection()`, with `.feature`, `.model`, `.source`, `.deviceName`, `.readAttribute(uuid)`, `.closed` and `.close()`. `.api.bufferStats()` reports common buffer counters. There is no `.specific` alias or proprietary SDK hidden behind `.api`.

## Browser, Capacitor and host setup

Browser setup requires a secure Web Bluetooth context and a gesture when choosing a device. A preselected structural device can be supplied as `device`; no implicit chooser runs then. `expectedDeviceId` optionally pins the platform ID for either path and rejects a mismatch before connection. A name is not an identity pin. The standard session refuses an already connected/owned device and shares its ownership registry with `health-codec/local/standard`.

```ts
import { createCapacitorBluetooth } from 'health-codec/local/capacitor';

// BleClient is supplied by your app's optional Capacitor Bluetooth plugin.
const bluetooth = createCapacitorBluetooth(BleClient);
await bluetooth.initialize();
await cuff.start({ targetUserId, connectionId, bluetooth });
// Read or stream as above,then disconnect the device.
await cuff.disconnect();
await bluetooth.close(); // when the host no longer needs this facade
```

No permissions or pairing are bypassed. Native OS bonding/security prompts and the device's documented pairing/measurement procedure remain required. Source transport stays `capacitor-ble` for that facade. A Node/worker host may inject the same structural transport; this package does not bundle a desktop BLE implementation. Forward the common handle through the existing [server/request-response integration](../../../SERVER.md) when another app needs access; keep the selected device and participant binding under host authorization.

## Bounds, lifecycle and ownership

BP/weight read their mandatory feature characteristic once before subscribing. Only the selected service and final measurement indication are required. The initial flow sends no measurement-start, device-time, clear-history, user-registration or proprietary control writes; the platform necessarily enables indication delivery. Explicit `readAttribute` is read-only, selected-service scoped and bounded to 512 bytes. No generic RACP/history method is exposed for these profiles.

The shared session owns operation deadlines (10 seconds default), notification shutdown deadlines (1 second default), bounded callback delivery and late-operation fencing. Native pending deliveries default to eight plus one in-flight callback. The common bridge adds its own bounded buffering (four readings/1 MiB by default; configure through the factory's second argument). Overflow closes visibly; there is no silent overwrite. A callback's returned promise is awaited for delivery, but cannot pause a transmitting physical device. Low-level malformed packets report through `onError` and increment the sequence before being skipped; the common bridge fails/closes on that error. Keep a native error observer when using callbacks directly.

Use `signal` with `connectAndMedical`, or the common handle's existing lifecycle/read cancellation APIs. `disconnect()` stops indications and closes the owned connection; an individual successful getter does not stop the session. A common stream consumes successive indications; do not run a competing native/common reader on the same link. Ordinary low-rate scalar measurements need no dedicated signal worker or repeated payload history allocation.

## Evidence and remaining access

Reviewed 2026-10-28 against A&D's [official connected-device matrix](https://www.aandd.jp/products/medical/pdf/genmed_adcc_23.pdf), [UA-651BLE profile declaration](https://www.aandd.co.jp/products/medical/hhc/hhc-humerus/ua651ble/), [BLE series information](https://www.aandd.jp/products/medical/consumer/ble_series.html) and [SDK page](https://www.aandd.jp/products/medical/sdk.html). The SDK download action currently opens a customer/contact form; no form was submitted and no vendor SDK/protocol bundle was installed. Proprietary professional/Classic/history/control routes require their exact SDK contract before implementation; no approval or access entitlement is inferred.

The four selected routes are implemented. Physical firmware, regional editions, actual Android/iOS permissions/bonding, stored-upload behavior and sustained/recovery acceptance remain priority 1. Further SDK/model work is a separate follow-up. [Coverage inventory](../../../and-medical-coverage.json), [owned integration folder](../../../src/integrations/and-medical/README.md), [shared wire fields](../../../STANDARD-BLE.md).

Checks: 15 focused A&D tests, including all four models through the production Capacitor facade with synthetic native calls, ownership shared with the public standard entry, exact bytes, native clocks/sentinels, common handles, failures, abort and overflow. Another 24 relevant shared tests pass; public consumer hints compile with `tests/tsconfig.devices.json`. These checks do not use a physical A&D device or a vendor SDK.
