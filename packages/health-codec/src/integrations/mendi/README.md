# Mendi V4 selected BLE optical,IMU and status access

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/optical/MENDI-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Decode optical readings, movement and device status.** Provide captured Mendi V4 notifications or use the supported phone connection.

<details>
<summary>Supported formats and testing limits</summary>

Selected Mendi V4 BLE optical/IMU/status feed

Six-message source/Capacitor/common/server baseline checked. Community firmware, physical model and optical calibration pending.

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read events once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Events · App-supplied data · `mendiDevice`

#### Setup

[Find the connection settings and examples](../../../docs/optical/MENDI-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `device`, `source`, `expected`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mendiDevice } from 'health-codec/local/mendi';

export async function runSensor({ options }) {
  const sensor = mendiDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `packet`, `sequence`, `receivedTimeMs`. The connection closes after the read.

To try optical pulse (ppg), change `device.getEvents()` to `device.getPpg()` in the task. Look under `result.data.ppg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Optical pulse (PPG) | `device.getPpg()` | `'ppg'` | `result.data.ppg` | `unit`, `pulse`, `clock`, `encoded` |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `channels`, `unit`, `clock`, `encoded` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `unit`, `x`, `y`, `z`, `clock` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `unit`, `x`, `y`, `z`, `clock` |
| Temperature | `device.getTemperature()` | `'temperature'` | `result.data.temperature` | `unit`, `value`, `clock` |
| Power | `device.getPower()` | `'power'` | `result.data.power` | `voltageMv`, `charging`, `usb`, `clock`, `encoded` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `packet`, `sequence`, `receivedTimeMs`, `clock`, `retainedBytes` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('readMessage', input)`, `device.command('setOpticalEnabled', input)`, `device.command('sensor', input)`, `device.command('imu', input)`, `device.command('calibration', input)` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close`, `readMessage`, `sensor`, `imu`, `calibration`, `setOpticalEnabled`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.packet, data?.sequence);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('events')) {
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `mendiDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

<img src="../../../assets/icons/mendi.svg" width="24" height="24" alt="Optical sensor protocol">

Route pointers: [integration.json](integration.json). Guide: [../../../MENDI-AUDIT.md](../../../docs/optical/MENDI-AUDIT.md). [BLE/common/native](../../../docs/optical/MENDI-BLE.md), [codec](../../../docs/optical/MENDI.md).

`types.ts` owns all six native message shapes and packet/error types. `codec.ts` owns one bounded protobuf decoder. `protocol.ts` owns the explicit V4 vendor-base UUID metadata. The public entry is `health-codec/local/mendi`; no top-level backend import is added.

Selected3/3 complete,overall partial/access-gated for official research API/SDK/JSON. `client.ts` owns the identity-pinned session; `commands.ts` owns one bounded encoder; `device.ts` composes common getters/request-response commands; `session-types.ts` owns full hints. Existing GATT/Capacitor/callback/wire/server owners are reused. Raw counts,presence,unknown/duplicate fields and float bits remain available. No backend,research code,generated protobuf runtime or vendor app is bundled. Physical acceptance remains last;priority7 continues with Moxy. [Source notice](NOTICE.md).

<!-- generated driver guide -->

## Mendi final selected-route audit

The selected V4 baseline is **3/3 complete**: six-message codec, pinned BLE/common/native workflow and final source/model/resource audit. Overall Mendi remains **partial/access-gated** for the manufacturer's Neurosight API/SDK and approved research JSON export contracts. Priority7 continues with Moxy. Physical headband/phone/current firmware acceptance stays priority1,last.

Use the existing [codec guide](../../../docs/optical/MENDI.md) and [BLE/common/native guide](../../../docs/optical/MENDI-BLE.md). Public entry remains `health-codec/local/mendi`. No alternate API/format, alias, provider dependency, generated protobuf runtime or per-value worker was added. [Final evidence](../../../evidence/audits/mendi-final-audit.json) keeps earlier audits and proof counts separate.

## Implemented scope

| Route                             | Concrete boundary                                                                                                                                                                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V4 codec                          | All six messages/33 field declarations, native signed/unsigned/fixed words, float bits, bytes, encoded presence, duplicate/unknown fields and nested ADC merging. No HbO/HbR conversion or invented timestamps.                                                     |
| Selected browser/Capacitor BLE    | Exact selected platform ID and standard firmware/hardware strings; all six characteristics required before notifications/writes. Existing GATT/native facade reused. Synthetic peers validate implementation; actual model/schema compatibility remains unaccepted. |
| Common getters                    | Configured optical/pulse/motion/temperature/power/events routes retain the complete native reading. Unknown-only messages cannot fabricate common optical data. Defaults and units retain their documented meaning.                                                 |
| Native and request/response tools | All six direct reads and explicit optical/register/calibration controls. Native grants and separate server command allowlists. Transport write completion remains distinct from acknowledged device state.                                                          |
| Server/worker composition         | Existing authenticated HTTP/socket/canonical-wire machinery. Host device/user/pins stay fixed; remote setup/control cannot widen them. A browser BLE object remains in its owning environment; no Node BLE backend is bundled.                                      |

The wire schema contains no sample counter, native timestamp, wavelength fields, explicit hardware model, source/detector geometry or calibrated optical unit. No current product page's nominal specification is injected into a packet, and host revision pins do not attest an authentic device or prove patient ownership. The selected community V4 contract is not blanket Mendi/Pro/future-firmware support. Models without these exact characteristics and checked payload semantics require a separate contract.

## Manufacturer and research access

The manufacturer's [Neurosight research page](https://www.mendi.io/pages/science) describes a platform with raw signals, session logs, exports and API/SDK integration support. It directs researchers to request access; the reviewed page does not publish the complete API/runtime/identity/data contract. Its application processing is not reproduced by this BLE route.

The separate [research-data policy](https://help.mendi.io/hc/en-gb/articles/23428952336028-Raw-Data-for-Research-Partners) says JSON access may be granted after proposal review. This is an explicit approval-based route. Approved documentation plus full versioned fields, units, participant/session ownership, timing, missing-value/quality semantics and authorized vectors are needed before implementing that reader. No JSON shape, cloud endpoint, OAuth flow, SDK binary or app-scoring/calibration algorithm is guessed. No request was submitted or message sent to the manufacturer.

The manufacturer's [Bluetooth help](https://help.mendi.io/hc/en-gb/articles/23407503222684-Mendi-Won-t-Connect-Bluetooth-Connectivity) describes its app/phone permissions and connection workflow; it does not establish the community wire schema, Web Bluetooth support on every platform or native acquisition acknowledgment. Original pinned community sources remain inspected-only. The conflicting ABB5-as-optical interpretation remains rejected for V4: ABB5 is Diagnostics in the selected schema.

## Final lifecycle improvements

Eight additional regressions cover these boundaries:

- Validate notification/control list kinds and lengths before copying; reject nonarray iterables without traversing them.
- Encode the actual data-property descriptor values. Sensor grants and disable bookkeeping follow those encoded bytes, preventing a Proxy getter from changing the request's interpreted role.
- A reentrant receipt clock cannot deliver data after closing the session.
- Late injected reads do not decode or timestamp data after cancellation.
- Late subscription completion cannot issue an optical-enable command after close.
- Shutdown and native closure share one total close budget. Deadline expiry stays visible; late native work retains ownership until settlement and confirmed closure.
- Reject an already closed host link before adopting it or reading revisions.
- Unknown-only Frame packets remain events and cannot become zero-valued common optics.

The default close budget remains2000ms, now shared across disable/unsubscribe and native close rather than renewed for each phase. Deadline accounting uses the host monotonic clock, independently of user-supplied receipt clocks. Scheduler delays are not a real-time guarantee. Forced cleanup is reported; neither disable-write completion nor link closure proves physical acquisition shutdown.

## Reproducible resource proof

`scripts/check-mendi-resources.mjs` uses original full-width synthetic frames through a structural GATT peer and the actual common adapter. It performs no BLE radio, SDK or manufacturer-app work.

| Proof                 | Observed result                                                                                                                                                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Native callback route | 100000 complete16-field frames;1600000 native values checked;91raw bytes/frame and9100000raw bytes total. Maximum1outstanding reading and6235bytes of retained accounting under configured4/262144limits.                                      |
| Native idle/stop      | Only two initial revision reads;zero waveform reads/polling,zero automatic control writes,zero extra idle reads. Outstanding count/accounting return to zero;first raw bytes stay unchanged and post-stop emissions deliver nothing.           |
| Common stream         | 4096frames with maximum2buffered readings under default4. Iterator return leaves zero common buffered bytes/readings and zero native outstanding callbacks. One subscription/unsubscribe and exactly one explicit optical-enable/disable pair. |
| Cleanup               | Normal native/common closure confirms link disposal without force. A separate regression proves forced cleanup when two slow native phases exceed their shared budget.                                                                         |

The loop yields between bounded batches; event-loop heartbeats were observed. Timing/heartbeat numbers are machine-specific observations. They do not measure physical BLE throughput, radio loss, sustained phone behavior, clinical latency or total process RAM. Accounting is conservative buffer/field/metadata bookkeeping, not an engine heap limit. The peer retains only its last characteristic values and constant diagnostic counters; the proof intentionally retains one initial raw packet to check ownership.

## Validation and next work

Current focused validation:24codec +23existing session +8new final regressions +18shared GATT regressions =73test cases; resource, actual browser module-worker, authenticated worker HTTP and offline two-package proofs bring this increment to77checks. Strict core/Node hints, source hashes, package boundaries and work-state mirrors are checked. Earlier27- and68-check audits remain historical evidence, not additional current counts.

The selected baseline is complete; the two official research/API/export follow-ups keep overall Mendi partial/access-gated. Existing local coverage does not depend on those future backends. Continue priority7 with Moxy's exact ANT/BLE/serial/export source audit; real-device/account acceptance remains last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · App-supplied data · Core · mendiDevice

`health-codec/local/mendi` · [Type declarations](../../../dist/local/mendi.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `mendiDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getPpg()` | `result.data.ppg` |
| `await device.getNirs()` | `result.data.nirs` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getPower()` | `result.data.power` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('readMessage', input)` | Check `status` before using the command’s `data`. |
| `await device.command('setOpticalEnabled', input)` | Check `status` before using the command’s `data`. |
| `await device.command('sensor', input)` | Check `status` before using the command’s `data`. |
| `await device.command('imu', input)` | Check `status` before using the command’s `data`. |
| `await device.command('calibration', input)` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `start`, `stop`, `close`, `readMessage`, `sensor`, `imu`, `calibration`, `setOpticalEnabled`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof mendiDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof mendiDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'ppg'
  | 'nirs'
  | 'accelerometer'
  | 'gyroscope'
  | 'temperature'
  | 'power'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~
