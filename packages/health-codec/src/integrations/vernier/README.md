# Vernier Go Direct

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/VERNIER.md) · [API reference and types](#api-reference-and-types)

**Read numeric measurements from a Go Direct sensor.** Choose a supported Bluetooth or USB HID connection and select the channels for the experiment.

**External resources** · [Go Direct JavaScript](https://github.com/VernierST/godirect-js/tree/800400ad0beddc567ce3686db70db13e9afddad5) · [Python library](https://github.com/VernierST/godirect-py/tree/08752828a243984442c3ae6a545fd4d6e4f0b2b3)

<details>
<summary>Supported formats and testing limits</summary>

Selected Go Direct BLE or explicit browser/host HID

Independent commands/numeric layouts and synthetic transport checks. Physical model, HID reports and sensor timing acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Choose a reading · App-supplied data · `goDirectDevice`

#### Setup

[Find the connection settings and examples](../../../docs/sensors/VERNIER.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `GoDirectMapping`. |
| `input` | The data or connection your app gives the driver. Include `source`, `expectedDeviceId`, `periodUs`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { goDirectDevice } from 'health-codec/local/vernier';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = goDirectDevice(mapping, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select active sensor channels on the probe. Channels can have different units and rates. Keep the sensor identity with each value.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `command`, `start`, `next`, `stats`, `close` |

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

[API reference and types for `goDirectDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) records the codec, Bluetooth and HID routes, public entry, owned implementation and shared mechanisms. The [complete guide](../../../docs/sensors/VERNIER.md) lists native commands, exact expected fields, common handles, transport framing, cleanup and validation gates. USB uses WebHID; no SDK or Node native backend is bundled.

<!-- generated driver guide -->

## Vernier Go Direct

Import `health-codec/local/vernier`. This independent JavaScript implementation covers the ten commands and six numeric measurement layouts exposed by the audited Go Direct libraries. It discovers all available channel numbers, preserves native metadata and protocol packets, and supplies familiar typed getters through an explicit application channel map. Bluetooth uses structural Web Bluetooth or the existing Capacitor BLE adapter. USB uses **WebHID**, not WebUSB. No Vernier SDK, Python, HID native binding or Bluetooth backend is imported or downloaded.

This is a selected protocol implementation, not physical acceptance of every Go Direct model. The manufacturer excludes Go Direct spectrometers from its public coding library. Vernier describes these products as educational instruments; this integration does not establish diagnostic device compatibility. Radio/USB permissions, model/firmware behavior, actual report descriptors, source timing and sustained throughput still need hardware validation.

## Sources and implementation boundary

The source contracts are [godirect-js 1.8.3 at the pinned revision](https://github.com/VernierST/godirect-js/tree/800400ad0beddc567ce3686db70db13e9afddad5), particularly `Device.js`, the two transport adapters, `Sensor.js`, `constants.js` and the chooser; and [godirect-py at the pinned revision](https://github.com/VernierST/godirect-py/tree/08752828a243984442c3ae6a545fd4d6e4f0b2b3), whose explicit binary metadata declarations establish complete firmware/build/manufacturing fields and the unsigned 64-bit maximum period. [Coverage evidence](../../../evidence/coverage/vernier-coverage.json) records each audited blob. The JavaScript reference has BSD-3-Clause licensing; the Python reference has GPL-3.0 licensing. No vendor implementation, SDK/runtime or asset is redistributed; the protocol constants and field layouts inform new code and independent Python `struct` reference vectors.

The new session does not inherit the reference implementation's write polling interval, unbounded accumulated sensor values, omitted channel 31, unsafe JavaScript 64-bit period shift, or ignored timing/loss messages. It retains fields whose semantics are unknown rather than supplying an inferred interpretation. Device-specific calibration, configuration, logged recordings, high-level analysis and undocumented commands are not added by guessing.

## Minimal common workflow

The host supplies verified channel numbers for its selected model. Channel numbers are discovered from the sensor mask; neither an advertised name nor a string such as “ECG” automatically chooses a channel or unit.

```js
import { createHealthApi } from 'health-codec/api';
import {
  requestGoDirectBluetoothDevice,
  goDirectDevice,
} from 'health-codec/local/vernier';

// Inside a user gesture. Inject an initialized Capacitor Bluetooth adapter here if needed.
const selected = await requestGoDirectBluetoothDevice();
const board = createHealthApi({
  board: goDirectDevice(
    { ecg: verifiedEcgChannel },
    {
      device: selected,
      expectedDeviceId: selected.id,
      periodUs: 10000,
      source: {
        targetUserId: 'authorized-owner',
        connectionId: 'session-1',
        deviceId: 'registered-sensor',
        transport: 'bluetooth',
      },
    },
  ),
}).device('board');
await board.start({});

try {
  for await (const reading of board.stream('ecg')) {
    if (reading.status === 'ok')
      await consume(reading.data.ecg, reading.raw);
  }
} finally {
  await board.disconnect();
}
```

Setup selects no additional device: it opens the already granted transport, performs the native initialization handshake, reads status/device information/default and available masks, queries every available channel (including 31), validates the host's requested channels and period, sets that period, and starts the union once. Remote setup arguments cannot replace the host's source owner, link, channel map or period. There is no silent selection of default channels, period clamping, mutually exclusive channel removal, or automatic reconnect.

Map `ecg`, `emg`, `ppg`, `heartRate`, `eda`, `respiration`, `temperature`, `pressure`, `accelerometer`, `gyroscope`, `magnetometer`, `activity`, `power` or `speed` to one channel number or an array. Only mapped getters appear in the handle type. These names are application projections, not claims that every listed modality is present on a Go Direct sensor. For example, mapping a force channel to `activity` preserves its native force unit; it does not convert force to generic activity. `events:true` adds `getEvents()` for raw notices/unsolicited responses. A common definition needs at least one numeric channel.

## Inspect first or manage acquisition directly

```js
import { openGoDirect } from 'health-codec/local/vernier';

const native = await openGoDirect({
  device: selected,
  expectedDeviceId: selected.id,
  source,
});

try {
  const inventory = native.metadata(); // Full typed initial discovery snapshot, with raw replies.
  await native.start({ channels: verifiedChannels, periodUs: 10000 });
  for (;;) {
    const reading = await native.next();
    await consumeNative(reading); // Dispatch on packet.kind, then measurementType/channel.
  }
} finally {
  await native.close();
}
```

Without `acquisition`, native setup performs the handshake/discovery only and does not start measurements. `createGoDirect(options)` returns immediately with a `ready` promise so the common coordinator can cancel a pending open. `openGoDirect(options)` awaits readiness and closes the owned transport on failure. On a common handle, use `board.api.connection()` for this same native session; there is one native-tools location. The common `.api.stats()` and `.api.lastCloseResult` add shared cursor/cleanup diagnostics.

`metadata()` returns independent owned copies. It is an **initial** discovery snapshot; use native read commands for fresh status/information. Changes made externally to device configuration do not silently refresh that snapshot or restart acquisition.

## Native commands and expected replies

Use `native.command(key,input)`. Each reply has its exact `command` discriminator, typed `data` and complete `frame` containing `raw`, four header bytes, numeric command/counter and payload. Both command inputs and reply unions have concrete hints. Native status/enum codes remain numbers; unknown values are not renamed to an invented status.

| Command | Input | Typed reply data |
| --- | --- | --- |
| `initialize` | `{}` | `rawPayload` for the native initialization reply |
| `getStatus` | `{}` | `status`, `spare`, primary/secondary `{major,minor,build}`, `batteryPercent`, `chargingState` |
| `getInfo` | `{}` | `orderCode`, `serialNumber`, `name`, `manufacturerId`, manufactured year/month/day, both firmware triples, six native `bleAddressBytes`, `nonvolatileBytes`, `description` |
| `getAvailableSensors` | `{}` | Full unsigned 32-bit `mask` and ascending `channels` |
| `getDefaultSensors` | `{}` | Native default `mask` and `channels`; not automatically enabled |
| `getSensorInfo` | `{channel}` | All fields listed below, including exact unsigned 64-bit maximum period |
| `setPeriod` | `{periodUs}` | `rawPayload`; the reference does not establish a decoded status field here |
| `startMeasurements` | `{channels}` | Native status byte; zero is the reference's success condition; full payload/extensions remain raw |
| `stopMeasurements` | `{}` | Native status byte with the same success condition and full raw payload |
| `disconnect` | `{}` | `rawPayload`; physical transport cleanup still belongs to `close()` |

`native.start({channels,periodUs})` validates selection against initial metadata and issues period/start as one exclusive operation. Native `command('startMeasurements',...)` requires a previously requested period and performs the same channel/range/exclusion checks. Stop before changing period/initialization while collecting. Calling `command('setPeriod',...)` records the requested period after its matching reply; this does not prove an effective sampling interval. Granularity is exposed from metadata without inventing an undocumented rounding/base rule.

Channels are integers 0–31. Periods are positive unsigned 32-bit microseconds. No unsafe narrowing, unknown input fields, duplicate channels or missing required fields are accepted. One command is in flight; its command ID and decreasing wrapping 8-bit counter must match the active response. Unmatched/stale responses remain visible in the native packet queue. The counter is a native correlation field, not authentication or replay protection. Mutations are never retried. A failure after dispatch has `outcome:'unknown'`; a matching error status does not trigger a hidden fallback or rollback.

## Sensor metadata

`GoDirectSensorInfo` exposes `channel`, `spare`, `sensorId`, `numericType`, `samplingMode`, `name`, `unit`, `uncertainty`, `minValue`, `maxValue`, `minPeriodUs`, **`maxPeriodUs:bigint`**, `typicalPeriodUs`, `granularityUs` and `mutualExclusionMask`. No sample period is reconstructed with JavaScript bit shifts. The original fixed strings, fields, header and complete reply remain available in `frame.raw`/`frame.payload`.

The source's metadata numeric type 0 is described as Real64 and 1 as Int32; sampling mode 0 is periodic and 1 aperiodic. Actual supported streamed REAL32 packets still yield `Float32Array`, not fabricated Float64 acquisition precision. Metadata physical bounds/units are not raw ADC calibration or guarantees of diagnostic accuracy. Unknown metadata enums remain visible, but acquisition of unsupported numeric/mode combinations is rejected.

Initial discovery uses complete fixed layouts from the source declarations: status 12 payload bytes, device information 152, masks 4, sensor information 148. Truncation or an unrecognized extension of those layouts fails explicitly instead of silently interpreting future firmware. Initialization, period and disconnect replies remain opaque; only the start/stop status prefix is interpreted. The source references establish outgoing additive checksum construction but do not verify incoming checksum semantics. Incoming header bytes are retained and are **not** labeled checksum-verified.

## Measurements, clocks, events and raw data

| Native measurement type | Layout |
| --- | --- |
| `0x06` | Unsigned 16-bit channel mask, row count, native prefix and row-interleaved REAL32 values |
| `0x07` | Unsigned 32-bit mask, row count, native prefix and row-interleaved REAL32 values |
| `0x08` / `0x0a` | Single channel / aperiodic channel with REAL32 values |
| `0x09` / `0x0b` | Single channel / aperiodic channel with signed Int32 values |
| `0x0c` / `0x0d` / `0x0e` | Start-time / dropped / period notices, retained raw with opaque payload |
| Other | Unknown notice, complete native bytes retained |

`GoDirectMeasurements` is discriminated by its numeric `measurementType`; types 9/11 expose `Int32Array`, while the REAL32 branches expose `Float32Array`. Values are deinterleaved in ascending native channel-bit order without filtering, resampling, calibration conversion or precision inflation. Count/row/byte boundaries are exact. Zero rows stay zero rows. The original complete protocol frame, header and native prefix are retained. IEEE special values and their original raw bits remain available.

A common `GoDirectSignal` adds copies of the selected source sensor descriptors, row count, native measurement type and `requestedPeriodUs`. Its literal channel-number hints come from the selected map. `result.raw` is the full `GoDirectReading`: host source identity, local sequence, host receipt time and the original decoded native packet. Host receipt time and local sequence are not acquisition clocks/counters. All numeric packets currently declare `clock:{kind:'unspecified'}`; neither the requested period nor packet receipt synthesizes sample timestamps.

The public source libraries skip the start-time/dropped/period packet payloads, so this implementation keeps their complete payloads without inventing timestamps, loss counts or rates. `getEvents()` returns a canonical `HealthEventBatch` with an empty clock-bearing events array and the complete raw reading. Acquisition-clock/loss interpretation requires additional vendor evidence.

All common getters share one exclusive native cursor. Reading a metric can skip unrelated packets with the existing bounded skip counter. For all-channel recording, use the native `next()` loop and dispatch each packet once. Do not expect independent common streams to provide automatic lossless fanout. Notices and unsolicited replies remain on that native route; packets skipped by a common projection are counted by its coordinator.

## Transport and compute

Bluetooth uses the documented Go Direct service/command/response UUIDs. The user-gesture chooser filters `GDX` names and grants the protocol service. A selected ID pins the host selection; it is not an authenticated physical serial number. Already connected/owned GATT sessions are rejected rather than disconnected. The existing initialized Capacitor adapter has the same structural interface. Commands are split into at most 20-byte writes, using write-without-response only when explicitly supported by the selected characteristic.

```js
const hidDevice = await requestGoDirectHidDevice(); // User gesture; VID 08f7 / PID 0010.
const native = await openGoDirect({
  hid: {
    device: hidDevice,
    reportId: verifiedOutputReportId,
    inputReportId: verifiedInputReportId,
  },
  expectedDeviceId: 'host-hid-selection',
  source,
});
```

HID report IDs are explicit and remain separate from payload bytes. The host must verify its actual descriptor/report IDs; the implementation does not guess them from a different model. Outbound reports have 64 payload bytes: a length byte, up to 63 native command bytes and zero padding. Inbound reports use their declared fragment length and ignore only transport padding; nonmatching IDs, impossible lengths or overlong reports fail. Complete native protocol frames remain unedited; outer HID padding/report wrappers are not included in `packet.raw`. For a separately supplied host HID port, `goDirectHidLink(port,{id,reportId,inputReportId},fail)` reuses that exact framing.

The shared HID port handles opening, owned buffers, queueing, deadlines and quarantine. Its receive queue is bounded to 64 reports / 4096 payload bytes; an individual idle read has a five-minute deadline. It does not repeatedly poll a hardware API. Physical report acceptance on Android/iOS/Windows and BLE radio permission/MTU behavior remain separate acceptance work.

Native decoding uses a fixed 255-byte scratch buffer and linear copying, with at most 65536 input bytes accepted per callback. It never concatenates the entire growing stream per fragment. A single event-driven waiter wakes on a notification/report; no write-queue interval, empty-read timer, per-sample worker or unbounded sample history is created. Existing acquisition/server workers can isolate host transport and backend work; the browser worker proof validates the codec/common workflow without claiming permission to pair from a worker.

Options bound native queue count (`maxQueuedPackets`, default 128, 1–4096), estimated retained bytes (`maxQueuedBytes`, default 1 MiB, 1024–64 MiB), whole setup/native-operation deadline (`timeoutMs`, default 15000, 1–300000) and cleanup wait (`closeTimeoutMs`, default 2000, 1–30000). Queued bytes conservatively include raw/decoded objects rather than an exact VM heap measurement. Exceeding a bound closes visibly; there is no silent drop, automatic reconnect or fabricated recovery sample. Configure common API/server read deadlines separately for slow sensors.

## Cleanup and hosting

Normal close attempts one bounded stop only for a session that may have started acquisition, with no active command and at a complete frame boundary. Its success condition is a matching native zero status. It then closes the owned link once. Busy, broken, partially framed or silent sources are disconnected without pretending the acquisition stop was confirmed. Close does not issue another initialize, modify calibration, clear recordings, or repeatedly retry stop.

The returned `GoDirectCloseReport` separates `acquisitionOutcome:'not-started'|'stopped'|'unknown'` from transport `forced` cleanup and an optional sanitized failure code. `partialFrame:Uint8Array` retains incomplete native bytes for debugging/loss provenance. `stats()` also exposes pending-frame bytes, queued packet/byte counts, collection state, received packet count and unsolicited reply count. Late results cannot reactivate the session. An unresolved open/native call or a host link still reporting open keeps ownership fenced until actual cleanup settles; arbitrary stalled host JavaScript cannot be forcibly killed by this API.

The [trusted host example](../../../../health-codec-node/examples/vernier-devices.mjs) uses the existing worker/HTTP server and its `context.source()` owner attribution. A host-selected link module opens only during setup. HTTP/socket adapters use the existing canonical wire format for typed arrays, bigints, raw packets and events. No Node HID/Bluetooth implementation is downloaded or falsely advertised here; a native host can supply `GoDirectLink` from its explicitly installed transport. See [SERVER.md](../../../docs/api/SERVER.md) and [BACKENDS.md](../../../docs/start/BACKENDS.md).

## Validation and remaining coverage

31 focused checks pass: 30 core checks and one actual acquisition-worker/authenticated HTTP proof. Independent Python standard-library vectors cover all ten commands, six numeric layouts and complete metadata, including signed extremes/channel 31/64-bit periods. Strict public consumer checks cover literal channels, exact command arguments, discriminated reply/array types and omitted getters. The actual browser module-worker proof covers fragmented codec input, event-driven setup/read, typed/bigint cloning and a confirmed stop. Capacitor, BLE and HID tests use structural simulated devices. No physical sensor, USB descriptor, phone or real radio pairing has been validated.

Remaining work is actual model/firmware/transport/platform and sustained-throughput acceptance; complete timing/loss packet contracts and effective-period evidence; independently verified incoming integrity/status-extension semantics; additional logs/calibration/configuration/recording commands; native Node HID/BLE backends if separately selected; and supported model/channel presets based on verified metadata/captures. Spectrometers, LabQuest interfaces and other Vernier protocols are separate routes, not assumed compatible.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · App-supplied data · Core · goDirectDevice

`health-codec/local/vernier` · [Type declarations](../../../dist/local/vernier.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `goDirectDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `command`, `start`, `next`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof goDirectDevice>[0];
  input: Parameters<typeof goDirectDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof goDirectDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
