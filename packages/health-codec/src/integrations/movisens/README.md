# Movisens selected BLE attributes

<!-- generated overview -->

[All drivers](../README.md) / [Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Detailed guide](../../../docs/biofeedback/MOVISENS.md) · [API reference and types](#api-reference-and-types)

**Read selected sensor attributes or replay exported measurements.** Have your app supply the Bluetooth data or open the corresponding Unisens files.

**External resources** · [Bluetooth protocol](https://docs.movisens.com/BluetoothLowEnergy/) · [GATT library](https://github.com/movisens/MovisensGattLib/tree/9a681e01287133bbfaba545ba5cb95269ffeec1b)

<details>
<summary>Supported formats and testing limits</summary>

Selected BLE attribute profiles and Unisens exports

Typed layouts, synthetic GATT/worker and canonical export reader. SDK5 security/plaintext host, model and actual exports need acceptance.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Choose a reading · App-supplied data · `movisensDevice`

#### Setup

[Find the connection settings and examples](../../../docs/biofeedback/MOVISENS.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `MovisensMapping`. |
| `options` | Settings for this driver. Include `source`, `expectedDeviceId`, `protocol`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { movisensDevice } from 'health-codec/local/movisens';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = movisensDevice(mapping, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Map the chosen BLE attributes or file channels to metrics. Keep signal samples separate from discrete events.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `pull`, `next`, `stats`, `close` |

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `movisensDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned attribute schema,independent codec,typed native client,structural GATT and common factory. [integration.json](integration.json) identifies protocol/source/public/shared pointers;[MOVISENS.md](../../../docs/biofeedback/MOVISENS.md) is the authoritative setup/data/clock/security/ownership/coverage guide.

Public entry: `health-codec/local/movisens`. Direct unprotected historical GATT and host-authenticated current plaintext attributes are explicit separate boundaries. No SDK,phone backend,PAKE implementation or raw Unisens reader is bundled or implicitly installed.

<!-- generated driver guide -->

## Movisens BLE attributes

Import `health-codec/local/movisens`. This independent JavaScript implementation supplies 78 selected native attribute layouts, 55 readable keys, 12 writable keys and 42 notification/indication keys across 10 documented service groups. 18 layouts are buffered. These are protocol counts, not counts of physically verified devices. No Movisens Java SDK, native phone backend or cryptography package is imported or downloaded.

The source boundary is explicit: direct structural Web Bluetooth/Capacitor GATT is for host-confirmed **unprotected firmware matching the published docs profile**. Newer protected devices need an authenticated host that supplies decrypted complete attributes through `MovisensLink`. Pairing/sealing is not implemented here. Physical firmware/model, real phone/radio and authenticated-host acceptance remain pending.

## Audited contracts and profiles

References are the [published BLE documentation](https://docs.movisens.com/BluetoothLowEnergy/), [pinned MovisensGattLib 5 source](https://github.com/movisens/MovisensGattLib/tree/9a681e01287133bbfaba545ba5cb95269ffeec1b), and [pinned SmartGattLib byte primitives](https://github.com/movisens/SmartGattLib/blob/a3a03fed782ded3e6d3c007c617b24f4f18e089b/src/main/java/com/movisens/smartgattlib/helper/GattByteBuffer.java). 77 source attribute classes were checked against the registry; native field widths/order match. No Java implementation, GPL runtime, SDK code or vendor asset is redistributed. UUIDs, field layouts and scaling constants are protocol facts used by a new table-driven codec. [Coverage evidence](../../../evidence/coverage/movisens-coverage.json) records exact source blobs and outstanding gates.

Choose `protocol:'docs-1.15'` or `protocol:'gattlib-5'` explicitly. These identify audited contracts, not a version negotiation or automatic firmware detector. SDK5 light/RGB packets contain a 16-bit packet counter absent from the older documentation; packet length never silently selects a profile. SDK5 packed low-latency EDA has two signed 16 values and respiration has four; those layouts require that profile. It also adds battery-voltage and control/security-state attributes. The older measurement-enabled characteristic is unavailable in the SDK5 profile; explicit start/stop controls have distinct native UUIDs. Both profiles produce the same application-facing decoded shape.

Where the web table omits scaling details, the registry uses the pinned vendor attribute implementation's interpretation; actual older firmware acceptance remains separate. Original wire bytes and native counts remain available regardless of scaling. Unsupported profiles/keys and malformed/trailing/partial data fail explicitly.

## Minimal direct BLE use

Select a device inside a browser user gesture, or use a device selected by the existing initialized Capacitor adapter:

```js
import { createHealthApi } from 'health-codec/api';
import {
  requestMovisensDevice,
  movisensDevice,
} from 'health-codec/local/movisens';

const device = await requestMovisensDevice();
const board = createHealthApi(
  {
    board: movisensDevice(
      {
        heartRate: 'hrMean',
        hrv: 'rmssd',
        temperature: 'skinTemperature',
      },
      {
        protocol: 'docs-1.15',
        security: 'unprotected',
        device,
        expectedDeviceId: device.id,
        source: {
          targetUserId: 'authorized-owner',
          connectionId: 'capture-1',
          deviceId: 'sensor-registration',
          transport: 'bluetooth',
        },
      },
    ),
  },
  { timeoutMs: 120000 },
).device('board');
await board.start({});

try {
  for await (const result of board.stream('heartRate')) {
    if (result.status === 'ok')
      await consume(result.data.heartRate, result.raw);
  }
} finally {
  await board.disconnect();
}
```

This attaches to the selected sensor and its configured/active measurement. It does not start recording, set the clock, delete stored data, change participant inputs, disable encryption or stop recording on close. Set `allowWrites:true` only when the host will explicitly manage that workflow.

The chooser filters on the documented control service and requests optional access to the documented groups. Actual advertising/chooser compatibility is a physical acceptance gate. A host can instead inject an already selected `device`; a chosen ID is a local selection pin, not a cryptographic serial-number attestation. The adapter rejects an already connected/owned GATT session rather than taking it over. Direct SDK5 GATT is rejected even if a host passes `security:'unprotected'`; a boolean declaration does not implement PAKE/decryption.

Common mappings generate only their specific getter/output types. `getHeartRate()` above returns `hrMean` fields; it has no temperature member. `getEeg()`/`getPpg()` are not offered by this BLE contract. `hrv:['rmssd','hrvIsValid']` returns separately typed native observations; validity is not silently joined to another timestamp or used to discard RMSSD.

## Fixed buffered subscriptions

```js
const definition = movisensDevice(
  {
    heartRate: 'hrMeanBuffered',
    hrv: 'rmssdBuffered',
    temperature: 'skinTemperature1sBuffered',
  },
  { ...options, bufferedHistory: 'resume-same-set' },
);
```

Buffered selection requires `bufferedHistory:'new-measurement'` or `'resume-same-set'`. This is the host's explicit history declaration, not a source verification. The documented sensor resume behavior requires exactly the same buffered set after reconnecting, and can replay duplicate timestamps. A new client cannot infer that set from an advertisement. Persist the selected native key list with the host's measurement/session state.

The factory subscribes to the sorted union of mapped keys once during setup. Switching common getters does not modify that set or clear CCCDs. There is no automatic reconnect or live/buffered substitution. Close removes local listeners and disconnects the owned transport; it does not clear individual buffered indications first or issue measurement commands. Native stack disconnect behavior and actual firmware resume semantics remain a hardware acceptance gate.

Each native buffered packet contains unsigned 32 UTC seconds, an unsigned 8 row count and interleaved per-row native fields. The registry supplies its explicit 1-second or 60-second period. Counts, partial vectors and exact byte lengths are checked; no row is silently trimmed. Packet/sample timestamps are kept in native order. Per-characteristic high-water diagnostics label `first`, `contiguous`, `gap` or `overlap`; duplicates/backward blocks remain present and never rewind the high-water mark. The adapter does not infer a reset/wrap, reorder, interpolate, fill gaps or deduplicate. Empty packets retain zero rows without advancing time.

Native UTC is the sensor's declared clock, whose correctness depends on host/device setup. No reception timestamp is substituted for acquisition time. Live unbuffered packets have `samples[].timeMs:null`; SDK5 light packet counters remain separate native fields without guessed wrap/loss repair.

## Timing and compute

The common route uses `connection.next()`: one event-driven waiter wakes when a notification/indication arrives. There is no empty-data polling timer or background read/refresh loop. Native `.pull()` remains an explicit nonblocking queue operation returning null when idle. A second waiter or a native pull while a waiter exists rejects busy.

Some published summary signals can take 68–84 seconds to appear and then update once per minute. Configure the common API read/stream deadline accordingly; the example uses 120000 ms instead of its default 30000 ms. The existing server's `timeoutMs` must also allow the intended interval when using HTTP/worker hosting. Native ATT/setup deadlines are separate and do not need to become 84-second polling intervals. A source that is not recording can remain silent; there is no fabricated ready sample.

Bounds default to 256 queued attributes, 8 MiB estimated retained output and 4096 bytes per native attribute. Options are `maxQueuedReadings` (1–1024), `maxQueuedBytes` (1024–64 MiB), `maxPacketBytes` (1–65536), `timeoutMs` (default 10000, 1–300000) and `closeTimeoutMs` (default 2000, 1–30000). Up to 32 unique subscribed keys are accepted. The byte budget conservatively includes decoded per-row objects; it is not a precise VM heap measurement. A replay burst or slow consumer that exceeds a bound fails and disconnects rather than silently discarding data. Choose capacity from the expected history/backlog and consume immediately.

Packets are small, bounded synchronous work; no per-notification worker or SDK is started. Existing host acquisition/server workers can isolate the application from transport/business logic. Readiness, native reads and writes share one operation slot and whole-operation deadline; GATT operations are not queued/retried indefinitely. Signals continue to arrive into the bounded queue during a native command. Cancellation/deadline closes the owned link and fences late results; ownership remains quarantined if cleanup cannot be confirmed. Close invokes the owned link's close once and reports `{forced,failure?}`; it cannot forcibly terminate arbitrary host JavaScript or a stalled native driver.

## Expected output and native tools

`result.data.heartRate` is a specific `MovisensDecoded<'hrMean'>` (or the selected buffered key). It contains:

- `key`, explicit `protocol`, complete owned `raw:Uint8Array` and optional native light `packetCounter`.
- Buffered `timestamp0Seconds`/`periodSeconds`, when present in that contract.
- `samples[]`: native `timeMs` or null, exact typed `native` fields and separately source-scaled `data` fields.

`result.raw` is `MovisensReading`: explicit `source`, local sequence, method (`read`, `notification`, `indication`), reception time, the complete decoded/native packet and continuity diagnostics. Reception time and local sequence are not hardware clocks/counters. Signed/unsigned fields stay distinct, booleans preserve their original byte alongside their logical value, and signed 64 millisecond time values remain bigint. IEEE float read values and raw bytes are retained without silent narrowing or filtering. Physical scaling is described in `movisensCharacteristics[key].fields`; units are not inferred from sensor names. Packed EDA/respiration values preserve their native group with unknown per-value clock/rate/unit provenance.

`.api.connection()` exposes `read(key)`, `next()`, `pull()`, selected subscriptions, protocol, readiness, source, native stats and close. `read(key)` is typed to readable keys only. With `allowWrites:true`, `write(key,values)` is typed to the exact writable fields. There is one canonical native tools location; no compatibility alias is added. Common `.api.stats()` and `.api.lastCloseResult` retain coordinator diagnostics.

For example:

```js
const native = board.api.connection();
const state = await native.read('measurementStatus');
const receipt = await native.write('currentTimeMs', {
  time: BigInt(Date.now()),
});
// Only available if this factory was created with allowWrites:true.
```

Writes confirm ATT/host transport acceptance only. Their receipt says `sensorOutcome:'not-confirmed'`. `commandResult` is a separate native status with no request identifier; reading it after a write does not prove it belongs to that request. The host must own/serialize its measurement workflow and validate relevant sensor state. A dispatched write failure has `outcome:'unknown'`; the library never retries. Time, start/stop/duration, energy, delete and participant writes are explicit. Unknown enum codes remain original numeric values rather than being collapsed to an invented status.

`timeZoneId`, activated-buffer metadata and custom data remain opaque native bytes where a complete semantic contract is unavailable. Timezone abbreviation conversion is not guessed, and timezone writes are not offered. The older `currentTime` and millisecond `currentTimeMs` are distinct native UUIDs/units, not two wrapper aliases; the vendor recommends the millisecond characteristic for new workflows.

## Common modalities and events

| Handle | Selected native families |
| --- | --- |
| `getHeartRate()` | HR mean/live-buffered |
| `getHrv()` | RMSSD or validity/live-buffered |
| `getEda()` | SCL mean/live-buffered; SDK5 low-latency raw block |
| `getTemperature()` | Skin/housing temperature and buffered variants |
| `getSteps()` | Steps/live-buffered |
| `getActivity()` | Body position, inclination, derived movement acceleration, MET/levels, light/RGB |
| `getRespiration()` | SDK5 packed native movement block |
| `getEvents()` | Native tap marker, kept raw because its clock semantics are unspecified |

The tap-marker uint 32 is not assumed to be Unix time or an acquisition sample index. Its canonical `HealthEventBatch` has an empty clock-bearing events array and retains the complete marker reading in raw. This preserves it without inventing a `HealthEvent.clock`. Acquisition-timed event conversion needs further vendor evidence.

All common getters share one native notification queue. Reading one metric consumes/discards unrelated queued packets with bounded skip counters, as in other shared-cursor adapters. For all-modalities processing, use the native `next()` loop and dispatch on its `key`, or one mapped union. Do not start independent common streams expecting lossless automatic fanout or automatic clock merging. Native `read(key)` is a separate explicit snapshot and can overlap the same source timestamps; diagnostics retain that overlap.

## Protected/current firmware and server hosting

A current authenticated host supplies:

```js
const definition = movisensDevice(mapping, {
  protocol: 'gattlib-5',
  source,
  expectedDeviceId,
  bufferedHistory: 'resume-same-set',
  openLink: (signal, fail) =>
    authorizedHost.openMovisensPlaintextLink(signal, fail),
});
```

`MovisensLink` declares its exact selected ID, security state, readiness/closed state, maximum native write bytes, complete attribute read/write, fixed subscribe and close functions. `security:'host-authenticated'` is the host boundary assertion: the host must perform authorized pairing, decryption and integrity checks. It is not evidence generated by this codec. Ciphertext must never be passed into a plaintext decoder. The package does not disable security, try colour codes/passwords, seal/unseal sensors or bypass lockouts. Protected raw GATT cannot be made functional merely by changing the selected protocol string.

The [trusted server example](../../../../health-codec-node/examples/movisens-devices.mjs) loads only an explicitly supplied host link module when setup is called, uses `context.source()` and pins the ID/subscription history. Native credentials/keys stay in that host. Existing authenticated HTTP/socket adapters and acquisition workers are described in [SERVER.md](../../../docs/api/SERVER.md); remote setup cannot choose the host module, source owner, protocol or subscriptions. No Node BLE/pairing backend is automatically installed. Service placement for newer attributes absent from the public service table is intentionally null in the registry; the authenticated host must resolve those UUIDs from its verified environment.

## Coverage and remaining work

The published documentation discusses Move/EcgMove/EdaMove/LightMove generations and firmware-dependent signal availability. Support here means an audited selected attribute contract; it does not attest every model/firmware. In particular, internally logged raw ECG, raw accelerometer/gyroscope, pressure, light and other high-rate recordings are not automatically available through these BLE summary characteristics. The [shared Unisens recording API](../../../docs/files/UNISENS.md) now supplies that separate file boundary; actual Movisens/current-exporter acceptance remains. The SCL mean is not raw EDA; derived movement acceleration is not XYZ accelerometry; RMSSD is not raw inter-beat interval data.

Remaining work includes the end-to-end PAKE/sealing/encryption backend and lockout behavior; verified service placement of SDK additions; actual Movisens Unisens exporter/model/calibration acceptance and custom log contracts; standard device-information fields and actual model/firmware/phone/radio/throughput/resume acceptance. The source SDK's 89 characteristic identifiers include 12 PAKE/sealing/security operations excluded here; our 78 layouts cover 77 source classes plus the distinct older measurement-enabled contract. This is not a claim of complete secure-device control.

22 focused checks pass, including an existing structural Capacitor adapter, synthetic GATT notifications, deadline/late cleanup and authenticated acquisition-worker HTTP. An actual browser module-worker proof covers the codec, event-driven queue, bigint/raw data and structured cloning. These use synthetic attributes; no physical radio, pairing, password, phone platform or clinical sensor validation is claimed.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · App-supplied data · Core · movisensDevice

`health-codec/local/movisens` · [Type declarations](../../../dist/local/movisens.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `movisensDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `pull`, `next`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof movisensDevice>[0];
  options: Parameters<typeof movisensDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof movisensDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
