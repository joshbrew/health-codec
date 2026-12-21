# MbientLab MetaWear / MetaMotion

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/METAWEAR.md) · [API reference and types](#api-reference-and-types)

**Read movement or orientation from a configured sensor.** Pair the board and choose the modules and measurements your model supports.

**External resources** · [MetaWear protocol](https://docs.mbientlab.com/api-specification/) · [USB transport](https://docs.mbientlab.com/usb-transport/)

<details>
<summary>Supported formats and testing limits</summary>

Selected MetaWear/MetaMotion GATT and fusion/logger codecs

Independent motion/sensor decoding and browser/Capacitor workflow. Physical modules, firmware and logging acceptance pending.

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

### Choose a reading · Bluetooth session · `metaWearDevice`

#### Setup

[Find the connection settings and examples](../../../docs/sensors/METAWEAR.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `MetaWearMapping`. |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `expectedDeviceId`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { metaWearDevice } from 'health-codec/local/metawear';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = metaWearDevice(mapping, input);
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

Select enabled board modules and rates before mapping notifications. Keep the channel identity with motion or fusion samples. Read logger output separately.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `next`, `metadata`, `readRegister`, `readTemperature`, `readBattery`, `writeRegister`, `readIdentity`, `stats`, `close` |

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

[API reference and types for `metaWearDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Canonical implementation folder;public entry:`health-codec/local/metawear`.

See [guide](../../../docs/sensors/METAWEAR.md) and [integration.json](integration.json) for route scope and shared-code pointers. `types.ts` owns expected I/O,`codec.ts` native packets,`plan.ts` verified configuration sequences,`client.ts` the session/chooser,and `device.ts` common handles. Bluetooth uses the shared `transports/bluetooth/command-gatt.ts` transport;Capacitor uses the existing structural adapter. Host-injected links and the existing server worker add no radio backend dependency.

<!-- generated driver guide -->

## MbientLab MetaWear / MetaMotion

Independent JavaScript implementation of the public MetaWear BLE serial contract, selected with `profile: 'metawear-1'`. Direct Web Bluetooth and the existing Capacitor Bluetooth adapter use the same codec and session. Imports are inert and dependency-free. A Node application can supply its explicitly selected native BLE byte link; this package does not install a Node radio stack.

## Minimal application

Call the chooser from a user gesture in a supported secure browser, then register the selected device:

```js
import { createHealthApi } from 'health-codec/api';
import {
  requestMetaWearDevice,
  metaWearDevice,
} from 'health-codec/local/metawear';

const device = await requestMetaWearDevice();
const motion = createHealthApi({
  motion: metaWearDevice(
    { accelerometer: true, gyroscope: true, temperature: 0 },
    {
      profile: 'metawear-1',
      device,
      expectedDeviceId: device.id,
      source: {
        targetUserId: 'owner',
        connectionId: 'motion-session',
        deviceId: device.id,
        transport: 'bluetooth',
      },
      acquisition: {
        accelerometer: { rateHz: 100, rangeG: 4, packed: true },
        gyroscope: { rateHz: 100, rangeDps: 500, packed: true },
      },
    },
  ),
}).device('motion');
await motion.start({});

try {
  for await (const r of motion.streams.accelerometer()) {
    if (r.status === 'ok') consume(r.data.accelerometer, r.raw);
  }
} finally {
  await motion.disconnect();
}
```

`consume` is your application callback. `getAccelerometer()`, `getGyroscope()`, `getMagnetometer()`, `getActivity()`, `getTemperature()` and `getEvents()` appear only for the explicitly selected mapping. A stream and getters share one exclusive cursor. To collect simultaneous native signals, read `motion.api.connection().next()` and dispatch by `packet.kind`/`packet.sensor`; separate getters discard unrelated packets while searching, as other pull integrations do. A completed getter/iterator leaves acquisition running until `disconnect()`.

Temperature is **channel index**, not a sensor-driver enum. Discovery lists each channel's driver:0=nRF die, 1=external thermistor, 2=BMP280, 3=on-board thermistor. Channel 0 is not a body-temperature measurement. An unavailable index fails setup. Battery remains a native tool: `await motion.api.connection().readBattery()`.

## Board and route coverage

| Hardware/module | Live setup | Native outputs |
| --- | --- | --- |
| BMI160 accel implementation1, gyro0 (MetaMotion R/RL family) | Explicit rates/ranges, config readback, one or three XYZ samples | Signed counts and physical units; packed requires module revision≥1 |
| BMI270 accel implementation4, gyro1 (MetaMotion S) | Distinct register/range/filter encodings, config readback | Signed counts and physical units; packed headers differ from BMI160 |
| BMM150 implementation0 | Explicit rate, regular repetitions XY9/Z15 | XYZ/packed XYZ; packed requires revision≥1 |
| Firmware fusion implementation0 | NDoF, IMU Plus, Compass, M4G; starts required underlying sensors | Corrected accel/gyro/mag, quaternion, Euler, gravity, linear acceleration |
| Temperature implementation1 | On-demand explicit channel | Native signed count,°C and discovered driver |
| Switch implementation0 | Opt-in subscription | Full native value and common events |
| Settings revision≥3 | Explicit native battery read | Percent and millivolts |
| Barometer / illuminance | Decoder and idle native register tools | Pressure Pa, altitude m, illuminance lx; no automatic measurement configuration |
| Logging | Decoder and idle native register tools | 1/2 independent logger fragments, UInt32 ticks/reset IDs, log clock |
| Other modules/interrupts/resource replies | Native register read/write and opaque packet access | Complete source bytes; no invented field interpretation |

Modules are discovered before writes; model names are not used as substitutes for module identity. Other implementations (MMA8452Q/BMA255, older boards, custom firmware) need separate verified setup. The selected profile describes the audited contract; it does not authenticate a physical device or establish compatibility with every firmware. Physical MMS/MMRL, throughput, mobile permissions and firmware acceptance remain pending.

## Firmware fusion

Raw IMU acquisition and fusion are mutually exclusive configuration trees. Use `activity` for firmware outputs:

```js
const definition = metaWearDevice(
  { activity: true },
  {
    profile: 'metawear-1',
    device,
    expectedDeviceId: device.id,
    source: {
      targetUserId: 'owner',
      connectionId: 'orientation',
      deviceId: device.id,
      transport: 'bluetooth',
    },
    acquisition: {
      fusion: {
        mode: 'ndof',
        rangeG: 4,
        rangeDps: 500,
        outputs: ['quaternion', 'euler', 'gravity', 'linearAcceleration'],
      },
    },
  },
);
```

NDoF/IMU Plus configure accel/gyro100 Hz; Compass accel25 Hz; M4G accel50 Hz. Modes using magnetometer configure25 Hz/XY9/Z15. The plan reads configuration back before starting. Output availability and cadence remain firmware/mode dependent; requested output bits are not a promise of equal-rate/aligned channels. Fusion's native units stay **mg**, **deg/s**, **uT**, **m/s2**, or unitless; quaternion order is **WXYZ**, Euler order is **heading, pitch, roll, yaw**. No automatic normalization, orientation conversion, tare or calibration writes. Field/firmware-specific Euler conventions and magnetic distortion matter. Native calibration state/data can be read with `readRegister(25, register)` using registers11, 12, 13 or 14; unknown calibration bytes are retained. Writing stored calibration requires a verified native workflow and is not attempted automatically.

Raw acceleration is in **g**; raw gyro **deg/s**; raw magnetometer **uT**. `counts` and `values` are flat row-major XYZ arrays with `rows:1|3`, `axes`, and `countsPerUnit`. Rates are requested configuration, not measured clocks. Fusion Float32 values have per-value `finite` flags; raw preserves NaN payloads, negative zero and original IEEE words.

## Native tools and register contract

```js
const native = motion.api.connection();
const metadata = native.metadata(); // owned snapshot:all21 module probes,selected plan,verified scales
const battery = await native.readBattery();
const identity = await native.readIdentity('firmware'); // bytes + UTF-8 text;explicit GATT read
const calibration = await native.readRegister(25, 11);
const packet = await native.next(); // complete native reading,including unknown registers/logs
```

For an idle session without acquisition, `createMetaWear(options)` exposes the same tools after `await session.ready`. `readRegister(module,register,data?)` takes a bare0–63 register and adds the read bit; the optional data bytes are copied before dispatch. Only one transaction runs at a time. The reply header must match; temperature also matches its echoed channel. The protocol has no transaction ID or general error/ACK envelope:an old externally generated reply with the same header cannot be cryptographically distinguished. The session never retries a timed-out read and closes it instead. Unmatched read replies remain visible and counted. No reset or general board teardown is performed during discovery.

`writeRegister(module,register,data)` is allowed only without managed acquisition. It accepts native 0–63 register writes and returns `{outcome:'unacknowledged'}`; transport completion is not device confirmation. Advanced native resources are host-owned. Closing such a session reports `stop:'unknown'`; it does not claim to stop native loggers, timers, processors or persistent subscriptions. After arbitrary writes, IMU scale context is invalidated. Start a new verified acquisition session for interpreted motion.

Offline `encodeMetaWearRegister()` supports the full native register-byte flags and one≤20-byte packet. `decodeMetaWearPacket(bytes,context?)` is pure/worker-safe; without verified accel/gyro/mag context, those packets stay opaque. The live session discards bounded pre-start notifications after readback. Never combine it with another app/connection configuring the same board.

## Timing,buffering and cleanup

Every reading preserves source routing, host sequence, host `receivedTimeMs`, an unspecified acquisition clock, and the native packet. Motion notifications do not include acquisition timestamps/counters. Packed rows preserve order; no wall-clock sample times, alignment, dropped-sample count or UTC offset is inferred. Common switch events use **host receipt UTC**, not switch acquisition time.

Logging entries retain reset UID, logger ID, UInt32 tick and exactly 4 native data bytes. Reconstructing samples requires saved logger descriptors/byte offsets, reset epochs and firmware/page semantics. Adjacent IDs do not establish one signal. This increment does not create logger resources, download/ack pages, reconstruct signals, clear logs or claim NAND durability. The documented tick conversion can be applied by a separately validated logger workflow; no host epoch is invented here.

Callbacks copy at most 20 wire bytes and decode synchronously. The session uses a constant-time fixed-capacity ring (default 128, max 4096 packets), one waiting reader, and no idle polling timer. Overflow or malformed known packets closes the source; no eviction or silent truncation. A read/native-operation deadline defaults 15s, max 300s. Close defaults 2s, max 30s, and reports `{forced,pendingOperations,stop}`. Managed stop is best-effort and **unacknowledged**; a disconnected radio cannot prove board power-down. Suspended native operations keep ownership fenced until cleanup. DeviceInfo values are explicitly bounded 512 bytes. No native logs, identity values or credential text are printed.

## Capacitor,workers and servers

Use `createCapacitorBluetooth` from `health-codec/local/capacitor`, initialize it, and pass it to `requestMetaWearDevice(bluetooth)`. The plugin is supplied by the host; no native dependency/download is introduced. Tests exercise the real adapter with a synthetic BLE plugin, not a physical phone.

Web Bluetooth selection/GATT runs on its permitted browser surface. The pure codec and host-injected session run in module workers; worker availability does not imply browser GATT is exposed there. For higher-rate multi-device work, forward complete owned notification buffers to a bounded worker queue, then use the existing signal-processing workers as needed. These≤20-byte packets do not justify a worker per sensor/sample by default.

A Node/local-network application can inject `openLink(signal,fail)` returning a selected link with `id,maxWriteBytes,closed,subscribe,write,close`, optional `ready`, and optional GATT `read` for identity. `subscribe` must provide one complete notification per callback; notify errors/disconnects through `fail`. An injected USB route is **not** implemented by this BLE contract. MetaMotion S USB needs its own checked framing; MMRL USB is power-only.

Register `metaWearDevice` in the existing `health-codec-node/server` `createDevices()` factory to reuse acquisition-worker HTTP/authentication/socket routing. Pin user/device/configuration in the server factory; do not trust arbitrary client setup payloads. The installed-package proof exercises this path with a synthetic byte link. No Node BLE module or vendor SDK is bundled.

## Evidence and remaining depth

See [machine-readable coverage](../../../evidence/coverage/metawear-coverage.json) and [owned folder](README.md). Focused checks cover30 Python-struct vectors, both IMU variants, all fusion plans, exact floats/log ticks, common getters, Capacitor/GATT, ownership, abort/deadline/overflow, real browser module-worker use and the installed worker HTTP path. Existing Go Direct tests cover the extracted shared GATT transport.

Remaining work:physical/firmware/platform acceptance; complete managed logger/download/durability workflow; typed on-board data processors, GPIO/events/timers/macros, serial passthrough and motion-feature configuration; automatic barometer/light setup; MMS USB; other historical module variants. Raw register access is not a claim of full vendor-SDK parity.

Primary references, checked2026-10-27:

- [Official byte-level specification](https://docs.mbientlab.com/api-specification/), [board overview](https://docs.mbientlab.com/), [USB scope](https://docs.mbientlab.com/usb-transport/).
- [Pinned specification source](https://github.com/mbientlab/MetaWear-API/blob/34e397f49a2048845538174dfa50d8ca9acbc75b/docs/api-specification.md), blob`1984e4169c11be741387f140d4231cd509a1abd9`.
- [Vendor C++ reference](https://github.com/mbientlab/MetaWear-SDK-Cpp/tree/d766918ee30be5e31864cd9ba605e3b5a712d783), used to check register variants, revision gates, scales and lifecycle. No vendor source, SDK, binary or recording is redistributed or executed.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Bluetooth session · Core · metaWearDevice

`health-codec/local/metawear` · [Type declarations](../../../dist/local/metawear.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `metaWearDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `next`, `metadata`, `readRegister`, `readTemperature`, `readBattery`, `writeRegister`, `readIdentity`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof metaWearDevice>[0];
  input: Parameters<typeof metaWearDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof metaWearDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
