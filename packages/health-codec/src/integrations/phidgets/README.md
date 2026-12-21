# Phidgets load-cell/analog/motion SDK channels

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/PHIDGETS.md) · [API reference and types](#api-reference-and-types)

**Collect measurements from selected USB or network sensor channels.** Install the Phidgets SDK, select the channels and supply the calibration your sensors need.

**External resources** · [Phidgets guide](https://www.phidgets.com/docs/Language_-_JavaScript)

<details>
<summary>Supported formats and testing limits</summary>

Nine SDK3.26.1 channel families over selected network/USB

Lazy supplied SDK and bounded callback/common workflow. Actual device/model/platform and analog calibration pending.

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

### Choose a reading · Host session · `phidgetDevice`

#### Setup

[Find the connection settings and examples](../../../docs/sensors/PHIDGETS.md).

| Pass in | Where it comes from |
| --- | --- |
| `kind` | Choose the format or device type the driver should use. `PhidgetKind`. |
| `mapping` | Match the channel names in your source to the readings you want. `PhidgetMapping`. |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `connection`, `address`, `configuration`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ kind, mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { phidgetDevice } from 'health-codec/local/phidgets';

export async function runSensor({ kind, mapping, input, metric, request }) {
  const sensor = phidgetDevice(kind, mapping, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ kind, mapping, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Choose a device channel and its SDK measurements. Keep the channel, timestamp and unit with each value.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `nativeChannel`, `nativeSdk`, `nativeTransport`, `stats`, `lastNativeError`, `close` |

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

[API reference and types for `phidgetDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Canonical source folder;public entry:`health-codec/local/phidgets`.

See [guide](../../../docs/sensors/PHIDGETS.md) and [integration.json](integration.json). `types.ts` owns callback/output/native structural contracts,`events.ts` tuple snapshots/config validation,`client.ts` lazy SDK lifecycle/selection/ring,and `device.ts` the common typed factory. The actual SDK channel type is inferred on `.api.connection().nativeChannel()`. Runtime SDKs and optional USB/driver tools remain host-supplied. No vendor code is included.

<!-- generated driver guide -->

## Phidgets:load cells,analog sensors and motion

Nine typed Phidget22 sensor-channel adapters share one independent health-codec lifecycle, selection/configuration policy, and batched common API. The host supplies the official SDK lazily; no Phidget SDK, USB dependency, driver or binary is bundled or installed by health-codec. This is an SDK adapter, not an independently implemented Phidget USB/network decoder.

## Minimal load-cell application

```js
import { createHealthApi } from 'health-codec/api';
import { phidgetDevice } from 'health-codec/local/phidgets';

const loadCell = createHealthApi({
  loadCell: phidgetDevice(
    'VoltageRatioInput',
    {
      force: {
        from: 'voltageRatio',
        unit: 'N',
        calibration: { zero: 0.001, scale: 1000 },
      },
      profile: true,
    },
    {
      profile: 'phidget22-js-3.26.1',
      sdk: () => import('phidget22-net'), // host installs this only when needed
      connection: { kind: 'network', uri: 'phid://127.0.0.1:5661' },
      source: {
        targetUserId: 'owner',
        connectionId: 'load-session',
        deviceId: 'selected-input',
        transport: 'phidgets-network',
      },
      address: {
        deviceSerialNumber: 123456,
        hubPort: 0,
        channel: 0,
        isHubPortDevice: false,
      },
      configuration: {
        dataIntervalMs: 8,
        bridge: { enabled: true, gain: 128 },
        changeTrigger: 0,
      },
    },
  ),
}).device('loadCell');
await loadCell.start({});

try {
  for await (const r of loadCell.streams.force()) {
    if (r.status === 'ok') consume(r.data.force, r.raw);
  }
} finally {
  await loadCell.disconnect();
}
```

Replace the address and calibration with your verified equipment/reference measurements. The numbers above are synthetic examples. `consume` is your callback. Configuration remains subject to device capabilities; unsupported bridge features fail explicitly. Physical gain128 is translated to SDK `BridgeGain.GAIN_128X` enum8. `dataIntervalMs` is checked against device limits and read back exactly; unsupported rounding fails setup.

`phidget22-net@3.26.1` is the audited network-only SDK. The full `phidget22@3.26.1` Node entry imports `usb` at module load despite its npm optional-dependency declaration; use the net package when USB is unnecessary. Neither package is a health-codec dependency. Browser hosts must supply the browser build of the chosen SDK. Node SDK network URIs use `phid://`; browser builds use `ws://`/`wss://` and require the Phidget Network Server's web interface. Endpoint/TLS/authentication policy is host-owned.

## Channel coverage

| SDK class | Native callback data | Common selection |
| --- | --- | --- |
| VoltageRatioInput | Ratio, or SDK-converted sensor value plus UnitInfo | Explicit calibrated force/weight/torque or another verified scalar assignment |
| VoltageInput | Voltage, or SDK-converted sensor value plus UnitInfo | Explicit verified scalar assignment |
| CurrentInput | Current | Explicit calibrated scalar assignment |
| TemperatureSensor | Temperature | `temperature:{from:'temperature',unit:'degC'}` with verified native units |
| PressureSensor | Pressure | `pressure:{from:'pressure',unit:'YOUR-UNIT'}` with verified native units |
| Accelerometer | XYZ plus native timestamp | `accelerometer:true` |
| Gyroscope | XYZ plus native timestamp | `gyroscope:true` |
| Magnetometer | XYZ plus native timestamp | `magnetometer:true` |
| Spatial | Simultaneous accel/gyro/magnetic triples; separate XYZW quaternion event | Selected motion getters, or full `activity:true` |

All classes also support `activity:true`, `events:true`, and `profile:true`. Presence of an SDK class does not establish model/firmware/driver/platform acceptance. Bridge input is explicitly limited to the SDK's bridge subclass`0x41`; other VoltageRatioInput sensors may offer different capabilities. VINT hubs/ports, hub-port analog input mode, and direct USB devices are distinct selections and remain explicit.

One handle owns one SDK channel and one connection. The SDK matches devices across the connections in its module context. If another connection exposes the same device, a new channel may attach through that connection; this adapter rejects that attachment before applying configuration. Concurrent handles therefore need isolated SDK contexts, for example a separate worker/process per owned connection, until shared connection groups are implemented. The existing acquisition-worker server can supply that isolation. Shared multi-channel USB/network connection groups and synchronized acquisition are not implemented here. This prevents one handle's disconnect from closing another handle's connection. The original SDK remains available for host-managed multi-channel workflows.

## Typed native tools

```js
const native = loadCell.api.connection();
const selected = native.metadata();
const originalChannel = native.nativeChannel();
const originalSdk = native.nativeSdk();
const originalConnection = native.nativeTransport();
```

The channel's **concrete SDK type** is inferred from your loader. `nativeChannel()` therefore retains every native method and vendor JSDoc/type hint, including methods beyond health-codec's structural boundary. Preserve the loader's inferred `typeof import(...)` type instead of casting it to a broad interface. Public consumers were checked against the official3.26.1 declarations, including bridge gain and Spatial-specific native methods. For Spatial, `native.nativeChannel().zeroGyro()` remains a typed native operation. Native SDK tools/logging/static APIs are available through `nativeSdk()`.

Do not overwrite managed data/error/detach callbacks or selection. Changing tracked interval, bridge, sensor type or explicit trigger during managed acquisition invalidates its configuration and causes rejection/closure. Start a fresh verified handle for a different managed configuration. Other native commands remain device-specific; the adapter does not pretend all nine classes have the same controls. It does not enable Spatial's fusion algorithm automatically; quaternion events are retained when the device/SDK supplies them.

`native.metadata()` returns an owned snapshot of exact selected address, device ID/version/names, connection name, requested configuration and verified readback. `profile` uses that snapshot without consuming samples. The source's user/connection/device IDs are host routing pins, not authenticated patient/device identity. Runtime checks all four hardware address fields, the official channel class name, and the selected connection object after attachment and before data delivery. It never uses wildcard/first-device selection.

## Calibration and scalar output

An explicit mapping can target `force`, `torque`, `weight`, `pressure`, `temperature`, `ecg`, `emg`, `eeg`, `ppg`, `eda`, `respiration`, `power`, or `speed`. This is a host-declared transducer assignment, not a claim that a generic analog channel measures any of those quantities without suitable hardware. Electrical ratio/voltage/current assignments require finite, nonzero affine calibration:

```
output = (nativeValue - zero) * scale
```

No automatic tare, reference-weight/gravity factor, polynomial fit, body-mass conversion, clinical interpretation or unit normalization is introduced. Use traceable device/reference calibration appropriate to your application. SDK `sensorType` can supply its own supported sensor conversions; `sensorType:0` selects native ratio/voltage callbacks, while nonzero uses `sensorValue` callbacks. The selected getter must match the configured event form.

Scalar results contain:

- `values`:Float64 application values; `nativeValues`:unchanged callback numbers.
- `finite`:per-output validity flags; NaN/infinity/negative zero remain represented and native arguments remain in raw.
- `sourceIndexes`:indexes of matching events in the raw SDK batch.
- `receivedTimeMs`:host receipt times, not acquisition timestamps.
- `from`, `unit`, `calibration`:explicit projection provenance.
- `nativeSensorUnits`:original `{unit,name,symbol}` objects from SDK sensor-value events, where supplied.
- `clock:{kind:'unspecified'}`:scalar callbacks do not provide an acquisition clock.

Output unit strings label the host's declared calibration; they do not themselves perform a conversion. Raw SDK UnitInfo is retained alongside them. A calibrated getter never replaces or edits its raw event tuple.

## Motion,quaternions and event clocks

Motion results contain row-major XYZ Float64 `values`, per-component `finite`, `sourceIndexes`, native timestamps, and axes. Units remain `source-native`; there is no automatic gravity/Gauss/radian conversion. Native timestamps retain their source coordinate and are not assumed to be UTC. A Spatial event's three vector fields remain together in `raw`, even when one getter projects a single vector.

Phidget Spatial quaternions are **XYZW**, as declared by the audited SDK. Full `activity` retains all native events and that original tuple order. No quaternion normalization, coordinate transform, AHRS/Euler conversion or shared clock with other devices is inferred.

Common events use the canonical `HealthEventBatch` format:code system`phidget22/event`, native callback event name, and channel number. Motion/quaternion events use the native timestamp; scalar events use explicitly labeled **host receipt UTC**. No fake sensor timestamp is invented. The original batch stays in `raw`.

Getters and streams share one demand cursor. Separate getters consume separate SDK batches and can skip unrelated event types. For simultaneous Spatial data or multiple scalar projections from the same native events, use `activity`/`native.read()` and fan out that batch yourself. A completed getter/iterator does not stop SDK acquisition; call `disconnect()` when done.

## USB and permissions

Preload the browser SDK before a user gesture. In the gesture, construct a USB connection and request access:

```js
const usb = new sdk.USBConnection();
await usb.requestWebUSBDeviceAccess();
// Then register with sdk:()=>sdk and connection:{kind:'usb',create:()=>usb}.
```

`create` must return a fresh, exclusively owned connection with permissions already obtained. The adapter never opens a chooser automatically. It owns and closes/deletes that connection when its handle disconnects. Return a different owned connection for another handle; do not share one silently.

Browser USB requires WebUSB and a compatible PHIDUSB stack/hub. Node USB requires the host's full SDK and its native `usb` dependency/drivers. Older USB stacks may require the Phidget Network Server instead. This route does not claim Capacitor-native USB, all Android/iOS compatibility, or compatibility with every marketed Phidget. Physical/platform permissions and sustained-rate validation remain pending.

## Batching,failure and teardown

Callbacks copy their small, strictly bounded native tuple. SDK arrays and UnitInfo are snapshotted so later SDK mutation cannot change delivered readings. A constant-time ring defaults 128 events (1–4096); one demand read drains up to 64 events (1–256). No per-sample worker, polling loop or unbounded promise queue. Overflow closes the source instead of evicting readings. Pausing a consumer does not pause hardware; size the queue or disconnect deliberately.

One reader is allowed at a time. Reads wait for callbacks without an idle polling timer. An operation/read timeout defaults 15s (maximum 300s). Close defaults 2s (maximum 30s), reports `{forced,channelClosed,transportClosed,pendingOperations}`, and fences the selected address until pending SDK work settles and cleanup is confirmed. A late attachment is closed again after it resolves. Native JavaScript calls cannot be forcibly cancelled; forced reports remain explicit. A host worker/process boundary can add stronger isolation if required.

The SDK's network connection normally maintains/reconnects itself after successful connection. The adapter calls `connect(false)` initially and closes/deletes its connection on the first disconnect, preventing an automatic reconnection from silently continuing the same source. Detach, error, wrong identity, malformed event or tracked-configuration drift also closes it. SDK default channel reset/persistence behavior still applies; transport closure is not a claim of measured hardware power-down.

`lastNativeError()` exposes a bounded, explicit `{code,description}` diagnostic. Native descriptions are never printed or serialized into public/common source errors, which carry only codes. Connection passwords stay in the host's connection setup and are not included in metadata/readings.

## Servers and workers

Use the same `phidgetDevice` definition in the existing `health-codec-node/server` factory, returning `{bridge:{device:definition,setup:{}}}`. Pin SDK loader, endpoint/password, address, configuration/calibration and owner identity server-side; client setup cannot replace them. Existing canonical health-wire preserves typed arrays and special numbers over HTTP/socket transports. A synthetic SDK proof exercises the acquisition-worker/authenticated HTTP path. No additional server/backend package is needed.

Network SDKs can run on an appropriate browser module-worker or Node surface; choose the matching SDK build. WebUSB permissions/access must remain on a supported surface. Forward owned snapshots through a bounded message channel when moving USB data to a worker. The browser-worker proof validates adapter/getter processing with a synthetic SDK; it does not claim physical radio/USB access from a worker.

## Evidence and remaining work

See [coverage](../../../evidence/coverage/phidgets-coverage.json), [owned folder](README.md).29 new tests plus 45 focused API regressions cover nine families, 11 native tuple forms, source/calibration/readback, buffer bounds, SDK errors/disconnects, abort/deadline/late cleanup, USB structural injection, and authenticated worker HTTP. An actual Edge module worker verifies calibrated/native force and Spatial/quaternion behavior. Official full SDK declarations pass a separate strict consumer; real network-only SDK constructors/class names/gain enums were checked without opening hardware or loading USB.

Pending:physical model/firmware/driver/Network Server/WebUSB acceptance, sustained rates, shared multi-channel connection groups, hardware clock alignment, and model-specific calibration/quality workflows. Other Phidget classes/actuators and commercial dynamometer/pressure-mat/insoles APIs remain separate. Source-level tests and SDK constructor checks are not physical-device acceptance.

Primary references, checked2026-10-27:

- [Official JavaScript/platform guide](https://www.phidgets.com/docs/Language_-_JavaScript), [SDK API](https://www.phidgets.com/?view=api&lang=JavaScript).
- [Official full SDK3.26.1](https://www.npmjs.com/package/phidget22/v/3.26.1), [network-only SDK3.26.1](https://www.npmjs.com/package/phidget22-net/v/3.26.1); declarations/entry modules audited with hashes in coverage. No vendor source is redistributed.
- [Addressing guide](https://cdn.phidgets.com/docs/Addressing_Phidgets), [load-cell calibration](https://cdn.phidgets.com/docs/Calibrating_Load_Cells), [bridge input](https://www.phidgets.com/?prodid=1270).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Host session · Core · phidgetDevice

`health-codec/local/phidgets` · [Type declarations](../../../dist/local/phidgets.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `phidgetDevice(kind, mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `nativeChannel`, `nativeSdk`, `nativeTransport`, `stats`, `lastNativeError`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  kind: Parameters<typeof phidgetDevice>[0];
  mapping: Parameters<typeof phidgetDevice>[1];
  input: Parameters<typeof phidgetDevice>[2];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ kind, mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof phidgetDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
