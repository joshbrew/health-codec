# Amazfit Helio Strap

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/HELIO-STRAP.md) · [API reference and types](#api-reference-and-types)

**Show current heart rate as the strap broadcasts it.** Enable heart-rate sharing and pair over Bluetooth. This only covers the live heart-rate broadcast.

**External resources** · [Amazfit support](https://support.amazfit.com/us/amazfit_helio_strap/docs/ZRrmdW46GoiwizxBLUacJ6XQn4d)

<details>
<summary>Supported formats and testing limits</summary>

Amazfit Helio Strap standard HR broadcast

Standard HRS workflow implemented. Actual broadcast/firmware acceptance pending. Private history/raw PPG unresolved.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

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

### Heart rate · Live Bluetooth · `helioStrapDevice`

#### Setup

| Pass in | Where it comes from |
| --- | --- |
| `targetUserId` | The ID your app uses for the person who owns these readings. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module.

~~~js
import { createHealthApi } from 'health-codec/api';
import { helioStrapDevice } from 'health-codec/local/helio-strap';

export async function runSensor({ targetUserId }) {
  const sensor = helioStrapDevice();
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

[API reference and types for `helioStrapDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID:`helio-strap`. [Setup and data guide](../../../docs/wearables/HELIO-STRAP.md). [Machine-readable routes](integration.json).

`health-codec/local/helio-strap` exports `helioStrapDevice`:the familiar setup/getHeartRate/stream/disconnect workflow over the canonical standard Bluetooth decoder. The host confirms Heart Rate Push and selects the actual device. Browser and injected Capacitor transports share the same implementation.

Native bpm,optional RR/contact/energy and host receipt time survive. This is not raw PPG,private pairing/history,a Zepp watch app,Helio Ring support or a physical compatibility claim. [Primary source observations](source.json).

<!-- generated driver guide -->

## Amazfit Helio Strap:standard heart-rate broadcast

Zepp/Amazfit/Helio step 1/3 adds a dedicated `helioStrapDevice` over the existing standard Heart Rate Measurement decoder and common callback lifecycle. The [official support page](https://support.amazfit.com/us/amazfit_helio_strap/docs/ZRrmdW46GoiwizxBLUacJ6XQn4d) documents standard Bluetooth broadcast; it also says actual receiver/model compatibility needs testing. No Helio capture or physical acceptance is claimed here.

## Minimal workflow

```js
import { createHealthApi } from 'health-codec/api';
import { helioStrapDevice } from 'health-codec/local/helio-strap';

const strap = createHealthApi({ strap: helioStrapDevice() }).device(
  'strap',
);
// Enable Zepp > Device > Amazfit Helio Strap > Health Monitoring > Heart Rate Push.
// Call start from the browser's device-selection user gesture.
await strap.start({
  targetUserId,
  connectionId,
  heartRatePushEnabled: true,
});

try {
  for await (const result of strap.stream('heartRate')) {
    if (result.status === 'ok') await save(result.raw);
  }
} finally {
  await strap.disconnect();
}
```

The host owns participant authorization, persistence and the connection ID. Without explicit broadcast confirmation, `setup()` returns an action-required Bluetooth instruction before any chooser/radio call; `start()` exposes that action through `HealthStartError`. Confirmation is a host assertion of the setting, not a firmware or model check. The user then selects the actual device. No brand-name prefix or package ID is guessed, and another device can advertise the same standard service.

For one reading, use `getHeartRate()`. For native lifecycle access, use `.api.connection()`; buffer/flow information is available through `.api.bufferStats()`. Setup accepts an already-authorized structural `device`, or a supplied `bluetooth` boundary. The canonical chooser requests the Heart Rate service; GATT service/measurement discovery fails explicitly when absent. There is no fallback private pairing or vendor command.

## Browser and optional native transport

For Capacitor, initialize the existing shared facade explicitly and supply it in the same setup:

```js
import { createCapacitorBluetooth } from 'health-codec/local/capacitor';

const bluetooth = createCapacitorBluetooth(hostBleClient);
await bluetooth.initialize();
await strap.start({
  targetUserId,
  connectionId,
  heartRatePushEnabled: true,
  bluetooth,
});
// Consume and disconnect the strap;close the facade when the host is finished with it.
```

The host installs/supplies its native BleClient. The core/profile imports no Capacitor runtime or vendor SDK and does not initialize permissions by itself. Browser pairing needs a supported secure-context main thread and user gesture. Workers can process forwarded data; the browser-worker proof uses an injected synthetic structural GATT seam, not browser radio access inside a worker. Native mobile radio/permission/model acceptance remains separate from those tests.

## Canonical data and limits

`getHeartRate()` returns the unchanged supported decoder object as both `data.heartRate` and `raw`. It is the canonical decoded `HeartRateReading`, not a retained raw Bluetooth packet or every field in Zepp's app.

| Field | Meaning |
| --- | --- |
| `hr:number` | Native 8-bit or 16-bit BPM, without physiological clipping |
| `rrIntervalsMs:Float64Array` | Ordered RR values only when present; converted from the standard1/1024-second units. Empty when absent |
| `sensorContact` | detected, not-detected or not-supported from the packet flags |
| `energyExpendedKj?:number` | Optional accumulated kilojoules, only when supplied |
| `timestamp:number` | Host Unix-ms receipt time; the standard packet carries no acquisition/beat timestamp |
| `source` | Explicit target user/connection plus selected device ID and actual transport label |

The broadcast documentation does not guarantee Helio supplies RR, energy or contact. Synthetic optional-field vectors verify the shared parser, not the strap's field availability. BPM is not raw PPG, RR is not automatically an HRV statistic, and no beat timeline or recovery/BioCharge score is synthesized. The [Bluetooth SIG service](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/HRS_v1.0/out/en/index-en.html) is the wire reference; the vendor support text is not a captured GATT dump.

The source reuses one decoder and one owned callback ring. It adds no per-sample transform, worker, cloud poller or history cache. The underlying ring has both count and byte limits; pass `maxBufferedReadings`/`maxBufferedBytes` to the factory. Passive notifications cannot be paused:overflow fails visibly and closes the owned link instead of accumulating history. Returning from a reader releases consumer ownership; disconnect releases the radio. Shutdown is bounded, stale events are detached, and an existing GATT owner is not taken over. Native facade deadlines/queue/notification limits remain in force.

Use an authenticated server registry to pin the host's device/source/setup/resource. Never accept a serialized radio object or arbitrary target user from remote callers. The focused worker-HTTP proof rejects unauthenticated access and preserves the host-pinned participant. Hardware access stays in its actual host; no server backend is imported by the profile.

## Exact coverage and next work

This is the original Helio Strap's standard broadcast workflow. It does not implement private history/pairing, raw PPG, full Zepp cloud/BioCharge, sleep, SpO₂, device controls, Helio Ring radio access or inferred Strap Pro equivalence. Standard HRS body-location/control-point and unrelated battery/device-information reads are not exposed by this measurement-only handle. Physical/firmware/receiver and mobile-platform acceptance stays priority 1, last.

The existing optional Zepp watch/App Service and Google Drive archive remain separate. The strap/ring are not assumed to run that watch app or emit its snapshots. Zepp's [partner onboarding](https://devopen.zepp.com/docs/getting-started/partner-onboarding) requires enterprise/application/data permission approval; health-summary push and FIT ping-pull are different delivery models. This increment does not invent cloud polling or replace the requested Google bypass.

Eight new checks plus 47 affected checks pass, covering the common handle, all shared decoder flags, cleanup, cancellation, overflow, typed setup/output and injected Capacitor use. Real browser-worker, authenticated worker-HTTP and offline core-only proofs exercise synthetic standard-service data. The selected17,660-byte graph contains only the profile, common API and canonical local heart-rate modules; no other profile or SDK/backend is forced. See [the step 1 audit](../../../evidence/audits/zepp-depth-step1-audit.json) for recorded evidence. Step 2 reviews the existing watch/Google path and its common workflow; step 3 closes model/modularity/access gaps. No simulator is reopened for this increment.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Heart rate · Live Bluetooth · Core · helioStrapDevice

`health-codec/local/helio-strap` · [Type declarations](../../../dist/local/helio-strap.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `helioStrapDevice()` | The driver to register as `sensor`. |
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
type DriverArgs = Parameters<typeof helioStrapDevice>;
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

[Back to Watches and rings](../README.md#watches-and-rings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
