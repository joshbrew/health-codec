# A&D Medical selected BLE models

<!-- generated overview -->

[All drivers](../README.md) / [Home health and sleep](../README.md#home-health-and-sleep) · [Detailed guide](../../../docs/home-health/AND-MEDICAL.md) · [API reference and types](#api-reference-and-types)

**Read a blood pressure, weight or temperature measurement.** Choose the matching model and start a measurement on the paired Bluetooth device.

**External resources** · [A&D products](https://www.aandd.jp/products/medical/pdf/genmed_adcc_23.pdf)

<details>
<summary>Supported formats and testing limits</summary>

Selected SIG BLE BP, weight and temperature devices

Four selected model profiles and browser/Capacitor paths implemented. Other models and physical acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read blood pressure once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Blood pressure · Live Bluetooth · `andMedicalDevice`

#### Setup

| Pass in | Where it comes from |
| --- | --- |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module.

~~~js
import { createHealthApi } from 'health-codec/api';
import { andMedicalDevice } from 'health-codec/local/and-medical';

export async function runSensor({ targetUserId }) {
  const sensor = andMedicalDevice('ua-651ble');
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    // Start task
    const result = await device.getBloodPressure();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `bloodPressure`. Look for `systolic`, `diastolic`, `meanArterial`. The connection closes after the read.

Add `<button id="connect">Connect</button>` to your page. Put this below the function in the same module. Use your own user ID in place of `demo`, click Connect and choose the device. Open the browser console to see the result.

~~~javascript
document.querySelector('#connect').addEventListener('click', async () => {
  await runSensor({ targetUserId: 'demo' });
});
~~~

**No data?** Wake the device, check that another app is not using it, then pair from a button on HTTPS or localhost.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Blood pressure | `device.getBloodPressure()` | `'bloodPressure'` | `result.data.bloodPressure` | `systolic`, `diastolic`, `meanArterial`, `unit`, `kind` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `readAttribute`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('bloodPressure', (data) => {
  console.log(data?.systolic, data?.diastolic);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Blood pressure** · Keep systolic and diastolic together at host receipt time. Skip special decimal codes and preserve the cuff’s unit. Use complete readings for cuff status and calendar time.

~~~js
const recording = device.record('bloodPressure', {
  capacity: 4096,
  batchSize: 3,
  maxWaitMs: 1000,

  select(data) {
    const high = data.systolic.value;
    const low = data.diastolic.value;
    if (high === null || low === null) return;

    return {
      clockId: 'host-receipt',
      timestampsMs: [data.receivedTimeMs],
      channels: [
        { key: 'systolic', unit: data.unit, values: [high] },
        { key: 'diastolic', unit: data.unit, values: [low] },
      ],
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
const recording = device.record('bloodPressure', {
  capacity: 4096,
  batchSize: 3,
  maxWaitMs: 1000,

  select(data) {
    const high = data.systolic.value;
    const low = data.diastolic.value;
    if (high === null || low === null) return;

    return {
      clockId: 'host-receipt',
      timestampsMs: [data.receivedTimeMs],
      channels: [
        { key: 'systolic', unit: data.unit, values: [high] },
        { key: 'diastolic', unit: data.unit, values: [low] },
      ],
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
  for await (const reading of device.stream('bloodPressure')) {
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
const live = device.subscribe('bloodPressure', {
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `andMedicalDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `and-medical`. [Full guide](../../../docs/home-health/AND-MEDICAL.md). [Machine-readable routes](integration.json).

| Route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| Selected Bluetooth SIG BP/Weight/Thermometer | implemented at documented profile boundary;physical acceptance pending | [client.ts](client.ts), [types.ts](types.ts), [device.ts](device.ts) | `health-codec/local/and-medical` |

`andMedicalDevice(model)` uses canonical `.api` native tools and typed common getters. Explicit UA-651BLE/UA-656BLE/UC-352BLE/UT-201BLE-A models. The shared standard BLE and Capacitor paths own transport/lifecycle;no duplicate runtime or vendor SDK. Native fields and source clocks survive with exact packet bytes. Proprietary history/control,Classic/Plus/regional profiles and other models remain follow-ups described in the guide.

<!-- generated driver guide -->

## A&D Medical — selected standard Bluetooth devices

Independent JavaScript acquisition for explicitly documented Bluetooth SIG measurement profiles. Browser Web Bluetooth and an initialized [Capacitor BLE facade](../../../docs/sensors/CAPACITOR-BLE.md) use the same ownership, feature-read, indication, deadline and cleanup code. No A&D SDK, native backend, scanner or timer is downloaded or started on import.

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

No permissions or pairing are bypassed. Native OS bonding/security prompts and the device's documented pairing/measurement procedure remain required. Source transport stays `capacitor-ble` for that facade. A Node/worker host may inject the same structural transport; this package does not bundle a desktop BLE implementation. Forward the common handle through the existing [server/request-response integration](../../../docs/api/SERVER.md) when another app needs access; keep the selected device and participant binding under host authorization.

## Bounds, lifecycle and ownership

BP/weight read their mandatory feature characteristic once before subscribing. Only the selected service and final measurement indication are required. The initial flow sends no measurement-start, device-time, clear-history, user-registration or proprietary control writes; the platform necessarily enables indication delivery. Explicit `readAttribute` is read-only, selected-service scoped and bounded to 512 bytes. No generic RACP/history method is exposed for these profiles.

The shared session owns operation deadlines (10 seconds default), notification shutdown deadlines (1 second default), bounded callback delivery and late-operation fencing. Native pending deliveries default to eight plus one in-flight callback. The common bridge adds its own bounded buffering (four readings/1 MiB by default; configure through the factory's second argument). Overflow closes visibly; there is no silent overwrite. A callback's returned promise is awaited for delivery, but cannot pause a transmitting physical device. Low-level malformed packets report through `onError` and increment the sequence before being skipped; the common bridge fails/closes on that error. Keep a native error observer when using callbacks directly.

Use `signal` with `connectAndMedical`, or the common handle's existing lifecycle/read cancellation APIs. `disconnect()` stops indications and closes the owned connection; an individual successful getter does not stop the session. A common stream consumes successive indications; do not run a competing native/common reader on the same link. Ordinary low-rate scalar measurements need no dedicated signal worker or repeated payload history allocation.

## Evidence and remaining access

Reviewed 2026-10-28 against A&D's [official connected-device matrix](https://www.aandd.jp/products/medical/pdf/genmed_adcc_23.pdf), [UA-651BLE profile declaration](https://www.aandd.co.jp/products/medical/hhc/hhc-humerus/ua651ble/), [BLE series information](https://www.aandd.jp/products/medical/consumer/ble_series.html) and [SDK page](https://www.aandd.jp/products/medical/sdk.html). The SDK download action currently opens a customer/contact form; no form was submitted and no vendor SDK/protocol bundle was installed. Proprietary professional/Classic/history/control routes require their exact SDK contract before implementation; no approval or access entitlement is inferred.

The four selected routes are implemented. Physical firmware, regional editions, actual Android/iOS permissions/bonding, stored-upload behavior and sustained/recovery acceptance remain priority 1. Further SDK/model work is a separate follow-up. [Coverage inventory](../../../evidence/coverage/and-medical-coverage.json), [owned integration folder](README.md), [shared wire fields](../../../docs/sensors/STANDARD-BLE.md).

Checks: 15 focused A&D tests, including all four models through the production Capacitor facade with synthetic native calls, ownership shared with the public standard entry, exact bytes, native clocks/sentinels, common handles, failures, abort and overflow. Another 24 relevant shared tests pass; public consumer hints compile with `tests/tsconfig.devices.json`. These checks do not use a physical A&D device or a vendor SDK.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Blood pressure · Live Bluetooth · Core · andMedicalDevice

`health-codec/local/and-medical` · [Type declarations](../../../dist/local/and-medical.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `andMedicalDevice('ua-651ble')` | The driver to register as `sensor`. |
| `await health.start('sensor', { targetUserId, connectionId: crypto.randomUUID() })` | The connected `device`. Settings use `AndMedicalSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getBloodPressure()` | `result.data.bloodPressure` |
| `device.subscribe('bloodPressure', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('bloodPressure')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('bloodPressure', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `readAttribute`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  targetUserId: string;
};
~~~

The typed function starts with `export async function runSensor({ targetUserId }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof andMedicalDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getBloodPressure']>;
type Reply = Awaited<ReturnType<Device['getBloodPressure']>>;
type BloodPressureData = typeof result.data.bloodPressure;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to Home health and sleep](../README.md#home-health-and-sleep) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
