# Standard Bluetooth health / fitness sensors

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/STANDARD-BLE.md) · [API reference and types](#api-reference-and-types) · [Example](../../../docs/start/RECIPES.md#browser-bluetooth-heart-rate-strap)

**Read a heart-rate strap or another standard Bluetooth health sensor.** Turn on the sensor and choose it in the browser or phone app. It must expose a supported Bluetooth service.

**External resources** · [Heart Rate Service](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html) · [GATT supplement](https://btprodspecificationrefs.blob.core.windows.net/gatt-specification-supplement/GATT_Specification_Supplement.pdf) · [Fitness Machine Service](https://www.bluetooth.com/specifications/specs/fitness-machine-service-1-0/)

<details>
<summary>Supported formats and testing limits</summary>

Standard BLE health/fitness GATT characteristics

Selected codecs and shared browser/Capacitor acquisition checked. Product-specific firmware and proprietary extensions need acceptance.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Heart rate from a strap](#setup) | Live Bluetooth · Core | Read, subscribe, collect samples |
| [Other standard Bluetooth measurements](#option-1) | Bluetooth session · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read heart rate once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Heart rate · Live Bluetooth · `heartRateDevice`

#### Setup

Call from a Connect button in a browser with Web Bluetooth. Pass the signed-in user ID and select a strap that exposes Heart Rate Measurement.

| Pass in | Where it comes from |
| --- | --- |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module.

~~~js
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

export async function runSensor({ targetUserId }) {
  const sensor = heartRateDevice();
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    // Start task
    const result = await device.getHeartRate();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `heartRate`. Look for `hr`, `rrIntervalsMs`, `sensorContact`. The connection closes after the read.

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
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `hr`, `rrIntervalsMs`, `sensorContact`, `timestamp`, `energyExpendedKj` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('heartRate', (data) => {
  console.log(data?.hr, data?.rrIntervalsMs);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Heart rate** · Each notification adds one BPM value at host receipt time. Keep the full reading for RR intervals, contact and energy.

~~~js
const recording = device.record('heartRate', {
  capacity: 4096,
  batchSize: 5,
  maxWaitMs: 1000,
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
const recording = device.record('heartRate', {
  capacity: 4096,
  batchSize: 5,
  maxWaitMs: 1000,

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
  for await (const reading of device.stream('heartRate')) {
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
const live = device.subscribe('heartRate', {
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

[API reference and types for `heartRateDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Other standard Bluetooth measurements · Bluetooth session · Core · standardBleDevice</summary>

### Choose a reading · Bluetooth session · `standardBleDevice`

#### Setup

**Bluetooth** · Use Web Bluetooth on HTTPS or localhost from a button, or inject a compatible adapter.

[Find the connection settings and examples](../../../docs/sensors/STANDARD-BLE.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `setup` | The value passed to the connection function when the driver starts. Include `targetUserId`, `connectionId`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { standardBleDevice } from 'health-codec/api/local/standard-ble';

export async function runSensor({ mapping, setup, metric, request }) {
  const sensor = standardBleDevice(mapping);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose the GATT characteristic first. The decoded measurement, characteristic and sequence travel together. Use the heart-rate route above for BPM and RR intervals.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `readAttribute`, `requestRecords`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `standardBleDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID: `bluetooth-standard`. [Full guide](../../../docs/sensors/STANDARD-BLE.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [index.ts](../../local/standard/index.ts), [profiles.ts](../../local/standard/profiles.ts), [heart-rate.ts](../../local/heart-rate.ts) | `health-codec/local/standard`, `health-codec/local/heart-rate` |

Use [standardBleDevice](../../api/local-standard-ble.ts) from `health-codec/api/local/standard-ble` or [heartRateDevice](../../api/local-heart-rate.ts) from `health-codec/api/local/heart-rate`. Native tools are available under `.api` alongside the common getters and streams on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Standard Bluetooth health and fitness

`health-codec/local/standard` provides independent, dependency-free packet codecs and one foreground GATT client. Browser acquisition uses Web Bluetooth; the same slice-safe decoders run in Node, workers and native bridges. Native Bluetooth scanning/transport is not supplied by this entry.

## Coverage

| Profile | Service / characteristic | Output |
| --- | --- | --- |
| Blood pressure | 1810 / 2A35, indications | Systolic, diastolic, MAP; mmHg or kPa; optional pulse, device calendar, device user slot, status |
| Cuff progress | 1810 / 2A36, notifications | Intermediate cuff pressure; unused compound slots retained without BP interpretation |
| Weight scale | 181D / 2A9D, indications | Fixed kg/lb scaling, optional BMI/height, device calendar and user slot; unsuccessful sentinel |
| PLX spot check | 1822 / 2A5E, indications | SpO2/PR, calendar and clock-not-set flag, status and pulse amplitude index |
| PLX continuous | 1822 / 2A5F, notifications | Separate normal/fast/slow SpO2/PR pairs, status and pulse amplitude index |
| Indoor bike | 1826 / 2AD2 | Speed, cadence, distance, resistance, power, energy, pulse, MET and times |
| Treadmill | 1826 / 2ACD | Speed, distance, signed incline/ramp, elevation, pace, energy, pulse, MET, times, signed belt force/power |
| Cross trainer | 1826 / 2ACE | Speed, distance, steps/strides, elevation, incline/ramp, resistance, power, energy, pulse, times, direction |
| Rower | 1826 / 2AD1 | Stroke rate/count, distance, pace, signed power, resistance, energy, pulse, MET and times |
| Stair climber | 1826 / 2AD0 | Floors, steps/minute, elevation, stride count, energy, pulse, MET and times |
| Step climber | 1826 / 2ACF | Floors/step count, steps/minute, elevation, energy, pulse, MET and times |

These are characteristic implementations, not a product compatibility certification. Many consumer devices use proprietary services. Body composition, enhanced blood-pressure records, glucose/CGM, thermometer, cycling power/speed/cadence and running sensors require additional codecs. Stored-record retrieval, user registration, machine control and proprietary pairing are outside this increment.

## Connect

```js
import {
  connectStandardBle,
  standardBleProfiles,
} from 'health-codec/local/standard';

// Invoke directly from a user gesture when opening the browser chooser.
const session = await connectStandardBle({
  profiles: [standardBleProfiles.bloodPressure],
  targetUserId: 'participant-A', // Host is responsible for authorizing this routing.
  connectionId: crypto.randomUUID(),
  onMeasurement({ source, profileId, sequence, measurement }) {
    if (measurement.kind === 'blood-pressure') {
      console.log(measurement.systolic.value, measurement.unit);
    }
  },
  onError: console.error,
  onDisconnect: (reason) => console.log(reason),
});
console.log(session.features['blood-pressure']);
await session.close();
```

For a monitor documented to expose cuff notifications as well, request both `bloodPressure` and `cuffPressure`. All requested profiles/services are required; missing characteristics fail startup and clean up partial subscriptions. The chooser filters for all requested services. Select only profiles the device actually exposes. Feature characteristics are mandatory and read once per service/feature before subscribing. Feature support and measurement status masks remain exact numeric masks; a clear status bit must be interpreted alongside that device's feature support.

`profiles`, routing, callbacks and timing settings are captured before the chooser. `source` and `features` are frozen. A sensor's numeric `deviceUserId` (including 255 = unknown) remains separate from the host's `targetUserId`; no identity mapping is guessed. Source metadata carries device/connection/participant/transport. `sequence` is per profile and includes malformed notifications, which report errors without emitting a replacement measurement.

Inject an already-authorized `device` or a structural `bluetooth` implementation for a native host/test. See the public `StandardBleDevice`, `StandardBleGatt`, `StandardBleService` and `StandardBleCharacteristic` types. A native bridge must implement notification/indication acknowledgment through `startNotifications`, feature reads, disconnection events and owned buffers. Merely passing a native-shaped object is not validation of a platform adapter.

## Fitness formats and fragments

```js
import {
  connectStandardBle,
  createFitnessMachineProfile,
  currentGssLayout,
  FitnessRecordAssembler,
} from 'health-codec/local/standard';

const assembler = new FitnessRecordAssembler(); // One instance per session/profile.
const session = await connectStandardBle({
  profiles: [createFitnessMachineProfile('indoor-bike', currentGssLayout)],
  targetUserId: 'participant-A',
  connectionId: crypto.randomUUID(),
  onMeasurement({ measurement }) {
    if (measurement.kind !== 'fitness-machine') return;
    const record = assembler.push(measurement);
    if (record) console.log(record.fields.cadence); // raw, value, unit, status
  },
  onDisconnect() {
    assembler.reset();
  },
  onError: console.error,
});
```

Select the wire layout explicitly. `currentGssLayout` follows the dated **2026-09-09 GATT Supplement**: uint8 resistance, uint16 treadmill pace in seconds/500 m, and treadmill MET in units. The alternate fitness layout follows an earlier vendor convention: signed int16 resistance in tenths, uint8 treadmill pace in tenths of minutes/km, and treadmill MET in tenths. It is a selectable compatibility format, not a claim that every older device follows it. The three fields can also be selected individually with `FitnessWireLayout` using the device's documentation. Other quantities follow the dated supplement; devices with additional differences need an explicit custom codec. The implementation never guesses widths from remaining bytes or retries another interpretation after a malformed packet.

Every fitness output is a **notification fragment** with `moreData`, original flags and receipt time. Optional fields absent in that notification stay absent. The optional assembler merges only a single record and keeps its exact fragments. It requires elapsed time on every split fragment, identical repeated elapsed time, consistent machine identity, nondecreasing receipts, a maximum 2-second receipt span and at most 16 fragments (configurable within hard bounds). Conflicting duplicate fields, budget violations and ambiguous identity reset state and throw. It never carries values from prior records. Reset on a packet error or disconnect if using a custom handling policy. FTMS has no transaction IDs: missing notifications or consecutive records with identical elapsed seconds cannot always be detected. Record assembly is not a loss-free transport guarantee.

## Values and clocks

- `receivedTimeMs` is the host's Unix-ms receipt clock. It is not the acquisition time.
- `deviceTime` holds the original calendar components, including unknown zero year/month/day. There is no timezone, inferred UTC epoch or host substitution. PLX `deviceClockNotSet` is retained independently.
- Medical SFLOATs carry `raw`, `value` and `status`. NaN, NRes, infinities and reserved mantissas use a JSON-safe null value with a distinct status; the original 16-bit word remains available. Finite values retain signed mantissa/exponent precision without rounding or clinical plausibility clipping.
- Fitness/scale quantities carry `raw`, interpreted `value`, `unit` and `status`. Energy and fitness heart-rate unavailable sentinels, and unsuccessful scale readings, become null instead of a plausible number. Unknown future flag layouts and trailing bytes are rejected explicitly.
- Weight-feature resolution codes describe precision; they never change the fixed wire scaling. Imperial values retain their original units; BMI remains kg/m2.
- Status masks and sensor-quality flags are retained for the caller's quality policy. Oximetry is interpreted SpO2/PR data, not raw optical PPG, ECG or beat intervals; no HRV is manufactured.

Pure entry points include `decodeBloodPressure`, `decodeCuffPressure`, `decodeWeight`, `decodeOximetrySpot`, `decodeOximetryContinuous`, `decodeFitnessMachineData` and feature decoders. They respect DataView offsets, reject attributes over 512 bytes, check field lengths and retain no input buffer. Small scalar parsing runs in the caller's thread: creating a worker for each low-rate GATT notification would add messages and copies. The existing DSP/native/serial worker entries remain appropriate for high-rate waveforms.

## Bounded lifecycle

One client owns GATT during setup and acquisition, including pending connects. Existing connections are rejected. Operations are serialized during startup. Default SDK-operation deadline: 10 seconds, configurable 1–60,000 ms. A user-operated chooser has no forced timeout but abort rejects promptly and ignores a selection that arrives later.

There is at most one async consumer callback in flight and eight queued readings by default (configurable 1–64), shared across requested profiles. The callback receives independent decoded values, even if the platform reuses its DataView. Queue overflow and consumer failure report an error and close acquisition; no silent dropping/unbounded promises. Startup notifications are buffered within the same budget and delivered only after all requested profiles are ready. No new callback starts after closure; an already-running application callback cannot be forcibly cancelled.

Abort/close removes listeners and queued delivery immediately. Close is idempotent, attempts all subscribed notification shutdowns within one default 1-second budget (configurable 1–5000 ms), and disconnects owned GATT even if stops fail. Late successful connects/subscriptions are released. An SDK call that remains unresolved quarantines that device ID until it settles, so a stale completion cannot tear down another session; at most 64 device ownership entries are allowed in this module. There is no reconnect, polling timer, device control, file recording or upload.

## Validation

The mainstays expansion adds nine read-only formats, for 20 total: Cycling Power,
Cycling Speed/Cadence, Running Speed/Cadence, Body Composition, final/intermediate
Health Thermometer, Glucose Measurement/Context and multi-record CGM. Use
`standardSensorProfiles` and `createBodyCompositionProfile` as described below;
the original lab's fixed profile set remains `standardBleProfiles` plus FTMS.

**209 core tests pass**, including 38 added for standard Bluetooth: all medical flag combinations; SFLOAT words; slice/buffer ownership; independent Python-generated current/compatibility packets for all six machine kinds; single/mixed optional fitness flags; truncation and unsupported layouts; fragmented records; shared feature reads; async queues; concurrent ownership; cancellation, deadlines, late completions and stalled shutdown. Strict ESM/declaration build passes with zero runtime dependencies. Regenerate synthetic fixtures with `python scripts/generate-standard-fixtures.py` from this package.

The [browser lab](../../../examples/standard.html) exercises the actual built client with a clearly labeled synthetic GATT platform, both wire presets and all eleven profiles. It has an explicit device connection path as well; the automated replay does not call the chooser. This does not exercise physical BLE hardware, OS bonding, indication acknowledgment on a device, manufacturer quirks, native BLE SDKs or sustained throughput/battery use.

Primary references: [Bluetooth GATT Supplement](https://btprodspecificationrefs.blob.core.windows.net/gatt-specification-supplement/GATT_Specification_Supplement.pdf) (2026-09-09), [Fitness Machine Service 1.0](https://www.bluetooth.com/specifications/specs/fitness-machine-service-1-0/) (particularly data-record transmission), [Pulse Oximeter Service 1.0.1](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/PLXS_v1.0.1/out/en/index-en.html), [Weight Scale Service 1.0.1](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/WSS_v1.0.1/out/en/index-en.html) and [assigned numbers](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Assigned_Numbers/out/en/index-en.html). New implementation; no old package, vendor implementation or runtime dependency copied.

## Additional mainstay profiles

`standardSensorProfiles` contains `cyclingPower`, `cyclingSpeedCadence`,
`runningSpeedCadence`, `temperature`, `intermediateTemperature`, `glucose`,
`glucoseContext` and `cgm`. Each has the exact standard service/characteristic,
notification/indication delivery and feature decoder where one exists.
`createBodyCompositionProfile({impedanceOhmsPerCount?})` supplies composition.
All work with `connectStandardBle` and the common `standardBleDevice` factory:

```ts
import { createHealthApi } from 'health-codec/api';
import { standardBleDevice } from 'health-codec/api/local-sources';
import { standardSensorProfiles } from 'health-codec/local/standard';

const health = createHealthApi({
  meter: standardBleDevice({ glucose: standardSensorProfiles.glucose }),
});
const meter = health.device('meter');
await meter.setup({ targetUserId, connectionId, bluetooth }); // explicit native/browser adapter
// Start consuming before issuing a history request; otherwise a bounded callback
// queue can fill while the device is emitting records.
const stream = meter.stream('glucose');
const first = stream.next();
const completion = meter.api
  .connection()
  .requestRecords('glucose', { mode: 'records', operator: 'last' });
const reading = await first;
await completion;
await stream.return();
await meter.disconnect();
```

Use try/finally cleanup in the host, handle every status, and configure a timeout
suited to the device's transfer window. For a full transfer keep consuming until
the requested data and completion evidence have been handled; RACP completion
can precede delivery of callbacks already queued in the host. This example
requests one last record, not an unbounded history download. Include the
`glucoseContext` profile for devices that support it before requesting records;
match records by device/source and sequence number, never nearest receipt time.

Cycling Power retains all optional balance, torque, wheel/crank, extreme
force/torque/angles, dead spots, energy and offset-status fields. Wheel event
ticks use 1/2048 seconds; CSC wheel and crank/CPS crank ticks use 1/1024 seconds.
Cumulative counters and event clocks wrap. No cadence/speed is synthesized from
receipt times, no wheel circumference is assumed, and calibration/control-point
writes are not performed. RSC exposes native speed, cadence, stride and total
distance scales. Feature masks remain available for capability interpretation.

Body Composition preserves optional mass/height/energy/percentages/user slots,
device date and Multiple Packet Measurement. A fragment is never silently merged
with a previous measurement. The dated GSS impedance field gives a numeric
exponent of -2 and conflicting text saying 1/10Ohm: raw is retained, interpreted
impedance remains null until the host explicitly chooses .01 or .1Ohm/count from
its device documentation. Body-fat0xffff means unsuccessful, distinct from zero.
Feature resolution codes do not override the fixed mass/height wire scales.

Thermometer uses IEEE11073 signed 24-bit decimal mantissa/signed 8-bit decimal
exponent (`decodeMedFloat32`), not IEEE754 float32. NaN/NRes/infinities/reserved
values retain raw uint32 and explicit status. Celsius/Fahrenheit, device calendar
and optional location/type are preserved. No nonexistent feature characteristic
is probed for this service.

Glucose uses the normative [Glucose Service1.0.1](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/GLS_v1.0.1/out/en/index-en.html)
base units **kg/L or mol/L**. The GSS flag prose uses display-unit names that
conflict with its own field table; the decoder follows the service's explicit
base-unit/exponent rules and never relabels the decoded number as mg/dL/mmol/L.
Medication and carbohydrate likewise retain native base units. Original SFLOAT
words, local calendar, signed minute offset, sample nibbles, statuses, context
sequence and unknown RFU/trailing extensions are retained. Context is separate;
no patient association or timezone is inferred.

CGM follows [CGMS1.0.2](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/CGMS_v1.0.2/out/en/index-en.html):
features are read before subscription and determine E2E CRC policy. A notification
may contain multiple size-delimited records; all are validated before the
callback receives the envelope. Each retains mg/dL SFLOAT, session-relative
minute offset, status/calibration-temperature/warning octets, optional trend and
quality, extensions and CRC word. CRC uses reflected0x1021, seed0xffff, no final XOR;
the published GSS sample verifies0x2f01. Invalid record lengths/CRC fail explicitly.
`decodeCgmSessionStart`, `decodeCgmStatus` and `decodeCgmRunTime` handle native
status attributes; the session calendar/timezone is not guessed from receipt time.

The owned connection adds `readAttribute(profileId,characteristicUuid)` for
explicit same-service status reads and `requestRecords(profileId,query)` for
read-only RACP Report Records/Report Count. Queries support all/first/last and
uint16 ≤/≥/within filters. The filter is a GLS sequence number or CGM time-offset
minutes according to the selected service. Native bonding/authentication still
applies. Controls are serialized; response/subscription/write deadlines close on
ambiguous failure so a late response cannot activate another request. Native
response codes/counts are retained. Delete, calibration, session-start/stop,
glucose communication settings and treatment/control writes are not exposed.

Seventeen new focused checks cover all formats and the independent CRC vector,
unit/clock traps, signed/packed fields, sparse/future data, feature negotiation,
real shared-client acquisition with synthetic GATT, RACP ownership/deadline and
subscription failure. Public consumers verify actual return fields and reject a
delete query. Run `node examples/standard-sensors.mjs` for synthetic offline
examples. Physical sensors/OS bonding/firmware throughput remain unvalidated;
the existing common/native bounds and source authorization still apply.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Heart rate from a strap · Live Bluetooth · Core · heartRateDevice

`health-codec/api/local/heart-rate` · [Type declarations](../../../dist/api/local-heart-rate.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `heartRateDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', { targetUserId, connectionId: crypto.randomUUID() })` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `device.subscribe('heartRate', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('heartRate')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('heartRate', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `close` |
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
type DriverArgs = Parameters<typeof heartRateDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getHeartRate']>;
type Reply = Awaited<ReturnType<Device['getHeartRate']>>;
type HeartRateData = typeof result.data.heartRate;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

<a name="api-2"></a>

<details>
<summary>Other standard Bluetooth measurements · Bluetooth session · Core · standardBleDevice</summary>

`health-codec/api/local/standard-ble` · [Type declarations](../../../dist/api/local-standard-ble.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `standardBleDevice(mapping)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `StandardBleSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `readAttribute`, `requestRecords`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof standardBleDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof standardBleDevice>[0];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof standardBleDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
